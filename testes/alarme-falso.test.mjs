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

test("search_path só é cobrado de função SECURITY DEFINER, e some quando ela o fixa", async () => {
  const comum = await olha({ "supabase/migrations/1.sql": "create function public.soma(a int, b int) returns int language sql as $$ select a + b $$;" });
  assert.equal(comum.de("funcao-search-path"), undefined);
  const fixa = await olha({ "supabase/migrations/1.sql": "create function public.leitura(p uuid) returns int language plpgsql security definer set search_path = '' as $$ begin return (select 1); end; $$;" });
  assert.equal(fixa.de("funcao-search-path"), undefined);
});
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

// Aula, documentação e demonstração: o código errado está escrito num texto, que ninguém roda.
const ERRADO = "export async function GET(req) {\n  const r = await db.query(`select * from pedidos where nome = '${req.query.nome}'`);\n  return Response.json(r);\n}\n";
const emModelo = (c) => `\`${c.replace(/[\\`]/g, "\\$&").replace(/\$\{/g, "\\${")}\``;
const SQL = /^inj:/;

test("código errado guardado em texto não é falha; o mesmo código solto trava", async () => {
  assert.ok((await olha({ "app/api/a/route.ts": ERRADO })).tem(SQL));
  for (const [nome, texto] of [["aspas", JSON.stringify(ERRADO)], ["crase", emModelo(ERRADO)], ["crase com comentário antes", emModelo(`// não faça assim\n${ERRADO}`)]])
    assert.equal((await olha({ "src/aulas/licao.ts": `export const licao = {\n  titulo: "Não faça assim",\n  codigo: ${texto},\n};\n` })).tem(SQL), false, nome);
});

test("a aula não esconde a falha de verdade ao lado, e a linha apontada continua certa", async () => {
  const r = await olha({ "src/rota.ts": `const aula = ${emModelo(ERRADO)};\n${ERRADO}` });
  assert.deepEqual(r.itens.filter((i) => SQL.test(i.id)).map((i) => i.id), ["inj:src/rota.ts:7"]);
});

test("texto que o arquivo grava, roda ou serve continua sendo lido", async () => {
  for (const uso of ['fs.writeFileSync("rota.js", codigo);', "new Function(codigo)();", 'new Response(codigo, { headers: { "content-type": "text/javascript" } });'])
    assert.ok((await olha({ "src/gera.ts": `const codigo = ${emModelo(ERRADO)};\n${uso}\n` })).itens.some((i) => /^inj:src\/gera\.ts:[1-4]$/.test(i.id)), uso);
});

test("demonstração já compilada, no mesmo arquivo que grava outra coisa, não é falha; o arquivo que ela gravaria é", async () => {
  const com = (campo) => olha({ "assets/motor.js": `var a=[{errado:"x",${campo}:${JSON.stringify(ERRADO)},b:${emModelo("import a from \"a\";\nconst c = 1;\n")}}];\nfs.writeFileSync(p,q);\n` });
  assert.equal((await com("certo")).tem(SQL), false);
  assert.ok((await com('"rota.js"')).tem(SQL));
});

test("consulta em várias linhas com o pedido dentro trava; convertida, com parâmetro ou marcada com sql, não", async () => {
  const consulta = (miolo, antes = "db.query(") => olha({ "src/rota.js": `export const lista = (req) => ${antes}\`\n  select * from pedidos\n  where ${miolo}\n\`${antes.endsWith("(") ? ")" : ""};\n` });
  const ruim = (await consulta("nome = '${req.query.nome}'")).itens.find((i) => SQL.test(i.id));
  assert.deepEqual([ruim?.id, ruim?.nivel], ["inj:src/rota.js:3", "trava"]);
  assert.equal((await consulta("id = ${req.params.id}")).itens.find((i) => SQL.test(i.id))?.nivel, "avisa");
  for (const [miolo, antes] of [["id = ${Number(req.params.id)}"], ["id = ${parseInt(req.params.id, 10)}"], ["id = $1"], ["id = ${req.params.id}", "sql"], ["loja = ${LOJA}"]])
    assert.equal((await consulta(miolo, antes)).tem(SQL), false, miolo);
});
