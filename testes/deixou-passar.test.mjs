// O que a ferramenta deixava passar: outra IA escreveu 16 falhas do jeito que código gerado costuma trazer, e nenhuma era vista.
// Cada linha traz a falha e o par certo. O par certo não pode ser acusado: é ele que segura a regra.
import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { confere } from "../lib/confere.mjs";
import { FALHA } from "../lib/falhas.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { risco } from "../lib/riscos.mjs";

async function acha(textos, id) {
  opcoes.en = false;
  const rel = new Relatorio();
  await confere(new ProjetoMemoria({ ".gitignore": ".env*\n", ...textos }), {}, rel, { semRede: true, semProvas: true, soSeguranca: true });
  return rel.itens.find((i) => i.id === id && i.nivel !== "ok");
}
const ROTA = (miolo) => `export async function POST(req: Request) {\n${miolo}\n}\n`, API = "app/api/x/route.ts";
const FUNCAO = (miolo, cabeca = "p_de uuid, p_valor int", volta = "void") => `create or replace function public.passa(${cabeca}) returns ${volta} language plpgsql security definer as $$\nbegin\n${miolo}\nend;\n$$;\n`;
const PY = (corpo, arg = "nome: str") => `@app.get("/baixa")\nasync def baixa(${arg}):\n    ${corpo}\n`;

