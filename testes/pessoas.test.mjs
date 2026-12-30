// Dado de pessoas que a página entrega a qualquer um, pasta e site numa rodada só, e "certo" só para o que foi lido.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { confere } from "../lib/confere.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { abreNoNavegador } from "../lib/papel.mjs";
import { chamados, cpfValido, pessoasEm, pessoasNoAr } from "../lib/pessoas.mjs";

/** CPF inventado na hora, com os dois números do fim certos: nenhum fica escrito aqui. */
const cpf = (semente) => { const n = String(semente).padStart(9, "1"); for (let a = 0; a < 100; a++) { const x = n + String(a).padStart(2, "0"); if (cpfValido(x)) return x.replace(/(...)(...)(...)(..)/, "$1.$2.$3-$4"); } };
const json = (x, h = {}) => ({ s: 200, t: JSON.stringify(x), h: new Headers({ "content-type": "application/json", ...h }) });
const ve = async (rotas, textos, cfg = {}) => {
  opcoes.en = false; const rel = new Relatorio(), pedidos = [];
  await pessoasNoAr({ base: "https://ze.com.br", textos, pega: async (u) => { pedidos.push(new URL(u).pathname); return rotas[new URL(u).pathname] ?? { s: 404, t: "", h: new Headers() }; } }, cfg, rel, "Site");
  return { i: rel.itens[0], pedidos };
};

test("lista de clientes aberta trava; o CPF de quem vende só avisa; o valor nunca aparece", async () => {
  const [a, b] = [cpf(234567), cpf(987654)];
  const lista = await ve({ "/api/clientes": json([{ nome: "A", cpf: a }, { nome: "B", cpf: b }]) }, ['fetch("/api/clientes").then(x)']);
  assert.equal(lista.i.nivel, "trava"); assert.equal(lista.i.detalhe, "/api/clientes: 2 CPF"); assert.ok(!JSON.stringify(lista.i).includes(a)); assert.ok(lista.i.risco);
  assert.equal((await ve({ "/api/vendedor": json({ nome: "Z", cpf: a }) }, ['fetch("/api/vendedor",{credentials:"omit"})'])).i.nivel, "avisa");
  const gente = ["ana", "bia", "caio"].map((n) => ({ email: `${n}@exemplo.com` }));
  assert.equal((await ve({ "/api/u": json({ data: gente }) }, ["axios.get('/api/u')"])).i.nivel, "trava");
  assert.equal((await ve({ "/api/u": json({ hash: `$2b$10$${"a".repeat(53)}` }) }, ["fetch('/api/u')"])).i.nivel, "trava");
});
test("resposta comum passa: produto, contato da casa, equipe do próprio site, número que parece CPF", async () => {
  for (const x of [[{ id: 12345678901, preco: 10 }], { email: "contato@ze.com.br", sac: "sac@outra.com" }, [{ email: "a@ze.com.br" }, { email: "b@ze.com.br" }, { email: "c@ze.com.br" }], { protocolo: "123.456.789-00" }, { documento: "11111111111" }]) assert.equal((await ve({ "/api/x": json(x) }, ["fetch('/api/x')"])).i.nivel, "ok", JSON.stringify(x));
});
test("só abre o que a página já pede com um pedido simples", async () => {
  assert.deepEqual(chamados(["fetch('/api/a')", 'fetch("/api/b", { method: "POST" })', "fetch(`/api/${id}`)", "fetch('/api/logout')", "fetch('//outro.com/x')", "fetch('https://outro.com/y')", "fetch('/app.js')", "fetch('/api/c?p=1', { headers: h })"]), ["/api/a", "/api/c?p=1"]);
  assert.equal(chamados([Array.from({ length: 30 }, (_, i) => `fetch('/api/${i}')`).join(";")]).length, 5);
  assert.equal((await ve({}, ["oi"])).pedidos.length, 0);
  assert.equal((await ve({ "/api/x": { s: 200, t: "<html>", h: new Headers({ "content-type": "text/html" }) } }, ["fetch('/api/x')"])).i, undefined, "o que não leu não ganha certo");
  assert.equal((await ve({ "/api/x": json({ cpf: cpf(5) }) }, ["fetch('/api/x')"], { aceitos: { "dado-aberto": "motivo" } })).i, undefined);
});
test("resposta enorme, funda ou torta não prende a conferência", () => {
  const de = Date.now(); let fundo = "1"; for (let i = 0; i < 3000; i++) fundo = `[${fundo}]`;
  for (const s of ["", "{", "null", "3", fundo, JSON.stringify(Array(200_000).fill({ a: 1 })), "fetch('/".repeat(50_000)]) pessoasEm(s);
  chamados(["fetch('/".repeat(50_000), `fetch('/a',${" ".repeat(200_000)}`]);
  assert.ok(Date.now() - de < 3000);
});

test("código numa linguagem que não lê não ganha um certo de injeção", async () => {
  const ve = async (x) => { opcoes.en = false; const rel = new Relatorio(); await confere(new ProjetoMemoria({ ".gitignore": ".env*\n", ...x }), {}, rel, { semRede: true }); return rel.itens.find((i) => i.id === "injecao"); };
  const kt = await ve({ "src/Main.kt": "fun main() {}" }); assert.equal(kt.nivel, "avisa"); assert.match(kt.detalhe, /não conferi: não sei ler Kotlin/);
  assert.equal((await ve({ "a.js": "ok()", "src/Main.kt": "fun main() {}" })).nivel, "ok");
  assert.equal((await ve({ "index.html": "<p>oi</p>" })).nivel, "ok");
});

test("pasta e site na mesma rodada", async () => {
  const s = http.createServer((q, r) => { r.writeHead(q.url === "/" ? 200 : 404, { "content-type": "text/html" }); r.end("<html><p>oi</p></html>"); }); await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "lc-dois-")), arq = path.join(pasta, "r.json"); fs.writeFileSync(path.join(pasta, "a.js"), "ok()\n");
  const { spawn } = await import("node:child_process"), CLI = fileURLToPath(new URL("../security-test.mjs", import.meta.url));
  await new Promise((ok) => spawn(process.execPath, [CLI, "--lang=pt", "--sem-historico", pasta, `http://127.0.0.1:${s.address().port}`, `--json=${arq}`], { cwd: os.tmpdir(), stdio: "ignore" }).on("close", ok)); s.close();
  const ids = JSON.parse(fs.readFileSync(arq, "utf8")).itens.map((i) => i.id);
  assert.ok(ids.includes("segredo-arquivos"), "leu a pasta"); assert.ok(ids.includes("nosniff"), "abriu o site");
  assert.equal(spawnSync(process.execPath, [CLI, "--lang=pt", pasta, "https://github.com/a/b"], { encoding: "utf8" }).status, 2, "repositório pelo link continua sozinho");
});
test("abrir o relatório: o caminho vai como argumento, e servidor de testes não abre nada", () => {
  const visto = [], roda = (...a) => { visto.push(a); return { on() {}, unref() {} }; };
  for (const [p, q] of [["win32", "rundll32"], ["darwin", "open"], ["linux", "xdg-open"]]) { assert.ok(abreNoNavegador("C:/a b & calc.html", { plataforma: p, env: {}, roda })); assert.equal(visto.at(-1)[0], q); assert.equal(visto.at(-1)[1].at(-1), "C:/a b & calc.html"); assert.ok(!visto.at(-1)[2].shell); }
  assert.equal(abreNoNavegador("x", { env: { CI: "true" }, roda }), false);
});
