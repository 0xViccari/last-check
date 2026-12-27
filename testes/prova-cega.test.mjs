// Prova às cegas: outra IA escreveu 20 falhas comuns e 20 arquivos certos sem saber o que a ferramenta procura.
// A 1.13.0 achou 4 das 20. Aqui cada classe que passou está escrita de outro jeito, com o par certo do lado.
import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { codigo } from "../lib/codigo.mjs";
import { FALHA } from "../lib/falhas.mjs";
import { injecoes } from "../lib/injecoes.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { regras } from "../lib/regras.mjs";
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

// Quarta prova: 3 de 20 na 1.14.0. Quase tudo era uma conferência que alguém esqueceu de escrever.
const acao = (meio) => L('"use server";', "export async function abreBoleto(boletoId: string) {", ...meio, "  return prisma.boleto.findFirst({ where: { id: boletoId } });", "}");
par("ação do servidor que mostra o boleto de qualquer um", "app/acoes/boleto.ts", acao([]), "avisa:acao-sem-login", acao(["  const eu = await requireUser();", "  await confereDono(eu, boletoId);"]));
const entra = (corpo, meio) => L("router.post('/entrar', async (req, res) => {", `  const { ${corpo} } = req.body;`, "  const p = await db.query('SELECT id FROM pessoas WHERE email = $1', [email]);", ...meio, "  res.json({ t: jwt.sign({ id: p.id }, process.env.CHAVE) });", "});");
par("entrar só com o e-mail", "server/routes/entrar.js", entra("email", []), "avisa:login-so-email", entra("credential", ["  const { email } = await google.verifyIdToken(credential);"]), entra("email, senha", ["  if (!(await bcrypt.compare(senha, p.hash))) return res.sendStatus(401);"]));
const anota = (texto) => L('@app.post("/entrar")', "def entrar(d: Entrada):", `    logger.info(${texto})`, "    return confere(d)");
par("senha no registro, em Python", "app/entrar.py", anota('f"entrou {d.email} {d.password}"'), "avisa:senha-no-log", anota('f"senha errada para {d.email}"'), anota('"password reset"'), anota('f"tamanho {len(d.password)}"'));
par("senha no registro, no Node", "server/routes/conta.js", "app.post('/conta', (req, res) => { const { email, senha } = req.body; console.log('nova conta', email, senha); });", "avisa:senha-no-log",
  "app.post('/conta', (req, res) => { const { email, senha } = req.body; console.log('senha fraca', email); });", "app.post('/conta', (req, res) => { console.error('erro ao trocar a senha:', e.message); });");
