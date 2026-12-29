// O teste de site pela página: o motor pede ao servidor dela, em lotes, e confere aqui. Sem rede: o servidor e o DNS são de mentira.
import assert from "node:assert/strict";
import { test } from "node:test";
import { desembrulha, dnsPublico, enderecoDoSite, janela } from "../web/janela.mjs";
import { trabalha } from "../web/motor.mjs";
import { chave } from "./ajuda.mjs";

const letras = new TextEncoder();
function embrulha(lista) {
  const p = [];
  for (const [cab, corpo] of lista) for (const x of [letras.encode(JSON.stringify(cab)), letras.encode(corpo)]) { const n = Buffer.alloc(4); n.writeUInt32BE(x.length); p.push(n, x); }
  const b = Buffer.concat(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}
const html = (t) => ({ s: 200, h: [["content-type", "text/html; charset=utf-8"], ["content-encoding", "br"]], t });
/** Um site de mentira atrás da janela. `rotas` responde por endereço inteiro. */
function mundo(rotas, dns = {}) {
  const pedidos = [], viagens = [];
  const busca = async (u, o) => {
    if (u.startsWith("https://cloudflare-dns.com/")) { const q = new URL(u).searchParams, r = dns[`${q.get("type")} ${q.get("name")}`]; return Response.json(r ?? { Status: 0 }); }
    assert.equal(u, "/porta"); assert.equal(o.method, "POST");
    const { abrir } = JSON.parse(o.body); viagens.push(abrir.length); assert.ok(abrir.length <= 20);
    return new Response(embrulha(abrir.map(({ u: x }) => { pedidos.push(x); const r = rotas[x] ?? { s: 404, h: [["content-type", "text/html"]], t: "nada" }; return [{ s: r.s, h: r.h ?? [] }, r.t ?? ""]; })));
  };
  return { busca, pedidos, viagens };
}
const testa = (m, url = "loja.com.br") => trabalha({ tipo: "site", url, janela: "/porta" }, () => {}, m.busca);
const HOME = `<html lang="pt-BR"><head><title>Loja da Ana</title><script src="/app.js"></script></head><body><a href="/contato">Contato</a><img src="/foto.webp" alt="foto"></body></html>`;

test("site no ar: mesma conferência do terminal, em poucas viagens", async () => {
  const m = mundo({ "https://loja.com.br/": html(HOME), "https://loja.com.br/app.js": { s: 200, h: [["content-type", "text/javascript"]], t: `const k="${chave.stripe}"` }, "https://loja.com.br/contato": html("<html>fale</html>") });
  const r = await testa(m), de = (id) => r.itens.find((i) => i.id === id);
  assert.equal(r.nome, "loja.com.br"); assert.ok(r.site && r.deFora);
  assert.equal(de("navegador").nivel, "trava"); assert.match(de("navegador").detalhe, /app\.js/);
  assert.ok(!JSON.stringify(r).includes(chave.stripe), "o valor da chave não aparece em lugar nenhum");
  assert.equal(r.mostrar, null, "com chave à mostra não há cartão");
  assert.ok(m.viagens.length <= 8, `${m.viagens.length} viagens`);
});

test("pela página ninguém procura arquivo interno nem painel no site dos outros", async () => {
  const m = mundo({ "https://loja.com.br/": html(HOME) }), r = await testa(m);
  assert.deepEqual(m.pedidos.filter((u) => /\/\.|\.sql|\.bak|wp-config|server-status|metrics|_profiler|telescope|debug/.test(new URL(u).pathname)), []);
  assert.ok(!r.itens.some((i) => ["interno", "exposicao"].includes(i.id)), "e não diz que conferiu");
});

test("quem digita sem https cai no site sem cadeado, e isso é achado", async () => {
  const m = mundo({ "https://loja.com.br/": { s: 0 }, "http://loja.com.br/": html(HOME) }), r = await testa(m);
  assert.equal(r.itens.find((i) => i.id === "https").nivel, "trava");
});

test("site fora do ar, protegido ou que leva a outro vira aviso claro, nunca resultado", async () => {
  const recusa = (rotas, motivo) => assert.rejects(() => testa(mundo(rotas)), (e) => { assert.equal(e.motivo, motivo); return true; });
  await recusa({ "https://loja.com.br/": { s: 0 }, "http://loja.com.br/": { s: 530 } }, "site-fora");
  await recusa({ "https://loja.com.br/": { s: 403, h: [["x-vercel-mitigated", "challenge"]] } }, "site-recusou");
  await recusa({ "https://loja.com.br/": { s: 301, h: [["location", "https://outra-empresa.com/"]] } }, "site-outro");
});

test("certificado recusado é a primeira coisa que aparece", async () => {
  const r = await testa(mundo({ "https://loja.com.br/": { s: 526 } }));
  assert.equal(r.trava, 1); assert.match(r.itens[0].detalhe, /certificado foi recusado/);
});

test("freio, rede e resposta cortada têm nome", async () => {
  const com = (busca, motivo) => assert.rejects(() => trabalha({ tipo: "site", url: "loja.com.br", janela: "/porta" }, () => {}, busca), (e) => { assert.equal(e.motivo, motivo); return true; });
  await com(async () => new Response("", { status: 429 }), "limite-site");
  await com(async () => { throw new TypeError("sem rede"); }, "rede-site");
  await com(async () => new Response(embrulha([[{ s: 200, h: [] }, "oi"]]).slice(0, 12)), "rede-site");
  await com(async () => new Response(new ArrayBuffer(0)), "rede-site");
});

test("endereço: aceita do jeito que se copia, recusa o que não é site", () => {
  for (const x of ["loja.com.br", "https://loja.com.br/pagina?x=1#y", " www.loja.com.br "]) assert.match(enderecoDoSite(x).href, /^https:\/\/(?:www\.)?loja\.com\.br\/$/);
  assert.equal(enderecoDoSite("http://loja.com.br/a").href, "http://loja.com.br/");
  for (const x of ["", "loja", "localhost", "127.0.0.1", "http://[::1]/", "https://a:b@loja.com.br", "loja.com.br:8080", "ftp://loja.com.br", "duas palavras.com", "x".repeat(400)]) assert.equal(enderecoDoSite(x), null, x);
});

test("cada endereço é pedido uma vez só, e o cookie chega inteiro para conferir", async () => {
  const m = mundo({ "https://loja.com.br/": { s: 200, h: [["content-type", "text/html"], ["set-cookie", "session=; HttpOnly"], ["set-cookie", "tema=; Path=/"]], t: "<html>" } }), p = janela("/porta", { busca: m.busca });
  await p.abrir.junto(["https://loja.com.br/", "https://loja.com.br/", "https://loja.com.br/a"]);
  const r = await p.abrir("https://loja.com.br/");
  assert.equal(m.pedidos.length, 2); assert.equal(r.h.getSetCookie().length, 2);
});

test("letra antiga: a página diz a dela e o texto sai certo", () => {
  const corpo = Buffer.from("Promo\u00e7\u00e3o", "latin1"), cab = letras.encode(JSON.stringify({ s: 200, h: [["content-type", "text/html; charset=iso-8859-1"]] }));
  const n = (x) => { const b = Buffer.alloc(4); b.writeUInt32BE(x); return b; }, b = Buffer.concat([n(cab.length), cab, n(corpo.length), corpo]);
  assert.equal(desembrulha(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))[0].t, "Promoção");
});

