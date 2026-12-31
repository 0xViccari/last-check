import assert from "node:assert/strict";
import { test } from "node:test";
import { achavel, paginasDoSite } from "../lib/achavel.mjs";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { FALHA } from "../lib/falhas.mjs";
import { injecoes, parametroDaRota } from "../lib/injecoes.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { defeitos, defeitosTela } from "../lib/pagina.mjs";
import { risco } from "../lib/riscos.mjs";
import { tipos } from "../lib/regras.mjs";
import { pareceInterno, ultima } from "../lib/ultima.mjs";
import { rapido } from "./ajuda.mjs";

opcoes.en = false;
const roda = (textos, cfg = {}, tamanhos = {}) => { const p = new ProjetoMemoria(textos, { tamanhos }), r = new Relatorio(); ultima(p, cfg, r, { paginas: paginasDoSite(p) }); return r.itens; };
const acha = (id, textos, cfg, tamanhos) => roda(textos, cfg, tamanhos).find((i) => i.id === id && i.nivel !== "ok");
const PAG = (miolo, topo = "") => `<!doctype html><html lang="pt-BR"><head><title>Loja</title>${topo}</head><body>${miolo}</body></html>`;
const LISTA = "nome;cpf;telefone\nAna Lima;111.222.333-00;(48) 95550-1010\nBeto Reis;222.333.444-00;(48) 95550-2020\n";
const DUMP = (linhas) => `CREATE TABLE clientes (nome text, email text);\nCOPY public.clientes (nome, email) FROM stdin;\n${linhas}\n\\.\n`;

const VINTE = '{"name":"x","engines":{"node":">=20"}}';

