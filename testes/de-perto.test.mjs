import assert from "node:assert/strict";
import { test } from "node:test";
import { paginasDoSite } from "../lib/achavel.mjs";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { arquivoDeFora, botaoBaixo, comandoComApelido, corsQueAceita, dadoDeExemplo, ordemSolta, pessoaNoRegistro, prazoVencido, saidaCrua, textoComQuebra, zoomTravado } from "../lib/de-perto.mjs";
import { emailSemConfirmar, firebaseAberto, firebaseSoLogado } from "../lib/firebase.mjs";
import { injecoes } from "../lib/injecoes.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { defeitosTela } from "../lib/pagina.mjs";
import { politicaNaPagina } from "../lib/privacidade.mjs";
import { segredosEm } from "../lib/segredos.mjs";
import { julga } from "../lib/tela.mjs";
import { ambienteNaResposta, cookieAoAlcance, gente, ultima } from "../lib/ultima.mjs";
import { rapido } from "./ajuda.mjs";

opcoes.en = false;
const CASO = (fn, f, ruins, certos) => { const tem = (s) => { const r = fn(s, f); return Array.isArray(r) ? r.length > 0 : !!r; }; for (const s of ruins) assert.ok(tem(s), `passou: ${s}`); for (const s of certos) assert.ok(!tem(s), `à toa: ${s}`); };

test("PHP: o nome do arquivo vem do endereço e é aberto linhas depois", () => CASO(arquivoDeFora, "ver.php", [
  "<?php $c = $pasta . $_GET['nome'];\nif (!is_file($c)) exit;\nreadfile($c);", "<?php $p = 'paginas/' . $_GET['p'] . '.php';\ninclude $p;",
], ["<?php $c = $pasta . basename($_GET['nome']);\nreadfile($c);", "<?php $c = $_GET['nome'];\nif (!in_array($c, $lista)) exit;\nreadfile($c);", "<?php $id = $_GET['id'];\necho $id;", "<?php $c = $_GET['x'] ? 'a.pdf' : 'b.pdf';\nreadfile($c);"]));

test("PHP: a coluna da ordem chega como parâmetro", () => CASO(ordemSolta, "Lista.php", [
  '<?php function lista(string $ordem) { return $this->b->prepare("SELECT a FROM t ORDER BY $ordem"); }', '<?php $o = $_GET[\'o\'];\n$b->query("SELECT a FROM t ORDER BY {$o}");',
], ['<?php function lista(string $ordem) { if (!in_array($ordem, [\'a\'])) $ordem = \'a\'; return $b->prepare("SELECT a FROM t ORDER BY $ordem"); }', '<?php function lista(string $o) { $c = COLUNAS[$o]; return $b->prepare("SELECT a FROM t ORDER BY $c"); }', '<?php $o = \'nome\';\n$b->query("SELECT a FROM t ORDER BY $o");', '<?php $o = $_GET[\'o\'] === \'nome\' ? \'nome\' : \'id\';\n$b->query("SELECT a FROM t ORDER BY $o");', '<?php $o = COLUNAS[$_GET[\'o\']];\n$b->query("SELECT a FROM t ORDER BY $o");']));

test("PHP: texto da pessoa sai cru numa casa que sabe proteger", () => {
  const casa = "<?php function e($x) { return htmlspecialchars($x); } ?>";
  CASO(saidaCrua, "painel.php", [`${casa}<p><?= nl2br($c['mensagem']) ?></p>`, `${casa}<p><?= $c->nome ?></p>`], [`${casa}<p><?= nl2br(e($c['mensagem'])) ?></p>`, `${casa}<p><?= $c['total'] ?></p>`, `${casa}<p><?= $c->nome() ?></p>`, "<p><?= $c['nome'] ?></p>"]);
});

test("quebra de linha trocada por <br> leva o resto junto", () => {
  CASO(textoComQuebra, "A.jsx", ["<div dangerouslySetInnerHTML={{ __html: a.texto.replaceAll('\\n', '<br>') }} />", "<div dangerouslySetInnerHTML={{ __html: a.texto.replace(/\\n/g, '<br/>') }} />"], ["<div dangerouslySetInnerHTML={{ __html: escapeHtml(a.texto).replaceAll('\\n', '<br>') }} />", "<div>{a.texto}</div>", "<div dangerouslySetInnerHTML={{ __html: post.html }} />"]);
  CASO(textoComQuebra, "a.js", ["caixa.innerHTML = recado.texto.replace(/\\n/g, '<br>');"], ["caixa.textContent = recado.texto;"]);
});