const gasta = (sql) => L("router.post('/gasta', entrar, async (req, res) => {", "  const p = await le(req.user.id);", "  if (p.pontos < custo) return res.sendStatus(409);", `  await db.query(${sql}, [custo, req.user.id]);`, "});");
par("saldo lido e descontado em duas idas ao banco", "server/routes/pontos.js", gasta("'UPDATE clube SET pontos = pontos - $1 WHERE dono = $2'"), "avisa:conta-dupla", gasta("'UPDATE clube SET pontos = pontos - $1 WHERE dono = $2 AND pontos >= $1'"));
const credita = (meio) => L("export async function POST(req) {", "  const eu = await requireUser();", "  const { paymentId } = await req.json();", "  const p = await (await fetch(`https://banco.exemplo/v1/${paymentId}`)).json();", "  if (p.estado !== 'ok') return new Response(null, { status: 402 });", ...meio, "  await prisma.conta.update({ where: { dono: eu.id }, data: { creditos: { increment: p.valor } } });", "}");
par("o mesmo pagamento usado várias vezes", "app/api/credita/route.ts", credita([]), "avisa:pagamento-qualquer", credita(["  await prisma.recebido.create({ data: { codigo: paymentId } });"]));
const acesso = (filtro) => L("router.post('/acesso', async (req, res) => {", "  const { pin } = req.body;", `  const p = await db.collection('pessoas').findOne({ ${filtro} });`, "  res.json({ ok: !!p });", "});");
par("Mongo: um objeto no lugar do código", "server/routes/acesso.js", acesso("pin"), "avisa:filtro-mongo", acesso("pin: String(pin)"), acesso("apelido: 'x'"));
const balao = (dentro) => L("export function mostra(caixa, msg) {", `  caixa.innerHTML = \`<b>${dentro}</b>\`;`, "}");
par("mensagem do chat escrita como HTML", "src/chat.ts", balao("${msg.text}"), "avisa:inj:html", balao("${escapeHtml(msg.text)}"), balao("${msg.id}"));
const marca = (volta) => L("def mostra_recado(nome, recado):", '    html = f"<b>{nome}</b><p>{recado}</p>"', `    return ${volta}`);
par("recado marcado como seguro no Django", "recados/tela.py", marca("mark_safe(html)"), "avisa:inj:html", L("def mostra_recado(nome, recado):", '    return format_html("<b>{}</b><p>{}</p>", nome, recado)'), L("def icone(cor):", '    return mark_safe(f"<i class={cor}></i>")'));
const envia = (nome) => L("<?php class Foto { public function salva(Request $request) {", "  $foto = $request->file('foto');", `  $nome = ${nome};`, "  $foto->move(public_path('fotos'), $nome);", "} }");
par("Laravel: arquivo na pasta pública com o nome do visitante", "app/Http/Controllers/Foto.php", envia("$foto->getClientOriginalName()"), "avisa:arquivo-nome", envia("Str::uuid() . '.webp'"));
const chefia = (meio) => L("<?php class AdminClientes { public function lista(Request $request) {", "  if (!$request->user()) { return redirect('/entrar'); }", ...meio, "  return Cliente::orderBy('nome')->get();", "} }");
par("Laravel: tela da equipe só com login", "app/Http/Controllers/AdminClientes.php", chefia([]), "avisa:equipe-sem-cargo", chefia(["  if (!$request->user()->is_admin) { abort(403); }"]), chefia(["  $this->authorize('ver', Cliente::class);"]));
test("Laravel: cargo conferido na lista de rotas", () => assert.deepEqual(ids({ "app/Http/Controllers/AdminClientes.php": chefia([]), "routes/web.php": "<?php Route::middleware(['auth', 'role:admin'])->group(function () { Route::get('/admin', [AdminClientes::class, 'lista']); });" }), []));
const cadastra = (cargo) => L("class Nova(BaseModel):", "    email: str", "    is_admin: bool = False", '@app.post("/conta")', "def cria(n: Nova, db=Depends(get_db)):", `    db.add(Pessoa(email=n.email, is_admin=${cargo}))`, "    db.commit()");
par("cadastro em que a pessoa escolhe o cargo", "app/conta.py", cadastra("n.is_admin"), "avisa:cargo-de-fora", cadastra("False"));
const cadastraJs = (dados) => L("router.post('/signup', async (req, res) => {", "  const { email, role } = req.body;", `  await prisma.pessoa.create({ data: { ${dados} } });`, "});");
par("cadastro em que a pessoa escolhe o cargo, no Node", "server/routes/signup.js", cadastraJs("email, role"), "avisa:cargo-de-fora", cadastraJs("email, role: 'cliente'"));
const avisa = (meio) => L("<?php class AvisoPix { public function chegou(Request $request) {", ...meio, "  Pedido::where('id', $request->input('pedido'))->update(['status' => 'paid']);", "} }");
par("Laravel: aviso de pagamento sem conferência", "app/Http/Controllers/AvisoPix.php", avisa([]), "avisa:pago-sem-prova", avisa(["  if (!hash_equals($esperada, $request->header('x-sig'))) { abort(401); }"]));
const pergunta = (meio) => L("<?php class Conversa { public function fala(Request $request) {", ...meio, "  return OpenAI::chat()->create(['model' => 'x', 'messages' => [['role' => 'user', 'content' => $request->input('texto')]]]);", "} }");
par("Laravel: IA paga aberta para qualquer um", "app/Http/Controllers/Conversa.php", pergunta([]), "avisa:ia-aberta", pergunta(["  abort_unless(Auth::check(), 401);"]));
const configura = (valor) => L("export async function GET() {", `  return Response.json({ loja: "x", chave: ${valor} });`, "}");
par("rota que devolve a chave secreta", "app/api/config/route.ts", configura("process.env.OPENAI_API_KEY"), "trava:segredo-na-resposta", configura("!!process.env.OPENAI_API_KEY"), configura("process.env.STRIPE_PUBLISHABLE_KEY"));
const sorteado = ["9fK2mQ7x", "Lp4Zt8Wb", "Rn6Vc1Ys"].join("");
par("segredo digitado no código, em PHP", "app/Pix.php", `<?php class Pix { private string $clientSecret = '${sorteado}'; }`, "avisa:segredo-escrito", "<?php class Pix { private string $clientSecret = 'CHAVE_AQUI'; }", "<?php $clientSecret = config('services.pix.secret');", `<?php $etag = '${sorteado}';`);
const volta = (meio) => L("export async function GET(req) {", '  const volta = req.nextUrl.searchParams.get("volta") || "/";', ...meio, "  return NextResponse.redirect(new URL(volta, req.url));", "}");
test("desvio depois do login", () => {
  assert.equal(ids({ "app/api/volta/route.ts": volta([]) }).length, 1);
  assert.deepEqual(ids({ "app/api/volta/route.ts": volta(["  if (!volta.startsWith('/') || volta.startsWith('//')) return new Response(null, { status: 400 });"]) }), []);
});
test("perguntar só se veio um endereço não confere o endereço", () => {
  const busca = (se) => L("export async function POST(req) {", "  const { site } = await req.json();", `  if (${se}) return new Response(null, { status: 400 });`, "  const r = await fetch(site);", "}");
  assert.equal(ids({ "app/api/previa/route.ts": busca("!site") }).length, 1);
  assert.deepEqual(ids({ "app/api/previa/route.ts": busca("!LISTA.includes(site)") }), []);
});
test("Supabase: pasta de documento aberta, e projeto que só guarda arquivos", () => {
  const de = (sql) => { const rel = new Relatorio(); regras(new ProjetoMemoria({ "supabase/migrations/1.sql": sql }), {}, rel); return rel.itens.filter((i) => i.nivel !== "ok" && /^(?:rls|balde)/.test(i.id)).map((i) => i.id); };
  const balde = (nome, aberto) => `insert into storage.buckets (id, name, public) values ('${nome}', '${nome}', ${aberto});`;
  assert.deepEqual(de(balde("contratos", true)), ["balde-publico"]);
  assert.deepEqual(de(balde("contratos", false)), []);
  assert.deepEqual(de(balde("fotos-da-loja", true)), []);
});
test("tipo do Redis, função própria e Object.values não são erro", () => {
  assert.deepEqual(ids({ "src/cache.ts": "interface R { eval(script: string, n: number): Promise<unknown>; }", "server/api/liga.ts": "const a = await open(req.params.id);", "server/api/limpa.ts": "if (Object.values(req.body).every((v) => typeof v === 'string')) next();" }), []);
});

