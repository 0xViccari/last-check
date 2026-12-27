// O mapa das entradas: acha cada jeito de escrever rota, diz o que viu, e só avisa quem guardou o mapa.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { compara, entradas, guarda, MAPA } from "../lib/mapa.mjs";
import { projeto } from "./ajuda.mjs";

const CLI = fileURLToPath(new URL("../security-test.mjs", import.meta.url));
const ver = (textos) => Object.fromEntries(entradas(new ProjetoMemoria(textos)).map((x) => [x.chave, x.ve]));
const FECHADA = "import { auth } from '@/auth';\nexport async function POST(req) {\n  const s = await auth();\n  if (!s) return Response.json({}, { status: 401 });\n  return Response.json({ ok: true });\n}\n";
const ABERTA = "export async function POST(req) {\n  const b = await req.json();\n  await db.pedido.create({ data: b });\n  return Response.json({ ok: true });\n}\n";

test("Next: rota, grupo de pasta, ação e conferência feita por outra função", () => {
  const r = ver({
    "app/(loja)/api/pedido/[id]/route.ts": FECHADA, "app/api/contato/route.ts": ABERTA,
    "lib/porteiro.ts": "export async function exigeDono() {\n  const s = await auth();\n  if (!s) throw new Error('x');\n  return s;\n}\n",
    "app/acoes.ts": "\"use server\";\nexport async function apagarConta(id) {\n  await exigeDono();\n  await db.conta.delete(id);\n}\nexport async function assinarBoletim(email) {\n  await db.lista.create(email);\n}\n",
  });
  assert.equal(r["POST /api/pedido/[id]"], "login"); assert.equal(r["POST /api/contato"], "");
  assert.equal(r["ação apagarConta (app/acoes.ts)"], "login"); assert.equal(r["ação assinarBoletim (app/acoes.ts)"], "");
});

test("buscar uma pessoa, ver se o e-mail existe e gerar um link não são conferência", () => {
  const de = (c) => Object.values(ver({ "app/api/x/route.ts": `export async function POST(req) {\n  ${c}\n  return Response.json({});\n}\n` }))[0];
  for (const c of ["const u = await db.getUser(id);", "const u = await getUser(id);", "const ja = await checkUserExists(email);", "const a = createHmac('sha256', S).update('x').digest('hex');", "const s = await criaSessaoDePagamento(req);", "const { isOwner } = await req.json();", "if (r.status === 403) avisa();"]) assert.equal(de(c), "", c);
  for (const c of ["const { data } = await supabase.auth.getUser();", "const u = await getUser(req);", "const s = await getSession();", "const t = await getToken({ req });", "await requireUser();", "await checkAdmin(req);"]) assert.equal(de(c), "login", c);
  assert.equal(de("const a = createHmac('sha256', S).update(b).digest('hex');\n  if (a !== sig) return erro();"), "assinatura");
});

test("Next: o middleware conta só para o que o matcher cobre", () => {
  const m = (x) => `import { auth } from './auth';\nexport default auth((req) => { if (!req.auth) return Response.redirect('/entrar'); });\nexport const config = { matcher: [${x}] };\n`;
  const r = ver({ "middleware.ts": m("'/api/admin/:path*'"), "app/api/admin/apagar/route.ts": ABERTA, "app/api/contato/route.ts": ABERTA });
  assert.equal(r["POST /api/admin/apagar"], "login"); assert.equal(r["POST /api/contato"], "");
});

test("Express: prefixo de outro arquivo, conferência na rota e no grupo", () => {
  const r = ver({
    "server.js": "const express = require('express');\nconst app = express();\nconst pedidos = require('./rotas/pedidos');\napp.use('/api/pedidos', pedidos);\napp.get('/saude', (req, res) => res.send('ok'));\n",
    "rotas/pedidos.js": "const express = require('express');\nconst router = express.Router();\nrouter.get('/publico', (req, res) => res.json([]));\nrouter.post('/', requireAuth, (req, res) => res.json({}));\nmodule.exports = router;\n",
  });
  assert.deepEqual(r, { "GET /api/pedidos/publico": "", "GET /saude": "", "POST /api/pedidos": "login" });
});

