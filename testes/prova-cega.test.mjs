// Prova às cegas: outra IA escreveu 20 falhas comuns e 20 arquivos certos sem saber o que a ferramenta procura.
// A 1.13.0 achou 4 das 20. Aqui cada classe que passou está escrita de outro jeito, com o par certo do lado.
import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { codigo } from "../lib/codigo.mjs";
import { FALHA } from "../lib/falhas.mjs";
import { injecoes } from "../lib/injecoes.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { risco } from "../lib/riscos.mjs";

opcoes.en = false;
const L = (...x) => x.join("\n");
function ids(arquivos) {
  const rel = new Relatorio(), p = new ProjetoMemoria(arquivos);
  injecoes(p, {}, rel); codigo(p, {}, rel);
  return rel.itens.filter((i) => i.nivel !== "ok").map((i) => `${i.nivel}:${i.id.startsWith("inj:") ? `inj:${/HTML/.test(i.item) ? "html" : /banco/.test(i.item) ? "sql" : "?"}` : i.id}`);
}
function par(nome, arq, ruim, quer, ...bons) {
  test(nome, () => {
    assert.ok(ids({ [arq]: ruim }).includes(quer), `${quer} → ${ids({ [arq]: ruim })}`);
    for (const b of bons) assert.deepEqual(ids({ [arq]: b }), [], b);
  });
}

const guarda = (chamada) => L('import jose from "jose";', "export function guarda(req, res, next) {", "  const cru = req.headers.authorization?.split(' ')[1];", `  const quem = ${chamada};`, "  if (!quem) return res.sendStatus(401);", "  req.conta = quem; next();", "}");
par("crachá aberto com decode, sem verify", "server/guarda.js", guarda("jose.decodeJwt(cru)").replace("jose.decodeJwt", "decodeJwt"), "trava:jwt", guarda("jose.verificar(cru, CHAVE)"),
  L("export const venceEm = (t) => jwtDecode(t).exp;"));

const rota = (linhas) => L("export async function GET(req) {", ...linhas, "}");
par("número da pessoa solto no cookie", "app/api/notas/route.ts",
  rota(["  const uid = req.cookies.get('user_id')?.value;", "  if (!uid) return new Response(null, { status: 401 });", "  return Response.json(await prisma.nota.findMany({ where: { autor: uid } }));"]), "trava:cookie-solto",
  rota(["  const sid = req.cookies.get('sid')?.value;", "  const s = await prisma.sessao.findUnique({ where: { codigo: sid } });", "  return Response.json(await prisma.nota.findMany({ where: { autor: s.dono } }));"]),
  rota(["  const uid = unsign(req.cookies.get('user_id')?.value, CHAVE);", "  return Response.json(await prisma.nota.findMany({ where: { autor: uid } }));"]),
  rota(["  const tema = req.cookies.get('tema')?.value;", "  return Response.json(await prisma.capa.findMany({ where: { tema } }));"]));

par("senha com cifra rápida, no Node", "src/conta.js", "const guardada = crypto.createHash('sha1').update(dados.password).digest('hex');", "trava:senha-rapida",
  "const nome = crypto.createHash('sha1').update(arquivo).digest('hex');", "const pre = await bcrypt.hash(crypto.createHash('sha256').update(password).digest('base64'), 12);", "const faixa = crypto.createHash('sha1').update(password).digest('hex'); await fetch('https://api.pwnedpasswords.com/range/' + faixa.slice(0, 5));");
par("senha com cifra rápida, no PHP", "conta.php", "<?php $h = md5($_POST['senha']);", "trava:senha-rapida", "<?php $h = password_hash($_POST['senha'], PASSWORD_DEFAULT);", "<?php $foto = md5($email);");

const esqueci = (volta) => L("app.post('/esqueci', async (req, res) => {", "  const codigo = crypto.randomInt(100000, 999999);", "  await guarda(req.body.email, codigo);", "  await manda(req.body.email, codigo);", `  res.json(${volta});`, "});");
par("código de trocar a senha na resposta", "server/esqueci.js", esqueci("{ ok: true, codigo }"), "trava:codigo-na-resposta", esqueci("{ ok: true }"));