const PARES = [
  ["porta-aberta", "trava", "src/auth.js",
    "const so = (req, res, next) => {\n  if (!req.user) {\n    res.status(401).json({ erro: 'entre' });\n  }\n  next();\n}",
    ["const so = (req, res, next) => {\n  if (!req.user) {\n    return res.status(401).json({ erro: 'entre' });\n  }\n  next();\n}",
      "const so = (req, res, next) => {\n  if (!req.user) {\n    res.status(401).json({ erro: 'entre' });\n  } else {\n    next();\n  }\n}",
      "function a(req, res) {\n  if (!req.user) {\n    res.status(401).end();\n  }\n}\nfunction b(req, res, next) { next(); }"]],
  ["assinatura-opcional", "trava", "app/api/webhook/route.ts",
    ROTA("const sig = req.headers.get('stripe-signature'); const raw = await req.text(); let e;\n  if (sig) {\n    e = stripe.webhooks.constructEvent(raw, sig, chave);\n  } else {\n    e = JSON.parse(raw);\n  }"),
    [ROTA("const sig = req.headers.get('stripe-signature'); const raw = await req.text();\n  if (!sig) return new Response('', { status: 400 });\n  const e = stripe.webhooks.constructEvent(raw, sig, chave);\n  const extra = JSON.parse(e.data.object.metadata.extra);")]],
  ["pagamento-qualquer", "avisa", API,
    ROTA("const { id } = await req.json();\n  const p = await payment.get({ id });\n  if (p.status === 'approved') await db.user.update({ where: { id: eu.id }, data: { pro: true } });"),
    [ROTA("const { id } = await req.json();\n  const p = await payment.get({ id });\n  if (p.status === 'approved' && p.external_reference === pedido.id && p.transaction_amount === pedido.valor) await db.user.update({ where: { id: eu.id }, data: { pro: true } });")]],
  ["plano-de-fora", "avisa", API,
    ROTA("const body = await req.json();\n  await stripe.checkout.sessions.create({ line_items: [{ price: body.preco, quantity: 1 }], metadata: { credits: body.credits } });"),
    [ROTA("const { produto } = await req.json(); const p = PRODUTOS[produto];\n  await stripe.checkout.sessions.create({ line_items: [{ price: p.preco, quantity: 1 }], metadata: { plan: p.plano } });")]],
  ["preco-de-fora", "avisa", API,
    ROTA("const { total } = await req.json();\n  await stripe.paymentIntents.create({ amount: Math.round(total * 100), currency: 'brl' });"),
    [ROTA("const { itens } = await req.json(); const total = await soma(itens);\n  await stripe.paymentIntents.create({ amount: Math.round(total * 100), currency: 'brl' });")]],
  ["campo-livre", "avisa", "server/perfil.js",
    "app.patch('/perfil', async (req, res) => { await User.findByIdAndUpdate(req.user.id, req.body); res.end(); })",
    ["app.patch('/perfil', async (req, res) => { await User.findByIdAndUpdate(req.user.id, { nome: req.body.nome }); res.end(); })",
      "app.patch('/perfil', async (req, res) => { const dados = Perfil.parse(req.body); await User.findByIdAndUpdate(req.user.id, dados); res.end(); })",
      "app.post('/aviso', (req, res) => { const h = crypto.createHmac('sha256', chave).update(req.body).digest('hex'); cache.set('ultimo', req.body); res.end(); })"]],
  ["campo-livre", "avisa", API, ROTA("const body = await req.json();\n  await supabase.from('perfis').update({ ...body }).eq('id', user.id);"),
    [ROTA("const body = await req.json();\n  await supabase.from('perfis').update({ nome: body.nome }).eq('id', user.id);")]],
  ["dono-de-fora", "avisa", API,
    ROTA("const { userId } = await req.json();\n  return Response.json(await prisma.pedido.findMany({ where: { userId } }));"),
    [ROTA("const { userId } = await req.json();\n  if (userId !== session.user.id) return new Response('', { status: 403 });\n  return Response.json(await prisma.pedido.findMany({ where: { userId } }));"),
      ROTA("return Response.json(await prisma.pedido.findMany({ where: { userId: session.user.id } }));")]],
  ["acao-sem-login", "avisa", "app/acoes.ts",
    '"use server";\nexport async function apaga(id: string) {\n  await db.nota.delete({ where: { id } });\n}',
    ['"use server";\nexport async function apaga(id: string) {\n  const { userId } = await auth();\n  await db.nota.delete({ where: { id, userId } });\n}',
      '"use server";\nexport async function contato(texto: string) {\n  await db.mensagem.create({ data: { texto } });\n}']],
  ["ia-aberta", "avisa", API,
    ROTA("const { messages } = await req.json();\n  return streamText({ model: openai('x'), messages }).toDataStreamResponse();"),
    [ROTA("const { userId } = await auth(); if (!userId) return nao();\n  const { messages } = await req.json();\n  return streamText({ model: openai('x'), messages }).toDataStreamResponse();"),
      ROTA("const { success } = await ratelimit.limit(ip);\n  const { messages } = await req.json();\n  return streamText({ model: openai('x'), messages }).toDataStreamResponse();")]],
  ["ia-codigo", "trava", "api/pergunta.js",
    "const r = await openai.chat.completions.create({ messages });\nconst sql = r.choices[0].message.content;\nconst linhas = await pool.query(sql);",
    ["const r = await openai.chat.completions.create({ messages });\nconst nome = r.choices[0].message.content;\nconst linhas = await pool.query('select * from a where nome = $1', [nome]);"]],
  ["caminho-python", "avisa", "api/arquivos.py", PY('return FileResponse(os.path.join(PASTA, nome))'),
    [PY('alvo = Path(PASTA, nome).resolve()\n    if not alvo.is_relative_to(PASTA): raise HTTPException(404)\n    return FileResponse(alvo)'), PY('return FileResponse(os.path.join(PASTA, str(id)))', "id: int")]],
  ["molde-de-fora", "trava", "app/tela.py", 'nome = request.args.get("nome")\nreturn render_template_string(f"<h1>Oi {nome}</h1>")\n',
    ['nome = request.args.get("nome")\nreturn render_template_string("<h1>Oi {{ nome }}</h1>", nome=nome)\n', 'nome = request.args.get("nome")\nlog = f"abriu {nome}"\nreturn render_template_string(MOLDE, nome=nome)\n']],
  ["endereco-interno", "avisa", API,
    ROTA("const { link } = await req.json(); const u = new URL(link);\n  if (u.hostname === 'localhost') return nao();\n  return fetch(u);"),
    [ROTA("const { link } = await req.json(); const u = new URL(link);\n  if (!PERMITIDOS_allow.has(u.hostname) || u.hostname === 'localhost') return nao();\n  return fetch(u);")]],
  ["firebase-email", "avisa", "firestore.rules", 'allow read: if request.auth.token.email == "eu@loja.com";',
    ['allow read: if request.auth.token.email == "eu@loja.com" && request.auth.token.email_verified == true;', "allow read: if request.auth.uid == resource.data.dono;"]],
  ["politica-editavel", "trava", "supabase/migrations/1.sql", "create policy adm on pedidos for all using ((auth.jwt() -> 'user_metadata' ->> 'papel') = 'admin');",
    ["create policy adm on pedidos for all using ((auth.jwt() -> 'app_metadata' ->> 'papel') = 'admin');", "create function novo() returns trigger as $$ begin insert into perfis(nome) values (new.raw_user_meta_data->>'nome'); return new; end; $$ language plpgsql;"]],
  ["funcao-aberta", "avisa", "supabase/migrations/2.sql", FUNCAO("  update carteiras set saldo = saldo - p_valor where dono = p_de;"),
    [FUNCAO("  if auth.uid() <> p_de then raise exception 'não'; end if;\n  update carteiras set saldo = saldo - p_valor where dono = p_de;"),
      `${FUNCAO("  update carteiras set saldo = saldo - p_valor where dono = p_de;")}revoke execute on function public.passa from public, anon, authenticated;`,
      FUNCAO("  insert into perfis(id) values (new.id); return new;", "", "trigger"),
      FUNCAO("  return (select count(*) from carteiras where dono = p_de);", "p_de uuid", "int")]],
  ["funcao-search-path", "avisa", "supabase/migrations/3.sql", FUNCAO("  return (select count(*) from public.carteiras where dono = p_de);", "p_de uuid", "int"),
    [FUNCAO("  return (select count(*) from public.carteiras where dono = p_de);", "p_de uuid", "int").replace("security definer as", "security definer set search_path = '' as"),
      "create function public.conta(p_de uuid) returns int language sql as $$ select count(*) from public.carteiras where dono = p_de $$;"]],
  // segunda rodada
  ["cors-codigo", "trava", "server/index.js", "app.use(cors({ origin: (origin, cb) => cb(null, true), credentials: true }));",
    ["app.use(cors({ origin: (origin, cb) => cb(null, LISTA.includes(origin)), credentials: true }));", "app.use('/*', cors({ origin: (o) => (LISTA.includes(o) ? o : null), credentials: true }));", "app.use('/*', cors({ origin: (o) => o }));"]],
  ["cors-codigo", "trava", API, "const h = { 'Access-Control-Allow-Origin': req.headers.get('origin'), 'Access-Control-Allow-Credentials': 'true' };",
    ["const h = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Credentials': 'true' };"]],
  ["senha-sem-espera", "trava", "server/entrar.js", "const u = await acha(email);\nif (!u || !bcrypt.compare(senha, u.hash)) return nao();\nentra(u);",
    ["const u = await acha(email);\nif (!u || !(await bcrypt.compare(senha, u.hash))) return nao();\nentra(u);", "const ok = await argon2.verify(u.hash, senha);\nif (!ok) return nao();", "const p = bcrypt.compare(senha, u.hash);\nconst ok = await p;\nif (!ok) return nao();",
      "bcrypt.compare(senha, u.hash, (e, ok) => { if (!ok) return nao(); entra(u); });", "const confere = (a, b) => bcrypt.compare(a, b);\nif (!(await confere(senha, h))) return nao();"]],
  ["pago-pela-url", "trava", "app/obrigado/page.tsx", "const q = useSearchParams(); const ok = q.get('x');\nconst pago = searchParams.get('success');\nif (pago === 'true') await supabase.from('perfis').update({ plano: 'pro', ativo: true }).eq('id', eu.id);",
    ["const pago = searchParams.get('success');\nif (pago === 'true') setMensagem('Obrigado! Estamos confirmando o pagamento.');", "const pago = searchParams.get('status'); const id = searchParams.get('payment_id');\nif (pago === 'approved') { const p = await payment.get({ id }); if (p.status === 'approved') await db.pedido.update({ where: { id: p.external_reference }, data: { pago: true } }); }"]],
  ["quantidade-negativa", "avisa", API, ROTA("const body = await req.json(); let soma = 0;\n  for (const i of body.itens) soma += precos[i.id].preco * i.qtd;\n  await mercadopago.payment.create({ transaction_amount: soma });"),
    [ROTA("const body = await req.json(); let soma = 0;\n  for (const i of body.itens) { if (!(i.qtd > 0)) return nao(); soma += precos[i.id].preco * i.qtd; }\n  await mercadopago.payment.create({ transaction_amount: soma });")]],
  ["conta-dupla", "avisa", "server/gerar.js", "app.post('/gerar', async (req, res) => {\n  const u = await db.user.findUnique({ where: { id: req.user.id } });\n  if (u.credits < 1) return res.status(402).end();\n  await gera();\n  await db.user.update({ where: { id: u.id }, data: { credits: u.credits - 1 } });\n})",
    ["app.post('/gerar', async (req, res) => {\n  const r = await db.user.updateMany({ where: { id: req.user.id, credits: { gte: 1 } }, data: { credits: { decrement: 1 } } });\n  if (!r.count) return res.status(402).end();\n})", "app.get('/saldo', async (req, res) => {\n  if (u.credits < 1) return res.json({ aviso: 'acabou' });\n  res.json({ credits: u.credits });\n})"]],
  ["entrar-como-outro", "avisa", API, ROTA("const { uid } = await req.json(); if (!(await logado(req))) return nao();\n  return Response.json({ t: await getAuth().createCustomToken(uid) });"),
    [ROTA("const { uid } = await req.json(); const eu = await logado(req); if (eu.role !== 'suporte') return nao();\n  return Response.json({ t: await getAuth().createCustomToken(uid) });"), ROTA("const eu = await logado(req);\n  return Response.json({ t: await getAuth().createCustomToken(eu.uid) });")]],
  ["link-do-host", "avisa", "server/senha.js", "app.post('/esqueci', async (req, res) => {\n  await transporter.sendMail({ to, html: `<a href=\"https://${req.headers.host}/trocar?token=${t}\">Trocar senha</a>` });\n})",
    ["app.post('/esqueci', async (req, res) => {\n  await transporter.sendMail({ to, html: `<a href=\"${process.env.SITE_URL}/trocar?token=${t}\">Trocar senha</a>` });\n})", "const host = req.headers.host;\nif (!HOSTS.includes(host)) return nao();\nawait sendEmail(to, `https://${host}/trocar?token=${t}`);"]],
  ["volta-sem-conferir", "avisa", "server/api/conecta.js", "export async function GET(req) {\n  const loja = searchParams.get('state');\n  const r = await troca({ grant_type: 'authorization_code', code });\n  await supabase.from('lojas').update({ conta: r.id }).eq('id', loja);\n}",
    ["export async function GET(req) {\n  const state = searchParams.get('state');\n  if (state !== cookies().get('state')?.value) return nao();\n  const r = await troca({ grant_type: 'authorization_code', code });\n  await supabase.from('lojas').update({ conta: r.id }).eq('id', eu.loja);\n}"]],
  ["arquivo-do-outro", "avisa", "app/api/docs/route.ts", ROTA("const { caminho } = await req.json(); const s = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY);\n  const { data } = await s.storage.from('contratos').download(caminho);"),
    [ROTA("const { caminho } = await req.json(); const s = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY);\n  if (!caminho.startsWith(`${user.id}/`)) return nao();\n  const { data } = await s.storage.from('contratos').download(caminho);"),
      ROTA("const { nome } = await req.json(); const s = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY);\n  const { data } = await s.storage.from('contratos').download(`${user.id}/${nome}`);")]],
  ["envio-livre", "avisa", API, ROTA("const body = await req.json();\n  const c = new PutObjectCommand({ Bucket: B, Key: crypto.randomUUID(), ContentType: body.tipo });\n  return Response.json({ url: await getSignedUrl(s3, c) });"),
    [ROTA("const { tipo } = await req.json(); if (!TIPOS.includes(tipo)) return nao();\n  const c = new PutObjectCommand({ Bucket: B, Key: crypto.randomUUID(), ContentType: tipo });\n  return Response.json({ url: await getSignedUrl(s3, c) });"), ROTA("const c = new PutObjectCommand({ Bucket: B, Key: k, ContentType: 'image/webp' });\n  return Response.json({ url: await getSignedUrl(s3, c) });")]],
  ["filtro-livre", "avisa", "loja/views.py", "def lista(request):\n    return JsonResponse(list(Cliente.objects.filter(**request.GET.dict()).values()), safe=False)\n",
    ["def lista(request):\n    filtros = {k: v for k, v in request.GET.items() if k in PERMITIDOS}\n    return JsonResponse(list(Cliente.objects.filter(**filtros).values()), safe=False)\n"]],
  ["vm-de-fora", "avisa", API, "import { runInNewContext } from 'vm';\n" + ROTA("const { conta } = await req.json();\n  return Response.json({ r: runInNewContext(conta) });"),
    ["import { runInNewContext } from 'vm';\n" + ROTA("const { a } = await req.json();\n  return Response.json({ r: runInNewContext('1 + 1') });")]],
  ["shell-ligado", "avisa", API, ROTA("const { arquivo } = await req.json();\n  const p = spawn('ffmpeg', ['-i', arquivo, 'saida.mp4'], {\n    shell: true,\n  });"),
    [ROTA("const { arquivo } = await req.json();\n  const p = spawn('ffmpeg', ['-i', arquivo, 'saida.mp4'], {\n    stdio: 'pipe',\n  });"), ROTA("const { arquivo } = await req.json();\n  const p = spawn('npm', ['run', 'monta'], {\n    shell: true,\n  });")]],
];
for (const [id, nivel, arq, ruim, bons] of PARES) test(`${id}: acusa ${arq} e deixa passar o certo`, async () => {
  const i = await acha({ [arq]: ruim, "supabase/config.toml": "" }, id);
  assert.equal(i?.nivel, nivel); assert.ok(FALHA[id] && risco(id) && i.risco && i.conserto, "tem nome, risco e conserto");
  for (const [n, b] of bons.entries()) assert.equal(await acha({ [arq]: b, "supabase/config.toml": "" }, id), undefined, `par certo ${n + 1}`);
});

