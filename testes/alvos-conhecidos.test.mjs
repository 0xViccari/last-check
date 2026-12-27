// O que o NodeGoat, o Juice Shop e o nodejs-goof ensinaram: falhas clássicas que a ferramenta deixava passar.
// Cada uma aqui está escrita de outro jeito, com o par certo do lado, que não pode ser acusado.
import assert from "node:assert/strict";
import { test } from "node:test";
import { anotacoes } from "../lib/anotacoes.mjs";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { codigo } from "../lib/codigo.mjs";
import { injecoes } from "../lib/injecoes.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { segredos } from "../lib/segredos.mjs";

opcoes.en = false;
function acha(texto, arq = "server/rota.js") {
  const rel = new Relatorio(), p = new ProjetoMemoria({ [arq]: Array.isArray(texto) ? texto.join("\n") : texto });
  injecoes(p, {}, rel); codigo(p, {}, rel);
  return rel.itens.filter((i) => i.nivel !== "ok");
}
const ids = (...a) => acha(...a).map((i) => `${i.nivel}:${i.id}`);
/** ruins: [linhas, o que tem de aparecer]; bons: linhas que não podem acusar nada. */
function par(nome, ruins, bons) {
  test(nome, () => {
    for (const [codigoRuim, quer, arq] of ruins) assert.ok(ids(codigoRuim, arq).includes(quer), `${quer} em ${codigoRuim} → ${ids(codigoRuim, arq)}`);
    for (const b of bons) { const [c, arq] = Array.isArray(b) && Array.isArray(b[0]) ? b : [b]; assert.deepEqual(ids(c, arq), [], String(c)); }
  });
}

par("consulta: trava quando o pedido está escrito dentro do texto", [
  [["await banco.query(`select * from clientes where email = '${req.body.email || \"\"}'`);"], "trava:inj:server/rota.js:1"],
  [["db.execute('select * from pedidos where id = ' + req.params.id);"], "trava:inj:server/rota.js:1"],
  [["let termo = req.query.t === 'x' ? '' : req.query.t ?? '';", "termo = termo.slice(0, 200);"].concat("await banco.query(`select * from itens where nome like '%${termo}%'`);"), "avisa:inj:server/rota.js:3"],
], [
  "await db.execute(sql`select * from pedidos where id = ${req.params.id}`);",
  "await prisma.$queryRaw(Prisma.sql`select 1 from t where id = ${req.query.id}`);",
  "await db.query('select * from t where id = $1', [req.params.id]);",
  "await db.query(`select * from t limit ${Number(req.query.n)}`).catch(nada);".replace("db.query", "lista.map"),
]);

test("comentário no fim da linha não vale como conferência", () => {
  assert.ok(ids("const nome = req.query.nome;\nawait banco.query(`select * from x where nome = '${nome}'`); // ver schema e validar").includes("avisa:inj:server/rota.js:2"));
});

par("Mongo: $where montado com texto", [
  [["pedidos.find({ $where: `this.dono == ${id} && this.total > '${minimo}'` });"], "avisa:inj:server/rota.js:1"],
  [["pedidos.find({ $where: 'this.dono == ' + req.query.dono });"], "trava:inj:server/rota.js:1"],
], [
  "pedidos.find({ $where: 'this.total > this.pago' });",
  "pedidos.find({ $where: `this.total > ${Number(minimo)}` });",
  "pedidos.find({ dono: id, total: { $gt: minimo } });",
]);

par("comando: o dado passa por duas variáveis antes de chegar", [
  [["const texto = req.body.conteudo;", "const foto = texto.match(/\\((http.*)\\)/)[1];", "log(foto);", "exec('identify ' + foto, pronto);"], "avisa:inj:server/rota.js:4"],
], [
  ["const ramo = req.body.ramo;", "if (!/^[\\w-]+$/.test(ramo)) throw new Error('ramo');", "exec(`git fetch origin ${ramo}`);"],
  ["const qual = req.query.q;", "const programa = PROGRAMAS[qual];", "exec(`${programa} --versao`);"],
  ["const { id } = req.params;", "exec(`git -C ${PASTA} status`);"],
]);

par("endereço: outras bibliotecas e nomes espalhados em várias linhas", [
  [["const alvo = req.query.site + req.query.sigla;", "return needle.get(alvo, (e, r) => fim(r));"], "avisa:inj:server/rota.js:2"],
  [["const {", "  imagem", "} = req.body;", "const r = await fetch(imagem);"], "avisa:inj:server/rota.js:4"],
], [
  ["const {", "  ativo", "} = req.body;", "const r = await fetch('https://api.servico.com/lista');"],
]);

