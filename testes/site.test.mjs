import assert from "node:assert/strict";
import { automacao } from "../lib/automacao.mjs";
import http from "node:http";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { regras } from "../lib/regras.mjs";
import { segredosEm } from "../lib/segredos.mjs";
import { site } from "../lib/site.mjs";
import { chave, rapido } from "./ajuda.mjs";

const BONS = { "x-content-type-options": "nosniff", "referrer-policy": "same-origin", "content-security-policy": "default-src 'self'; frame-ancestors 'self'", "set-cookie": "session=1; HttpOnly; SameSite=Lax" };
/** Sobe um site de mentira, confere e devolve os itens e o que foi pedido a ele. */
async function no(rotas, cfg = {}) {
  opcoes.en = false;
  const pedidos = [], s = http.createServer((q, r) => { pedidos.push(`${q.method} ${q.url}`); const [c, h, t] = rotas[q.url.split("?")[0]]?.(q) ?? [404, {}, "nada"]; r.writeHead(c, { "content-type": "text/html", ...h }); r.end(t); });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  const rel = new Relatorio(), u = `http://127.0.0.1:${s.address().port}`;
  await site(`${u}/`, cfg, rel); s.close();
  return { nivel: (id) => rel.itens.find((i) => i.id === id)?.nivel, item: (id) => rel.itens.find((i) => i.id === id), pedidos, itens: rel.itens };
}
test("site bem fechado passa, e só recebe GET", async () => {
  const r = await no({ "/": () => [200, BONS, '<script src="/a.js"></script>'], "/a.js": () => [200, { "content-type": "text/javascript" }, "ok()"], "/painel": () => [302, { location: "/entrar" }, ""] }, { privadas: ["/painel"], publicas: ["/"] });
  assert.deepEqual(r.itens.filter((i) => i.nivel !== "ok"), []);
  assert.ok(r.pedidos.every((p) => p.startsWith("GET ")));
});
test("política que aceita script solto avisa e ensina a impressão; com a impressão, passa", async () => {
  const ve = (p) => no({ "/": () => [200, { ...BONS, "content-security-policy": `script-src 'self' ${p}; frame-ancestors 'self'` }, "<html></html>"] });
  const solto = (await ve("'unsafe-inline'")).item("csp"), certo = (await ve("'sha256-AAAA'")).item("csp");
  assert.equal(solto.nivel, "avisa"); assert.match(solto.conserto, /sha256/); assert.equal(certo.nivel, "ok");
});
test("site aberto: cada falha aparece, sem mostrar a chave", async () => {
  const r = await no({
    "/": (q) => [200, { "access-control-allow-origin": q.headers.origin ?? "*", "access-control-allow-credentials": "true", "set-cookie": "auth_token=1" }, '<script src="/a.js"></script>'],
    "/a.js": () => [200, { "content-type": "text/javascript" }, `k="${chave.stripe}"\n//# sourceMappingURL=a.js.map`], "/a.js.map": () => [200, { "content-type": "application/json" }, '{"sources":[],"mappings":""}'],
    "/.env": () => [200, { "content-type": "text/plain" }, "DB_PASSWORD=1"], "/painel": () => [200, {}, "<h1>Vendas</h1>"], "/sumiu": () => [500, {}, ""],
  }, { privadas: ["/painel"], publicas: ["/sumiu"] });
  for (const id of ["cors", "cookie", "interno", "navegador", "privada:/painel"]) assert.equal(r.nivel(id), "trava", id);
  for (const id of ["nosniff", "moldura", "referencia", "csp", "mapas", "publicas"]) assert.equal(r.nivel(id), "avisa", id);
  assert.ok(!JSON.stringify(r.itens).includes(chave.stripe));
});
test("site que responde a mesma página para tudo não é acusado de abrir o .env", async () => {
  const pag = () => [200, BONS, "<!doctype html><html>APP_ENV=x</html>"];
  assert.equal((await no(Object.fromEntries(["/", "/.env", "/.git/config", "/backup.sql"].map((p) => [p, pag])))).nivel("interno"), "ok");
});
test("quando a proteção contra robô responde no lugar do site, diz que não conferiu", async () => {
  const muro = () => [403, { "x-vercel-mitigated": "challenge" }, "<html>"];
  const r = await no({ "/": () => [200, BONS, ""], "/.env": muro, "/admin": muro }, { privadas: ["/admin"] });
  assert.equal(r.nivel("barrado"), "avisa"); assert.equal(r.nivel("privada:/admin"), undefined, "403 da proteção não prova que a página está fechada");
  assert.equal(r.nivel("interno"), undefined, "não diz que está certo o que não chegou a ver");
  assert.equal(r.pedidos.filter((p) => /env|git|sql|php/.test(p)).length, 1, "barrou, para de insistir");
});
test("arquivo que a hospedagem nega para todos está fechado, e a conferência continua", async () => {
  const nega = () => [403, { "x-vercel-mitigated": "deny" }, "<html>"], r = await no({ "/": () => [200, BONS, ""], "/.env": nega });
  assert.equal(r.nivel("interno"), "ok"); assert.equal(r.nivel("barrado"), undefined); assert.ok(r.pedidos.some((p) => /backup\.sql/.test(p)));
});
test("tela de entrar aberta no endereço privado é aceita", async () => assert.equal((await no({ "/": () => [200, BONS, ""], "/admin": () => [200, {}, '<input type="password">'] }, { privadas: ["/admin"] })).nivel("privada:/admin"), "ok"));