/** Cada regra: [arquivos com a falha, [arquivos parecidos e certos]]. */
const CASOS = {
  "dado-de-gente": [[{ "copia/pacientes.csv": LISTA }, { "banco/copia.sql": DUMP("Ana\tana@padoca.com.br\nBeto\tbeto@padoca.com.br") }, { "dump.sql": "INSERT INTO clientes (nome, telefone) VALUES ('Ana', '(48) 95550-1010'), ('Beto', '(48) 95550-2020');\n" }],
    [{ "modelo.csv": "nome;cpf;telefone\n" }, { "seeds/clientes.csv": LISTA }, { "banco/seed.sql": DUMP("Ana\tana@padoca.com.br\nBeto\tbeto@padoca.com.br") }, { "produtos.csv": "nome;preco\nBolo;10\nTorta;20\n" }, { "banco/inicio.sql": DUMP("Ana\tana@example.com\nBeto\tbeto@example.com") }]],
  "gravacao-de-rede": [[{ "docs/lento.har": '{"log":{"entries":[{"request":{"headers":[{"name":"Authorization","value":"Bearer abcdefgh"}]}}]}}' }], [{ "docs/lento.har": '{"log":{"entries":[{"request":{"headers":[{"name":"accept","value":"text/html,json"}]}}]}}' }]],
  "registro-junto": [[{ "logs/error.log": "[a] erro em /srv/app/x.js\n[b] outro\n" }, { "storage/logs/laravel-2026-12-01.log": "a\nb\n" }], [{ "logs/error.log": "" }, { "docs/changelog": "a\nb\n" }]],
  "noindex-cabecalho": [[{ "_headers": "/*\n  X-Frame-Options: DENY\n  X-Robots-Tag: noindex\n" }, { "vercel.json": '{"headers":[{"source":"/(.*)","headers":[{"key":"X-Robots-Tag","value":"noindex"}]}]}' }, { "netlify.toml": '[[headers]]\n  for = "/*"\n  [headers.values]\n    X-Robots-Tag = "noindex"\n' }, { "app/layout.tsx": "export const metadata = { title: 'Loja', robots: { index: false } };" }],
    [{ "_headers": "/painel/*\n  X-Robots-Tag: noindex\n" }, { "_headers": "https://:projeto.pages.dev/*\n  X-Robots-Tag: noindex\n" }, { "vercel.json": '{"headers":[{"source":"/(.*)","has":[{"type":"host","value":"x.vercel.app"}],"headers":[{"key":"X-Robots-Tag","value":"noindex"}]}]}' }, { "app/painel/layout.tsx": "export const metadata = { robots: { index: false } };" }, { "app/layout.tsx": "export const metadata = { robots: { index: process.env.VERCEL_ENV === 'production' } };" }]],
  "modelo-no-codigo": [[{ "app/layout.tsx": "export const metadata = {\n  title: 'Create Next App',\n};" }], [{ "app/layout.tsx": "export const metadata = { title: 'Doce Alameda' };" }, { "docs-site/passos.tsx": "const x = { title: 'Create Next App' };" }]],
  "ambiente-exposto": [[{ "app/api/saude/route.ts": "export async function GET() {\n  return Response.json({ ok: true, env: process.env });\n}" }, { "src/a.js": "app.get('/x', (req, res) => res.json(process.env));" }, { "public/info.php": "<?php phpinfo();" }, { "main.py": "@app.get('/x')\ndef x():\n    return dict(os.environ)\n" }],
    [{ "app/api/saude/route.ts": "export async function GET() {\n  return Response.json({ versao: process.env.VERSAO });\n}" }, { "src/roda.js": "spawn('x', [], { env: { ...process.env } });\nres.json({ ok: true });" }]],
  "cookie-ao-alcance": [[{ "src/conta.js": "res.cookie('sessao', id, { maxAge: 1000 });" }, { "src/conta.js": "res.cookie('auth_token', token);" }, { "entrar.php": "<?php setcookie('sessao', $id, time() + 3600, '/');" }, { "main.py": "resposta.set_cookie('session', valor, max_age=60)\n" }],
    [{ "src/conta.js": "res.cookie('sessao', id, { maxAge: 1000, httpOnly: true });" }, { "src/conta.js": "res.cookie('sessao', id, opcoes);" }, { "src/conta.js": "res.cookie('sessao', id, { ...base, maxAge: 1 });" }, { "src/ver.js": "res.cookie('ultimo_produto', id, { maxAge: 1 });" }, { "src/conta.js": "res.cookie('csrf_token', t, {});" }, { "entrar.php": "<?php setcookie('sessao', $id, ['httponly' => true]);" }, { "main.py": "resposta.set_cookie('session', valor, httponly=True)\n" }]],
  "depuracao": [[{ "main.py": "app = FastAPI(title='x', debug=True)\n" }, { "public/index.php": "<?php ini_set('display_errors', '1');" }, { "Dockerfile": "FROM php:8.4-apache\nENV APP_DEBUG=true\n" }], [{ "main.py": "app = FastAPI(title='x', debug=DEV)\n" }, { "docker-compose.dev.yml": "environment:\n  APP_DEBUG: true\n" }, { "public/index.php": "<?php ini_set('display_errors', '0');" }]],
  "docker-raiz": [[{ "Dockerfile": "FROM node:24-slim\nCOPY . .\nCMD [\"node\", \"a.js\"]\n" }, { "Dockerfile": "FROM python:3.12\nUSER root\nCMD python a.py\n" }], [{ "Dockerfile": "FROM node:24-slim\nUSER node\nCMD [\"node\", \"a.js\"]\n" }, { "Dockerfile": "FROM node:24 AS monta\nRUN x\nFROM nginx:1.29\nCMD [\"nginx\"]\n" }]],
  "letra-miuda": [[{ "a.css": ".tabela td { font-size: 9px; }" }, { "src/A.tsx": "<p className=\"mt-1 text-[8px]\">x</p>" }], [{ "a.css": ".tabela td { font-size: 14px; } .x { font-size: clamp(.5rem, 2vw, 3rem); }" }, { "a.css": ".contador { font-size: 9px; }" }, { "a.css": "@media print { .rodape { font-size: 8px; } }" }]],
  "node-antigo": [[
    { "package.json": VINTE, "lib/a.mjs": "export const f = (s) => s.matchAll(/\\((a|b)\\)/g).map((m) => m[1]);" }, { "package.json": VINTE, "lib/a.mjs": "const r = />[(]x/g[Symbol.matchAll](s).toArray();" }, { "package.json": VINTE, "a.js": "const n = mapa.values().filter((x) => x.ok);" },
    { "package.json": VINTE, "src/a.ts": "const g = Object.groupBy(itens, (x) => x.tipo);" }, { "package.json": '{"private":true}', "Dockerfile": "FROM node:20-alpine\nUSER node\n", "a.js": "const { promise } = Promise.withResolvers();" }, { "package.json": '{"private":true}', ".nvmrc": "v20.11.1\n", "a.mjs": 'import { DatabaseSync } from "node:sqlite";' }],
    [{ "package.json": VINTE, "a.js": "const n = Object.values(mapa).filter((x) => x.ok), m = [...s.matchAll(/a\\)/g)].map((x) => x[0]), k = Array.from(s.matchAll(re)).map(f);" }, { "package.json": VINTE, "a.js": "const l = await banco.collection('x').find({}).toArray(); for (const m of s.matchAll(/x/g)) lista.map(m);" },
      { "package.json": '{"engines":{"node":">=22"}}', "a.js": "const n = mapa.values().filter((x) => x.ok);" }, { "package.json": VINTE, "app/a.ts": "'use client';\nconst g = Object.groupBy(itens, f);" }, { "package.json": VINTE, "a.js": "const g = Object.groupBy ? Object.groupBy(itens, f) : junta(itens, f);" },
      { "package.json": '{"name":"x"}', "a.js": "const g = Object.groupBy(itens, f);" }, { "package.json": '{"private":true,"engines":{"node":">=18"}}', "Dockerfile": "FROM node:24\nUSER node\n", "a.js": "const g = Object.groupBy(itens, f);" }, { "package.json": VINTE, "a.js": "// Object.groupBy(itens, f)\nconst g = 1;" }]],
  "arquivo-que-falta": [[{ "index.html": PAG('<a href="exames.html">Exames</a>') }, { "site/index.html": PAG('<img src="/img/Foto.JPG" alt="x">'), "site/img/foto.jpg": "x" }],
    [{ "index.html": PAG('<a href="exames.html">Exames</a>'), "exames.html": PAG("x") }, { "index.html": PAG('<a href="/a/b.html?x=1#y">B</a><a href="https://x.com.br/z.html">Z</a><a href="mailto:a@b.co">e</a>'), "a/b.html": PAG("x") }, { "index.html": PAG('<!-- <a href="velho.html">x</a> -->') }, { "index.html": PAG('<a href="velho.html">x</a>'), "_redirects": "/velho /novo 301" }, { "ui/index.html": PAG('<script src="/libs/a.js"></script>'), "ui/public/libs/a.js": "x" }]],
  "foto-do-link-falta": [[{ "index.html": PAG("x", '<link rel="canonical" href="https://loja.com.br/"><meta property="og:image" content="https://loja.com.br/img/capa.png">') }], [{ "index.html": PAG("x", '<link rel="canonical" href="https://loja.com.br/"><meta property="og:image" content="https://loja.com.br/img/capa.png">'), "img/capa.png": "x" }, { "index.html": PAG("x", '<link rel="canonical" href="https://loja.com.br/"><meta property="og:image" content="https://fotos.outro.com/capa.png">') }]],
};

