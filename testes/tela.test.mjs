import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import { test } from "node:test";
import { Relatorio } from "../lib/base.mjs";
import { navegador } from "../lib/papel.mjs";
import { rastreadoresPedidos } from "../lib/rastreio.mjs";
import { abre, deCadaPasta, doMapa, julga, LETRA_TARDE, outrasPaginas, pulo, tela } from "../lib/tela.mjs";

const boa = { pagina: "/", largura: 360, status: 200, sobra: 0, fora: [], cortados: [], nCortados: 0, pequenos: [], nPequenos: 0, encavalados: [], partidas: [], tortas: [], pulo: { valor: 0.02, de: [] }, maior: { nome: "h1", foto: false, ms: 300 }, rastreadores: [] };
const nota = (medidas, cfg = {}) => { const r = new Relatorio(); julga(medidas, cfg, r); return (id) => r.itens.find((i) => i.id === id); };

test("tela boa passa em tudo; cada defeito acusa com página, largura e elemento", () => {
  const ok = nota([boa]);
  for (const id of ["tela-rola", "tela-corta", "tela-encavala", "tela-parte", "tela-toque", "tela-torta", "tela-pula", "tela-principal", "tela-rastreio"]) assert.equal(ok(id).nivel, "ok", id);
  for (const [id, x, re] of [["tela-rola", { sobra: 48, fora: ["table.precos"] }, /\/ · 360 px: sobram 48 px, table\.precos/], ["tela-corta", { nCortados: 1, cortados: ["p.nome"] }, /p\.nome/], ["tela-parte", { partidas: ['b.codigo "CUPOM1 | 0"'] }, /CUPOM1 \| 0/], ["tela-encavala", { encavalados: ["a.marca × a.menu"] }, /a\.marca × a\.menu/], ["tela-toque", { nPequenos: 2, pequenos: ["a 16×16"] }, /16×16/], ["tela-torta", { tortas: ["img foto.png"] }, /foto\.png/], ["tela-pula", { pulo: { valor: 0.31, de: ["div.banner"] } }, /CLS 0\.31, div\.banner/], ["tela-principal", { maior: { nome: "img.capa", foto: true, preguica: true, ms: 2100 } }, /img\.capa.*2100 ms/], ["tela-rastreio", { rastreadores: ["Meta Pixel"] }, /Meta Pixel: \/ · 360 px/]]) {
    const i = nota([boa, { ...boa, ...x }])(id); assert.equal(i.nivel, "avisa", id); assert.match(i.detalhe, re); assert.ok(i.risco && i.conserto, id);
    assert.equal(nota([{ ...boa, ...x }], { aceitos: { [id]: "de propósito" } })(id), undefined, id);
  }
});

test("o que não deu para medir consta como não conferido, nunca como certo", async () => {
  const r = nota([{ pagina: "/", largura: 360, erro: "net::ERR_X" }]); assert.match(r("tela-aberta").detalhe, /não conferi 1 de 1/); assert.equal(r("tela-aberta").duvida, true); assert.equal(r("tela-rola"), undefined);
  assert.match(nota([boa, { ...boa, status: 403 }])("tela-aberta").detalhe, /respondeu 403/); assert.match(nota([boa, { ...boa, vazia: true }])("tela-aberta").detalhe, /vazia/);
  const s = new Relatorio(); await tela("https://a.com.br/", {}, s, { ligar: async () => null });
  assert.equal(s.itens.length, 1); assert.match(s.itens[0].detalhe, /não conferi: não achei Chrome/); assert.equal(s.itens[0].duvida, true); assert.equal(await abre(""), null);
});

test("nota do pulo: soma o que é seguido, separa o que tem pausa e diz quem pulou", () => {
  assert.deepEqual(pulo([]), { valor: 0, de: [] });
  assert.deepEqual(pulo([{ t: 100, v: 0.06, de: ["img.a"] }, { t: 300, v: 0.07, de: ["div.b"] }, { t: 5000, v: 0.05, de: ["p.c"] }]), { valor: 0.13, de: ["img.a", "div.b"] });
});

