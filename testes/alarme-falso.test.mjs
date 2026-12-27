// Alarmes falsos vistos ao passar a ferramenta em projetos públicos conhecidos. Cada um vem com o par que ainda tem de ser pego.
import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { agrupa, confere } from "../lib/confere.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";

async function olha(textos, op = {}) {
  opcoes.en = false;
  const rel = new Relatorio();
  await confere(new ProjetoMemoria({ ".gitignore": ".env*\n", ...textos }, op), {}, rel, { semRede: true });
  return { itens: rel.itens, de: (id) => rel.itens.find((i) => i.id === id), tem: (re) => rel.itens.some((i) => re.test(i.id)) };
}
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const cracha = (dados) => [b64({ alg: "HS256", typ: "JWT" }), b64(dados), "x9".repeat(22)].join(".");

test("chave de demonstração do Supabase local é pública; a do projeto de verdade trava", async () => {
  const demo = await olha({ "supabase/seed.sql": `select '${cracha({ iss: "supabase-demo", role: "service_role", exp: 1983812996 })}';` });
  assert.equal(demo.de("segredo-arquivos").nivel, "ok");
  const real = await olha({ "a.ts": `const k = "${cracha({ iss: "supabase", ref: "abcdefghijklmnopqrst", role: "service_role", exp: 1983812996 })}";` });
  assert.equal(real.de("segredo-arquivos").nivel, "trava");
});

test(".env de teste avisa, .diff não conta, o de verdade trava e vem primeiro", async () => {
  const nivel = async (...arqs) => (await olha({ "a.js": "1", ...Object.fromEntries(arqs.map((f) => [f, "A=1"])) }, { veioDoGit: true })).de("env-no-git");
  assert.equal((await nivel("tests/app/.env")).nivel, "avisa");
  assert.equal((await nivel(".devcontainer/.env")).nivel, "avisa");
  assert.equal((await nivel("app_diff/.env.client.diff")).nivel, "ok");
  const os2 = await nivel("tests/app/.env", "web/.env.production");
  assert.equal(os2.nivel, "trava"); assert.match(os2.detalhe, /^web\/\.env\.production, /);
});

test(".env já publicado é um problema grave, não dois", async () => {
  const p = await olha({ ".gitignore": "dist\n", ".env": "", "a.js": "1" }, { veioDoGit: true });
  assert.equal(p.de("env-no-git").nivel, "trava"); assert.equal(p.de("gitignore").nivel, "avisa");
});

test("biblioteca não precisa de arquivo de trava; aplicativo precisa, até o que saiu do npm init", async () => {
  const pacote = (j) => ({ "package.json": JSON.stringify({ version: "1.0.0", dependencies: { ms: "^2.0.0" }, ...j }) });
  assert.ok(!(await olha(pacote({ files: ["index.js"] }))).tem(/^sem-trava/));
  assert.ok(!(await olha({ "composer.json": '{"type":"library","require":{"a/b":"^1"}}' })).tem(/^sem-trava/));
  assert.ok(!(await olha({ Gemfile: "gemspec\n", "x.gemspec": "" })).tem(/^sem-trava/));
  assert.ok((await olha(pacote({ main: "index.js" }))).tem(/^sem-trava:package\.json$/));
  assert.ok((await olha(pacote({ private: true, files: ["x"] }))).tem(/^sem-trava/));
  assert.ok((await olha({ Gemfile: "gem 'rails'\n" })).tem(/^sem-trava/));
});

test("várias pastas sem trava são um aviso só, com os endereços", async () => {
  const j = '{"dependencies":{"ms":"^2.0.0"}}', r = await olha(Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [`p${n}/package.json`, j])));
  const s = r.itens.filter((i) => i.id.startsWith("sem-trava"));
  assert.equal(s.length, 1); assert.match(s[0].detalhe, /^p1\/package\.json, .*\+2: /);
});

test("programa e extensão com telas em HTML não são cobrados como site; site com HTML é", async () => {
  const tela = "<!doctype html><html><head></head><body><h1>Oi</h1></body></html>", busca = /^(?:robots|sitemap|llms|og|jsonld|titulo|h1lang)$|^aparencia:/;
  assert.ok(!(await olha({ "package.json": '{"devDependencies":{"electron":"39.0.0"}}', "index.html": tela })).tem(busca));
  assert.ok(!(await olha({ "package.json": '{"devDependencies":{"electron":"39.0.0","react":"19.0.0"}}', "index.html": tela })).tem(busca));
  assert.ok(!(await olha({ "manifest.json": '{"manifest_version":3}', "popup.html": tela })).tem(busca));
  assert.ok((await olha({ "index.html": tela })).tem(busca));
  assert.ok((await olha({ "package.json": '{"devDependencies":{"electron":"39.0.0"},"dependencies":{"next":"16.0.0"}}' })).tem(busca));
});

test("o número do placar é o número de linhas que a pessoa vê", async () => {
  const { trabalha } = await import("../web/motor.mjs");
  const linha = "db.query(`select * from a where b = '${req.query.b}'`);\n";
  const r = await trabalha({ tipo: "exemplo", consertados: [] });
  for (const n of ["trava", "avisa", "ok"]) assert.equal(r[n], r.itens.filter((i) => i.nivel === n).length, n);
  const { itens } = await olha({ "a.js": linha.repeat(3) });
  assert.equal(agrupa(itens).filter((i) => i.id.startsWith("inj:")).length, 1);
});

test("endereço de banco inventado para teste não é senha vazada; o de homologação é", async () => {
  const url = (host) => ["postgresql://dono:", "Zk39fjQpLw", `@${host}:5432/loja`].join("");
  assert.equal((await olha({ "a.ts": `criar("${url("db.test.co")}")` })).de("segredo-arquivos").nivel, "ok");
  for (const h of ["db.test.minhaloja.com.br", "db.test.com.br", "test.minhaloja.com"]) assert.equal((await olha({ "a.ts": `criar("${url(h)}")` })).de("segredo-arquivos").nivel, "trava", h);
});

test("a chave de exemplo da documentação do Standard Webhooks não é segredo; outra é", async () => {
  const usa = (k) => ({ "a.ts": `const SECRET = "whsec_${k}";` });
  assert.equal((await olha(usa("MfKQ9r8GKYqr" + "TwjUPD8ILPZIo2LaLaSw"))).de("segredo-arquivos").nivel, "ok");
  assert.equal((await olha(usa("Qz7LmP2xV9kT" + "4bNc8RsWy3HfJd6GuE1a"))).de("segredo-arquivos").nivel, "trava");
});
