import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { avaliacaoInventada, canonicalNaHome, cartao, DE_DENTRO, declara, fichaIncompleta, fotoServe, medida, naoBate } from "../lib/declara.mjs";

opcoes.en = false;
const pg = (topo, corpo = "<h1>Padaria do Zé</h1>") => `<!doctype html><html lang="pt-BR"><head><title>Padaria</title>${topo}</head><body>${corpo}</body></html>`;
const ld = (x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>`;
const og = (m) => Object.entries({ title: "Padaria", description: "Pão quente às 6h", image: "https://ze.com.br/og.jpg", url: "https://ze.com.br/", ...m }).filter(([, v]) => v).map(([k, v]) => `<meta property="og:${k}" content="${v}">`).join("");
const TW = '<meta name="twitter:card" content="summary_large_image">';
const roda = (paginas, aceito, op) => { const rel = new Relatorio(); declara(Object.entries(paginas), rel, aceito, op); return (id) => rel.itens.find((i) => i.id === id); };

test("cartão do link: falta dita pelo nome; endereço e foto de outro lugar; inteiro passa", () => {
  assert.equal(cartao(pg(og() + TW), "www.ze.com.br"), "", "www não é outro site");
  assert.match(cartao(pg(og({ url: "" }))), /falta og:url, twitter:card/);
  assert.match(cartao(pg(og({ url: "https://outra.com.br/" }) + TW), "ze.com.br"), /aponta para outra\.com\.br/);
  assert.match(cartao(pg(og({ image: "https://via.placeholder.com/1200x630" }) + TW)), /modelo/);
  assert.equal(cartao(pg("")), null, "sem etiqueta nenhuma já é cobrado em outro item");
});
test("ficha sem o campo que o tipo pede, ou com dado de exemplo", () => {
  assert.match(fichaIncompleta(pg(ld({ "@type": "Product" }))), /Product sem name/);
  assert.match(fichaIncompleta(pg(ld({ "@type": "Product", name: "Pão", offers: { "@type": "Offer", priceCurrency: "BRL" } }))), /Offer sem price/);
  assert.match(fichaIncompleta(pg(ld({ "@type": "Organization", name: "Zé", url: "https://example.com" }))), /exemplo/);
  assert.equal(fichaIncompleta(pg(ld({ "@graph": [{ "@type": "Organization", "@id": "#o", name: "Zé" }, { "@type": "WebSite", name: "Zé", url: "https://ze.com.br", publisher: { "@id": "#o" } }] }))), "", "quem só aponta para outra ficha não precisa repetir");
  assert.equal(fichaIncompleta(pg(ld({ "@type": "Offer", priceSpecification: { price: 10, priceCurrency: "BRL" } }))), "");
  assert.equal(fichaIncompleta(pg(ld({ "@type": "constructor" }))), "");
});
test("nota declarada que ninguém vê trava; a que está na página passa, escrita de qualquer jeito", () => {
  const nota = ld({ "@type": "Product", name: "Pão", aggregateRating: { "@type": "AggregateRating", ratingValue: "4.9", reviewCount: 1237 } });
  assert.match(avaliacaoInventada(pg(nota)), /nota 4\.9 de 1237/);
  assert.equal(avaliacaoInventada(pg(nota, "<p>4,9 de 5</p>")), "");
  assert.equal(avaliacaoInventada(pg(nota, "<p>1.237 avaliações</p>")), "");
  assert.notEqual(avaliacaoInventada(pg(nota, "<p>14,95 reais</p>")), "", "pedaço de outro número não conta");
  assert.notEqual(avaliacaoInventada(pg(nota, "<script>const n = '4,9'</script><!-- 4,9 -->")), "", "no código e no comentário ninguém vê");
  assert.equal(roda({ "/": pg(nota) })("jsonld-avaliacao").nivel, "trava");
});
test("preço e endereço declarados batem com o que se lê", () => {
  const oferta = pg(ld({ "@type": "Offer", price: "1299.90", priceCurrency: "BRL" })), rua = pg(ld({ "@type": "PostalAddress", streetAddress: "Avenida das Flores, 100" }));
  assert.match(naoBate(oferta, ["por R$ 1.199,90"]), /1299\.90/);
  for (const s of ["R$ 1.299,90", "R$ 1299,90", "$1,299.90"]) assert.equal(naoBate(oferta, [s]), "", s);
  assert.equal(naoBate(pg(ld({ "@type": "Offer", price: 0, priceCurrency: "BRL" })), ["Grátis"]), "", "de graça se escreve com palavra");
  assert.match(naoBate(rua, ["Rua do Porto, 9"]), /endereço/); assert.equal(naoBate(rua, ["Av. das Flores, nº 100"]), "");
});
test("página interna que diz ser a home some da busca", () => {
  const c = (h) => pg(`<link rel="canonical" href="${h}">`);
  assert.ok(canonicalNaHome(c("https://ze.com.br/"), "/precos")); assert.ok(!canonicalNaHome(c("https://ze.com.br/precos"), "/precos")); assert.ok(!canonicalNaHome(c("https://ze.com.br/"), "/")); assert.ok(!canonicalNaHome(c("https://ze.com.br/"), "index.html"));
  for (const raiz of ["public/index.html", "loja/public/index.html", "landing/index.html"]) assert.ok(!canonicalNaHome(c("https://ze.com.br/"), raiz), raiz);
  for (const dentro of ["precos/index.html", "public/precos/index.html", "public/precos.html"]) assert.ok(canonicalNaHome(c("https://ze.com.br/"), dentro), dentro);
});
test("painel e pagamento ficam fora da busca: noindex, robots.txt e cabeçalho valem", () => {
  const casa = pg(""), painel = pg("");
  assert.equal(roda({ "/": casa, "/painel": painel })("interna-na-busca").nivel, "avisa");
  assert.equal(roda({ "/": casa, "/painel": pg('<meta name="robots" content="noindex">') })("interna-na-busca").nivel, "ok");
  assert.equal(roda({ "/": casa, "/painel": painel }, {}, { fechada: (p) => p === "/painel" })("interna-na-busca").nivel, "ok");
  assert.equal(roda({ "/": casa, "/painel": painel }, { "interna-na-busca": "decidido" })("interna-na-busca"), undefined);
  for (const p of ["/buscar-clientes", "/pesquisas", "/login", "/painel-solar", "/admin-de-condominios"]) assert.ok(!DE_DENTRO.test(p), p);
  for (const p of ["/painel", "/painel/pedidos", "/checkout", "admin/index.html", "obrigado.html", "/pt/carrinho/"]) assert.ok(DE_DENTRO.test(p), p);
});
test("foto do cartão: medida lida dos bytes e régua do WhatsApp", () => {
  const png = new Uint8Array(40); png.set([0x89, 0x50, 0x4e, 0x47]); png[18] = 4; png[19] = 0xb0; png[22] = 2; png[23] = 0x76;
  assert.deepEqual(medida(png), [1200, 630]);
  const jpg = new Uint8Array(40); jpg.set([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xc0, 0, 17, 8, 2, 0x76, 4, 0xb0]); assert.deepEqual(medida(jpg), [1200, 630]);
  assert.equal(medida(new Uint8Array(10)), null); assert.equal(medida(new Uint8Array(40)), null, "o que não se lê não se julga");
  assert.equal(fotoServe([1200, 630], 200_000), ""); assert.match(fotoServe([200, 200], 9), /300/); assert.match(fotoServe([1600, 300], 9), /comprida/); assert.match(fotoServe([1200, 630], 700_000), /700 KB/);
});

test("item que só aponta para o outro não é cobrado; sozinho na página, ou sem @id, é", () => {
  const ld = (o) => `<html><script type="application/ld+json">${JSON.stringify(o)}</script></html>`, hotel = { "@type": "Hotel", "@id": "https://ze.com.br/#hotel", name: "Hotel do Zé", url: "https://ze.com.br/" };
  assert.equal(fichaIncompleta(ld({ "@type": "HotelRoom", name: "Duplo", containedInPlace: hotel })), "");
  for (const o of [hotel, { "@graph": [hotel] }, { "@type": "HotelRoom", name: "Duplo", containedInPlace: { ...hotel, "@id": undefined } }]) assert.match(fichaIncompleta(ld(o)), /Hotel sem address/);
});

test("serviço listado num catálogo pode não ter preço; oferta de produto não pode", () => {
  const ld = (o) => `<html><script type="application/ld+json">${JSON.stringify(o)}</script></html>`, oferta = { "@type": "Offer", name: "Site sob medida" };
  assert.equal(fichaIncompleta(ld({ "@type": "OfferCatalog", itemListElement: [oferta] })), "");
  assert.match(fichaIncompleta(ld({ "@type": "Product", name: "Bola", offers: oferta })), /Offer sem priceCurrency, price/);
  assert.match(fichaIncompleta(ld({ "@type": "OfferCatalog", itemListElement: [{ ...oferta, price: "10" }] })), /priceCurrency/);
});
