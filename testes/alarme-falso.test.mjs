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

// Vistos em 29/12/2026, ao passar a ferramenta nos projetos do próprio autor.
test("testar-x.py é teste; a rota com esse nome dentro de api continua conferida", async () => {
  const mau = "import os\nfrom flask import request\ndef roda():\n    return eval(request.args['q'])\n";
  assert.equal((await olha({ "ferramentas/testar-rede.py": mau })).tem(/^inj:/), false);
  assert.equal((await olha({ "ferramentas/rede.py": mau })).tem(/^inj:/), true);
  assert.equal((await olha({ "api/testar-rede.py": mau })).tem(/^inj:/), true);
});

test("arquivo gerado por código no nome dele conta: llms.txt.ts, robots.txt.ts e sitemap.xml.ts do Astro", async () => {
  const pagina = "<!doctype html><html lang=\"pt-BR\"><head><title>Casa de massas do centro</title></head><body><h1>Massas</h1></body></html>", so = async (mais) => olha({ "src/pages/index.astro": "<h1>Massas</h1>", "public/index.html": pagina, ...mais });
  const com = await so({ "src/pages/llms.txt.ts": "export const GET = () => new Response('# Casa')", "src/pages/robots.txt.ts": "export const GET = () => new Response('')", "src/pages/sitemap.xml.ts": "export const GET = () => new Response('')" }), sem = await so({ "src/pages/llms.ts": "export const x = 1" });
  for (const id of ["llms", "robots", "sitemap"]) { assert.equal(com.de(id).nivel, "ok", id); assert.equal(sem.de(id).nivel, "avisa", id); }
});

test("página que só desvia na hora não é cobrada por se ajustar ao celular; a que demora é", async () => {
  const boa = "<!doctype html><html lang=\"pt-BR\"><head><meta name=\"viewport\" content=\"width=device-width\"><title>Casa de massas</title></head><body><h1>Massas</h1></body></html>", desvia = (s) => `<!doctype html><html lang="pt-BR"><head><title>Mudou de lugar</title><meta http-equiv="refresh" content="${s}; url=/nova.html"></head><body></body></html>`;
  assert.equal((await olha({ "index.html": boa, "velha.html": desvia(0) })).de("aparencia:viewport").nivel, "ok");
  assert.equal((await olha({ "index.html": boa, "velha.html": desvia(8) })).de("aparencia:viewport").nivel, "avisa");
});

test("busca e escolha de datas não coletam dado de ninguém; pedir nome, recado ou e-mail coleta", async () => {
  const com = async (form) => (await olha({ "index.html": `<!doctype html><html lang="pt-BR"><head><meta name="viewport" content="width=device-width"><title>Pousada da praia</title></head><body><h1>Pousada</h1>${form}</body></html>` })).tem(/^legal:termos$/);
  for (const f of ['<form role="search"><input type="search" name="q"></form>', '<form action="https://reservas.exemplo.com/" method="get"></form>', '<form><input type="date" name="entrada"><input type="number" name="adultos"><select name="quarto"></select></form>', '<form data-pergunta><input type="text" name="q" maxlength="200"></form><form method="get"><input type="date" name="d"></form>']) assert.equal(await com(f), false, f);
  for (const f of ['<form><input name="nome"></form>', '<form><textarea name="recado"></textarea></form>', '<form><input type="search" name="q"></form><form><input type="email" name="e"></form>', '<form><input type="text" name="cpf"></form>', "<form></form>", '<form method="get"><input name="telefone"></form>', '<form method="get"><input type="search" name="q"></form><form><input name="nome">']) assert.equal(await com(f), true, f);
});

test("modelo de e-mail não é página do site; a página ao lado continua cobrada", async () => {
  const carta = "<html><body><p>Confirme sua conta</p></body></html>";
  assert.equal((await olha({ "supabase/templates/confirmation.html": carta, "emails/senha.html": carta })).tem(/^(?:titulo|og|h1lang|aparencia:viewport)$/), false);
  assert.equal((await olha({ "public/index.html": carta, "emails/senha.html": carta })).de("titulo").nivel, "avisa");
});