test("login conferido no middleware vale para as rotas de IA", async () => {
  const rota = ROTA("const { messages } = await req.json();\n  return streamText({ model: openai('x'), messages });");
  assert.ok(await acha({ [API]: rota }, "ia-aberta"));
  assert.equal(await acha({ [API]: rota, "middleware.ts": "export default clerkMiddleware();" }, "ia-aberta"), undefined);
});

test("corpo lido com req.json() também é dado de fora", async () => {
  const rel = new Relatorio();
  await confere(new ProjetoMemoria({ "app/api/x/route.ts": ROTA("const { url } = await req.json();\n  const r = await fetch(url);") }), {}, rel, { semRede: true, semProvas: true });
  assert.ok(rel.itens.some((i) => i.id === "inj:app/api/x/route.ts:3"));
});

test("ordem vinda do endereço dentro de sql.raw", async () => {
  const s = (o) => `const url = new URL(req.url);\nconst ordem = url.searchParams.get('ordem') || 'nome';\n${o}`;
  assert.ok(await acha({ "server/lista.ts": s("await db.select().from(t).orderBy(sql.raw(`${ordem} asc`));") }, "inj:server/lista.ts:3"));
  assert.equal(await acha({ "server/lista.ts": s("await db.select().from(t).orderBy(COLUNAS[ordem] ?? t.nome);") }, "inj:server/lista.ts:3"), undefined);
});

