// Código comum que fazia o mapa dizer "vi login" sem ninguém conferir nada, ou perder a entrada. Cada caso já enganou uma versão dele.
import assert from "node:assert/strict";
import test from "node:test";
import { semComentario } from "../lib/base.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { entradas } from "../lib/mapa.mjs";

const API = "export async function POST(req) {\n  const { userId } = await req.json();\n  await db.user.delete({ where: { id: userId } });\n  return Response.json({ ok: true });\n}\n";
const MW = (m) => `import { createServerClient } from '@supabase/ssr';\nexport async function middleware(request) {\n  const response = NextResponse.next({ request });\n  const { data: { user } } = await supabase.auth.getUser();\n${m}  return response;\n}\nexport const config = { matcher: ['/((?!_next/static|favicon.ico).*)'] };\n`;
/** [nome, arquivos, entrada, o que o mapa deve dizer]; undefined = não é entrada */
const casos = [
  ["middleware só renova cookie", { "middleware.ts": MW(""), "app/api/admin/delete/route.ts": API }, "POST /api/admin/delete", ""],
  ["middleware só protege /dashboard", { "middleware.ts": MW("  if (!user && request.nextUrl.pathname.startsWith('/dashboard')) {\n    return NextResponse.redirect(new URL('/login', request.url));\n  }\n"), "app/api/admin/delete/route.ts": API }, "POST /api/admin/delete", ""],
  ["middleware que barra tudo", { "middleware.ts": MW("  if (!user) return NextResponse.redirect(new URL('/login', request.url));\n"), "app/api/admin/delete/route.ts": API }, "POST /api/admin/delete", "login"],
  ["barra tudo menos o login", { "middleware.ts": MW("  if (!user && !request.nextUrl.pathname.startsWith('/login')) return NextResponse.redirect(new URL('/login', request.url));\n"), "app/api/admin/delete/route.ts": API }, "POST /api/admin/delete", "login"],
  ["CORS do Supabase", { "supabase/functions/delete-all/index.ts": "const corsHeaders = {\n  'Access-Control-Allow-Origin': '*',\n  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',\n};\nDeno.serve(async (req) => {\n  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });\n  const { id } = await req.json();\n  await fetch(`https://example.com/delete/${id}`, { method: 'DELETE' });\n  return new Response('{}', { headers: corsHeaders });\n});\n" }, "* /functions/delete-all", ""],
  ["getAuth do Firebase Admin", { "app/api/u/route.ts": "export async function DELETE(req) {\n  const { id } = await req.json();\n  await getAuth().deleteUser(id);\n  return Response.json({});\n}\n" }, "DELETE /api/u", ""],
  ["ação dentro da página", { "app/admin/page.tsx": "export default async function AdminPage() {\n  async function apagarUsuario(formData: FormData) {\n    \"use server\";\n    await prisma.user.delete({ where: { id: String(formData.get('id')) } });\n  }\n  return <form action={apagarUsuario}><button>Apagar</button></form>;\n}\n" }, "ação apagarUsuario (app/admin/page.tsx)", ""],
  ["c.user num map", { "app/api/comments/route.ts": "export async function GET() {\n  const comments = await prisma.comment.findMany({ include: { user: true } });\n  return Response.json(comments.map((c) => ({ id: c.id, email: c.user.email })));\n}\n" }, "GET /api/comments", ""],
  ["sessão de banco no FastAPI", { "main.py": "from fastapi import FastAPI, Depends\nfrom sqlmodel import Session\napp = FastAPI()\n\n@app.delete(\"/users/{user_id}\")\ndef delete_user(user_id: int, session: Session = Depends(get_session)):\n    user = session.get(User, user_id)\n    session.delete(user)\n    session.commit()\n    return {\"ok\": True}\n" }, "DELETE /users/{user_id} (main.py)", ""],
  ["Hono encadeado", { "src/index.ts": "import { Hono } from 'hono';\nconst app = new Hono()\n  .get('/api/health', (c) => c.json({ ok: true }))\n  .post('/api/users', async (c) => {\n    return c.json(await db.users.create(await c.req.json()));\n  });\nexport default app;\n" }, "POST /api/users", ""],
  ["axios.create().get não é rota", { "src/index.ts": "import { Hono } from 'hono';\nconst app = new Hono();\nconst r = await axios.create({ baseURL: U }).get('/fora', { x: 1 });\napp.get('/dentro', (c) => c.text('a'));\n" }, "GET /fora", undefined],
  ["log que lê req.user", { "server.js": "const express = require('express');\nconst app = express();\napp.use((req, res, next) => {\n  console.log(req.path, req.user?.id ?? 'anon');\n  next();\n});\napp.delete('/api/users/:id', async (req, res) => {\n  await db.users.delete(req.params.id);\n  res.json({ ok: true });\n});\n" }, "DELETE /api/users/:id", ""],
  ["idioma no cookie", { "lib/i18n.ts": "import { cookies } from 'next/headers';\nexport async function getUserLocale() {\n  const store = await cookies();\n  return store.get('locale')?.value ?? 'pt-BR';\n}\n", "app/api/checkout/route.ts": "import { getUserLocale } from '@/lib/i18n';\nexport async function POST(req) {\n  const locale = await getUserLocale();\n  await db.orders.create({ data: { locale } });\n  return Response.json({ ok: true });\n}\n" }, "POST /api/checkout", ""],
  ["export com outro nome", { "app/api/orders/route.ts": "async function listOrders() {\n  const session = await auth();\n  if (!session) return Response.json({}, { status: 401 });\n  return Response.json([]);\n}\n\nasync function createOrder(req) {\n  return Response.json(await db.orders.create({ data: await req.json() }));\n}\n\nexport { listOrders as GET, createOrder as POST };\n" }, "POST /api/orders", ""],
  ["'/api/*' engole a rota", { "src/routes.ts": "import { Hono } from 'hono';\nconst app = new Hono();\napp.use('/api/*', cors());\napp.post('/api/admin/wipe', async (c) => {\n  await db.wipe();\n  return c.json({ ok: true });\n});\n/* health check */\napp.get('/health', (c) => c.json({ ok: true }));\n" }, "POST /api/admin/wipe", ""],
  ["withoutMiddleware", { "routes/api.php": "<?php\nRoute::middleware(['auth:sanctum'])->group(function () {\n    Route::get('/orders', [W::class, 'index']);\n    Route::post('/webhook', [W::class, 'handle'])->withoutMiddleware('auth:sanctum');\n});\n" }, "POST /api/webhook", ""],
  ["conferência com req.user continua", { "server.js": "const express = require('express');\nconst app = express();\napp.use((req, res, next) => {\n  if (!req.user) return res.status(401).end();\n  next();\n});\napp.delete('/api/users/:id', async (req, res) => {\n  res.json({ ok: true });\n});\n" }, "DELETE /api/users/:id", "login"],
];

