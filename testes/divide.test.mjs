// O que é de uma pessoa guardado onde é de todas: a memória do servidor e o cache da rede. Cada erro com o par certo, e com o parecido que é legítimo.
import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { confere } from "../lib/confere.mjs";
import { contaNoCache, pessoaNaMemoria } from "../lib/divide.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";

const pega = (regra, casos) => { for (const [nome, f, s] of casos) assert.equal(regra(s, f), true, nome); };
const passa = (regra, casos) => { for (const [nome, f, s] of casos) assert.equal(regra(s, f), false, nome); };

test("quem está logado guardado numa variável do servidor", () => {
  pega(pessoaNaMemoria, [
    ["Express, let na margem", "server/index.js", "let currentUser = null;\napp.use(async (req, res, next) => {\n  currentUser = await verifyToken(req.headers.authorization);\n  next();\n});\n"],
    ["Next, com tipo", "app/api/me/route.ts", "let usuario: Usuario | null = null;\nexport async function GET(request: Request) {\n  usuario = await getUser(request);\n  return Response.json(usuario);\n}\n"],
    ["objeto na margem", "src/server/estado.ts", "export const estado = { usuario: null };\nexport async function entra(req) {\n  estado.usuario = req.user;\n}\n"],
    ["globalThis", "api/conta.js", "export default async function handler(req, res) {\n  globalThis.currentUser = req.user;\n  res.json(await lista());\n}\n"],
    ["SvelteKit", "src/hooks.server.ts", "let sessao;\nexport const handle = async ({ event, resolve }) => {\n  sessao = await event.locals.getSession();\n  return resolve(event);\n};\n"],
    ["só na primeira vez, e fica para sempre", "lib/sessao.ts", "import { cookies } from \"next/headers\";\nlet cachedUser = null;\nexport async function eu() {\n  if (!cachedUser) cachedUser = await db.user.findUnique({ where: { id: session.userId } });\n  return cachedUser;\n}\n"],
    ["Express num arquivo solto na raiz", "index.js", "const app = express();\nlet currentUser = null;\napp.use((req, res, next) => {\n  currentUser = req.user;\n  next();\n});\n"],
    ["Worker da Cloudflare", "src/index.js", "let session = null;\nexport default {\n  async fetch(request, env) {\n    session = await getSession(request);\n    return new Response(session.name);\n  },\n};\n"],
    ["Hono", "src/index.ts", "const app = new Hono();\nlet user: User | null = null;\napp.use(async (c, next) => {\n  user = c.get(\"user\");\n  await next();\n});\n"],
    ["Flask", "app.py", "from flask import Flask, request\nusuario = None\n@app.route('/entrar', methods=['POST'])\ndef entrar():\n    global usuario\n    usuario = Usuario.query.filter_by(email=request.form['email']).first()\n    return 'ok'\n"],
  ]);
  passa(pessoaNaMemoria, [
    ["dentro da função", "app/api/me/route.ts", "export async function GET(request) {\n  let usuario = null;\n  usuario = await getUser(request);\n  return Response.json(usuario);\n}\n"],
    ["uma por pessoa, com chave", "server/index.js", "const sessions = new Map();\napp.use((req, res, next) => {\n  sessions.set(req.cookies.sid, req.user);\n  next();\n});\n"],
    ["no navegador há uma pessoa só", "src/estado.js", "let currentUser = null;\nexport async function carrega() {\n  currentUser = await supabase.auth.getUser();\n}\n"],
    ["componente do navegador numa pasta server", "src/server/Menu.tsx", "\"use client\";\nlet currentUser = null;\nexport function Menu() {\n  currentUser = getUser();\n}\n"],
    ["a conta do próprio sistema", "server/bot.js", "let systemUser = null;\nexport async function conta(req) {\n  if (!systemUser) systemUser = await db.user.findUnique({ where: { email: \"robo@casa\" } });\n  return systemUser;\n}\n"],
    ["a chave do serviço, não da pessoa", "api/frete.js", "let token = null;\nexport default async function handler(req, res) {\n  token = token ?? (await entraNoCorreio());\n  res.json(await frete(token, req.query.cep));\n}\n"],
    ["guardado no pedido", "server/index.js", "app.use(async (req, res, next) => {\n  req.user = await verifyToken(req.headers.authorization);\n  next();\n});\n"],
    ["AsyncLocalStorage", "server/contexto.ts", "const contexto = new AsyncLocalStorage();\nexport const comUsuario = (req, fn) => contexto.run({ usuario: req.user }, fn);\n"],
    ["o mesmo nome recebido pela função", "server/a.js", "let session;\nexport function troca(session, req) {\n  session = req.session;\n  return session;\n}\n"],
    ["programa de terminal em Python", "cli.py", "usuario = None\ndef entrar():\n    global usuario\n    usuario = input('nome')\n"],
    ["Flask com g", "app.py", "from flask import g, request\n@app.before_request\ndef antes():\n    g.usuario = Usuario.query.get(request.cookies.get('id'))\n"],
    ["contador global no Flask", "app.py", "from flask import request\nvisitas = 0\ndef conta():\n    global visitas\n    visitas = visitas + int(request.args.get('n'))\n"],
  ]);
});