for (const [id, [ruins, certos]] of Object.entries(CASOS)) test(`${id}: acusa a falha e deixa o certo em paz`, () => {
  assert.ok(FALHA[id] && risco(id), id);
  for (const x of ruins) assert.ok(acha(id, x), `passou: ${JSON.stringify(x).slice(0, 160)}`);
  for (const x of certos) assert.equal(acha(id, x)?.detalhe, undefined, `à toa: ${JSON.stringify(x).slice(0, 160)}`);
  assert.equal(acha(id, ruins[0], { aceitos: { [id]: "de propósito" } }), undefined);
});

test("recado de rascunho e botão de ícone: no HTML e no componente", () => {
  for (const x of ["[colocar aqui o currículo da Ana, 2 linhas]", "[inserir foto da fachada]", "[a definir com o dono]", "Ligue (XX) XXXXX-XXXX", "A partir de R$ XX"]) assert.ok(defeitos(PAG(`<p>${x}</p>`)).rascunho, x);
  for (const x of ["Escolha a cor [opcional]", "veja a nota [1]", "Bolo por R$ 10,00", "Trocar o produto em 7 dias", "[Adicionar ao carrinho]".replace("[", "").replace("]", "")]) assert.equal(defeitos(PAG(`<p>${x}</p>`)).rascunho, undefined, x);
  assert.ok(defeitosTela("<p>[colocar aqui o texto da equipe]</p>").rascunho);
  const svg = '<svg viewBox="0 0 24 24"><path d="M6 7h12" /></svg>';
  assert.equal(defeitosTela(`<button className="x" onClick={() => a > b}>\n  ${svg}\n</button>`).botao, "1"); assert.equal(defeitosTela('<button onClick={apaga}><Trash2 size={16} /></button>').botao, "1");
  for (const x of [`<button aria-label="Apagar">${svg}</button>`, `<button>${svg} Apagar</button>`, `<button>${svg}<span className="sr-only">Apagar</span></button>`, "<button {...p}><X /></button>", "<button>{filho}</button>", `<button>${svg}{texto}</button>`]) assert.equal(defeitosTela(x).botao, undefined, x);
});

