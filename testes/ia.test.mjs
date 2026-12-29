// O app que usa IA paga. Cada regra tem o par errado e o certo, e o certo não pode ser acusado.
import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { FALHA } from "../lib/falhas.mjs";
import { ia } from "../lib/ia.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { risco } from "../lib/riscos.mjs";

opcoes.en = false;
const roda = (textos, cfg = {}) => { const rel = new Relatorio(); ia(new ProjetoMemoria(textos), cfg, rel); return rel; };
const nivel = (textos, id, cfg) => roda(textos, cfg).itens.find((i) => i.id === id)?.nivel;
const R = "app/api/chat/route.ts";
const rota = (miolo, topo = "") => `import { auth } from "@/lib/auth";\n${topo}export async function POST(req: Request) {\n  const eu = await auth();\n  if (!eu) return new Response("", { status: 401 });\n${miolo}\n}\n`;
const CHAMA = "  const { messages } = await req.json();\n  return streamText({ model: openai('gpt-5-mini'), messages }).toTextStreamResponse();";

test("quem tem conta usa a IA à vontade: só acusa se ninguém conta o uso no projeto inteiro", () => {
  assert.equal(nivel({ [R]: rota(CHAMA) }, "ia-sem-cota"), "avisa");
  assert.equal(nivel({ [R]: rota(CHAMA) }, "ia-gasto"), undefined);
  assert.equal(nivel({ [R]: rota(CHAMA) }, "ia-sem-cota", { aceitos: { [`ia-sem-cota:${R}`]: "teto no painel" } }), undefined);
  for (const outro of [{ "lib/uso.ts": "export const MAX_MESSAGES = 20;" }, { "package.json": '{"dependencies":{"@upstash/ratelimit":"2.0.0"}}' }, { "supabase/migrations/1.sql": "create table usage_logs (id int);" }, { "lib/planos.ts": "export const plano = { mensagensPorDia: 20 }; const limiteDiario = 20;" }, { "lib/x.ts": "const user = { credits: 10 };" },
    { "lib/chave.ts": "const chave = req.headers.get('x-openai-key');" }]) {
    assert.equal(nivel({ [R]: rota(CHAMA), ...outro }, "ia-sem-cota"), undefined, JSON.stringify(outro));
    assert.equal(nivel({ [R]: rota(CHAMA), ...outro }, "ia-gasto"), "ok", JSON.stringify(outro));
  }
  // Palavra parecida não é limite: texto da instrução, chave do servidor, orçamento de raciocínio.
  for (const x of ["const REGRAS = 'Your knowledge is limited. Avoid too many words.';", "const k = Deno.env.get('OPENAI_API_KEY');", "const providerOptions = { thinking: { budgetTokens: 2000 } };"]) assert.equal(nivel({ [R]: rota(CHAMA), "lib/x.ts": x }, "ia-sem-cota"), "avisa", x);
  assert.equal(nivel({ "app/api/cron/resumo/route.ts": rota(CHAMA) }, "ia-sem-cota"), undefined); // não é a pessoa que chama
  const py = "@app.post('/chat')\nasync def chat(p: Pergunta, eu=Depends(get_current_user)):\n    r = client.chat.completions.create(model='gpt-5-mini', messages=[{'role': 'user', 'content': p.texto}])\n    return r\n";
  assert.equal(nivel({ "app/main.py": py }, "ia-sem-cota"), "avisa");
  assert.equal(nivel({ "app/main.py": py, "app/limite.py": "limiter = Limiter(key_func=quem)\n" }, "ia-sem-cota"), undefined);
  assert.equal(roda({ "src/index.ts": "export const soma = (a, b) => a + b;" }).itens.length, 0); // projeto sem IA não ganha linha
});