test("a resposta de quem está logado não vai para o cache de todos", () => {
  const rota = (cab, antes = "const user = await getUser(request);") => `export async function GET(request) {\n  ${antes}\n  return Response.json(user, { headers: { "Cache-Control": "${cab}" } });\n}\n`;
  pega(contaNoCache, [
    ["public", "app/api/me/route.ts", rota("public, max-age=60")],
    ["s-maxage", "app/api/me/route.ts", rota("s-maxage=300, stale-while-revalidate")],
    ["Express", "server/rotas.js", "app.get(\"/api/pedidos\", async (req, res) => {\n  res.setHeader(\"Cache-Control\", \"public, max-age=300\");\n  res.json(await pedidos(req.user.id));\n});\n"],
    ["cache só da Vercel", "app/api/me/route.ts", rota("s-maxage=60").replace("Cache-Control", "Vercel-CDN-Cache-Control")],
    ["Nuxt", "server/api/eu.ts", "export default defineCachedEventHandler(async (event) => {\n  const { user } = await getUserSession(event);\n  return pedidos(user.id);\n}, { maxAge: 60 });\n"],
  ]);
  passa(contaNoCache, [
    ["private", "app/api/me/route.ts", rota("private, max-age=60")],
    ["no-store", "app/api/me/route.ts", rota("no-store")],
    ["rota sem login", "app/api/lista/route.ts", rota("public, s-maxage=600", "const user = await vitrine();")],
    ["GET público e POST de quem entrou, no mesmo arquivo", "app/api/posts/route.ts", `${rota("public, s-maxage=600", "const user = await vitrine();")}export async function POST(request) {\n  const user = await getUser(request);\n  return Response.json(await cria(user));\n}\n`],
    ["cache só para quem não entrou", "app/api/home/route.ts", "export async function GET(request) {\n  const user = await getUser(request);\n  const cab = user ? \"private, no-store\" : \"public, s-maxage=60\";\n  return Response.json(await home(user), { headers: { \"Cache-Control\": cab } });\n}\n"],
    ["separado por cookie", "app/api/me/route.ts", rota("public, max-age=60").replace("headers: {", "headers: { \"Vary\": \"Cookie\",")],
    ["Nuxt com chave por pessoa", "server/api/eu.ts", "export default defineCachedEventHandler(async (event) => {\n  const { user } = await getUserSession(event);\n  return pedidos(user.id);\n}, { getKey: (e) => e.context.user.id });\n"],
  ]);
});