const compra = (preco) => L("export async function POST(req) {", "  const { itemId, total } = await req.json();", ...preco, "}");
par("pedido gravado com o preço do navegador", "app/api/comprar/route.ts", compra(["  await prisma.order.create({ data: { itemId, total: Number(total) } });"]), "avisa:preco-de-fora",
  compra(["  const item = await prisma.item.findUnique({ where: { id: itemId } });", "  if (item.preco !== total) return Response.json({}, { status: 409 });", "  await prisma.order.create({ data: { itemId, total } });"]),
  compra(["  const item = await prisma.item.findUnique({ where: { id: itemId } });", "  await prisma.order.create({ data: { itemId, total: item.preco } });"]));

const pago = (meio) => L("export async function POST(req) {", "  const aviso = await req.json();", ...meio, "  await db.order.update({ where: { id: aviso.orderId }, data: { status: 'paid' } });", "  return new Response('ok');", "}");
par("pedido vira pago sem prova", "app/api/payment/done/route.ts", pago([]), "avisa:pago-sem-prova", pago(["  const p = await fetch(`https://api.banco.com/v1/${encodeURIComponent(aviso.id)}`).then((r) => r.json());", "  if (p.situacao !== 'quitado') return new Response(null, { status: 409 });"]),
  pago(["  if (!assinaturaConfere(req.headers.get('x-signature'), aviso)) return new Response(null, { status: 401 });"]));

par("chave da IA escrita na tela", "src/Bot.jsx", "const ia = new Anthropic({ apiKey: 'CHAVE_DE_TESTE', dangerouslyAllowBrowser: true });", "trava:ia-navegador",
  "const ia = new OpenAI({ apiKey: 'nao-precisa', baseURL: 'http://localhost:11434/v1', dangerouslyAllowBrowser: true });");

par("consulta em várias linhas, no Node", "server/loja.js", L("app.get('/achar', async (req, res) => {", "  const { cidade } = req.query;", "  const texto = `", "    SELECT nome, fone", "    FROM lojas", "    WHERE cidade = '${cidade}'", "  `;", "  res.json(await pool.query(texto));", "});"), "trava:inj:sql",
  L("app.get('/achar', async (req, res) => {", "  const { cidade } = req.query;", "  res.json(await pool.query('SELECT nome FROM lojas WHERE cidade = $1', [cidade]));", "});"),
  L("app.get('/achar', async (req, res) => {", "  const { ordem } = req.query;", "  if (!['nome', 'fone'].includes(ordem)) return res.sendStatus(400);", "  const texto = `SELECT nome FROM lojas ORDER BY ${ordem}`;", "  res.json(await pool.query(texto));", "});"),
  L("app.get('/achar', async (req, res) => {", "  const { cidade } = req.query;", "  res.json(await db.execute(sql`SELECT nome FROM lojas WHERE cidade = ${cidade}`));", "});"));
par("consulta montada com f-string, no Python", "loja/views.py", L("def achar(request):", "    cidade = request.GET['cidade']", "    texto = f\"SELECT nome FROM lojas WHERE cidade = '{cidade}'\"", "    cursor.execute(texto)"), "trava:inj:sql",
  L("def achar(request):", "    cidade = request.GET['cidade']", "    cursor.execute('SELECT nome FROM lojas WHERE cidade = %s', [cidade])"), L("def achar(request):", "    pagina = int(request.GET['pagina'])", "    cursor.execute(f\"SELECT nome FROM lojas LIMIT 20 OFFSET {pagina}\")"));
par("consulta montada, no PHP", "achar.php", L("<?php", "$cidade = $_GET['cidade'];", "$r = $pdo->query(\"SELECT nome FROM lojas WHERE cidade = '$cidade'\");"), "trava:inj:sql", L("<?php", "$cidade = $_GET['cidade'];", "$r = $pdo->prepare(\"SELECT nome FROM lojas WHERE cidade = ?\");", "$r->execute([$cidade]);"));

par("texto do visitante no meio da página, no Express", "server/oi.js", L("app.get('/oi', (req, res) => {", "  const nome = req.query.nome;", "  res.send(`<h1>Oi, ${nome}</h1>`);", "});"), "avisa:inj:html",
  L("app.get('/oi', (req, res) => {", "  const nome = escapeHtml(req.query.nome);", "  res.send(`<h1>Oi, ${nome}</h1>`);", "});"), L("app.get('/oi', (req, res) => {", "  const nome = req.query.nome;", "  res.json({ oi: `<b>${nome}</b>` });", "});"));