test("Husky instalado do jeito que o Husky ensina não é instalação escondida", async () => {
  const p = (c) => ({ "package.json": JSON.stringify({ scripts: { prepare: c } }) });
  assert.equal(await acha(p("node -e \"if(process.env.NODE_ENV!=='production'){require('child_process').execSync('husky',{stdio:'inherit'})}\""), "pacote-script"), undefined);
  assert.equal((await acha(p("node -e \"require('child_process').execSync('husky');require('child_process').execSync('curl x')\""), "pacote-script")).nivel, "trava");
});

test("função inteira numa linha só também é lida, comando a comando", async () => {
  const um = (miolo) => `import { db } from "@/lib/db";\nexport async function GET(req: Request) { ${miolo} return Response.json(r.rows); }\n`;
  const f = "app/api/busca/route.ts", id = `inj:${f}:2`;
  assert.ok(await acha({ [f]: um("const nome = new URL(req.url).searchParams.get(\"nome\"); const r = await db.query(`select * from produtos where nome = '${nome}'`);") }, id));
  assert.equal(await acha({ [f]: um("const nome = new URL(req.url).searchParams.get(\"nome\"); const r = await db.query(\"select * from produtos where nome = $1\", [nome]);") }, id), undefined);
  assert.equal(await acha({ [f]: um("const n = Number(new URL(req.url).searchParams.get(\"n\")); const r = await db.query(`select * from produtos limit ${n}`);") }, id), undefined);
  const rel = new Relatorio();
  await confere(new ProjetoMemoria({ [f]: um("const { a, b } = await req.json(); const r = await db.query(`select ${a}`); await db.query(`select ${b}`);") }), {}, rel, { semRede: true, semProvas: true });
  assert.equal(rel.itens.filter((i) => i.id === id).length, 1, "uma linha, um aviso");
});