for (const [nome, arquivos, chave, quer] of casos) test(`mapa: ${nome}`, () => assert.equal(entradas(new ProjetoMemoria(arquivos)).find((x) => x.chave === chave)?.ve, quer));

test("middleware com lista de caminhos: a protegida, a pública e a função em outro arquivo", () => {
  const ve = (m, extra = {}) => { const r = entradas(new ProjetoMemoria({ "middleware.ts": m, "app/api/admin/route.ts": API, "app/api/aberta/route.ts": API, ...extra })); return [r.find((x) => x.chave.endsWith("/admin")).ve, r.find((x) => x.chave.endsWith("/aberta")).ve]; };
  const corpo = (c) => `export async function middleware(req) {\n  const u = await getSession();\n${c}  return NextResponse.next();\n}\n`;
  assert.deepEqual(ve(`const PROTECTED = ['/api/admin'];\n${corpo("  if (!u && PROTECTED.some((p) => req.nextUrl.pathname.startsWith(p))) return Response.redirect('/login');\n")}`), ["login", ""]);
  assert.deepEqual(ve(corpo("  const isPublic = req.nextUrl.pathname.startsWith('/api/aberta');\n  if (!u && !isPublic) return Response.redirect('/login');\n")), ["login", ""]);
  assert.deepEqual(ve(corpo("  if (req.nextUrl.pathname.startsWith('/api/aberta')) return NextResponse.next();\n  if (!u) return Response.redirect('/login');\n")), ["login", ""]);
  assert.deepEqual(ve("import { updateSession } from './lib/sessao';\nexport async function middleware(req) {\n  return await updateSession(req);\n}\n", { "lib/sessao.ts": "export async function updateSession(req) {\n  const { data } = await supabase.auth.getUser();\n  if (!data.user && !req.nextUrl.pathname.startsWith('/api/aberta')) return NextResponse.redirect('/login');\n  return NextResponse.next();\n}\n" }), ["login", ""]);
  assert.deepEqual(ve("const isProtected = createRouteMatcher(['/api/admin(.*)']);\nexport default clerkMiddleware(async (auth, req) => {\n  if (isProtected(req)) await auth.protect();\n});\n"), ["login", ""]);
});

test("Hono encadeado com conferência, router.route e ação exportada no fim do arquivo", () => {
  const r = Object.fromEntries(entradas(new ProjetoMemoria({
    "src/index.ts": "import { Hono } from 'hono';\nexport default new Hono()\n  .get('/saude', (c) => c.text('ok'))\n  .use(requireAuth)\n  .post('/pedido', (c) => c.json({}));\n",
    "rotas/x.js": "const router = require('express').Router();\nrouter.route('/item').get((req, res) => res.json([])).delete(requireAuth, (req, res) => res.end());\n",
    "app/acoes.ts": "'use server';\nasync function apaga(id) {\n  await requireUser();\n}\nasync function envia(x) {\n  await db.x.create(x);\n}\nexport { apaga, envia };\n",
  })).map((x) => [x.chave, x.ve]));
  assert.deepEqual(r, { "GET /saude": "", "POST /pedido": "login", "GET /item": "", "DELETE /item": "login", "ação apaga (app/acoes.ts)": "login", "ação envia (app/acoes.ts)": "" });
});

test("servidor à mão: o método é o da própria linha, e a linha que só prepara o pedido não é entrada", () => {
  const r = Object.fromEntries(entradas(new ProjetoMemoria({ "src/index.ts": "export default { async fetch(request) {\n  if (path === '/saude' && method === 'GET') return ok();\n  if (path === '/entra' || path === '/x') request = await comSessao(request);\n  if (path === '/lista' && method === 'GET') return lista();\n  if (path === '/entra' && method === 'POST') return entra(request);\n} };\nasync function entra(request) {\n  if (!isAdmin(request)) return nao();\n}\n" })).map((x) => [x.chave, x.ve]));
  assert.deepEqual(r, { "GET /saude": "", "GET /lista": "", "POST /entra": "login" });
});

test("'/api/*' não é comentário, e tirar comentário não muda o número da linha", () => {
  const s = "app.use('/api/*', x);\n/* um\n dois */\nconst a = 1; // fim\nconst g = 'src/**/*.ts';\n";
  assert.equal(semComentario(s, "a.js"), "app.use('/api/*', x);\n\n\nconst a = 1;\nconst g = 'src/**/*.ts';\n".replace("1;\n", "1; \n").replace("1; \n", semComentario("const a = 1; // fim\n", "a.js").slice("const a = ".length)));
});