test("comando com apelido, CORS que aceita todos e ambiente na resposta", () => {
  const exec = "const roda = promisify(exec)\n";
  CASO(comandoComApelido, "a.js", [`${exec}app.get('/x', async (req) => { await roda(\`x "\${req.query.t}"\`) })`], [`${exec}app.get('/x', async (req) => { await roda(\`x \${PASTA}\`) })`, "const roda = promisify(execFile)\napp.get('/x', async (req) => { await roda('x', [req.query.t]) })"]);
  CASO(corsQueAceita, "a.js", ["app.register(cors, { origin: (o, cb) => cb(null, o ?? false), credentials: true })", "app.use(cors({ origin: (o, cb) => cb(null, true), credentials: true }))", "app.use(cors({ origin: (o) => o, credentials: true }))"], ["app.use(cors({ origin: (o, cb) => cb(null, LISTA.includes(o)), credentials: true }))", "app.use(cors({ origin: (o, cb) => cb(null, true) }))", "app.use(cors({ origin: 'https://a.com.br', credentials: true }))"]);
  CASO(ambienteNaResposta, "src/a.js", ["app.get('/s', async () => {\n  return {\n    m: process.memoryUsage().rss,\n    ambiente: process.env,\n  }\n})"], ["app.get('/s', async () => {\n  return { v: process.env.VERSAO }\n})"]);
});

test("o que marcou data para sair e ficou", () => {
  const h = new Date(2027, 0, 5), tem = (s, f = "a.html") => prazoVencido(s, f, h);
  for (const s of ["<!-- faixa de Natal: tirar em 25/12 -->", "<!-- remover depois de 2026-12-26 -->", "// apagar em 01/01/2027"]) assert.ok(tem(s, s.startsWith("//") ? "a.js" : "a.html"), s);
  for (const s of ["<!-- tirar em 25/12/2027 -->", "<!-- tirar em 20/03 -->", "<p>Vale até 25/12</p>", "<!-- decidido em 25/12 -->", "<!-- aviso 7 dias antes de apagar (pedido de 25/12) -->", "<!-- remover 10/20 da margem -->"]) assert.equal(tem(s), null, s);
});

test("ficha no registro, cookie, zoom e botão baixo", () => {
  CASO(pessoaNoRegistro, "a.php", ["<?php foreach (['nome', 'cpf'] as $c) { $d[$c] = trim($_POST[$c]); }\n$log->info('novo', $d);", "<?php error_log(json_encode($_POST));"], ["<?php foreach (['nome', 'cpf'] as $c) { $d[$c] = trim($_POST[$c]); }\n$log->info(\"novo $id\");"]);
  CASO(cookieAoAlcance, "a.php", ["<?php session_set_cookie_params(['httponly' => false]);", "<?php ini_set('session.cookie_httponly', '0');"], ["<?php session_set_cookie_params(['httponly' => true]);"]);
  CASO(zoomTravado, "topo.php", ['<meta name="viewport" content="width=device-width, maximum-scale=1, user-scalable=no">'], ['<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, maximum-scale=5">']);
  CASO(zoomTravado, "app/layout.tsx", ["export const viewport = { width: 'device-width', maximumScale: 1 };"], ["export const viewport = { width: 'device-width', initialScale: 1 };"]);
  CASO(botaoBaixo, "a.css", [".filtros button{height:22px;padding:0 6px}"], [".filtros button{height:44px}", ".filtros button{height:22px;min-height:44px}", ".switch{height:20px}", ".barra{height:4px}"]);
});

test("cópia do banco sem o nome das colunas, senha antiga e recado entre parênteses", () => {
  assert.equal(gente("INSERT INTO `pessoas` VALUES\n(1,'Ana','111.222.333-00','(48) 95550-1010'),\n(2,'Beto','222.333.444-00','(48) 95550-2020');\n", "copia.sql").n, 2);
  assert.equal(gente("INSERT INTO `produtos` VALUES\n(1,'Bolo',10),\n(2,'Torta',20);\n", "copia.sql"), null);
  assert.ok(segredosEm("'senha' => 'Bq7!mTr2#xKp'", "config/config.php").includes("senhaescrita"));
  for (const [s, f] of [["'senha' => 'Bq7!mTr2#xKp'", "tests/ContaTest.php"], ["'password' => 'required|min:8'", "a.php"], ["'password' => 'Digite a senha'", "a.php"], ["'password' => 'password'", "a.php"]]) assert.ok(!segredosEm(s, f).includes("senhaescrita"), s);
  assert.ok(defeitosTela("<p>(trocar este texto pelo que a Ana vai mandar)</p>").rascunho);
  assert.equal(defeitosTela("<p>(trocar o produto em até 7 dias)</p>").rascunho, undefined);
});

test("página no mapa do site e com noindex", () => {
  const pag = (x) => `<html><head><title>A</title>${x}</head><body>a</body></html>`, mapa = "<urlset><url><loc>https://a.com.br/precos</loc></url></urlset>", roda = (t) => { const p = new ProjetoMemoria(t), r = new Relatorio(); ultima(p, {}, r, { paginas: paginasDoSite(p) }); return r.itens.find((i) => i.id === "mapa-e-noindex"); };
  assert.equal(roda({ "index.html": pag(""), "precos.html": pag('<meta name="robots" content="noindex">'), "sitemap.xml": mapa })?.nivel, "avisa");
  assert.equal(roda({ "index.html": pag(""), "precos.html": pag(""), "obrigado.html": pag('<meta name="robots" content="noindex">'), "sitemap.xml": mapa }), undefined);
});