par("texto do visitante no meio da página, no Flask", "app.py", L("@app.route('/oi')", "def oi():", "    nome = request.args.get('nome')", "    return f\"<h1>Oi, {nome}</h1>\""), "avisa:inj:html", L("@app.route('/oi')", "def oi():", "    nome = escape(request.args.get('nome'))", "    return f\"<h1>Oi, {nome}</h1>\""));
par("avaliação de cliente mostrada como HTML", "src/Avaliacoes.vue", "<template><p v-html=\"avaliacao.texto\"></p></template>", "avisa:inj:html", "<template><p>{{ avaliacao.texto }}</p></template>", "<template><p v-html=\"limpo\"></p></template><script setup>const limpo = DOMPurify.sanitize(props.avaliacao.texto)</script>");
test("texto do blog do próprio dono não é acusado", () => assert.deepEqual(ids({ "src/Post.jsx": "export const Post = ({ post }) => <article dangerouslySetInnerHTML={{ __html: post.html }} />;" }), []));

par("arquivo com o nome que o visitante deu, no Flask", "envio.py", L("@app.route('/envio', methods=['POST'])", "def envio():", "    foto = request.files['foto']", "    foto.save(os.path.join(PASTA, foto.filename))"), "avisa:arquivo-nome", L("@app.route('/envio', methods=['POST'])", "def envio():", "    foto = request.files['foto']", "    foto.save(os.path.join(PASTA, secure_filename(foto.filename)))"));

const lista = (meio) => L("export async function GET() {", "  const { userId } = await auth();", "  if (!userId) return new Response(null, { status: 401 });", ...meio, "  return Response.json(await db.compra.findMany());", "}");
par("rota da equipe sem conferir o cargo", "src/app/api/admin/compras/route.ts", lista([]), "avisa:equipe-sem-cargo", lista(["  if (!(await ehDaEquipe(userId))) return new Response(null, { status: 403 });"]));
test("cargo conferido na porta de entrada do projeto vale para todas as rotas", () =>
  assert.deepEqual(ids({ "src/app/api/admin/compras/route.ts": lista([]), "src/middleware.ts": "export default clerkMiddleware(async (auth, req) => { if ((await auth()).sessionClaims?.role !== 'admin') return new Response(null, { status: 403 }); });" }), []));

const fatura = (sql, args) => L("router.get('/faturas/:id', exigeLogin, async (req, res) => {", `  const r = await pool.query('${sql}', ${args});`, "  res.json(r.rows[0]);", "});");
par("fatura aberta pelo número, sem ver de quem é", "server/routes/faturas.js", fatura("SELECT valor, cpf FROM faturas WHERE id = $1", "[req.params.id]"), "avisa:sem-dono", fatura("SELECT valor, cpf FROM faturas WHERE id = $1 AND usuario_id = $2", "[req.params.id, req.user.id]"),
  fatura("SELECT titulo FROM produtos WHERE id = $1", "[req.params.id]"));

par("Laravel grava tudo o que veio", "app/Http/Controllers/ContaController.php", "<?php class C { function f(Request $request) { $user = $request->user(); $user->forceFill($request->all())->save(); } }", "avisa:campo-livre", "<?php class C { function f(Request $request) { $user = $request->user(); $user->update($request->only('nome', 'bio')); } }");
par("Python grava tudo o que veio", "conta.py", L("dados = request.get_json()", "for campo, valor in dados.items():", "    setattr(pessoa, campo, valor)"), "avisa:campo-livre", L("dados = request.get_json()", "for campo in ('nome', 'bio'):", "    setattr(pessoa, campo, dados[campo])"));

test("abrir o crachá para ver de quem é e conferir depois não é erro", () => {
  assert.deepEqual(ids({ "auth.py": L("def de_quem(t):", '    return jwt.decode(t, options={"verify_signature": False})["iss"]', "def entra(t):", '    return jwt.decode(t, CHAVE, algorithms=["RS256"])') }), []);
});
// Segunda prova às cegas: a 1.14.0 achou 7 de 20 antes destas. O que passou estava quase todo em Python e PHP.
const api = (porta, miolo, caminho = "/pedidos/{pedido_id}") => L("from fastapi import APIRouter, Depends", `@rotas.get("${caminho}")`, `async def abre(pedido_id: int, ${porta}`, "    sessao=Depends(get_db)):", ...miolo);
par("rota Python: pedido aberto sem ver de quem é", "app/pedidos.py", api("eu=Depends(get_current_user),", ["    return sessao.get(Pedido, pedido_id)"]), "avisa:sem-dono",
  api("eu=Depends(get_current_user),", ["    p = sessao.get(Pedido, pedido_id)", "    if p.cliente_id != eu.id:", "        raise HTTPException(404)", "    return p"]), api("chefe=Depends(exige_admin),", ["    return sessao.get(Pedido, pedido_id)"]), api("", ["    return sessao.get(Produto, pedido_id)"]));
