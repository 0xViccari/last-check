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
    "index.html": "<!doctype html><html><head></head><body></body></html>",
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

test("no ar: home sem viewport, sem ícone e com muitas fontes avisa", () => {
  opcoes.en = false;
  const rel = new Relatorio();
  aparenciaNoAr({ home: '<html><head><link href="https://fonts.googleapis.com/css2?family=A&family=B&family=C"></head><body></body></html>', local: false }, rel);
  const nivel = (id) => rel.itens.find((i) => i.id === id)?.nivel;
  assert.equal(nivel("aparencia:viewport"), "avisa");
  assert.equal(nivel("aparencia:favicon"), "avisa");
  assert.equal(nivel("aparencia:fontes"), "avisa");
});

test("no ar: site local de desenvolvimento é ignorado", () => {
  const rel = new Relatorio();
  aparenciaNoAr({ home: "<html></html>", local: true }, rel);
  assert.equal(rel.itens.length, 0);
});