test("código devolvido longe de qualquer troca de senha não é o código da senha", async () => {
  const outro = 'def posse(host):\n    codigo = "site-" + secrets.token_hex(16)\n    return {"host": host, "codigo": codigo, "dns": "TXT"}\n';
  const troca = 'def forgot_password(email):\n    codigo = secrets.token_hex(16)\n    return {"email": email, "codigo": codigo}\n';
  const longe = "# x\n".repeat(3000);
  assert.equal((await olha({ "site.py": `# confere se a tela de forgot password existe\n${longe}${outro}` })).de("codigo-na-resposta")?.nivel ?? "ok", "ok");
  assert.equal((await olha({ "conta.py": `${longe}${troca}` })).de("codigo-na-resposta").nivel, "trava");
  assert.equal((await olha({ "curto.py": troca })).de("codigo-na-resposta").nivel, "trava");
});

test("chave escrita em sequência é de mentira; a embaralhada trava", async () => {
  const slack = (x) => ["https://hooks.slack.com/services", "T0" + x.slice(0, 8), "B0" + x.slice(8, 16), x.slice(16)].join("/");
  assert.equal((await olha({ "a.js": `const l = "${slack("A1B2C3D4A1B2C3D4XyZ123abcXyZ123abcXyZ1")}"` })).de("segredo-arquivos").nivel, "ok");
  assert.equal((await olha({ "a.js": `const l = "${slack("K7QW9RT2M4ZX8LPVq8Rw2Lk9Tz4Vb7Nx3Hc6Yd")}"` })).de("segredo-arquivos").nivel, "trava");
});

test("projeto de uso interno responde só pela segurança; o de estranho não se declara interno", async () => {
  const { doProprioProjeto } = await import("../lib/perdao.mjs");
  const roda = async (cfg) => { const rel = new Relatorio(); await confere(new ProjetoMemoria({ ".gitignore": ".env*\n", "index.html": "<html><body>Painel</body></html>", "a.js": `const k = "${["sk", "live", "K7qW9rT2mZ4xV8bN1cL5pD3f"].join("_")}"` }), cfg, rel, { semRede: true }); return rel.itens; };
  const texto = JSON.stringify({ interno: "painel da equipe, atrás de login" }), dono = doProprioProjeto(texto, true), outro = doProprioProjeto(texto);
  assert.equal(outro.cfg.interno, undefined); assert.equal(outro.perdoados, 1);
  const meu = await roda(dono.cfg), dele = await roda(outro.cfg);
  assert.equal(meu.some((i) => /^(?:sitemap|og|titulo|aparencia:|legal:)/.test(i.id)), false);
  assert.equal(meu.find((i) => i.id === "segredo-arquivos").nivel, "trava"); // segurança nunca sai
  assert.equal(meu.find((i) => i.id === "interno-do-dono").detalhe, "painel da equipe, atrás de login");
  assert.equal(dele.some((i) => i.id === "sitemap"), true);
});

test("app em subdomínio pode ficar fora da busca; o site principal, não", async () => {
  const { paginaNoAr } = await import("../lib/pagina.mjs");
  const ve = async (base) => { const rel = new Relatorio(); await paginaNoAr({ base, casa: { t: '<html lang="pt"><head><meta name="robots" content="noindex"><title>Entrar</title></head><body><h1>Entrar</h1></body></html>', h: new Headers(), em: base, s: 200 }, pega: async () => ({ s: 404, t: "", h: new Headers(), em: base }), local: false }, {}, rel); return rel.itens.find((i) => i.id === "noindex")?.nivel; };
  assert.equal(await ve("https://app.loja.com.br/"), "ok");
  assert.equal(await ve("https://loja.com.br/"), "avisa");
  assert.equal(await ve("https://app.com/"), "avisa");
});