par("rota Python da equipe só com login", "app/painel.py", api("eu=Depends(get_current_user),", ["    return sessao.query(Pessoa).all()"], "/admin/pessoas"), "avisa:equipe-sem-cargo",
  api("eu=Depends(get_current_admin),", ["    return sessao.query(Pessoa).all()"], "/admin/pessoas"), api("eu=Depends(get_current_user),", ["    exige_cargo(eu, 'gerente')", "    return sessao.query(Pessoa).all()"], "/admin/pessoas"));
const escreve = (porta) => L("class Pedido(BaseModel):", "    texto: str", '@app.post("/escreve")', `def escreve(p: Pedido${porta}):`, '    return ia.messages.create(model="claude", max_tokens=500, messages=[{"role": "user", "content": p.texto}])');
par("rota Python que paga a IA para qualquer um", "app/escreve.py", escreve(""), "avisa:ia-aberta", escreve(", eu=Depends(get_current_user)"), L("@limiter.limit('5/minute')", escreve("")));
const cobra = (valor, antes = []) => L("class Compra(BaseModel):", "    plano: str", "    preco: float", '@app.post("/pagar")', "def pagar(c: Compra, eu=Depends(get_current_user)):", ...antes, `    return stripe.PaymentIntent.create(amount=${valor}, customer=eu.stripe)`);
par("rota Python que cobra o preço do navegador", "app/pagar.py", cobra("int(c.preco * 100)"), "avisa:preco-de-fora", cobra("PLANOS[c.plano]"), cobra("int(c.preco * 100)", ["    if c.preco != PLANOS[c.plano]:", "        raise HTTPException(409)"]));
const troca = (meio) => L("def redefinir(request):", "    d = json.loads(request.body)", "    p = Pessoa.objects.get(email=d['email'])", ...meio, "    p.set_password(d['nova'])", "    p.save()");
par("troca de senha só com o e-mail", "contas/senha.py", troca([]), "avisa:troca-de-senha", troca(["    if not p.check_password(d['atual']):", "        return HttpResponse(status=403)"]), troca(["    if not confere_codigo(p, d['codigo']):", "        return HttpResponse(status=403)"]));
par("consulta com o parâmetro da rota, no FastAPI", "app/busca.py", L('@app.get("/busca")', "def busca(nome: str, db=Depends(get_db)):", "    return db.execute(text(f\"SELECT * FROM lojas WHERE nome = '{nome}'\")).all()"), "trava:inj:sql", L('@app.get("/busca")', "def busca(pagina: int, db=Depends(get_db)):", '    return db.execute(text(f"SELECT * FROM lojas LIMIT 9 OFFSET {pagina}")).all()'));
par("consulta em pedaços somados, no PHP e no Node", "busca.php", L("<?php", "$n = $_POST['n'];", "$q = \"SELECT id FROM lojas WHERE nome = '\" . $n . \"'\";", "$r = mysqli_query($c, $q);"), "trava:inj:sql", L("<?php", "$n = (int) $_POST['n'];", "$q = \"SELECT id FROM lojas WHERE id = \" . intval($n);", "$r = mysqli_query($c, $q);"));
par("entrar pelo número do cabeçalho", "app/Http/Middleware/Quem.php", "<?php class Quem { function handle($request, $next) { $id = $request->header('X-Cliente'); Auth::loginUsingId($id); return $next($request); } }", "trava:cookie-solto", "<?php class Quem { function handle($request, $next) { $id = $request->input('id'); if (! $request->hasValidSignature()) abort(403); Auth::loginUsingId($id); return $next($request); } }");
const cria = (senha) => L("router.post('/conta', async (req, res) => {", "  const { email, password } = req.body;", `  const p = await prisma.pessoa.create({ data: { email, ${senha} } });`, "  res.json({ id: p.id });", "});");
par("senha gravada como foi digitada", "server/routes/conta.js", cria("password"), "avisa:senha-crua", cria("password: await bcrypt.hash(password, 12)"));
test("senha cifrada pelo modelo do projeto não é acusada", () => assert.deepEqual(ids({ "server/routes/conta.js": cria("password"), "server/models/pessoa.js": "esquema.pre('save', async function () { this.password = await bcrypt.hash(this.password, 12); });" }), []));
const ver = (dono) => L("export async function GET(req) {", "  const { userId: eu } = await auth();", "  const clienteId = new URL(req.url).searchParams.get('clienteId');", ...dono, "  return Response.json(await prisma.fatura.findMany({ where: { clienteId: clienteId } }));", "}");
par("o endereço diz de quem são os dados", "app/api/faturas/route.ts", ver([]), "avisa:dono-de-fora", ver(["  if (clienteId !== eu) return new Response(null, { status: 403 });"]));
const soma = (confere) => L("router.post('/fechar', entrar, async (req, res) => {", "  const { itens } = req.body;", "  let total = 0;", "  for (const i of itens) {", ...confere, "    total += (await produto(i.id)).preco * i.qtd;", "  }", "  await db.pedido.create({ data: { dono: req.user.id, total } });", "});");
par("quantidade negativa no carrinho", "server/routes/fechar.js", soma([]), "avisa:quantidade-negativa", soma(["    if (!Number.isInteger(i.qtd) || i.qtd < 1) return res.sendStatus(400);"]));
par("aviso da Stripe sem conferência, com tabela de assinaturas", "server/webhooks/stripe.js", "app.post('/webhook', async (req, res) => { const e = req.body; if (e.type === 'invoice.paid') await db.query('UPDATE assinaturas SET ativa = true WHERE cliente = $1', [e.data.object.customer]); res.end(); });", "avisa:aviso-pagamento",
  "app.post('/webhook', async (req, res) => { if (!confereAssinatura(req)) return res.sendStatus(401); const e = req.body; if (e.type === 'invoice.paid') await db.query('UPDATE assinaturas SET ativa = true WHERE cliente = $1', [e.data.object.customer]); res.end(); });");