test("rota de admin que não pergunta nada a ninguém", async () => {
  const f = "app/api/admin/apagar/route.ts", rota = (porta = "", topo = "") => `import { db } from "@/lib/db";\n${topo}\nexport async function POST(req: Request) {\n${porta}  const { id } = await req.json();\n  await db.query("delete from usuarios where id = $1", [id]);\n  return Response.json({ ok: true });\n}\n`;
  assert.equal((await acha({ [f]: rota() }, "equipe-sem-cargo"))?.nivel, "avisa");
  assert.equal((await acha({ "src/pages/api/admin/apagar.ts": rota() }, "equipe-sem-cargo"))?.nivel, "avisa");
  for (const certa of [rota("  await exigeAdmin(req);\n"), rota("  if (req.headers.get('x-chave') !== process.env.CHAVE) return new Response('', { status: 401 });\n"), rota("  const eu = await getUser();\n  if (!eu) return new Response('', { status: 401 });\n  if (eu.papel !== 'chefe') return new Response('', { status: 403 });\n"),
    "import { comPorta } from \"@/lib/porta\";\nexport const POST = comPorta(async (req) => { await db.query(\"delete from x\"); });\n"]) assert.equal(await acha({ [f]: certa }, "equipe-sem-cargo"), undefined, certa);
  // Quem confere num arquivo só para o site inteiro não repete em cada rota.
  assert.equal(await acha({ [f]: rota(), "middleware.ts": "export default clerkMiddleware();" }, "equipe-sem-cargo"), undefined);
  // No Express a porta costuma estar no arquivo que junta as rotas: sem certeza, não acusa.
  assert.equal(await acha({ "server/routes/admin/apagar.js": rota().replace("export async function POST", "router.post('/x', async function") }, "equipe-sem-cargo"), undefined);
});