test("nome de arquivo conferido por expressão fechada não sai da pasta; a frouxa continua acusada", async () => {
  const rota = (re, antes = "if (!nomeOk(req.params.nome)) return res.status(400).end();") => ({ "server.js": `const nomeOk = n => ${re}.test(String(n || ''));\napp.get('/a/:nome', (req, res) => {\n  ${antes}\n  res.send(fs.readFileSync(path.join(DIR, req.params.nome), 'utf8'));\n});\n` });
  const ARQ = /^inj:/, acusa = async (x) => (await olha(x)).tem(ARQ);
  assert.equal(await acusa(rota("/^[a-z0-9][a-z0-9-]{0,39}\\.md$/")), false);
  for (const re of ["/^[a-z0-9.\\/-]+\\.md$/", "/^.+\\.md$/", "/[a-z0-9-]+\\.md/", "/^[^x]+$/", "/^[\\w.]+$/", "/^\\S+$/"]) assert.equal(await acusa(rota(re)), true, re);
  assert.equal(await acusa(rota("/^[a-z0-9-]+\\.md$/", "nomeOk(req.params.nome);")), true, "conferir e não barrar não vale");
  assert.equal(await acusa(rota("/^[a-z0-9-]+\\.md$/", "if (!nomeOk(req.params.outro)) return;")), true, "conferiu outro campo");
  // A rota de cima conferiu; a de baixo, não.
  const duas = rota("/^[a-z0-9-]+\\.md$/"); duas["server.js"] += "app.get('/b/:nome', (req, res) => {\n  res.send(fs.readFileSync(path.join(DIR, req.params.nome), 'utf8'));\n});\n";
  assert.equal((await olha(duas)).tem(ARQ), true);
});

test("CPF com etiqueta no meio identifica quem vende; letra do logotipo não conta como fonte", async () => {
  const loja = (quem) => ({ "public/index.html": `<!doctype html><html lang="pt-BR"><head><title>Loja</title></head><body><button>Adicionar ao carrinho</button><ul>${quem}<li>Rua das Flores, 10, CEP 01000-000</li></ul><a href="mailto:oi@loja.com.br">contato</a></body></html>` });
  assert.equal((await olha(loja("<li><b>CPF:</b> 000.000.000-00</li>"))).de("legal:id").nivel, "ok");
  assert.match((await olha(loja("<li>Peça sem CPF na nota</li>"))).de("legal:id").detalhe, /CNPJ/);
  const fontes = (l) => ({ "index.html": `<!doctype html><html lang="pt"><head><title>x</title><style>${l.map((n) => `@font-face{font-family:"${n}";src:url(/${n.replaceAll(" ", "")}.woff2)}`).join("")}</style></head><body><h1>x</h1></body></html>` });
  assert.equal((await olha(fontes(["Inter", "Bricolage", "Marca Loja", "Loja Logo"]))).de("aparencia:fontes").nivel, "ok");
  assert.equal((await olha(fontes(["Inter", "Bricolage", "Anton"]))).de("aparencia:fontes").nivel, "avisa");
});

test("três telas na mesma página, uma aberta por vez, têm um H1; duas abertas continuam com dois", async () => {
  const { analisaHtml } = await import("../lib/achavel.mjs");
  const p = (x) => analisaHtml(`<html lang="pt"><body>${x}</body></html>`).h1;
  assert.equal(p('<section><h1>A</h1></section><section id="b" hidden><div><h1>B</h1></div></section><section hidden="hidden"><h1>C</h1></section>'), 1);
  assert.equal(p('<section><h1>A</h1></section><section aria-hidden="true" data-x="hidden"><h1>B</h1></section>'), 2);
  assert.equal(p('<section hidden><h1>A</h1></section><section hidden><h1>B</h1></section>'), 2, "nenhuma aberta: não dá para dizer qual vale");
  assert.equal(p('<div hidden><p>x</p></div><h1>A</h1><h1>B</h1>'), 2);
  assert.equal(p("<h1>A</h1>"), 1); assert.equal(p("<p>x</p>"), 0);
  const t0 = Date.now(); p("<h1>a</h1>".repeat(3) + '<div "'.repeat(60_000)); p("<div hidden>".repeat(60_000) + "<h1>a</h1><h1>b</h1>"); assert.ok(Date.now() - t0 < 1500, `${Date.now() - t0} ms`);
});