test("palavra que só parece comentário não é comentário de visitante", () => assert.deepEqual(ids({ "src/Painel.vue": '<template><i v-html="painel.preview" /></template>' }), []));

// Terceira prova às cegas: 9 de 20 antes destas.
const mostra = (meio) => L("<?php class FaturaController { public function abrir(Request $request, $id) {", "  if (!Auth::check()) { return redirect('/entrar'); }", "  $f = Fatura::find($id);", ...meio, "  return view('fatura', ['f' => $f]);", "} }");
par("Laravel: fatura aberta sem ver de quem é", "app/Http/Controllers/FaturaController.php", mostra([]), "avisa:sem-dono", mostra(["  if ($f->cliente_id !== Auth::id()) { abort(403); }"]), mostra(["  $this->authorize('view', $f);"]));
const vende = (preco) => L("<?php class Loja { public function fecha(Request $request) {", "  $item = Item::find($request->input('item'));", ...preco, "  Order::create(['item' => $item->id, 'total' => $total]);", "} }");
par("Laravel: total do pedido com o valor do navegador", "app/Http/Controllers/Loja.php", vende(["  $total = $request->input('total');"]), "avisa:preco-de-fora", vende(["  $total = $item->preco;"]), vende(["  $total = $request->input('total');", "  if ($total != $item->preco) abort(409);"]));
par("comentário sem escape no molde do Laravel", "resources/views/post.blade.php", "<p>{!! $comment->body !!}</p>", "avisa:inj:html", "<p>{{ $comment->body }}</p>", "<p>{!! $post->html !!}</p>", "<p>{!! $commentHtml !!}</p>");
par("comentário sem escape no molde do Django", "templates/post.html", "<p>{{ comentario.texto|safe }}</p>", "avisa:inj:html", "<p>{{ comentario.texto }}</p>");
const recebe = (nome) => L("export async function POST(req) {", "  const dados = await req.formData();", "  const foto = dados.get('foto');", `  await writeFile(path.join(PASTA, ${nome}), Buffer.from(await foto.arrayBuffer()));`, "  return new Response('ok');", "}");
par("arquivo com o nome do visitante, no Next", "app/api/foto/route.ts", recebe("foto.name"), "avisa:arquivo-nome", recebe("`${crypto.randomUUID()}.webp`"));
const apaga = (porta) => L("const app = express();", `app.delete('/admin/clientes/:id', ${porta}, async (req, res) => {`, "  await db.query('DELETE FROM clientes WHERE id = $1', [req.params.id]);", "  res.end();", "});");
par("Express: rota da equipe só com login", "server/painel.js", apaga("requireAuth"), "avisa:equipe-sem-cargo", apaga("requireAdmin"), L(apaga("requireAuth"), "app.use('/admin', soParaRole('admin'));"));
par("Django: lista completa de clientes para quem entrou", "painel/views.py", L("@login_required", "def baixar(request):", "    return JsonResponse(list(Customer.objects.values('name', 'email', 'phone')), safe=False)"), "avisa:equipe-sem-cargo", L("@staff_member_required", "def baixar(request):", "    return JsonResponse(list(Customer.objects.values('name', 'email', 'phone')), safe=False)"),
  L("@login_required", "def baixar(request):", "    return JsonResponse(list(Customer.objects.filter(dono=request.user).values('name', 'email')), safe=False)"));