test("dado que chega como parâmetro da rota em Python", () => {
  const rota = (cab, corpo) => `@router.get("/x")\ndef x(${cab}):\n    ${corpo}\n`, ids = (s) => parametroDaRota(s, "a.py").map((x) => x.id);
  assert.deepEqual(ids(rota("codigo: str", 'subprocess.run(f"zint --data={codigo}", shell=True)')), ["comando"]);
  assert.deepEqual(ids(rota("q: str = ''", "db.execute(f\"select * from p where nome like '%{q}%'\")")), ["sql"]);
  assert.deepEqual(ids(rota("url: str", "return requests.get(url).text")), ["url"]);
  for (const s of [rota("codigo: int", 'subprocess.run(f"zint --data={codigo}", shell=True)'), rota("codigo: str", 'subprocess.run(["zint", f"--data={codigo}"])'), rota("q: str", 'db.execute("select 1 where a = %s", (q,))'), rota("codigo: str", 'if codigo not in LISTA: return\n    os.system(f"x {codigo}")'), rota("db = Depends(banco)", 'os.system(f"x {db}")')]) assert.deepEqual(ids(s), [], s);
  const r = new Relatorio(); injecoes(new ProjetoMemoria({ "app/a.py": rota("codigo: str", 'subprocess.run(f"zint --data={codigo}", shell=True)') }), {}, r); assert.equal(r.itens[0].nivel, "trava");
});

test("arquivo feito para travar não prende a última olhada", async () => {
  for (const p of ["INSERT INTO a (cpf, ", "<a href=\"x.html\"", "[colocar ", "res.cookie('sessao', ", "@a.get('/')\ndef a(b", "a{font-size:", "<button><svg>", "FROM node\n"]) for (const f of ["a.sql", "index.html", "a.tsx", "api/a.js", "a.py", "a.css", "Dockerfile"]) {
    const s = `<html>${p.repeat(Math.ceil(150_000 / p.length))}`; await rapido(3000, `${p} em ${f}`, () => { roda({ [f]: s }); if (f === "a.tsx") defeitosTela(s); if (f === "index.html") defeitos(s); if (f === "a.py") parametroDaRota(s, f); });
  }
});

test("sistema só da equipe é perguntado, não cobrado como site", () => {
  const conf = "export default { async headers() { return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }] } }", casa = "import { redirect } from 'next/navigation'\nexport default function P() { redirect('/agenda') }", ve = (x, login = true) => pareceInterno(new ProjetoMemoria(x), { login });
  assert.ok(ve({ "next.config.ts": conf, "app/page.tsx": casa })); assert.ok(!ve({ "next.config.ts": conf, "app/page.tsx": casa }, false)); assert.ok(!ve({ "app/page.tsx": casa })); assert.ok(!ve({ "next.config.ts": conf, "app/page.tsx": "export default function P() { return <main><h1>Loja</h1></main> }" }));
  assert.ok(acha("noindex-cabecalho", { "next.config.ts": conf })); assert.equal(acha("noindex-cabecalho", { "next.config.ts": conf.replace("/:path*", "/painel/:path*") }), undefined);
});

test("robots, mapa e resumo respondidos pelo servidor contam", () => {
  const ve = (js) => { const r = new Relatorio(); achavel(new ProjetoMemoria({ "index.html": PAG("<h1>Loja</h1>"), "src/loja.js": js }), {}, r); return (id) => r.itens.find((i) => i.id === id)?.nivel; };
  const com = ve("loja.get('/robots.txt', a);\nloja.get('/sitemap.xml', b);\nloja.get('/llms.txt', c);"), sem = ve("loja.get('/', a);");
  const nasce = ve("const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });\nemit('robots.txt', a); emit('sitemap.xml', b); emit('llms.txt', c);");
  for (const id of ["robots", "sitemap", "llms"]) { assert.equal(com(id), "ok", id); assert.equal(nasce(id), "ok", id); assert.equal(sem(id), "avisa", id); }
});

test("site em PHP puro é site, e a senha conferida é login", () => {
  const topo = "<!doctype html><html lang=\"pt-BR\"><head><title>Casas</title></head><body>", site = { "index.php": "<?php require 'inc/topo.php'; ?><h1>Casas</h1>", "inc/topo.php": topo, "admin/entrar.php": "<?php if (password_verify($senha, $linha['hash'])) { $_SESSION['id'] = 1; }", "admin/foto.php": "<?php move_uploaded_file($a, $b);" };
  const q = tipos(new ProjetoMemoria(site)); assert.ok(q.lista.includes("PHP") && q.login && q.envio);
  const so = tipos(new ProjetoMemoria({ "index.php": "<?php echo json_encode($r);" })); assert.ok(!so.lista.includes("PHP") && !so.login);
});