test("DNS público responde na forma do Node: texto partido, nome que não existe, resposta vazia e falha", async () => {
  const R = { "TXT a.com": { Status: 0, Answer: [{ type: 16, data: '"v=spf1 include:x" " ~all"' }, { type: 5, data: "outro." }] }, "CNAME b.a.com": { Status: 0, Answer: [{ type: 5, data: "loja.github.io." }] }, "NS morto.com": { Status: 3 }, "NS vazio.com": { Status: 0 }, "NS ruim.com": { Status: 2 } };
  const d = dnsPublico(async (u) => { const q = new URL(u).searchParams; return Response.json(R[`${q.get("type")} ${q.get("name")}`]); });
  assert.deepEqual(await d.resolveTxt("a.com"), [["v=spf1 include:x", " ~all"]]); assert.deepEqual(await d.resolveCname("b.a.com"), ["loja.github.io"]);
  for (const [n, code] of [["morto.com", "ENOTFOUND"], ["vazio.com", "ENODATA"], ["ruim.com", "ESERVFAIL"]]) await assert.rejects(() => d.resolveNs(n), { code });
});

test("a janela entrega aberto o que veio comprimido: sobre compressão a página não opina", async () => {
  const cheia = HOME.replace("</body>", `<p>${"texto da loja ".repeat(1000)}</p></body>`), semCabecalho = { s: 200, h: [["content-type", "text/html"]], t: cheia };
  const r = await testa(mundo({ "https://loja.com.br/": semCabecalho, "https://loja.com.br/contato": html("<html>fale</html>") }));
  assert.equal(r.itens.find((i) => i.id === "compressao"), undefined);
  assert.doesNotMatch(r.ia, /comprimir/);
});

test("e-mail protegido pela Cloudflare não é link quebrado, na página e no terminal", async () => {
  const casa = HOME.replace("</body>", `<a href="/cdn-cgi/l/email-protection#13707c7d">E-mail</a><a href="/cdn-cgi/l/email-protection">[email&#160;protected]</a></body>`);
  const m = mundo({ "https://loja.com.br/": html(casa), "https://loja.com.br/contato": html("<html>fale</html>") }), r = await testa(m), l = r.itens.find((i) => i.id === "link-quebrado");
  assert.equal(l.nivel, "ok"); assert.ok(!m.pedidos.some((u) => u.includes("/cdn-cgi/")), "nem pede o endereço");
  const some = await testa(mundo({ "https://loja.com.br/": html(HOME) }));
  assert.equal(some.itens.find((i) => i.id === "link-quebrado").nivel, "avisa", "link quebrado de verdade continua aparecendo");
});