test("a IA que chama ferramenta precisa de um número máximo de voltas", () => {
  const f = "src/agente.ts", ruim = (cabeca, extra = "", fim = "}") => `export async function agente(messages) {\n  let r;\n  ${cabeca} {\n    r = await client.messages.create({ model: "m", max_tokens: 1024, messages, tools });\n    if (r.stop_reason !== "tool_use") break;\n    messages.push({ role: "user", content: await usa(r) });${extra}\n  ${fim}\n}\n`;
  for (const c of ["while (true)", "while(1)", "for (;;)", "while (r?.stop_reason === \"tool_use\" || !r)"]) assert.equal(nivel({ [f]: ruim(c) }, "ia-sem-fim"), "avisa", c);
  assert.equal(nivel({ [f]: ruim("do", "", "} while (r.stop_reason === \"tool_use\");") }, "ia-sem-fim"), "avisa");
  for (const c of ["for (let i = 0; i < 10; i++)", "while (voltas < 10)", "while (true && passo < MAX)"]) assert.equal(nivel({ [f]: ruim(c) }, "ia-sem-fim"), undefined, c);
  for (const x of ["\n    if (++n > 10) break;", "\n    if (Date.now() > fim) break;", "\n    signal.throwIfAborted(); if (signal.aborted) break;"]) assert.equal(nivel({ [f]: ruim("while (true)", x) }, "ia-sem-fim"), undefined, x);
  // Conversa no terminal: a cada volta alguém digita. Fila de trabalho: cada volta é um pedido, não a IA chamando a si mesma.
  assert.equal(nivel({ [f]: "while (true) { const q = await rl.question('> '); const r = await client.messages.create({ messages: [q], tools }); if (r.stop_reason === 'tool_use') usa(r); }" }, "ia-sem-fim"), undefined);
  assert.equal(nivel({ [f]: "while (true) { const p = await fila.proximo(); await client.messages.create({ messages: [p] }); }" }, "ia-sem-fim"), undefined);
  const py = (cond, extra = "") => `def agente(messages):\n    while ${cond}:\n        r = client.messages.create(model="m", max_tokens=1024, messages=messages, tools=tools)\n        if r.stop_reason != "tool_use":\n            return r\n        messages.append(usa(r))\n${extra}\n\ndef outra():\n    max_voltas = 3\n`;
  assert.equal(nivel({ "agente.py": py("True") }, "ia-sem-fim"), "avisa");
  assert.equal(nivel({ "agente.py": py("True", "        n += 1\n        if n > 10: break") }, "ia-sem-fim"), undefined);
  assert.equal(nivel({ "agente.py": py("voltas < 10") }, "ia-sem-fim"), undefined);
});

test("o modelo, a instrução e o tamanho não vêm do navegador", () => {
  const cota = { "lib/uso.ts": "export const limite = 20;" }, diz = (miolo, topo) => nivel({ [R]: rota(miolo, topo), ...cota }, "ia-do-visitante");
  for (const ruim of [
    "  const { messages, model } = await req.json();\n  return streamText({ model: openai(model), messages }).toTextStreamResponse();",
    "  const { messages, model } = await req.json();\n  return Response.json(await openai.chat.completions.create({ model, messages }));",
    "  const { messages, system } = await req.json();\n  return streamText({ model: openai('gpt-5-mini'), system, messages }).toTextStreamResponse();",
    "  const body = await req.json();\n  return Response.json(await openai.chat.completions.create({ model: body.model ?? 'gpt-5-mini', messages: body.messages }));",
    "  const { messages, maxTokens } = await req.json();\n  return Response.json(await client.messages.create({ model: 'm', max_tokens: maxTokens, messages }));"]) assert.equal(diz(ruim), "avisa", ruim);
  for (const certo of [CHAMA,
    "  const { messages, model } = await req.json();\n  if (!MODELOS.includes(model)) return new Response('', { status: 400 });\n  return streamText({ model: openai(model), messages }).toTextStreamResponse();",
    "  const { messages, model } = await req.json();\n  return streamText({ model: openai(MODELOS[model] ?? 'gpt-5-mini'), messages }).toTextStreamResponse();",
    "  const { messages, model } = await req.json();\n  return streamText({ model: escolhe(model), messages, system: REGRAS }).toTextStreamResponse();".replace("escolhe(", "getModel("),
    "  const { messages, model } = await req.json();\n  await db.conversa.create({ data: { model } });\n  return streamText({ model: openai('gpt-5-mini'), messages }).toTextStreamResponse();",
    "  const { messages, model, apiKey } = await req.json();\n  return streamText({ model: createOpenAI({ apiKey })(model), messages }).toTextStreamResponse();"]) assert.equal(diz(certo), undefined, certo);
});