test("aviso de pagamento com assinatura, Python e Laravel", () => {
  const r = ver({
    "app/api/webhook/route.ts": "export async function POST(req) {\n  const e = stripe.webhooks.constructEvent(await req.text(), req.headers.get('stripe-signature'), S);\n  return Response.json({});\n}\n",
    "main.py": "from fastapi import FastAPI, Depends\napp = FastAPI()\n\n@app.get('/eu')\ndef eu(u = Depends(get_current_user)):\n    return u\n\n@app.post('/contato')\ndef contato(x: dict):\n    return x\n",
    "routes/web.php": "<?php\nRoute::middleware(['auth'])->group(function () {\n    Route::get('/painel', [P::class, 'ver']);\n});\nRoute::post('/contato', [C::class, 'cria']);\n",
  });
  assert.equal(r["POST /api/webhook"], "assinatura"); assert.equal(r["GET /eu (main.py)"], "login"); assert.equal(r["POST /contato (main.py)"], "");
  assert.equal(r["GET /painel"], "login"); assert.equal(r["POST /contato"], "");
});

test("teste e script do projeto não são entrada, e nome estranho não quebra a comparação", () => {
  assert.deepEqual(ver({ "app/api/x/route.test.ts": ABERTA, "scripts/api/route.ts": ABERTA }), {});
  const l = entradas(new ProjetoMemoria({ "app/api/contato/route.ts": ABERTA }));
  assert.equal(compara(l, "nada"), null); assert.equal(compara(l, "{}"), null); assert.equal(compara(l, "[]"), null); assert.equal(compara(l, "null"), null);
  assert.equal(compara([{ chave: "constructor", ve: "" }], '{"entradas":{}}').novas.length, 1);
  assert.deepEqual(compara(l, guarda(l)), { novas: [], perdeu: [], sumiram: [] });
});

test("sem mapa guardado, nada muda; com ele, entrada nova e conferência perdida avisam e não travam", () => {
  const p = projeto({ "package.json": { name: "loja" }, "app/api/pedido/route.ts": FECHADA });
  try {
    assert.ok(!p.roda().itens.some((i) => i.id.startsWith("mapa")));
    const m = spawnSync(process.execPath, [CLI, `--pasta=${p.raiz}`, "--mapa", "--lang=pt"], { encoding: "utf8" });
    assert.equal(m.status, 0); assert.match(m.stdout, /1 entrada, 0 sem conferência à vista/);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(p.raiz, MAPA), "utf8")), { entradas: { "POST /api/pedido": "login" } });
    assert.equal(p.roda().nivel("mapa"), "ok");
    p.poe({ "app/api/pedido/route.ts": ABERTA, "app/api/apagar/route.ts": ABERTA });
    const r = p.roda();
    assert.equal(r.nivel("mapa:perdeu"), "avisa"); assert.match(r.item("mapa:perdeu").detalhe, /POST \/api\/pedido · app\/api\/pedido\/route\.ts:1/);
    assert.equal(r.nivel("mapa:nova"), "avisa"); assert.match(r.item("mapa:nova").detalhe, /POST \/api\/apagar/);
    const de = spawnSync(process.execPath, [CLI, `--pasta=${p.raiz}`, "--map", "--lang=en"], { encoding: "utf8" });
    assert.match(de.stdout, /1 new, 1 lost their check, 0 gone/); assert.equal(p.roda().nivel("mapa"), "ok");
    p.poe({ [MAPA]: "quebrado" }); assert.equal(p.roda().nivel("mapa"), "avisa");
  } finally { p.fim(); }
});

test("--mapa não aceita endereço junto, e pasta sem servidor diz o que fazer", () => {
  assert.equal(spawnSync(process.execPath, [CLI, "--mapa", "https://a.com"], { encoding: "utf8" }).status, 2);
  const p = projeto({ "index.html": "<h1>oi</h1>" });
  try { const r = spawnSync(process.execPath, [CLI, `--pasta=${p.raiz}`, "--mapa", "--lang=pt"], { encoding: "utf8" }); assert.equal(r.status, 2); assert.match(r.stderr, /Não achei endereço/); assert.ok(!fs.existsSync(path.join(p.raiz, MAPA))); } finally { p.fim(); }
});