test("rastreador pelo pedido: Google esperando o sim não conta; com cookie gravado, conta", () => {
  assert.deepEqual(rastreadoresPedidos(["https://www.googletagmanager.com/gtag/js?id=G-1", "https://region1.google-analytics.com/g/collect?v=2&gcs=G100"]), []);
  assert.deepEqual(rastreadoresPedidos(["https://region1.google-analytics.com/g/collect?v=2&gcs=G111"]), ["Google Analytics"]);
  assert.deepEqual(rastreadoresPedidos(["https://connect.facebook.net/pt_BR/fbevents.js"], ["_ga"]), ["Meta Pixel", "Google Analytics"]);
  assert.deepEqual(rastreadoresPedidos(["https://plausible.io/api/event"], ["sessao"]), []);
});

test("outras páginas: só do mesmo site, sem repetir e sem abrir link que muda alguma coisa", () => {
  const b = "https://a.com.br/";
  assert.deepEqual(outrasPaginas([b, "https://a.com.br/precos", "https://a.com.br/precos/?x=1", "https://b.com/z", "https://a.com.br/logout", "https://a.com.br/carrinho?add=3", "https://a.com.br/guia.pdf", "https://a.com.br/painel.webp", "mailto:x@y.z", "https://a.com.br/sobre"], b), ["https://a.com.br/precos", "https://a.com.br/sobre"]);
});

test("site inteiro: lê o mapa, passa por cada pasta e fica no mesmo site", async () => {
  const loc = (...u) => u.map((x) => `<url><loc>${x}</loc></url>`).join(""), le = (m) => async (u) => { if (!(u in m)) throw new Error("fora"); return m[u]; };
  assert.deepEqual(await doMapa("https://a.com.br/", { le: le({ "https://a.com.br/sitemap.xml": `<urlset>${loc("https://a.com.br/um?a=1&amp;b=2", "https://outro.com/x", "https://www.a.com.br/dois")}</urlset>` }) }), ["https://a.com.br/um?a=1&b=2", "https://www.a.com.br/dois"]);
  assert.deepEqual(await doMapa("https://a.com.br/", { le: le({ "https://a.com.br/sitemap.xml": `<sitemapindex>${loc("https://a.com.br/s1.xml", "https://a.com.br/sumiu.xml")}</sitemapindex>`, "https://a.com.br/s1.xml": loc("https://a.com.br/p") }) }), ["https://a.com.br/p"]);
  assert.deepEqual(await doMapa("http://localhost:3000/", { le: le({ "http://localhost:3000/sitemap.xml": loc("https://a.com.br/precos") }) }), ["http://localhost:3000/precos"], "no computador, o mapa fala do endereço publicado");
  const casa = { "https://a.com.br/sitemap.xml": loc("https://a.com.br/raiz"), "https://a.com.br/loja/sitemap.xml": loc("https://a.com.br/loja/1") };
  assert.deepEqual(await doMapa("https://a.com.br/loja", { le: le(casa) }), ["https://a.com.br/loja/1"], "site que mora numa pasta usa o mapa dela");
  assert.deepEqual(await doMapa("https://a.com.br/blog/post", { le: le(casa) }), ["https://a.com.br/raiz"], "pasta sem mapa cai no da raiz");
  assert.deepEqual(await doMapa("https://a.com.br/", { le: le({ ...casa, "https://a.com.br/robots.txt": "User-agent: *\nSitemap: https://a.com.br/wp-sitemap.xml\nsitemap: https://a.com.br/loja/sitemap.xml\nSitemap: https://outro.com/s.xml", "https://a.com.br/wp-sitemap.xml": loc("https://a.com.br/wp") }) }), ["https://a.com.br/wp", "https://a.com.br/loja/1"], "vale todo mapa que o robots.txt declara neste site");
  assert.deepEqual(await doMapa("https://a.com.br/", { le: le({}) }), []);
  const u = (p) => "https://a.com.br" + p; assert.deepEqual(deCadaPasta([u("/g/1"), u("/g/2"), u("/g/3"), u("/precos"), u("/q/1")]), [u("/g/1"), u("/precos"), u("/q/1"), u("/g/2"), u("/g/3")]);
});

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGP4z8DA8B8ABv8C/3QKcQsAAAAASUVORK5CYII=", "base64");
const RUIM = `<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width"><body style="margin:0;font:16px sans-serif"><div id=vaga></div><h1>Pão da casa</h1>
<div class="larga" style="width:700px">tabela larga demais</div><p class="cortado" style="width:120px;overflow:hidden;white-space:nowrap">Preço de tudo que a pessoa não consegue ler</p>
<nav style="position:relative;height:30px"><a class="marca" href="/" style="position:absolute;left:0">Padaria Aurora</a><a class="menu" href="/m" style="position:absolute;left:70px">Nossos pães</a></nav>
<b class="cupom" style="display:block;width:70px;overflow-wrap:anywhere">AURORA2X15OFF</b><i class="hora" style="display:block;width:26px;overflow-wrap:anywhere">08:45</i>
<a class="um" href="/a" style="display:inline-block;width:14px;height:14px">a</a><a class="dois" href="/b" style="display:inline-block;width:14px;height:14px">b</a><img class="torta" src="/f.png" style="width:200px;height:200px">
<script>setTimeout(() => { document.getElementById("vaga").innerHTML = '<div style="height:400px">chegou</div>'; }, 500)</script></body></html>`;
const BOA = `<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width"><body style="margin:0;font:16px sans-serif"><h1>Pão da casa</h1><p>Leia o <a href="/a">texto</a> todo.</p>
<div style="overflow-x:auto"><div style="width:900px">tabela que rola dentro dela</div></div><p style="width:120px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Nome comprido cortado de propósito</p>
<header style="position:sticky;top:0;height:30px"><a href="/">Aurora</a></header>
<div style="position:relative;height:60px"><a href="/c" style="position:absolute;inset:0 auto auto 0;background:#fff;padding:10px">Cartão de baixo</a><a href="/d" style="position:absolute;inset:4px auto auto 4px;background:#fff;padding:10px">Cartão de cima</a></div>
<div style="width:120px;overflow-wrap:anywhere">https://a.com.br/um/endereco/bem/comprido guarda-chuva-de-praia-grande nome@padariaaurora.com.br Pão quente às 08:45</div><p lang="pt-BR" style="width:60px;hyphens:auto;overflow-wrap:anywhere">Responsabilidade</p>
<a href="/b" style="display:inline-block;padding:14px">Comprar</a><img src="/f.png" width="200" height="100"><img src="/f.png" style="box-sizing:border-box;height:140px;padding:20px 0"></body></html>`;