// Outra IA tentou quebrar a primeira versão das duas regras. Dos 16 casos, 13 davam errado, 10 deles alarme falso.
// [regra, tem de acusar, nome, arquivo, código]
const CASOS = [
  ["cache", false, "Vary sem aspas na chave", "app/api/me/route.ts", "export async function GET(request: Request) {\n  const user = await getUser(request);\n  return Response.json(user, {\n    headers: {\n      \"Cache-Control\": \"public, max-age=60\",\n      Vary: \"Cookie\",\n    },\n  });\n}\n"],
  ["cache", false, "res.vary do Express", "server/rotas.js", "app.get(\"/api/perfil\", async (req, res) => {\n  res.setHeader(\"Cache-Control\", \"public, max-age=60\");\n  res.vary(\"Cookie\");\n  res.json(await perfil(req.user.id));\n});\n"],
  ["cache", false, "GET público e POST dentro de withAuth", "app/api/posts/route.ts", "export async function GET() {\n  return Response.json(await listaPublica(), {\n    headers: { \"Cache-Control\": \"public, s-maxage=300\" },\n  });\n}\n\nexport const POST = withAuth(async (request: Request) => {\n  const user = await getUser(request);\n  return Response.json(await criaPost(user.id));\n});\n"],
  ["cache", false, "SvelteKit: load público e actions de quem entrou", "src/routes/posts/+page.server.ts", "export const load = async ({ setHeaders }) => {\n  setHeaders({ \"Cache-Control\": \"public, s-maxage=300\" });\n  return { posts: await listaPublica() };\n};\n\nexport const actions = {\n  criar: async ({ locals }) => {\n    return criaPost(locals.user.id);\n  },\n};\n"],
  ["memoria", false, "React no navegador, numa pasta routes", "src/routes/Perfil.tsx", "import { useEffect } from \"react\";\nlet currentUser = null;\nexport function Perfil() {\n  useEffect(() => {\n    fetch(\"/api/me\").then((r) => r.json()).then((data) => {\n      currentUser = data.user;\n    });\n  }, []);\n  return <div>{currentUser?.name}</div>;\n}\n"],
  ["memoria", false, "cliente de API do navegador, numa pasta api", "src/api/client.ts", "import axios from \"axios\";\nlet currentUser = null;\nexport async function login(email, senha) {\n  const { data } = await axios.post(\"/login\", { email, senha });\n  currentUser = data.user;\n  return currentUser;\n}\n"],
  ["cache", false, "perfil público buscado pelo nome", "app/api/users/[username]/route.ts", "export async function GET(_req: Request, ctx: { params: { username: string } }) {\n  const perfil = await getUser(ctx.params.username);\n  if (!perfil) return new Response(\"Not found\", { status: 404 });\n  return Response.json({ nome: perfil.nome, bio: perfil.bio }, {\n    headers: { \"Cache-Control\": \"public, s-maxage=300\" },\n  });\n}\n"],
  ["cache", false, "o cache é do arquivo enviado, não da resposta", "app/api/avatar/route.ts", "export async function POST(request: Request) {\n  const user = await getUser(request);\n  if (!user) return new Response(\"Unauthorized\", { status: 401 });\n  await fetch(`${STORAGE_URL}/avatars/${user.id}.png`, {\n    method: \"PUT\",\n    headers: { \"Cache-Control\": \"public, max-age=31536000\" },\n    body: await request.arrayBuffer(),\n  });\n  return Response.json({ ok: true });\n}\n"],
  ["memoria", false, "a conta da própria plataforma", "server/pagamento.ts", "let platformAccountId: string | null = null;\n\nexport async function getPlatformAccount() {\n  if (!platformAccountId) {\n    const { data } = await stripe.accounts.retrieve();\n    platformAccountId = data.id;\n  }\n  return platformAccountId;\n}\n"],
  ["memoria", false, "usuário do banco vindo do ambiente", "app.py", "import os\nfrom fastapi import FastAPI\n\napp = FastAPI()\ndb_user = None\n\ndef init_config():\n    global db_user\n    db_user = os.environ.get(\"DB_USER\")\n"],
  ["memoria", true, "em duas linhas", "app/api/me/route.ts", "let currentUser: unknown = null;\n\nexport async function GET(request: Request) {\n  const user = await getUser(request);\n  if (!user) return new Response(\"Unauthorized\", { status: 401 });\n  currentUser = user;\n  return Response.json(currentUser);\n}\n"],
  ["memoria", true, "Hono com jwtPayload", "src/index.ts", "import { Hono } from \"hono\";\nlet currentUser: unknown = null;\nconst app = new Hono();\napp.use(\"*\", async (c, next) => {\n  currentUser = c.get(\"jwtPayload\");\n  await next();\n});\napp.get(\"/me\", (c) => c.json(currentUser));\nexport default app;\n"],
  ["cache", true, "\"private\" na consulta não protege a resposta", "app/api/notas/route.ts", "export async function GET(request: Request) {\n  const user = await getUser(request);\n  if (!user) return new Response(\"Unauthorized\", { status: 401 });\n  const notas = await db.note.findMany({\n    where: { userId: user.id, visibility: \"private\" },\n  });\n  return Response.json(notas, {\n    headers: { \"Cache-Control\": \"public, s-maxage=300\" },\n  });\n}\n"],
  ["memoria", true, "dicionário do arquivo, em Python", "app.py", "from fastapi import FastAPI, Request\n\napp = FastAPI()\nstate = {}\n\n@app.get(\"/me\")\nasync def me(request: Request):\n    state[\"user\"] = request.session.get(\"user\")\n    return state[\"user\"]\n"],
  ["memoria", true, "FastAPI: entrou e ficou na variável", "main.py", "from fastapi import FastAPI\napp = FastAPI()\nusuario = None\n\n@app.post(\"/entrar\")\ndef entrar(dados: Login):\n    global usuario\n    usuario = db.query(Usuario).filter(Usuario.email == dados.email).first()\n    return {\"ok\": True}\n"],
  ["memoria", false, "dicionário com uma chave por pessoa, em Python", "app.py", "from flask import Flask, request\nsessoes = {}\n@app.route('/entrar')\ndef entrar():\n    sessoes[request.cookies['sid']] = request.form['email']\n    return 'ok'\n"],
];
test("os casos que quebravam a primeira versão", () => {
  for (const [r, quer, nome, f, s] of CASOS) assert.equal((r === "cache" ? contaNoCache : pessoaNaMemoria)(s, f), quer, nome);
});