test("arquivo feito para travar não prende as regras novas", async () => {
  const pedacos = ["if (a) { res.status(401)", "if (sig ? ", "const { a", "const { userId } = await req.json(); ", "create policy a on b ", "create function f(a int) as $$ security definer ", "@app.get('/')\ndef a(b", "x = f\"\"\"{nome}", "checkout.sessions.create({ metadata: {", ".update({ a: b, ", "data: { ...", "\"use server\"\n/*"];
  pedacos.push("cors({ origin: (o", "`https://${host}/a?token=", "if (a.credits < ", "const a = req.query.get('", "bcrypt.compare(", "spawn('a', [b, ", "PutObjectCommand({ a: ", "x = {k: v for k in request.GET");
  for (const p of pedacos) for (const arq of ["app/api/a.ts", "a.py", "supabase/migrations/a.sql"]) {
    const s = `${arq.endsWith(".py") ? "nome = request.args.get('n')\nrender_template_string(x)\n" : "const { userId, b } = await req.json(); new URL(x); fetch(y);\n"}${p.repeat(Math.ceil(200_000 / p.length))}`, a = performance.now();
    await acha({ [arq]: s }, "x"); const ms = performance.now() - a;
    assert.ok(ms < 3000, `${Math.round(ms)} ms em ${p.slice(0, 24)} (${arq})`);
  }
});
