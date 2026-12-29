// O que uma pessoa encontra na primeira vez. Cada caso daqui já deu errado um dia.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { argumentos, emIngles, emPortugues } from "../lib/argumentos.mjs";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { agrupa, confere } from "../lib/confere.mjs";
import { LEITORES } from "../lib/dependencias.mjs";
import { DEFEITOS, loja } from "../lib/exemplo.mjs";
import { FALHA, JA_DIZ } from "../lib/falhas.mjs";
import { ignorados, ProjetoMemoria } from "../lib/memoria.mjs";
import { defeitosTela } from "../lib/pagina.mjs";
import { modelo } from "../lib/provas.mjs";

const CLI = fileURLToPath(new URL("../security-test.mjs", import.meta.url));
const roda = (...a) => { const r = spawnSync(process.execPath, [CLI, "--lang=pt", ...a], { encoding: "utf8", cwd: os.tmpdir() }); return { codigo: r.status, texto: r.stdout + r.stderr }; };
/** Projeto na memória, sem git e sem rede: rápido, e é o mesmo caminho que o navegador usa. */
async function olha(textos, { cfg = {}, ...op } = {}) {
  opcoes.en = false;
  const rel = new Relatorio();
  await confere(new ProjetoMemoria({ ".gitignore": ".env*\n", ...textos }, op), cfg, rel, { semRede: true });
  return { itens: rel.itens, de: (id) => rel.itens.find((i) => i.id === id), injecoes: rel.itens.filter((i) => i.id.startsWith("inj:")).map((i) => i.detalhe) };
}
const PACOTE = (d) => JSON.stringify({ dependencies: d });

test("opção com espaço, sem nome de arquivo ou com erro de digitação", () => {
  assert.deepEqual(argumentos(["--lang", "en", "--html", "--pasta", "x y"]).args, ["--lang=en", "--html=security-test.html", "--pasta=x y"]);
  assert.deepEqual(argumentos(["--html", "r.html", "https://a.com"]).args, ["--html=r.html", "https://a.com"]);
  assert.deepEqual(argumentos(["--html", "https://a.com/x.html"]).args, ["--html=security-test.html", "https://a.com/x.html"]);
  assert.deepEqual(argumentos(["--ofline"]).estranha, { nome: "--ofline", perto: "offline" });
  assert.equal(argumentos(["--zzzzzzzzzz"]).estranha.perto, "");
  const r = roda("--ofline"); assert.equal(r.codigo, 2); assert.match(r.texto, /--offline\?/);
});

test("exemplo: roda sem projeto, trava, e consertado deixa de travar", async () => {
  const r = roda("exemplo", "--offline");
  assert.equal(r.codigo, 1); assert.match(r.texto, /Chave escrita no código: Stripe em app\/pagar\.ts/); assert.doesNotMatch(r.texto, /sk_live/);
  const conta = async (ids) => { const l = loja(ids); return (await olha(l.textos, { cfg: l.cfg })).itens.filter((i) => i.nivel === "trava" || i.id.startsWith("inj:")).length; };
  assert.equal(await conta([]), 3);
  for (const d of DEFEITOS) assert.equal(await conta([d.id]), 2, d.id);
  assert.equal(await conta(DEFEITOS.map((d) => d.id)), 0);
});