test("no Chrome de verdade: a página ruim acusa, a boa passa", { skip: !navegador() && "sem Chrome nesta máquina", timeout: 180_000 }, async () => {
  const srv = http.createServer((q, r) => (q.url === "/f.png" ? r.setHeader("content-type", "image/png").end(PNG) : r.setHeader("content-type", "text/html; charset=utf-8").end(q.url === "/ruim" ? RUIM : BOA)));
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const nav = await abre();
  try {
    const ve = async (p) => { const r = new Relatorio(); await tela(`http://127.0.0.1:${srv.address().port}${p}`, {}, r, { nav }); return (id) => r.itens.find((i) => i.id === id); };
    const ruim = await ve("/ruim"), certa = await ve("/");
    assert.match(ruim("tela-rola").detalhe, /360 px: sobram 340 px, div\.larga/); assert.match(ruim("tela-corta").detalhe, /p\.cortado/);
    assert.match(ruim("tela-parte").detalhe, /b\.cupom "AUROR\w* \| \w+", i\.hora "08:\d* ?\| ?\d+"/); assert.match(ruim("tela-encavala").detalhe, /a\.marca "Padaria Aurora" × a\.menu "Nossos pães"/); assert.match(ruim("tela-toque").detalhe, /a\.um/); assert.match(ruim("tela-torta").detalhe, /f\.png/); assert.equal(ruim("tela-pula").nivel, "avisa", "o banner que chega depois empurra a página");
    for (const id of ["tela-rola", "tela-corta", "tela-encavala", "tela-parte", "tela-toque", "tela-torta", "tela-pula", "tela-principal", "tela-rastreio"]) assert.equal(certa(id)?.nivel, "ok", `${id}: ${certa(id)?.detalhe}`);
    assert.equal(certa("tela-aberta"), undefined);
  } finally { await nav.fecha(); srv.close(); }
});