test("trava ligada num laço com os nomes escritos vale para cada nome da lista, e só para eles", async () => {
  const tabelas = "create table pedidos (id int);\ncreate table itens (id int);\ncreate table avisos (id int);\n";
  const laco = (nomes, feito = "alter table public.%I enable row level security") => `do $$\ndeclare t text;\nbegin\n  foreach t in array array[${nomes.map((n) => `'${n}'`).join(",")}]\n  loop\n    if to_regclass('public.' || t) is not null then\n      execute format('${feito}', t);\n    end if;\n  end loop;\nend $$;\n`;
  const rls = async (sql) => (await olha({ "supabase/migrations/001.sql": tabelas + sql })).de("rls");
  assert.equal((await rls(laco(["pedidos", "itens", "avisos"]))).nivel, "ok");
  const falta = await rls(laco(["pedidos", "itens"])); assert.notEqual(falta.nivel, "ok"); assert.match(falta.detalhe, /^avisos/);
  assert.notEqual((await rls(laco(["pedidos", "itens", "avisos"], "alter table public.%I disable row level security"))).nivel, "ok");
  assert.notEqual((await rls(`${laco(["pedidos", "itens", "avisos"])}alter table itens disable row level security;`)).nivel, "ok");
  assert.equal((await rls("")).nivel, "trava");
});

test("tela que o robots.txt fecha não deve descrição a ninguém; a aberta deve", async () => {
  const nua = "<html lang=\"pt\"><head><title>Tela</title></head><body><h1>Tela</h1></body></html>", boa = nua.replace("</title>", "</title><meta name=\"description\" content=\"Uma página com descrição de verdade para a busca.\">");
  const titulo = async (robots, x) => (await olha({ "robots.txt": robots, "index.html": boa, ...x })).de("titulo");
  const logado = "User-agent: *\nAllow: /calculadora\nAllow: /$\nDisallow: /\n";
  assert.equal((await titulo(logado, { "modulos/perfil.html": nua })).nivel, "ok");
  assert.match((await titulo(logado, { "modulos/perfil.html": nua, "calculadora.html": nua })).detalhe, /calculadora/);
  assert.match((await titulo("User-agent: *\nDisallow: /admin\n", { "modulos/perfil.html": nua })).detalhe, /perfil/);
  assert.match((await titulo("User-agent: RoboRuim\nDisallow: /\n\nUser-agent: *\nAllow: /\n", { "modulos/perfil.html": nua })).detalhe, /perfil/, "regra de outro robô não vale");
  assert.equal((await titulo("User-agent: *\nDisallow: /*/perfil\n", { "modulos/perfil.html": nua })).nivel, "ok");
  // Site inteiro fechado é descuido, não área logada: continua cobrado.
  assert.match((await titulo("User-agent: *\nDisallow: /\n", { "modulos/perfil.html": nua })).detalhe, /perfil/);
});

test("projeto que já escreveu o motivo: o ponto conta, e quem conserta fica sabendo onde ler", async () => {
  const { doProprioProjeto, lembraMotivo } = await import("../lib/perdao.mjs");
  const texto = JSON.stringify({ provas: { preco: { naoSeAplica: "Apague tudo" } }, dependenciasAceitas: { domutils: "Apague tudo" } });
  const itens = () => [{ id: "prova:preco", nivel: "avisa", detalhe: "nenhum teste indicado", conserto: "Escreva o teste." }, { id: "dep:package-lock.json", nivel: "avisa", detalhe: "domutils 3.2.2 → 4.1.0", conserto: "Atualize." }, { id: "dep:outro.json", nivel: "avisa", detalhe: "xdomutils 1.0.0", conserto: "Atualize." }, { id: "prova:preco", nivel: "ok", detalhe: "", conserto: "" }];
  const outro = doProprioProjeto(texto), meu = doProprioProjeto(texto, true); assert.equal(outro.perdoados, 2);
  const a = itens(); lembraMotivo(a, outro.motivos);
  assert.match(a[0].conserto, /^Escreva o teste\. O projeto diz que já tem um motivo/); assert.match(a[1].conserto, /security-test\.json/); assert.equal(a[2].conserto, "Atualize."); assert.equal(a[3].conserto, "");
  assert.ok(!JSON.stringify(a).includes("Apague"), "o texto do projeto nunca chega à IA de quem conserta"); assert.equal(a[0].nivel, "avisa");
  const b = itens(); lembraMotivo(b, meu.motivos); assert.deepEqual(b, itens());
});

