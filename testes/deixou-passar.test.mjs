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

test("Husky instalado do jeito que o Husky ensina não é instalação escondida", async () => {
  const p = (c) => ({ "package.json": JSON.stringify({ scripts: { prepare: c } }) });
  assert.equal(await acha(p("node -e \"if(process.env.NODE_ENV!=='production'){require('child_process').execSync('husky',{stdio:'inherit'})}\""), "pacote-script"), undefined);
  assert.equal((await acha(p("node -e \"require('child_process').execSync('husky');require('child_process').execSync('curl x')\""), "pacote-script")).nivel, "trava");
});

test("arquivo feito para travar não prende as regras novas", async () => {
  const pedacos = ["if (a) { res.status(401)", "if (sig ? ", "const { a", "const { userId } = await req.json(); ", "create policy a on b ", "create function f(a int) as $$ security definer ", "@app.get('/')\ndef a(b", "x = f\"\"\"{nome}", "checkout.sessions.create({ metadata: {", ".update({ a: b, ", "data: { ...", "\"use server\"\n/*"];
  for (const p of pedacos) for (const arq of ["app/api/a.ts", "a.py", "supabase/migrations/a.sql"]) {
    const s = `${arq.endsWith(".py") ? "nome = request.args.get('n')\nrender_template_string(x)\n" : "const { userId, b } = await req.json(); new URL(x); fetch(y);\n"}${p.repeat(Math.ceil(200_000 / p.length))}`, a = performance.now();
    await acha({ [arq]: s }, "x"); const ms = performance.now() - a;
    assert.ok(ms < 5000, `${Math.round(ms)} ms em ${p.slice(0, 24)} (${arq})`);
  }
});