test("o nome do problema diz o problema, e todo id que acusa tem nome", async () => {
  const { de } = await olha({ "a.ts": `const k = "${["sk", "live", "9fK2mQ7xT4bV8nR3pL6s"].join("_")}"` });
  assert.equal(de("segredo-arquivos").item, "Chave escrita no código");
  // Todo id literal passado a nota() nas partes, e os das tabelas de regra
  const pasta = new URL("../lib/", import.meta.url), ids = new Set();
  for (const f of fs.readdirSync(pasta)) {
    const s = fs.readFileSync(new URL(f, pasta), "utf8");
    for (const m of s.matchAll(/\bnota\((?:[\w()]+,\s*)?"([a-z][\w:-]+)",\s*(?:t\(|\[)/g)) ids.add(m[1]);
    if (/regras|codigo/.test(f)) for (const m of s.matchAll(/^ {2}\[[A-Z]+, "([a-z][\w-]+)",/gm)) ids.add(m[1]);
  }
  assert.ok(ids.size > 60, `só achei ${ids.size}`);
  for (const id of ids) if (!JA_DIZ.test(id) && !["dependencias", "codigo", "injecao", "ia-instrucoes", "ia-gasto", "skill-programas", "skill-permissao", "skill-enderecos"].includes(id)) assert.ok(FALHA[id], `falta o nome do problema: ${id}`);
  for (const [id, par] of Object.entries(FALHA)) assert.equal(par.length, 2, id);
});

test("o mesmo problema em oito lugares vira uma linha", () => {
  const itens = Array.from({ length: 8 }, (_, i) => ({ grupo: "g", id: `inj:a.js:${i}`, item: "SQL", nivel: "avisa", detalhe: `a.js:${i}`, conserto: "x" }));
  const [um, ...resto] = agrupa(itens);
  assert.equal(resto.length, 0); assert.equal(um.vezes, 8); assert.match(um.detalhe, /a\.js:4 \+3$/);
});

test("Gemini: chave no navegador e escrita no código; mapa e Firebase não contam", async () => {
  const aiza = `AIza${"SyB7kQ2mX9vT4nR8pL3wZ6cF1hJ5dG0sYtU"}`;
  assert.equal((await olha({ "src/ia.ts": `const ai = new GoogleGenAI({ apiKey: "${aiza}" })` })).de("segredo-arquivos").nivel, "trava");
  assert.equal((await olha({ "src/firebase.ts": `initializeApp({ apiKey: "${aiza}" })` })).de("segredo-arquivos").nivel, "ok");
  const r = await olha({ "src/ia.ts": "const k = process.env.NEXT_PUBLIC_GEMINI_API_KEY;\nconst ai = new GoogleGenAI({ apiKey: k });" });
  assert.equal(r.de("ia-navegador").nivel, "trava"); assert.equal(r.de("nome-publico").nivel, "trava");
  assert.equal((await olha({ "src/ia.ts": "const k = process.env.GEMINI_API_KEY;\nconst ai = new GoogleGenAI({ apiKey: k });" })).de("ia-navegador"), undefined);
});

test("Vite e Lovable: a página é uma casca, então quem responde são os componentes", async () => {
  const casca = { "index.html": '<!doctype html><html lang="pt-BR"><head><title>Loja</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>' };
  const ruim = await olha({ ...casca, "src/App.tsx": 'export default () => <main><img src="a.png" onClick={() => abre(1 > 0)} /><a href="#">x</a><p>Lorem ipsum dolor</p></main>' });
  for (const id of ["alt", "link-vazio", "rascunho"]) assert.equal(ruim.de(id)?.nivel, "avisa", id);
  const bom = await olha({ ...casca, "src/App.tsx": 'export default (p) => <main><img src="a.png" onClick={() => abre(1 > 0)} alt="Camiseta" /><img {...p} /><a href="#" onClick={abre}>x</a></main>' });
  for (const id of ["alt", "link-vazio", "rascunho"]) assert.equal(bom.de(id)?.nivel, "ok", id);
  assert.equal(bom.de("campo"), undefined, "não olhou campo: não pode dizer que está certo");
  assert.deepEqual(defeitosTela("/* <img src=x> */"), {});
});

test("trava do Bun e do Deno, e trava maior que 3 MB", async () => {
  const le = (f, s) => LEITORES.find(([re]) => re.test(f))[2](s);
  assert.deepEqual(le("bun.lock", '{\n  "packages": {\n    "next": ["next@16.5.3", "", {}, "sha"],\n    "@a/b": ["@a/b@1.2.3", "", {}, "sha"],\n  }\n}'), [{ n: "next", v: "16.5.3" }, { n: "@a/b", v: "1.2.3" }]);
  assert.deepEqual(le("deno.lock", '{"npm":{"chalk@5.3.0":{},"@a/b@1.0.0_react@19.0.0":{}}}'), [{ n: "chalk", v: "5.3.0" }, { n: "@a/b", v: "1.0.0" }]);
  const { Projeto } = await import("../lib/base.mjs"), raiz = fs.mkdtempSync(path.join(os.tmpdir(), "trava-"));
  try { fs.writeFileSync(path.join(raiz, "yarn.lock"), "x".repeat(3_100_000)); fs.writeFileSync(path.join(raiz, "a.js"), "x".repeat(3_100_000)); const p = new Projeto(raiz); assert.equal(p.le("yarn.lock").length, 3_100_000); assert.equal(p.le("a.js"), ""); } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("aviso de pagamento: texto de erro não é conferência", async () => {
  const arq = "app/api/stripe/webhook/route.ts";
  assert.equal((await olha({ [arq]: 'export async function POST(req) { const e = await req.json(); if (!e.type) return erro("invalid"); const a = req.headers.get("x-a"); libera(e); } // stripe\nconst s = "stripe"' })).de("aviso-pagamento")?.nivel, "avisa");
  assert.equal((await olha({ [arq]: "export async function POST(req) { const e = stripe.webhooks.constructEvent(await req.text(), a, b); libera(e); }" })).de("aviso-pagamento"), undefined);
});

test("segredo de reserva: NODE_ENV em outro canto do arquivo não perdoa", async () => {
  const longe = `const s = process.env.JWT_SECRET || "troca123";\n${"// x\n".repeat(5)}${"const a = 1;\n".repeat(60)}if (process.env.NODE_ENV === "production") liga();`;
  assert.equal((await olha({ "a.ts": longe })).de("segredo-reserva")?.nivel, "avisa");
  assert.equal((await olha({ "a.ts": 'const s = process.env.JWT_SECRET || (process.env.NODE_ENV === "production" ? para() : "x");' })).de("segredo-reserva"), undefined);
});

test("injeção que passa por uma variável; conferida ou convertida no caminho, passa", async () => {
  const acusa = async (s, f = "api/a.js") => (await olha({ [f]: s })).injecoes;
  assert.deepEqual(await acusa("const id = req.query.id;\n\ndb.query(`select * from t where id = ${id}`);"), ["api/a.js:3"]);
  assert.deepEqual(await acusa("const { nome, id: x } = req.body;\ndb.query('select ' + x + ' from t');"), ["api/a.js:2"]);
  assert.deepEqual(await acusa("const u = req.query.u;\nconst r = await fetch(u);"), ["api/a.js:2"]);
  assert.deepEqual(await acusa("const { sub } = req.query;\nawait fetch(`https://${sub}.loja.com/x`);"), ["api/a.js:2"]);
  assert.deepEqual(await acusa('nome = request.args.get("nome")\ncur.execute(f"select * from t where n = \'{nome}\'")', "a.py"), ["a.py:2"]);
  for (const limpo of [
    "const id = Number(req.query.id);\ndb.query(`select * from t where id = ${id}`);",
    "const id = req.query.id;\ndb.query('select * from t where id = $1', [id]);",
    "const u = req.query.u;\nif (!LISTA.includes(u)) return nega();\nawait fetch(u);",
    "const id = req.query.id;\nid = 'fixo';\ndb.query(`select ${id}`);",
    "const { id } = schema.parse(req.body);\ndb.query(`select ${id}`);",
    `const id = req.query.id;\n${"a();\n".repeat(20)}db.query(\`select \${id}\`);`,
    "const id = req.query.id;\ndb.query(`select ${linha.id}`);",
    "const { sym } = req.query;\nawait fetch(`https://api.binance.com/v3/klines?symbol=${sym}`);",
    "await fetch(`https://api.binance.com/v3/klines?symbol=${req.query.sym}`);",
  ]) assert.deepEqual(await acusa(limpo), [], limpo);
});

test("Supabase: sem as tabelas não diz que está certo; contato de gente aberto para leitura avisa", async () => {
  const sem = await olha({ "package.json": PACOTE({ "@supabase/supabase-js": "2.90.0" }) });
  assert.equal(sem.de("rls").nivel, "avisa"); assert.match(sem.de("rls").detalhe, /não conferi/); assert.match(sem.de("rls").item, /com RLS ligada/);
  const sql = (col, pol) => ({ "supabase/migrations/1.sql": `create table clientes (id int, ${col});\nalter table clientes enable row level security;\ncreate policy p on clientes ${pol};` });
  assert.equal((await olha(sql("email text", "for select using (true)"))).de("leitura")?.nivel, "avisa");
  assert.equal((await olha(sql("preco int", "for select using (true)"))).de("leitura"), undefined);
  assert.equal((await olha(sql("email text", "for select using (auth.uid() = dono)"))).de("leitura"), undefined);
  assert.equal((await olha(sql("email text", "for select to authenticated using (true)"))).de("leitura"), undefined);
});

test(".gitignore: projeto recém-criado avisa; com .env para proteger, trava", async () => {
  assert.equal((await olha({ ".gitignore": "*.local\n", "package.json": "{}", "a.js": "1" }, { veioDoGit: false })).de("gitignore").nivel, "avisa");
  assert.equal((await olha({ ".gitignore": "*.local\n", "a.js": "const k = process.env.CHAVE" }, { veioDoGit: false })).de("gitignore").nivel, "avisa");
  assert.equal((await olha({ ".gitignore": "", "LEIA.md": "só texto", "a.js": "1" }, { veioDoGit: false })).de("gitignore"), undefined, "pasta de textos não tem .env para vazar");
  assert.equal((await olha({ ".gitignore": "dist\n", ".env": "", "a.js": "1" }, { veioDoGit: false })).de("gitignore").nivel, "trava");
  const publicado = await olha({ ".gitignore": "dist\n", ".env": "", "a.js": "1" });
  assert.equal(publicado.de("env-no-git").nivel, "trava");
});

test("lei do Brasil não vale para site de fora", async () => {
  const pagina = (lang, preco) => ({ "package.json": PACOTE({ stripe: "20.0.0" }), "index.html": `<!doctype html><html lang="${lang}"><head><title>Shop</title></head><body><p>Buy now ${preco}</p></body></html>` });
  const fora = await olha(pagina("en", "$ 20")); assert.doesNotMatch(fora.de("legal:id").detalhe, /loja sem/); assert.equal(fora.de("lei:arrependimento"), undefined);
  assert.equal((await olha(pagina("pt-PT", "20 €"))).de("lei:arrependimento"), undefined);
  assert.match((await olha(pagina("pt-BR", "R$ 20"))).de("legal:id").detalhe, /CNPJ/);
});

test("--so=seguranca deixa de fora busca, lei e aparência", () => {
  const r = roda("exemplo", "--offline", "--so=seguranca");
  assert.match(r.texto, /Segredos/); assert.doesNotMatch(r.texto, /robots|política de privacidade|favicon/i);
});

test("security-test.json em inglês vale igual", () => {
  const en = { site: "https://a.com", proofs: { price: { file: "t.js", snippet: "x", command: "npm test" }, coupon: { notApplicable: "none" } }, accepted: { a: "b" } };
  assert.deepEqual(emPortugues(en), { site: "https://a.com", provas: { preco: { arquivo: "t.js", trecho: "x", comando: "npm test" }, cupom: { naoSeAplica: "none" } }, aceitos: { a: "b" } });
  const m = modelo("loja", "", { login: true, pagamento: true, ia: true, envio: true });
  assert.deepEqual(emPortugues(emIngles(m)), m);
  assert.ok(emIngles(m).proofs.owner);
  assert.throws(() => emPortugues([]));
});

test("projeto na memória: .gitignore, pasta de fora e .env nunca lido", () => {
  const fora = ignorados("# c\n.env*\n!.env.example\n/raiz.txt\nlogs/\n**/gerado/*.js\n");
  for (const f of [".env", ".env.local", "app/.env", "raiz.txt", "logs/a.txt", "a/b/gerado/x.js"]) assert.equal(fora(f), true, f);
  for (const f of [".env.example", "sub/raiz.txt", "a.js", "gerado/x.ts"]) assert.equal(fora(f), false, f);
  const p = new ProjetoMemoria({ ".env": "SEGREDO=1", "node_modules/a/i.js": "1", "a.js": "2" });
  assert.deepEqual(p.arquivos, [".env", "a.js"]); assert.equal(p.le(".env"), ""); assert.equal(p.texto("nada"), null);
});

test("caminho completo do Windows vale depois do espaço, e endereço de site não vira arquivo", () => {
  assert.deepEqual(argumentos(["--html", "C:/Users/eu/r.html"]).args, ["--html=C:/Users/eu/r.html"]);
  assert.deepEqual(argumentos(["--html", "D:\\r.html"]).args, ["--html=D:\\r.html"]);
  assert.deepEqual(argumentos(["--html", "https://loja.example/a.html"]).args, ["--html=security-test.html", "https://loja.example/a.html"]);
});
