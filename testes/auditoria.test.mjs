// Achados da auditoria de 26/12/2026: cada teste falhava antes da correção.
import assert from "node:assert/strict";
import { test } from "node:test";
import { analisaHtml, bloqueiaTudo } from "../lib/achavel.mjs";
import { familiasDeFonte } from "../lib/aparencia.mjs";
import { historico } from "../lib/segredos.mjs";
import { projeto, rapido } from "./ajuda.mjs";

/** Chave privada de mentira, montada em pedaços. */
const corpo = "MIIEow" + "IBAAKCAQEAu8Yq3nT5wLzR7kXc2VbN9mPfGhJdSaQeWrTyUiOpLkJhGfDsAzXc", ssh = "b3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtzc2gtZW";
const pem = (tipo, c) => ["-----BEGIN", tipo + "PRIVATE", "KEY-----"].join(" ") + "\n" + c + "\n" + ["-----END", tipo + "PRIVATE", "KEY-----"].join(" ") + "\n";
const com = (arquivos, fn) => { const p = projeto(arquivos); try { return fn(p); } finally { p.fim(); } };
const PKG = { "package.json": { dependencies: { "@supabase/supabase-js": "2" } } };
const rls = (sql) => com({ ...PKG, "supabase/migrations/1.sql": sql }, (p) => p.roda("--sem-historico").nivel("rls"));
const inj = (arq, linha) => com({ [arq]: linha }, (p) => p.roda("--sem-historico").itens.some((i) => i.id.startsWith("inj:")));

test("chave privada em várias linhas é vista no histórico", () => com({ "config/servidor.txt": pem("RSA ", corpo) }, (p) => {
  p.git("rm", "-q", "config/servidor.txt"); p.git("commit", "-q", "-m", "tira");
  assert.equal(p.roda().nivel("segredo-historico"), "trava");
}));

test("chave OpenSSH, que sempre traz uma fila de A, é vista no arquivo; chave de enfeite não", () => {
  com({ "id.txt": pem("OPENSSH ", ssh) }, (p) => assert.equal(p.roda("--sem-historico").nivel("segredo-arquivos"), "trava"));
  com({ "id.txt": pem("", "A".repeat(64)) }, (p) => assert.equal(p.roda("--sem-historico").nivel("segredo-arquivos"), "ok"));
});

test("no histórico, valor em sequência é enfeite; chave com um pedaço em sequência no fim continua travando", () => {
  const pre = ["sk", "live", ""].join("_"), escada = "aabbccddeeffgghhiijjkkll";
  for (const [valor, quer] of [[escada, "ok"], [`q7Zp2LxV9mKd${escada}`, "trava"], [`${escada}q7Zp2LxV9mKd`, "trava"]]) com({ "a.js": `const x = "${pre}${valor}";\n` }, (p) => {
    p.git("rm", "-q", "a.js"); p.git("commit", "-q", "-m", "tira"); assert.equal(p.roda().nivel("segredo-historico"), quer, valor);
  });
});

test("histórico tem limite de tempo e diz que parou", async () => {
  const p = projeto({ "a.txt": "oi" });
  try { assert.equal((await historico(p.raiz, 0)).demorou, true); assert.equal((await historico(p.raiz)).demorou, false); } finally { p.fim(); }
});

test("RLS segue a ordem: recriar ou desligar reabre a tabela", () => {
  const cria = "create table public.pedidos (id int);", liga = "alter table public.pedidos enable row level security;";
  assert.equal(rls("drop table if exists public.pedidos; " + cria), "trava");
  assert.equal(rls(cria + liga + "alter table public.pedidos disable row level security;"), "trava");
  assert.equal(rls(cria + liga + "drop table public.pedidos;" + cria), "trava");
  assert.equal(rls("drop table if exists pedidos;" + cria + liga), "ok");
  assert.equal(rls(cria + liga + "create table if not exists public.pedidos (id int);"), "ok");
  assert.equal(rls(liga + cria), "ok", "a ordem dos arquivos pode não ser a da execução");
  assert.equal(rls(cria + "drop table a, pedidos cascade;"), "ok");
  assert.equal(rls(cria + "alter table pedidos rename to compras; alter table compras enable row level security;"), "ok");
  assert.equal(rls(cria + liga + "alter table interno.x disable row level security;"), "ok");
});