/** Um navegador de mentira: responde a tudo, depois da espera; sem espera, fica mudo. */
const falso = (espera) => (_, __, o) => spawn(process.execPath, ["-e", `const fs=require("fs"),v=fs.createReadStream(null,{fd:3}),e=fs.createWriteStream(null,{fd:4});let r="";v.on("data",(b)=>{r+=b;for(let i;(i=r.indexOf(String.fromCharCode(0)))>=0;r=r.slice(i+1)){const m=JSON.parse(r.slice(0,i));if(${espera}>=0)setTimeout(()=>{e.write(JSON.stringify({id:m.id,result:{}})+String.fromCharCode(0));if(m.method==="Browser.close")setTimeout(()=>process.exit(),50)},${espera})}})`], o);
test("navegador que demora a acordar é esperado; o que fica mudo é fechado e dito", async () => {
  const antes = performance.now(), nav = await abre("x", { ligar: falso(400) });
  assert.ok(performance.now() - antes >= 400); await nav.fecha();
  await assert.rejects(abre("x", { ligar: falso(-1), acordar: 300 }), /demorou demais/);
  const s = new Relatorio(); await tela("https://a.com.br/", {}, s, { ligar: () => abre("x", { ligar: falso(-1), acordar: 300 }) });
  assert.match(s.itens[0].detalhe, /não conferi: o navegador não respondeu/); assert.equal(s.itens[0].duvida, true);
});

test("toda página abre como primeira visita: a letra tarda, uma de cada vez, e o dado vem depois dela", { skip: !navegador() && "sem Chrome nesta máquina", timeout: 180_000 }, async () => {
  const chegou = [], srv = http.createServer((q, r) => {
    chegou.push([q.url, performance.now()]); r.setHeader("cache-control", "max-age=3600");
    if (q.url.endsWith(".woff2")) return r.setHeader("content-type", "font/woff2").end("letra");
    if (q.url === "/dado") return r.setHeader("content-type", "application/json").end("{}");
    r.setHeader("content-type", "text/html; charset=utf-8").end(`<!doctype html><html lang="pt-BR"><style>@font-face{font-family:Um;src:url(/um.woff2)}@font-face{font-family:Dois;src:url(/dois.woff2)}h1{font-family:Um,serif}p{font-family:Dois,serif}</style><h1>Pão da casa</h1><p>Quentinho</p><a href="/b">Outra</a><script>fetch("/dado")</script>`);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const nav = await abre();
  try {
    await tela(`http://127.0.0.1:${srv.address().port}/`, {}, new Relatorio(), { nav });
    const abriu = chegou.map(([u], i) => (u === "/" || u === "/b" ? i : -1)).filter((i) => i >= 0); assert.equal(abriu.length, 9, "seis larguras da inicial e três da outra");
    const entre = [];
    for (const [n, i] of abriu.entries()) {
      const t0 = chegou[i][1], desta = chegou.slice(i, abriu[n + 1] ?? chegou.length), quando = (u) => (desta.find(([x]) => x === u)?.[1] ?? NaN) - t0;
      const letras = [quando("/um.woff2"), quando("/dois.woff2")].sort((a, b) => a - b);
      assert.ok(letras[0] >= LETRA_TARDE - 20, `a letra espera na abertura ${n + 1}, e não vem da memória`); entre.push(letras[1] - letras[0]); assert.ok(quando("/dado") > letras[1], "o dado chega depois da letra");
    }
    assert.ok(entre.sort((a, b) => a - b)[4] >= 100, "uma letra de cada vez; vale a mediana, porque computador ocupado atrasa um relógio ou outro");
  } finally { await nav.fecha(); srv.close(); }
});