par("desvio: o visitante escolhe o destino", [
  [["return res.redirect(req.query.volta);"], "avisa:inj:server/rota.js:1"],
  [["const proximo = searchParams.get('next') ?? '/';", "return NextResponse.redirect(new URL(proximo, request.url));"], "avisa:inj:app/entrar/route.ts:2", "app/entrar/route.ts"],
  [["app.get('/ir', ({ query }: Request, res: Response) => {", "  const destino: string = query.para as string;", "  res.redirect(302, destino);"], "avisa:inj:server/ir.ts:3", "server/ir.ts"],
], [
  "return res.redirect('/painel');",
  "return res.redirect(`/pedido/${req.params.id}`);",
  "return res.redirect(req.headers.referer);",
  ["const volta = req.query.volta;", "if (!volta.startsWith('/') || volta.startsWith('//')) return res.redirect('/');", "return res.redirect(volta);"],
  ["const link = await banco.link(req.params.codigo);", "res.redirect(link.destino);"],
]);

par("senha conferida dentro da consulta", [
  [["const { email, senha } = req.body;", "const pessoa = await Pessoa.findOne({ email, senha });"], "trava:senha-na-consulta"],
  [["Pessoa.find({ email: req.body.email, password: req.body.password }, pronto);"], "trava:senha-na-consulta"],
  [["cursor.execute(\"SELECT * FROM users WHERE email = %s AND password = %s\", (email, password))"], "trava:senha-na-consulta", "app/login.py"],
  [["$r = $pdo->prepare('SELECT id FROM usuarios WHERE email = ? AND senha = ?');"], "trava:senha-na-consulta", "login.php"],
], [
  ["const pessoa = await Pessoa.findOne({ email });", "if (!pessoa || !(await bcrypt.compare(senha, pessoa.senha))) return nao();"],
  "const pessoa = await prisma.user.findUnique({ where: { email }, select: { id: true, password: true } });",
  "await db.query('UPDATE users SET password = $1 WHERE id = $2', [cifrada, id]);",
  "await db.query('SELECT id FROM users WHERE email = $1 AND password = crypt($2, password)', [email, digitada]);",
  "await Pessoa.create({ email, password: cifrada });",
]);

par("segredo do login escrito no código", [
  [["import session from 'express-session';", "app.use(session({ secret: 'gato no teclado', resave: false }));"], "trava:segredo-fixo"],
  [["DEBUG = False", "SECRET_KEY = 'uma-chave-qualquer-123'"], "trava:segredo-fixo", "loja/settings.py"],
], [
  ["import session from 'express-session';", "app.use(session({ secret: process.env.SESSION_SECRET, resave: false }));"],
  [["SECRET_KEY = os.environ['SECRET_KEY']"], "loja/settings.py"],
  [["SECRET_KEY = 'so-na-minha-maquina'"], "loja/settings_dev.py"],
]);

test("recusa sem ponto e vírgula, com o return na linha de baixo, está certa", () => {
  const f = (volta) => `app.use((req, res, next) => {\n  if (!req.user) {\n    res.status(401).end()\n${volta}  }\n  next()\n})\n`;
  assert.deepEqual(ids(f("    return\n")), []);
  assert.deepEqual(ids(f("")), ["trava:porta-aberta"]);
});

test("arquivo salvo no Windows (CRLF) é lido igual", () => {
  assert.ok(ids("const u = req.query.site;\r\nconst r = await fetch(u);\r\n").includes("avisa:inj:server/rota.js:2"));
  assert.ok(ids("const t = req.body.t;\r\nconst f = t.trim();\r\nexec('identify ' + f);\r\n").includes("avisa:inj:server/rota.js:3"));
});

test("chave privada colada no código: numa linha só, com \\r\\n ou quebrada em partes", () => {
  const abre = ["-----BEGIN", "PRIVATE KEY-----"].join(" "), miolo = "MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSj" + "AgEAAoIBAQC7xK2";
  for (const s of [`const k = "${abre}\\n${miolo}";`, `const k = '${abre}\\r\\n${miolo}';`, `const k = "${abre}\\n" +\n  "${miolo}";`]) {
    const rel = new Relatorio(); segredos(new ProjetoMemoria({ "server/firebase.ts": s }), {}, rel, { semHistorico: true });
    assert.equal(rel.itens.find((i) => i.id === "segredo-arquivos")?.nivel, "trava", s.slice(0, 60));
  }
});

test("anotação no PR: arquivo e linha certos, e nome de arquivo não vira comando", () => {
  const item = (nivel, detalhe) => ({ nivel, detalhe, item: "Título: com, sinais", risco: "100% ruim", conserto: "troque\nisto" });
  const l = anotacoes([item("trava", "a.js:7"), item("avisa", "b.js, c/d.ts"), item("ok", "a.js:1"), item("avisa", "npm audit")], ["a.js", "b.js", "c/d.ts"], "./loja/");
  assert.equal(l.length, 3);
  assert.equal(l[0], "::error file=loja/a.js,line=7,title=Título%3A com%2C sinais::100%25 ruim%0AConserto: troque%0Aisto");
  assert.match(l[1], /^::warning file=loja\/b\.js,line=1,/);
  const mau = "x::set-env name=A,b\n.js";
  assert.doesNotMatch(anotacoes([item("trava", mau)], [mau]).join("|"), /\n|::set-env|A,b/);
  assert.equal(anotacoes(Array.from({ length: 40 }, () => item("trava", "a.js:1")), ["a.js"]).length, 10);
});