test("comando de prova que falha não vai para o relatório", () => com({
  "t.test.js": "test('x', () => {});",
  "security-test.json": { provas: { webhook: { arquivo: "t.test.js", comando: "node -e process.exit(1) CHAVE_NO_COMANDO" } } },
}, (p) => {
  const r = p.roda("--sem-historico", "--provar");
  assert.equal(r.nivel("prova:webhook"), "trava");
  assert.ok(!r.texto.includes("CHAVE_NO_COMANDO") && !JSON.stringify(r.itens).includes("CHAVE_NO_COMANDO"));
}));

test("injeção que passava batida", () => {
  for (const [a, l] of [
    ["a.js", "db.query(`SELECT * FROM u WHERE org = $1 ORDER BY ${req.query.col}`, [org]);"],
    ["a.php", "$pdo->query(\"SELECT * FROM u WHERE id = \" . $_GET['id']);"],
    ["b.js", "res.sendFile(req.query.f);"],
    ["c.js", "execSync(req.body.cmd);"],
    ["a.py", "subprocess.run(f\"ls {request.args.get('p')}\", shell=True)"],
    ["d.js", "window.eval(x);"],
  ]) assert.equal(inj(a, l), true, l);
});

test("o que é seguro não acusa", () => {
  for (const [a, l] of [
    ["a.js", "db.query(`SELECT ${COLUNAS} FROM u WHERE id = $1`, [req.params.id]);"],
    ["a.py", "model.eval()"], ["b.py", "    def eval(self, x):"],
    ["b.js", "res.sendFile(req.params.nome, { root: PASTA });"],
    ["c.js", "window.open(new URLSearchParams(location.search).get('u'));"],
  ]) assert.equal(inj(a, l), false, l);
});

test("robots.txt: só conta como bloqueio geral o que vale para todos", () => {
  assert.equal(bloqueiaTudo("User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin"), false);
  assert.equal(bloqueiaTudo("User-agent: *\nDisallow: /"), true);
  assert.equal(bloqueiaTudo("User-agent: GPTBot\nUser-agent: *\nDisallow: / # tudo"), true);
  assert.equal(bloqueiaTudo("User-agent: *\nDisallow: /\nAllow: /blog"), false);
});

test("descrição com apóstrofo e meta em outra ordem são lidas", () => {
  assert.equal(analisaHtml('<meta name="description" content="Limpeza de caixa d\'água em São Paulo">').desc, true);
  assert.equal(analisaHtml('<meta content="Limpeza de caixa d\'água em São Paulo" name="description">').desc, true);
  assert.equal(analisaHtml('<meta name="description" content="curta">').desc, false);
});

test("rodapé na página 65 conta; conferir se veio o CPF não é mostrar o CPF", () => {
  const arqs = Object.fromEntries(Array.from({ length: 64 }, (_, i) => ["src/a" + String(i).padStart(2, "0") + ".tsx", "export const A = () => <form><input name='email' /></form>;"]));
  com({ ...arqs, "src/z.tsx": "export const R = () => <p>contato@loja.com.br <a href='/termos'>Termos</a></p>;", "srv.js": 'if (!cpf) return console.error("CPF obrigatório");' }, (p) => {
    const r = p.roda("--sem-historico");
    assert.equal(r.nivel("legal:termos"), "ok"); assert.equal(r.nivel("legal:id"), "ok"); assert.equal(r.nivel("lgpd:dado"), "ok");
  });
  com({ "a.html": "<html><form></form></html>", "srv.js": 'if (cpf) console.log("recebi", cpf);' }, (p) => assert.equal(p.roda("--sem-historico").nivel("lgpd:dado"), "avisa"));
});

test("arquivo feito para travar a leitura não trava", () => rapido(5000, "fontes e html", () => {
  familiasDeFonte("@font-face ".repeat(150_000) + "font-family:}");
  analisaHtml("<meta ".repeat(300_000)); analisaHtml("<link ".repeat(300_000)); analisaHtml("<html ".repeat(300_000));
}));

test("dado na URL precisa ser dado: aviso de tela não conta", () => {
  const n = (linha) => com({ "a.html": "<html><form></form></html>", "a.js": linha }, (p) => p.roda("--sem-historico").nivel("lgpd:dado"));
  assert.equal(n('redirect("/entrar?senha=nova");'), "ok");
  assert.equal(n("redirect(`/entrar?cpf=${cpf}`);"), "avisa");
  assert.equal(n('location.href = "/entrar?cpf=" + cpf;'), "avisa");
});

test("arquivo escolhido por quem roda o script não é invasão", () => {
  assert.equal(inj("ler.js", "const l = fs.readFileSync(process.argv[2], 'utf8');"), false);
});