test("as duas aparecem no relatório, com arquivo e conserto, em português e em inglês", async () => {
  const proj = { ".gitignore": ".env*\n", "server/index.js": "let currentUser = null;\napp.use(async (req, res, next) => {\n  currentUser = await verifyToken(req.headers.authorization);\n  next();\n});\napp.get(\"/api/eu\", (req, res) => {\n  res.setHeader(\"Cache-Control\", \"public, max-age=300\");\n  res.json(req.user);\n});\n" };
  for (const en of [false, true]) {
    opcoes.en = en;
    const rel = new Relatorio();
    await confere(new ProjetoMemoria(proj), {}, rel, { semRede: true });
    for (const id of ["pessoa-na-memoria", "conta-no-cache"]) {
      const i = rel.itens.find((x) => x.id === id);
      assert.equal(i?.nivel, "avisa", id); assert.match(i.detalhe, /server\/index\.js/); assert.ok(i.conserto.length > 40);
    }
  }
  opcoes.en = false;
});

test("texto hostil não prende a leitura", () => {
  const t0 = Date.now(), lixo = `let currentUser;\n${"  currentUser = ".repeat(20000)}\n${"(".repeat(50000)}\n${"const a = {".repeat(20000)}`;
  pessoaNaMemoria(lixo, "server/a.js"); contaNoCache(`getUser(\n${lixo}`, "server/a.js"); pessoaNaMemoria(`from flask import a\n${"  global usuario\n".repeat(5000)}`, "a.py");
  for (const p of ["\n", "let user;\n", "  user = req.user;\n", "const user = {\n", "  global user\n"]) for (const f of ["server/a.js", "a.py"]) {
    const muito = p.repeat(200_000 / p.length);
    pessoaNaMemoria(muito, f); contaNoCache(muito, f); pessoaNaMemoria(`from flask import a\nlet user;\n${muito}`, f);
  }
  assert.ok(Date.now() - t0 < 3000, `${Date.now() - t0} ms`);
});
