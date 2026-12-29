import assert from "node:assert/strict";
import { test } from "node:test";
import { achavel } from "../lib/achavel.mjs";
import { opcoes, Projeto, Relatorio } from "../lib/base.mjs";
import { projeto } from "./ajuda.mjs";

function roda(arquivos, quem = { lista: [] }, cfg = {}) {
  opcoes.en = false;
  const p = projeto(arquivos, { git: false });
  try {
    const rel = new Relatorio();
    achavel(new Projeto(p.raiz), cfg, rel, quem);
    return { itens: rel.itens, item: (id) => rel.itens.find((i) => i.id === id), nivel: (id) => rel.itens.find((i) => i.id === id)?.nivel };
  } finally { p.fim(); }
}

const PAGINA_BOA = [
  '<!doctype html><html lang="pt-BR"><head>',
  "<title>Minha Loja</title>",
  '<meta name="description" content="A melhor loja de parafusos do litoral para a sua obra.">',
  '<meta property="og:title" content="Minha Loja"><meta property="og:image" content="/og.png">',
  '<script type="application/ld+json">{"@type":"Organization"}</script>',
  "</head><body><h1>Oi</h1></body></html>",
].join("\n");

test("site completo passa limpo", () => {
  const r = roda({
    "index.html": PAGINA_BOA,
    "robots.txt": "User-agent: *\nAllow: /\nSitemap: https://x.com/sitemap.xml",
    "sitemap.xml": '<?xml version="1.0"?><urlset><url><loc>https://x.com/</loc></url></urlset>',
    "llms.txt": "# Minha Loja\n\nLoja de parafusos do litoral.\n\n- [Home](https://x.com/)",
  });
  assert.ok(r.itens.length, "roda num site");
  assert.ok(r.itens.every((i) => i.nivel === "ok"), r.itens.filter((i) => i.nivel !== "ok").map((i) => i.id).join(", "));
});

test("site sem nada avisa cada ponto, e nada trava", () => {
  const r = roda({ "index.html": "<!doctype html><html><head></head><body></body></html>" });
  for (const id of ["robots", "sitemap", "llms", "titulo", "og", "jsonld", "h1lang"]) assert.equal(r.nivel(id), "avisa", id);
  assert.ok(r.itens.every((i) => i.nivel !== "trava"), "nada do SEO trava a publicação");
});

test("robots que bloqueia o site inteiro avisa", () => {
  const r = roda({ "index.html": PAGINA_BOA, "robots.txt": "User-agent: *\nDisallow: /" });
  assert.equal(r.nivel("robots"), "avisa");
  assert.match(r.item("robots").detalhe, /bloqueia/);
});

test("app de celular não é cobrado por SEO", () => {
  const r = roda({ "pubspec.yaml": "name: app\nflutter:\n  uses-material-design: true" }, { lista: ["Flutter"] });
  assert.equal(r.itens.length, 0);
});

test("molde de imagem, pedaço e página de erro não contam como página", () => {
  const r = roda({
    "index.html": PAGINA_BOA,
    "robots.txt": "Sitemap: https://x.com/sitemap.xml",
    "sitemap.xml": "<urlset></urlset>",
    "llms.txt": "# x\n\numa linha aqui para valer.",
    "tools/og-card.html": "<!doctype html><html><head></head><body></body></html>",
    "404.html": "<!doctype html><html><head><title>Não achei</title></head><body></body></html>",
  });
  assert.equal(r.nivel("titulo"), "ok", "só a página de verdade entra na conta");
});

test("só conta página que vai ao ar e quer aparecer, e diz qual falta", () => {
  const nua = "<html><head></head><body></body></html>", fora = '<html><head><meta name="robots" content="noindex"></head><body></body></html>';
  const boa = roda({ "site/index.html": PAGINA_BOA, "site/painel.html": fora, "site/obrigado/index.html": fora, "divulgacao/cartao.html": nua, "anotacao.html": nua, "site/termos.html": PAGINA_BOA.replace(/<meta property.*\n<script.*\n/, "") });
  for (const id of ["titulo", "og", "jsonld", "h1lang"]) assert.equal(boa.nivel(id), "ok", `${id}: ${boa.item(id).detalhe}`);
  const ruim = roda({ "site/index.html": PAGINA_BOA, "site/preco.html": nua });
  assert.equal(ruim.item("titulo").detalhe, "1/2 sem título ou descrição: site/preco.html"); assert.deepEqual(ruim.item("og").lugares, [{ onde: "site/preco.html" }]);
  assert.equal(roda({ "a.html": nua, "b.html": nua }).item("titulo").detalhe, "todas sem título ou descrição: a.html, b.html", "sem pasta de site, vale tudo");
  assert.equal(roda({ "index.html": fora }).itens.length, 0, "o site inteiro pediu para ficar fora da busca");
});