test("cada página com o seu defeito aparece no aviso, e não só a primeira", () => {
  const tela = (pagina, largura, cobertos) => ({ pagina, largura, status: 200, sobra: 0, fora: [], nCortados: 0, cortados: [], nPequenos: 0, pequenos: [], encavalados: [], partidas: [], cobertos, apagados: [], miudos: [], tortas: [], pulo: { valor: 0, de: [] }, rastreadores: [] }), r = new Relatorio();
  julga([tela("/", 768, ["menu"]), tela("/", 1024, ["menu"]), tela("/reserva.html", 360, ["Confirmar reserva"])], {}, r);
  const d = r.itens.find((i) => i.id === "tela-coberto").detalhe; assert.match(d, /menu/); assert.match(d, /Confirmar reserva/);
});

test("o caminho todo chega ao relatório, e texto feito para travar não prende", async () => {
  const r = new Relatorio(); injecoes(new ProjetoMemoria({ "public/ver.php": "<?php $c = $p . $_GET['n'];\nreadfile($c);" }), {}, r); assert.equal(r.itens.find((i) => i.id.startsWith("inj:"))?.nivel, "trava");
  for (const p of ["$a = $_GET['x'] ", '"SELECT ORDER BY $a ', "<?= nl2br($c['nome'] ", "__html: a.b.replace(/\\n/g, '<br>'", "const a = promisify(exec);", "cors({ origin: (a, b", "->info('a', $d", "button{height:", "<meta name=\"viewport\" ", "INSERT INTO a VALUES (1,"]) {
    const s = `<?php htmlspecialchars($_POST);\n${p.repeat(Math.ceil(120_000 / p.length))}`;
    await rapido(3000, p, () => { for (const fn of [arquivoDeFora, ordemSolta, saidaCrua, pessoaNoRegistro, cookieAoAlcance, zoomTravado]) fn(s, "a.php"); for (const fn of [comandoComApelido, textoComQuebra, corsQueAceita]) fn(s, "a.js"); botaoBaixo(s, "a.css"); gente(s, "a.sql"); });
  }
});

test("Firebase: público de propósito não é porta aberta", () => {
  const regra = (x) => `rules_version = '2';\nservice cloud.firestore {\n  match /databases/{db}/documents {\n    function logado() { return request.auth != null; }\n    ${x}\n  }\n}`, tem = (fn, x) => fn(regra(x));
  for (const x of ["match /{d=**} { allow read: if true; }", "match /produtos/{id} { allow read, write: if true; }", "match /pedidos/{id} { allow read: if true; }", "match /clientes/{id} { allow read; }"]) assert.ok(tem(firebaseAberto, x), x);
  for (const x of ["match /produtos/{id} { allow read: if true; allow write: if request.auth.uid == 'a'; }", "match /aulas/{id} { allow read; }", "match /clientes/{id} { allow read: if request.auth.uid == id; }"]) assert.ok(!tem(firebaseAberto, x), x);
  for (const x of ["match /mensagens/{id} { allow read, write: if logado(); }", "match /pedidos/{id} { allow list: if request.auth != null; }", "match /salas/{s} { match /mensagens/{m} { allow read: if logado(); } }"]) assert.ok(tem(firebaseSoLogado, x), x);
  for (const x of ["match /produtos/{id} { allow read: if logado(); }", "match /pedidos/{id} { allow read: if logado() && resource.data.dono == request.auth.uid; }", "match /pedidos/{id} { allow create: if logado(); }"]) assert.ok(!tem(firebaseSoLogado, x), x);
  assert.ok(tem(emailSemConfirmar, "match /x/{id} { allow read: if request.auth.token.email == 'a@b.co'; }")); assert.ok(!tem(emailSemConfirmar, "match /x/{id} { allow create: if request.resource.data.email == request.auth.token.email; }"));
});

test("a política numa janela da própria página conta; o título sozinho, não", () => {
  const texto = "<p>Usamos o seu nome e o seu telefone para confirmar o horário e nada mais.</p>".repeat(10);
  assert.ok(politicaNaPagina(`<div role="dialog"><h3 id="t">Política de Privacidade</h3>${texto}</div>`)); assert.ok(!politicaNaPagina("<h3>Política de Privacidade</h3><p>Em breve.</p></body>")); assert.ok(!politicaNaPagina(`<p>Leia a política de privacidade</p>${texto}`));
});

test("dado de exemplo que ficou no lugar do verdadeiro", () => {
  CASO(dadoDeExemplo, "js/dados.js", ['equipe: [{ nome: "Atendente 1" }, { nome: "Atendente 2" }]'], ['equipe: [{ nome: "Ana" }, { nome: "Beto" }]', 'planos: [{ nome: "Plano 1 mês" }, { nome: "Plano 2 meses" }]', 'nome: "Quarto 1"']);
  CASO(dadoDeExemplo, "conteudo.md", ["Endereço: PREENCHER\nHorário: PREENCHER\nTelefone: PREENCHER"], ["Clique em preencher para continuar", "VAGO = /(?:PREENCHER|PREENCHA|A PREENCHER|FILL_ME)/"]);
  CASO(dadoDeExemplo, "seeds/equipe.js", [], ['[{ nome: "Atendente 1" }, { nome: "Atendente 2" }]']);
});