test("arquivo de infra com segredo trava; painel aberto avisa", async () => {
  const r = await no({
    "/": () => [200, BONS, ""],
    "/actuator/env": () => [200, { "content-type": "application/json" }, '{"activeProfiles":["prod"],"propertySources":[{"name":"env"}]}'],
    "/server-status": () => [200, {}, "<h1>Apache Server Status</h1>Server uptime: 3 days"],
  });
  assert.equal(r.nivel("interno"), "trava");
  assert.match(r.item("interno").detalhe, /actuator\/env/);
  assert.equal(r.nivel("exposicao"), "avisa");
  assert.match(r.item("exposicao").detalhe, /server-status/);
});

test("as anotações do próprio Last Check no ar são avisadas; outro arquivo de mesmo nome, não", async () => {
  const com = (corpo, tipo = "application/json") => no({ "/": () => [200, BONS, ""], "/security-test.json": () => [200, { "content-type": tipo }, corpo] });
  const r = await com('{"nome":"loja","provas":{"dono":{"arquivo":"testes/dono.test.js","trecho":"B não abre o pedido de A"}}}');
  assert.equal(r.nivel("exposicao"), "avisa");
  assert.match(r.item("exposicao").detalhe, /security-test\.json/);
  assert.equal((await com("<!doctype html><title>Loja</title>", "text/html")).nivel("exposicao"), "ok", "página única responde 200 em tudo");
  assert.equal((await com('{"resultado":"ok"}')).nivel("exposicao"), "ok");
});

test("arquivo enorme ou feito para travar não prende a conferência", async () => {
  const ruins = [`on: push\n${"- uses: ".repeat(20000)}`, "if: ${{".repeat(20000), `on: push\njobs:\n${"  - if: ${{ a }}\n".repeat(20000)}`, `run: ${"${{ github.event.x == ".repeat(10000)}`, `      - run: |\n${"          echo a   b   c\n".repeat(20000)}`, `${" ".repeat(50000)}run:`, "create table ".repeat(20000), "-----BEGIN PRIVATE KEY-----".repeat(5000), "postgres://" + "a".repeat(100000), "eyJ".repeat(50000), "//".repeat(80000), "/*".repeat(60000), "<!--".repeat(40000), "allow read ".repeat(20000), '"permissions": ['.repeat(5000) + '"manifest_version"', "sk-" + "a-".repeat(50000), "create policy a on b for all using ".repeat(4000)];
  const nomes = [".github/workflows/a.yml", "supabase/migrations/1.sql", "a.js", "AndroidManifest.xml", "firestore.rules", "manifest.json", "Dockerfile", "a.py", "package.json", "docker-compose.yml", "Info.plist", "pubspec.yaml", "settings.py"];
  for (const s of ruins) {
    const falso = { arquivos: nomes, le: () => s, json: () => null, tem: () => false };
    await rapido(4000, JSON.stringify(s.slice(0, 40)), () => { segredosEm(s); regras(falso, {}, new Relatorio()); automacao(falso, {}, new Relatorio()); });
  }
});
