import assert from "node:assert/strict";
import { test } from "node:test";
import { aparencia, aparenciaNoAr, familiasDeFonte } from "../lib/aparencia.mjs";
import { opcoes, Projeto, Relatorio } from "../lib/base.mjs";
import { projeto } from "./ajuda.mjs";

function roda(arquivos, quem = { lista: [] }, cfg = {}) {
  opcoes.en = false;
  const p = projeto(arquivos, { git: false });
  try {
    const rel = new Relatorio();
    aparencia(new Projeto(p.raiz), cfg, rel, quem);
    return { itens: rel.itens, item: (id) => rel.itens.find((i) => i.id === id), nivel: (id) => rel.itens.find((i) => i.id === id)?.nivel };
  } finally { p.fim(); }
}

const BOA = [
  '<!doctype html><html lang="pt-BR"><head>',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<link rel="icon" href="/favicon.svg">',
  '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap" rel="stylesheet">',
  "</head><body><h1>Oi</h1></body></html>",
].join("\n");

test("página ajustada, com ícone e uma fonte passa limpo", () => {
  const r = roda({ "index.html": BOA });
  assert.ok(r.itens.length, "roda num site");
  assert.ok(r.itens.every((i) => i.nivel === "ok"), r.itens.filter((i) => i.nivel !== "ok").map((i) => i.id).join(", "));
});

test("sem viewport, sem ícone e com três fontes avisa cada ponto, e nada trava", () => {
  const r = roda({
    "index.html": '<!doctype html><html><head><link rel="stylesheet" href="estilo.css"></head><body></body></html>',
    "estilo.css": '@font-face{font-family:"Alpha";src:url(a.woff2)} @font-face{font-family:"Beta";src:url(b.woff2)} @font-face{font-family:"Gama";src:url(c.woff2)}',
  });
  assert.equal(r.nivel("aparencia:viewport"), "avisa");
  assert.equal(r.nivel("aparencia:favicon"), "avisa");
  assert.equal(r.nivel("aparencia:fontes"), "avisa");
  assert.match(r.item("aparencia:fontes").detalhe, /3 fontes/);
  assert.ok(r.itens.every((i) => i.nivel !== "trava"), "aparência nunca trava");
});

test("fonte do sistema não conta como fonte carregada", () => {
  const r = roda({ "index.html": '<!doctype html><html><head><meta name="viewport" content="width=device-width"><link rel="icon" href="/f.ico"><style>body{font-family:Arial,Helvetica,sans-serif}</style></head><body></body></html>' });
  assert.ok(r.itens.every((i) => i.nivel === "ok"), r.itens.filter((i) => i.nivel !== "ok").map((i) => i.id).join(", "));
});

test("app de celular não é cobrado por aparência de página", () => {
  const r = roda({ "pubspec.yaml": "name: app\nflutter:\n  uses-material-design: true" }, { lista: ["Flutter"] });
  assert.equal(r.itens.length, 0);
});

test("famílias de fonte: conta Google (css2 com vários family) e @font-face, ignora o sistema", () => {
  assert.equal(familiasDeFonte('<link href="https://fonts.googleapis.com/css2?family=Inter&family=Roboto+Slab">').size, 2);
  assert.equal(familiasDeFonte("body{font-family:Georgia,serif}").size, 0);
  assert.equal(familiasDeFonte('@font-face{font-family:"Minha Fonte"}').size, 1);
});

test("fontes: ignora as faces de fallback que Next/Nuxt geram para a mesma fonte", () => {
  const s = '@font-face{font-family:"Inter"} @font-face{font-family:"Inter Fallback"} @font-face{font-family:"Roboto Mono"} @font-face{font-family:"Roboto Mono Fallback"}';
  assert.deepEqual([...familiasDeFonte(s)].sort(), ["inter", "roboto mono"]);
});

test("fontes: ignora captura-lixo sem letra (barra de aspas escapada)", () => {
  assert.equal(familiasDeFonte("@font-face{font-family:\\}").size, 0);
  assert.deepEqual([...familiasDeFonte('@font-face{font-family:"Inter"}@font-face{font-family:\\"X\\"}')], ["inter"]);
});