// Quinta prova: 4 de 20, com as regras da quarta já no lugar.
const troca2 = (sql, args) => L("router.patch('/reservas/:id', requireAuth, async (req, res) => {", `  await db.query(${sql}, [req.body.dia, ${args}]);`, "  res.end();", "});");
par("Express: muda a reserva de outro pelo número", "server/routes/reservas.js", troca2("'UPDATE reservas SET dia = $1 WHERE id = $2'", "req.params.id"), "avisa:sem-dono", troca2("'UPDATE reservas SET dia = $1 WHERE id = $2 AND cliente_id = $3'", "req.params.id, req.user.id"));
const link = (meio) => L("export async function GET(req) {", '  const t = req.nextUrl.searchParams.get("t");', "  const l = await prisma.loginLink.findUnique({ where: { codigo: t } });", "  if (!l) return new Response(null, { status: 401 });", ...meio, "  await abreSessao(l.pessoaId);", "}");
par("link de entrar que vale para sempre", "app/api/entrar/route.ts", link([]), "avisa:link-eterno", link(["  if (l.expiraEm < new Date()) return new Response(null, { status: 410 });", "  await prisma.loginLink.delete({ where: { codigo: t } });"]));
par("Django: proteção contra outro site desligada", "conta/views.py", L("@login_required", "@csrf_exempt", "def muda(request):", "    request.user.apelido = request.POST['a']"), "avisa:csrf-desligado", L("@login_required", "def muda(request):", "    request.user.apelido = 'x'"), L("@csrf_exempt", "def aviso(request):", "    return confere(request)"));
const redefine = (de) => L("router.post('/redefinir', async (req, res) => {", "  const { codigo, senha } = req.body;", `  const email = ${de};`, "  await db.query('UPDATE pessoas SET senha_hash = $1 WHERE email = $2', [await bcrypt.hash(senha, 12), email]);", "});");
par("código de trocar a senha feito com o e-mail", "server/routes/senha.js", redefine("Buffer.from(codigo, 'base64').toString()"), "avisa:troca-de-senha", redefine("await jwt.verify(codigo, process.env.CHAVE).email"));
const listaPy = (rota, volta) => L("from fastapi import APIRouter", `@rotas.get("/time"${rota})`, "def time(eu=Depends(get_current_user), db=Depends(get_db)):", "    gente = db.query(User).all()", "    pontos(eu)", `    return ${volta}`);
par("lista de pessoas com a senha junto, no FastAPI", "app/time.py", listaPy("", "gente"), "avisa:senha-na-lista", listaPy(", response_model=list[Publico]", "gente"), listaPy("", "[{'nome': g.nome} for g in gente]"));
test("lista de pessoas com a senha junto, no Prisma", () => {
  const rota = (o) => L("export async function GET() {", `  const gente = await prisma.user.findMany(${o});`, "  return Response.json(gente);", "}"), modelo = "model User {\n  id String @id\n  passwordHash String\n}";
  assert.deepEqual(ids({ "app/api/time/route.ts": rota(""), "prisma/schema.prisma": modelo }), ["avisa:senha-na-lista"]);
  assert.deepEqual(ids({ "app/api/time/route.ts": rota("{ select: { nome: true } }"), "prisma/schema.prisma": modelo }), []);
  assert.deepEqual(ids({ "app/api/time/route.ts": rota(""), "prisma/schema.prisma": "model User {\n  id String @id\n}" }), []);
});
test("a senha buscada no login não se mistura com a resposta de outra rota", () => {
  const modelo = "model User {\n  id String @id\n  passwordHash String\n}", entrar = (volta) => ["r.post('/entrar', async (req, res) => {", "  const user = await prisma.user.findUnique({ where: { email: req.body.email } });", "  if (!(await confere(req.body.senha, user.passwordHash))) return res.sendStatus(401);", `  res.json(${volta});`, "});"];
  const perfil = ["r.patch('/eu', logado, async (req, res) => {", "  const user = await prisma.user.update({ where: { id: req.user.id }, data: limpo(req.body), select: { nome: true } });", "  res.json({ user });", "});"];
  assert.deepEqual(ids({ "src/routes/conta.js": L(...entrar("{ ok: true }"), ...perfil), "prisma/schema.prisma": modelo }).filter((x) => x.endsWith("senha-na-lista")), []);
  assert.deepEqual(ids({ "src/routes/conta.js": L(...entrar("{ user }"), ...perfil), "prisma/schema.prisma": modelo }).filter((x) => x.endsWith("senha-na-lista")), ["avisa:senha-na-lista"]);
});
const cupom = (meio) => L("export async function POST(req) {", "  const { cupom } = await req.json();", "  const c = await prisma.coupon.findFirst({ where: { nome: cupom } });", ...meio, "  await prisma.cart.update({ where: { id: meu }, data: { abate: c.discount } });", "}");
par("cupom que vale para sempre", "app/api/cupom/route.ts", cupom([]), "avisa:cupom-sem-limite", cupom(["  if (c.usedCount >= c.maxUses) return new Response(null, { status: 409 });"]));
const aula = (se) => L("export async function POST(req) {", "  const { aula, premium } = await req.json();", `  if (${se}) return new Response(null, { status: 403 });`, "  return Response.json(await prisma.aula.findUnique({ where: { id: aula } }));", "}");
par("o navegador diz que é assinante", "app/api/aula/route.ts", aula("!premium"), "avisa:plano-de-fora", aula("!(await assina(eu))"));
par("pedaço cru da consulta, no Knex", "server/routes/busca.js", "app.get('/b', async (req, res) => {\n  const cidade = req.query.cidade;\n  res.json(await knex('lojas').whereRaw(`cidade = '${cidade}'`));\n});", "trava:inj:sql", "app.get('/b', async (req, res) => {\n  const cidade = req.query.cidade;\n  res.json(await knex('lojas').whereRaw('cidade = ?', [cidade]));\n});");
const ordena = (meio) => L("<?php class Lista { public function abre(Request $request) {", "  $por = $request->query('por');", ...meio, "  return Loja::orderByRaw($por)->get();", "} }");
par("pedaço cru da consulta, no Laravel", "app/Http/Controllers/Lista.php", ordena([]), "trava:inj:sql", ordena(["  if (!in_array($por, ['nome', 'preco'])) { abort(422); }"]));
const acha = (como) => L("<?php class Acha { public function abre(Request $request) {", "  $q = $request->query('q');", `  return response('<h1>Busca: ' . ${como} . '</h1>');`, "} }");
par("Laravel: a busca do visitante escrita na página", "app/Http/Controllers/Acha.php", acha("$q"), "avisa:inj:html", acha("e($q)"), acha("htmlspecialchars($q)"));
const guardaPy = (nome) => L("def manda(request):", "    foto = request.FILES['foto']", `    with open(os.path.join(settings.MEDIA_ROOT, ${nome}), 'wb') as f:`, "        f.write(foto.read())");
par("Django: arquivo com o nome do visitante", "fotos/views.py", guardaPy("foto.name"), "avisa:arquivo-nome", guardaPy("f'{uuid4()}.webp'"));
const chefe = (se) => L("export async function DELETE(req) {", `  if (${se}) return new Response(null, { status: 403 });`, "  await prisma.loja.deleteMany();", "}");
par("o cabeçalho diz que é administrador", "app/api/limpa/route.ts", chefe("req.headers.get('x-role') !== 'admin'"), "avisa:cargo-no-pedido", chefe("(await auth()).user.role !== 'admin'"), chefe("req.headers.get('x-tema') !== 'admin'"));
const perfil = (meio) => L("def muda(request):", "    d = json.loads(request.body)", "    for k, v in d.items():", ...meio, "            setattr(request.user, k, v)");
par("Django: o perfil grava qualquer campo", "perfil/views.py", perfil(["        if hasattr(request.user, k):"]), "avisa:campo-livre", perfil(["        if k in ('nome', 'bio'):"]));
const chegou = (meio) => L("def aviso(request):", "    e = json.loads(request.body)", ...meio, "    Subscription.objects.filter(pk=e['sub']).update(active=True)");
par("Django: aviso de pagamento sem conferência", "avisos/views.py", chegou([]), "avisa:pago-sem-prova", chegou(["    if not hmac.compare_digest(assina(request.body), request.headers['X-Sig']):", "        return HttpResponse(status=401)"]));