const avisoPy = (meio) => L("class Aviso(BaseModel):", "    pedido: int", '@app.post("/webhook/pagamento")', "def chegou(a: Aviso, request: Request, db=Depends(get_db)):", ...meio, "    p = db.get(Venda, a.pedido)", "    p.pago = True", "    db.commit()");
par("Python: aviso de pagamento sem conferência", "app/aviso.py", avisoPy([]), "avisa:pago-sem-prova", avisoPy(["    if not hmac.compare_digest(request.headers['x-sig'], assina(a)):", "        raise HTTPException(401)"]));
const muda = (meio) => L("@login_required", "def muda(request, n):", "    p = get_object_or_404(Order, pk=n, cliente=request.user)", "    s = request.POST['status']", ...meio);
par("Python: o cliente escolhe que o pedido está pago", "loja/views.py", muda(["    if s in ('paid', 'cancelled'):", "        order.status = s", "        order.save()"]), "avisa:pago-sem-prova", muda(["    if s == 'cancelled':", "        order.status = 'cancelled'", "        order.save()"]));
par("chave sorteada com o sorteio comum", "server/entrar.js", "const sessionToken = Math.random().toString(36).slice(2);", "avisa:sorteio-fraco", "const sessionToken = crypto.randomBytes(32).toString('hex');", "const cor = CORES[Math.floor(Math.random() * 5)];");
par("código sorteado com o random do Python", "app/codigo.py", "otp = ''.join(random.choices(string.digits, k=6))", "avisa:sorteio-fraco", "otp = f'{secrets.randbelow(10**6):06d}'", "carta = random.choice(baralho)");
par("pasta do projeto servida como site", "server.js", "app.use(express.static('.'));", "avisa:pasta-exposta", "app.use(express.static(path.join(__dirname, 'public')));", "app.use(express.static('public'));");

test("todo aviso novo tem nome e risco", () => {
  for (const id of ["pago-sem-prova", "cookie-solto", "senha-rapida", "codigo-na-resposta", "equipe-sem-cargo", "sem-dono", "senha-crua", "troca-de-senha", "sorteio-fraco", "pasta-exposta"]) { assert.equal(FALHA[id]?.length, 2, id); assert.ok(risco(id), id); }
});
test("arquivo grande e torto não prende a leitura", () => {
  const t0 = Date.now(), lixo = `const { a, total } = req.body; ${"update( select ${a} from `x` + \"y\" ".repeat(8000)}`;
  ids({ "server/api/pedidos.js": lixo, "server/x.py": `q = request.args.get('q')\n${'f"select {q} " \n'.repeat(8000)}`, "y.php": "<?php function a($id) { $total = $request->input('total'); ".repeat(6000), "m.html": "{{ a.b |{!! a <%- ".repeat(12000), "b.py": "@app.get('/a')\ndef a(b: str, c=Depends(".repeat(6000), "c.py": "def a(request):\n    a = b\n".repeat(8000), "server/routes/c.js": "const { password } = req.body; 12 a = cookies ".repeat(5000), "x.php": `<?php $a = $_GET['a']; ${'"select $a from " . '.repeat(8000)}` });
  assert.ok(Date.now() - t0 < 6000, `${Date.now() - t0} ms`);
});