test("no ar: home sem viewport, sem ícone e com muitas fontes avisa", async () => {
  opcoes.en = false;
  const rel = new Relatorio();
  await aparenciaNoAr({ home: '<html><head><link href="https://fonts.googleapis.com/css2?family=A&family=B&family=C"></head><body></body></html>', local: false }, rel);
  const nivel = (id) => rel.itens.find((i) => i.id === id)?.nivel;
  assert.equal(nivel("aparencia:viewport"), "avisa");
  assert.equal(nivel("aparencia:favicon"), "avisa");
  assert.equal(nivel("aparencia:fontes"), "avisa");
});

test("no ar: site local de desenvolvimento é ignorado", async () => {
  const rel = new Relatorio();
  await aparenciaNoAr({ home: "<html></html>", local: true }, rel);
  assert.equal(rel.itens.length, 0);
});

test("no ar: favicon.ico sem etiqueta conta como ícone; página de erro no lugar dele, não", async () => {
  const h = (tipo) => new Headers({ "content-type": tipo }), olha = async (r) => { const rel = new Relatorio(); await aparenciaNoAr({ home: "<html><head></head><body></body></html>", local: false, base: "https://a.com/", pega: async () => r }, rel); return rel.itens.find((i) => i.id === "aparencia:favicon")?.nivel; };
  assert.equal(await olha({ s: 200, h: h("image/x-icon"), t: "" }), "ok");
  assert.equal(await olha({ s: 200, h: h("text/html"), t: "<!doctype html>" }), "avisa");
  assert.equal(await olha({ s: 404, h: h("text/plain"), t: "" }), "avisa");
  assert.equal(await olha({ s: 403, h: h("text/html"), t: "", barrado: true }), undefined, "barrou: não dá para dizer");
});

test("fonte conta por página, e a de código fica de fora", () => {
  const g = (n) => `<!doctype html><html><head><link href="https://fonts.googleapis.com/css2?${n.map((x) => `family=${x}`).join("&")}" rel="stylesheet"></head><body></body></html>`;
  assert.equal(roda({ "index.html": g(["A", "B"]), "b.html": g(["C", "D"]), "c.html": g(["E"]) }).nivel("aparencia:fontes"), "ok", "nenhuma carrega mais de duas");
  assert.equal(roda({ "index.html": g(["A", "B", "JetBrains+Mono"]) }).nivel("aparencia:fontes"), "ok");
  const r = roda({ "index.html": g(["A"]), "festa/b.html": '<!doctype html><html><head><link rel="stylesheet" href="/css/b.css?v=2"></head><body></body></html>', "css/b.css": ["Um", "Dois", "Tres"].map((n) => `@font-face{font-family:"${n}";src:url(x)}`).join("") });
  const css = ["Um", "Dois", "Tres"].map((n) => `@font-face{font-family:"${n}";src:url(/f/${n}.woff2)}`).join(""), vite = { "index.html": '<!doctype html><html><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>', "src/main.tsx": 'import "./index.css";', "src/index.css": css };
  assert.equal(roda(vite).nivel("aparencia:fontes"), "avisa", "a folha que o código importa também vai para a pessoa");
  assert.equal(roda({ ...vite, "src/main.tsx": "// nada" }).nivel("aparencia:fontes"), "ok", "folha que ninguém usa não pesa");
  assert.equal(roda({ ...vite, "public/f/Tres.woff2": "logo" }).nivel("aparencia:fontes"), "ok", "recorte de logotipo não é letra de texto");
  assert.equal(r.nivel("aparencia:fontes"), "avisa"); assert.match(r.item("aparencia:fontes").detalhe, /3 fontes carregadas em festa\/b\.html: um, dois, tres/);
});

test("letra reserva que já está no aparelho não conta como fonte carregada", () => {
  const f = (n, src) => `@font-face{font-family:"${n}";src:${src}}`, duas = f("Um", "url(/um.woff2)") + f("Dois", "url(/dois.woff2)");
  assert.deepEqual([...familiasDeFonte(`<style>${duas}${f("Um reserva", 'local("Arial")')}</style>`)], ["um", "dois"]);
  assert.equal(familiasDeFonte(`<style>${duas}${f("Tres", 'local("Tres"), url(/tres.woff2)')}</style>`).size, 3);
});