test("todo aviso novo tem nome e risco", () => {
  for (const id of ["cargo-no-pedido", "link-eterno", "senha-na-lista", "cupom-sem-limite", "csrf-desligado", "login-so-email", "cargo-de-fora", "senha-no-log", "filtro-mongo", "segredo-na-resposta", "segredo-escrito", "balde-publico", "pago-sem-prova", "cookie-solto", "senha-rapida", "codigo-na-resposta", "equipe-sem-cargo", "sem-dono", "senha-crua", "troca-de-senha", "sorteio-fraco", "pasta-exposta"]) { assert.equal(FALHA[id]?.length, 2, id); assert.ok(risco(id), id); }
});
test("arquivo grande e torto não prende a leitura", () => {
  const t0 = Date.now(), lixo = `const { a, total } = req.body; ${"update( select ${a} from `x` + \"y\" ".repeat(8000)}`;
  ids({ "server/api/pedidos.js": lixo, "server/x.py": `q = request.args.get('q')\n${'f"select {q} " \n'.repeat(8000)}`, "y.php": "<?php function a($id) { $total = $request->input('total'); ".repeat(6000), "m.html": "{{ a.b |{!! a <%- ".repeat(12000), "b.py": "@app.get('/a')\ndef a(b: str, c=Depends(".repeat(6000), "c.py": "def a(request):\n    a = b\n".repeat(8000), "server/routes/c.js": "const { password } = req.body; 12 a = cookies ".repeat(5000), "x.php": `<?php $a = $_GET['a']; ${'"select $a from " . '.repeat(8000)}` });
  assert.ok(Date.now() - t0 < 6000, `${Date.now() - t0} ms`);
});