test("a busca da IA separa os textos de cada cliente", () => {
  const tabela = "create table public.trechos (id bigint primary key, user_id uuid not null, texto text, vetor vector(1536));\nalter table public.trechos enable row level security;\n";
  const funcao = (extra = "", onde = "") => `create or replace function busca_trechos(pergunta vector(1536), quantos int) returns setof trechos language sql ${extra} as $$\n  select * from trechos ${onde} order by vetor <=> pergunta limit quantos;\n$$;\n`;
  const M = "supabase/migrations/1.sql", app = { "lib/busca.ts": "const { data } = await supabase.rpc('busca_trechos', { pergunta: embedding });" };
  const diz = (sql, mais = app) => nivel({ [M]: sql, ...mais }, "busca-de-todos");
  assert.equal(diz(tabela + funcao("security definer")), "avisa");
  assert.equal(diz(tabela + funcao()), undefined); // a RLS vale
  assert.equal(diz(tabela + funcao("security definer", "where user_id = auth.uid()")), undefined);
  assert.equal(diz(tabela + funcao("security definer") + "revoke execute on function busca_trechos from anon, authenticated;"), undefined);
  assert.equal(diz(tabela.replace("user_id uuid not null, ", "") + funcao("security definer")), undefined); // os textos são de todos
  assert.equal(diz(tabela + funcao("security definer") + funcao("security definer", "where user_id = auth.uid()")), undefined); // vale a última
  assert.equal(diz(tabela + funcao("security definer", "where arquivo_id = any(arquivos)")), undefined); // quem chama escolhe os arquivos
  const mestre = (fim) => ({ "app/api/busca/route.ts": `const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY);\nconst { data } = await db.rpc('busca_trechos', { pergunta: embedding, quantos: 5 })${fim};` });
  assert.equal(diz(tabela + funcao(), mestre("")), "avisa");
  assert.equal(diz(tabela + funcao(), mestre(".eq('user_id', eu.id)")), undefined);

  const guarda = "import { Pinecone } from '@pinecone-database/pinecone';\nawait index.upsert([{ id, values, metadata: { userId, texto } }]);", busca = (x) => `import { Pinecone } from '@pinecone-database/pinecone';\nconst r = await index.query({ vector, topK: 5, includeMetadata: true${x} });`;
  const vetor = (g, b) => nivel({ "lib/guarda.ts": g, "lib/busca.ts": b }, "busca-de-todos");
  assert.equal(vetor(guarda, busca("")), "avisa");
  assert.equal(vetor(guarda, busca(", filter: { userId }")), undefined);
  assert.equal(vetor(guarda.replace("userId, ", ""), busca("")), undefined); // ninguém disse que o texto tem dono
  assert.equal(vetor(guarda.replace("index.", "index.namespace(userId)."), busca("").replace("index.", "index.namespace(userId).")), undefined);
  const py = (x) => `import chromadb\ncol.add(documents=d, metadatas=[{"user_id": u}], ids=i)\ndef busca(q):\n    return col.query(query_embeddings=[q], n_results=5${x})\n`;
  assert.equal(nivel({ "busca.py": py("") }, "busca-de-todos"), "avisa");
  assert.equal(nivel({ "busca.py": py(', where={"user_id": u}') }, "busca-de-todos"), undefined);
});

test("cada regra nova diz a falha e o risco, nas duas línguas", () => {
  for (const id of ["ia-sem-cota", "ia-sem-fim", "ia-do-visitante", "busca-de-todos"]) {
    assert.equal(FALHA[id]?.length, 2, id); assert.ok(risco(id), id);
    assert.ok(FALHA[id].every((x) => x.length <= 60), id);
  }
});

test("arquivo feito para travar não prende", () => {
  const pedacos = ["while (true) { ", "do { ", "for (;;) ", "create function a(", "create table a (user_id ", "const { model } = await req.json(); ", "metadata: { a, ", ".query({ topK ", "while a:\n", "streamText({ ", "as $$ <=> ", "body.model ", "const body = await req.json(); "];
  for (const p of pedacos) for (const f of [R, "a.py", "supabase/migrations/a.sql"]) {
    const topo = f.endsWith(".py") ? "import chromadb\nclient.messages.create(\n" : f.endsWith(".sql") ? "a <=> b;\n" : "streamText({ messages }); pinecone; metadata: { userId };\n", a = performance.now();
    roda({ [f]: topo + p.repeat(Math.ceil(200_000 / p.length)), "lib/x.ts": "streamText({}); embedding" }); const ms = performance.now() - a;
    assert.ok(ms < 1500, `${Math.round(ms)} ms em ${p} (${f})`);
  }
});
