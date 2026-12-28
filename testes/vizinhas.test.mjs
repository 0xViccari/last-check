// A entrada que destoa das vizinhas: nenhuma linha dela parece errada, só a comparação mostra. E o que não pode virar alarme.
import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { confere } from "../lib/confere.mjs";
import { destoam, entradas } from "../lib/mapa.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";

const acha = (textos) => destoam(entradas(new ProjetoMemoria(textos))).map((x) => x.chave);
const rotas = (l) => `const express = require("express");\nconst router = express.Router();\n${l.map(([met, url, login]) => `router.${met}("${url}", ${login ? "requireAuth, " : ""}async (req, res) => { await db.muda(req.body); res.json({}); });\n`).join("")}module.exports = router;\n`;
const BASE = [["get", "/pedidos", 1], ["post", "/pedidos", 1], ["put", "/pedidos/:id", 1], ["post", "/pedidos/:id/pagar", 1]];

test("a rota que apaga sem a conferência das outras é apontada", () => {
  assert.deepEqual(acha({ "rotas/pedidos.js": rotas([...BASE, ["delete", "/pedidos/:id", 0]]) }), ["DELETE /pedidos/:id"]);
  assert.deepEqual(acha({ "rotas/pedidos.js": rotas([...BASE, ["delete", "/pedidos/:id", 1]]) }), []);
});

test("Next: rota da mesma pasta e ação do mesmo arquivo", () => {
  const F = "import { auth } from '@/auth';\nexport async function POST(req) {\n  const s = await auth();\n  if (!s) return Response.json({}, { status: 401 });\n  await db.x.create({});\n  return Response.json({});\n}\n", A = "export async function POST(req) {\n  await db.x.delete({ where: { id: (await req.json()).id } });\n  return Response.json({});\n}\n";
  const r = { "app/api/loja/criar/route.ts": F, "app/api/loja/mudar/route.ts": F, "app/api/loja/preco/route.ts": F, "app/api/loja/estoque/route.ts": F };
  assert.deepEqual(acha({ ...r, "app/api/loja/apagar/route.ts": A }), ["POST /api/loja/apagar"]);
  assert.deepEqual(acha({ ...r, "app/api/outra/apagar/route.ts": A }), [], "outra pasta não é vizinha");
  const acoes = `"use server";\n${["criar", "mudar", "mover", "arquivar"].map((n) => `export async function ${n}Conta(id) {\n  await exigeDono();\n  await db.conta.update(id);\n}\n`).join("")}export async function apagarConta(id) {\n  await db.conta.delete(id);\n}\n`;
  assert.deepEqual(acha({ "app/acoes.ts": acoes, "lib/p.ts": "export async function exigeDono() {\n  const s = await auth();\n  if (!s) throw new Error('x');\n}\n" }), ["ação apagarConta (app/acoes.ts)"]);
});

test("aberta por natureza, só leitura, poucas vizinhas ou várias abertas: não acusa", () => {
  for (const u of ["/login", "/cadastro", "/webhook/pix", "/contato", "/recuperar-senha", "/saude", "/busca"]) assert.deepEqual(acha({ "rotas/a.js": rotas([...BASE, ["post", u, 0]]) }), [], u);
  assert.deepEqual(acha({ "rotas/a.js": rotas([...BASE, ["get", "/produtos", 0]]) }), []);
  assert.deepEqual(acha({ "rotas/a.js": rotas([...BASE.slice(0, 3), ["delete", "/pedidos/:id", 0]]) }), []);
  assert.deepEqual(acha({ "rotas/a.js": rotas([...BASE, ["delete", "/a", 0], ["post", "/b", 0], ["put", "/c", 0]]) }), []);
  const p = "import prisma from './p';\nexport default async function handle(req, res) {\n  if (req.method !== \"GET\") return res.status(405).end();\n  res.json(await prisma.nota.findMany());\n}\n", c = "import prisma from './p';\nexport default async function handle(req, res) {\n  const s = await getServerSession(req, res);\n  if (!s) return res.status(401).end();\n  res.json(await prisma.nota.create({}));\n}\n";
  assert.deepEqual(acha({ ...Object.fromEntries(["a", "b", "c", "d"].map((n) => [`pages/api/notas/${n}.ts`, c])), "pages/api/notas/lista.ts": p }), [], "só aceita GET");
});

test("na rodada comum ela avisa, com endereço e a conta, e nunca trava", async () => {
  opcoes.en = false;
  const rel = new Relatorio();
  await confere(new ProjetoMemoria({ ".gitignore": ".env*\n", "rotas/pedidos.js": rotas([...BASE, ["delete", "/pedidos/:id", 0]]) }), {}, rel, { semRede: true, soSeguranca: true });
  const i = rel.itens.find((x) => x.id === "vizinha");
  assert.equal(i.nivel, "avisa"); assert.equal(i.detalhe, "rotas/pedidos.js:7"); assert.match(i.conserto, /4 das 5 entradas/);
});