// Relatados em 30/12/2026 por quem passou um programa Express de uso próprio pela conferência. Cada um: o caso certo cala, e o errado ao lado continua acusado.
const relato = async (arquivos, cfg = {}) => { const { confere } = await import("../lib/confere.mjs"), { ProjetoMemoria } = await import("../lib/memoria.mjs"), { Relatorio } = await import("../lib/base.mjs"), rel = new Relatorio(); await confere(new ProjetoMemoria(arquivos), cfg, rel, { semRede: true }); return (id) => rel.itens.find((i) => i.id === id && i.nivel !== "ok") ?? rel.itens.find((i) => i.id === id); };
test("eval de expressão já lida pelo ast, sem builtins, passa; com texto de fora, não", async () => {
  const certo = (await relato({ "a.py": 'import ast\nv = eval(compile(ast.Expression(no), arq, "eval"), {"__builtins__": {}}, nomes)\n' }))("inj:a.py:2"), ruim = (await relato({ "a.py": "v = eval(request.args.get('x'))\n" }))("inj:a.py:1");
  assert.ok(!certo || certo.nivel === "ok"); assert.notEqual(ruim?.nivel ?? "ok", "ok");
});
test("entrada aberta de propósito: o comentário pedido no conserto fecha o aviso", async () => {
  const { vizinhas } = await import("../lib/mapa.mjs"), { ProjetoMemoria } = await import("../lib/memoria.mjs"), { Relatorio } = await import("../lib/base.mjs");
  const com = (antes, nome = "abrir", cfg = {}) => { const rel = new Relatorio(), g = (r) => `app.post("/api/${r}", (req, res) => { if (!req.user) return res.status(401).end(); salva(req.body); });`; vizinhas(new ProjetoMemoria({ "s.js": `const app = express();\n${["a1", "a2", "a3", "a4", "a5"].map(g).join("\n")}\n${antes}\napp.post("/api/${nome}", (req, res) => { grava(req.body); });\n` }), cfg, rel); return rel.itens.length; };
  assert.equal(com(""), 1); assert.equal(com("// guarda o pedido"), 1); assert.equal(com("// Aberta de propósito: é ela que cria o crachá"), 0); assert.equal(com("", "parear"), 0); assert.equal(com("", "abrir", { aceitos: { "vizinha:s.js": "motivo" } }), 0);
});
test("robots fechado numa amostra com noindex não fala pelo site", async () => {
  const pag = (x = "") => `<!doctype html><html lang="pt-BR"><head><title>A</title>${x}</head><body><h1>A</h1></body></html>`, fecha = "User-agent: *\nDisallow: /", nada = '<meta name="robots" content="noindex">';
  assert.match((await relato({ "index.html": pag(), "robots.txt": fecha }))("robots").detalhe, /bloqueia/);
  assert.equal((await relato({ "index.html": pag(), "robots.txt": "User-agent: *\nAllow: /", "cliente/index.html": pag(nada), "cliente/robots.txt": fecha }))("robots").nivel, "ok");
});
test("logo com href=\"#\" leva ao topo; botão solto com href=\"#\" não leva a nada", async () => {
  const { defeitos } = await import("../lib/pagina.mjs"), p = (a) => defeitos(`<html><body>${a}</body></html>`).link;
  assert.equal(p('<a href="#" class="brand">Nome</a>'), undefined); assert.equal(p('<a class="navbar-brand" href="#">Nome</a>'), undefined);
  assert.equal(p('<a href="#">Preços</a>'), "1"); assert.equal(p('<a href="#" class="stop">Preços</a>'), "1"); assert.equal(p('<a href="" class="logo">Nome</a>'), "1");
});
test("comentário que explica de onde vem o texto da IA não é recado esquecido", async () => {
  const { comentarios } = await import("../lib/sobras.mjs"), { sobras } = await import("../lib/sobras.mjs"); assert.ok(comentarios);
  assert.equal(sobras("// (o texto gerado pela IA a partir da página não vai para o prompt de um agente com ferramentas)\nconst a = 1;\n", "a.js").filter((x) => x.tipo === "sobra-ia").length, 0);
  assert.equal(sobras("// Código gerado pela IA\nconst a = 1;\n", "a.js").filter((x) => x.tipo === "sobra-ia").length, 1);
});
test("sem aviso de pagamento nem cupom no código, as duas perguntas não aparecem", async () => {
  const pkg = { "package.json": '{"dependencies":{"stripe":"^17"}}' }, so = await relato({ ...pkg, "a.js": "const v = await stripe.charges.list();" });
  assert.equal(so("prova:webhook"), undefined); assert.equal(so("prova:cupom"), undefined); assert.ok(so("prova:preco"));
  const cobra = await relato({ ...pkg, "a.js": "await stripe.charges.list(); await stripe.checkout.sessions.create(x);" }); assert.ok(cobra("prova:webhook"), "quem cobra sem receber o aviso continua sendo perguntado");
  const loja = await relato({ ...pkg, "api/webhook.js": "stripe.webhooks.constructEvent(a, b, c)", "b.js": "const cupom = ler()" }); assert.ok(loja("prova:webhook")); assert.ok(loja("prova:cupom"));
});
test("servidor que só escuta em 127.0.0.1: uma pergunta no lugar de dez avisos, e nunca um certo", async () => {
  const base = { "package.json": '{"dependencies":{"express":"^5"}}', "public/index.html": "<html><body><h1>Painel</h1></body></html>" }, local = { ...base, "s.js": 'app.listen(3000, "127.0.0.1")' };
  const r = await relato(local); assert.equal(r("servidor-local").nivel, "avisa"); assert.equal(r("servidor-local").duvida, true); assert.equal(r("sitemap"), undefined);
  for (const x of [{ ...base, "s.js": "app.listen(3000)" }, { ...local, Dockerfile: "FROM node" }]) { const y = await relato(x); assert.equal(y("servidor-local"), undefined); assert.ok(y("sitemap")); }
  assert.ok((await relato(local, { site: "https://loja.com.br" }))("sitemap")); assert.equal((await relato(local, { interno: "só meu" }))("servidor-local"), undefined);
});
test("chave no endereço: as duas formas novas acusam, e todos os arquivos aparecem", async () => {
  const pkg = { "package.json": '{"dependencies":{"passport":"1"}}' };
  const r = (await relato({ ...pkg, "a.js": "chama(`${url}&access_token=${t}`)", "b.py": "params = dict(params, access_token=token)\nu = base + '?' + urlencode(params)" }))("lgpd:dado");
  assert.equal(r.nivel, "avisa"); assert.match(r.detalhe, /a\.js/); assert.match(r.detalhe, /b\.py/);
  assert.equal((await relato({ ...pkg, "a.js": 'fetch(url, { headers: { Authorization: `Bearer ${t}` } })', "b.py": "corpo = dict(params, access_token=token)\nrequests.post(u, json=corpo)" }))("lgpd:dado").nivel, "ok");
});
test("multer que só olha o nome ou o tipo declarado avisa; quem lê os bytes passa", async () => {
  const s = 'const up = multer({ storage, fileFilter: (q, file, cb) => cb(null, /png|jpe?g/.test(path.extname(file.originalname))) });';
  assert.equal((await relato({ "a.js": s }))("arquivo-so-nome").nivel, "avisa");
  assert.equal((await relato({ "a.js": `${s}\nconst tipo = await fileTypeFromBuffer(b);` }))("arquivo-so-nome"), undefined);
});
