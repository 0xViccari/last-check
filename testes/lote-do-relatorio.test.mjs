// Correções e regras da 2.1.0. Primeiro o que a ferramenta dizia errado ou calava; depois cada regra nova com o par ruim e o par bom.
import assert from "node:assert/strict";
import http from "node:http";
import { test } from "node:test";
import { junta } from "../lib/antigas.mjs";
import { aparencia, familiasDeFonte } from "../lib/aparencia.mjs";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { atrasado, leCertificado } from "../lib/certificado.mjs";
import { confere } from "../lib/confere.mjs";
import { dominio } from "../lib/dominio.mjs";
import { FALHA } from "../lib/falhas.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { segredoNoWrangler, visaoAberta } from "../lib/nuvem.mjs";
import { pacotes, semTrava } from "../lib/pacotes.mjs";
import { paginaNoAr, redesVazias } from "../lib/pagina.mjs";
import { privacidade } from "../lib/privacidade.mjs";
import { risco } from "../lib/riscos.mjs";
import { site } from "../lib/site.mjs";
import { trabalha } from "../web/motor.mjs";
import { chave, rapido } from "./ajuda.mjs";

opcoes.en = false;
const BONS = { "x-content-type-options": "nosniff", "referrer-policy": "same-origin", "content-security-policy": "default-src 'self'; frame-ancestors 'self'" };
const semDns = { resolveTxt: async () => { throw Object.assign(new Error("x"), { code: "ETIMEOUT" }); }, resolveCname: async () => { throw Object.assign(new Error("x"), { code: "ENODATA" }); } };
const le = (rel) => ({ itens: rel.itens, item: (id) => rel.itens.find((i) => i.id === id), nivel: (id) => rel.itens.find((i) => i.id === id)?.nivel });
/** Servidor de verdade neste computador. */
async function servidor(rotas) {
  const s = http.createServer((q, r) => { const [c, h, t] = rotas[q.url.split("?")[0]]?.(q) ?? [404, {}, "nada"]; r.writeHead(c, { "content-type": "text/html", ...h }); r.end(t); });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { u: `http://127.0.0.1:${s.address().port}/`, fecha: () => s.close() };
}
/** Site com domínio próprio, sem internet: `rotas` responde pelo endereço inteiro. */
async function dominioFalso(pedido, rotas, cfg = {}, extra = {}) {
  const antes = globalThis.fetch, pedidos = [];
  globalThis.fetch = async (u) => { pedidos.push(String(u)); const r = rotas[String(u)]; if (r instanceof Error) throw r; const [s, h, t] = r ?? [404, {}, "nada"]; return new Response(s === 204 ? null : t, { status: s, headers: { "content-type": "text/html", ...h } }); };
  try { const rel = new Relatorio(); await site(pedido, cfg, rel, { dns: semDns, certificado: async () => null, ...extra }); return { ...le(rel), pedidos }; } finally { globalThis.fetch = antes; }
}

test("dois sites conferidos juntos: a proteção de um não cala o outro", async () => {
  const muro = () => [403, { "x-vercel-mitigated": "challenge" }, "<html>"], a = await servidor({ "/": () => [200, BONS, ""], "/.env": muro }), b = await servidor({ "/": () => [200, BONS, ""] });
  const ra = new Relatorio(), rb = new Relatorio();
  await Promise.all([site(a.u, {}, ra), site(b.u, {}, rb)]); a.fecha(); b.fecha();
  assert.equal(le(ra).nivel("barrado"), "avisa"); assert.equal(le(ra).nivel("interno"), undefined);
  assert.equal(le(rb).nivel("barrado"), undefined, "ninguém barrou este"); assert.equal(le(rb).nivel("interno"), "ok");
});

test("chave no código servido por um subdomínio do mesmo dono é vista; de outro dono, não é nem pedido", async () => {
  const js = [200, { "content-type": "text/javascript" }, `k="${chave.stripe}"`], home = (s) => [200, BONS, `<html><script src="${s}"></script></html>`];
  const r = await dominioFalso("https://www.loja.com.br/", { "https://www.loja.com.br/": home("https://cdn.loja.com.br/a.js"), "https://cdn.loja.com.br/a.js": js });
  assert.equal(r.nivel("navegador"), "trava"); assert.ok(!JSON.stringify(r.itens).includes(chave.stripe));
  for (const [casa, fora] of [["https://www.loja.com.br/", "https://cdn.outra.com.br/a.js"], ["https://loja.vercel.app/", "https://outra.vercel.app/a.js"], ["https://loja.azurewebsites.net/", "https://outra.azurewebsites.net/a.js"]]) {
    const x = await dominioFalso(casa, { [casa]: home(fora), [fora]: js });
    assert.equal(x.nivel("navegador"), "ok", fora); assert.ok(!x.pedidos.includes(fora), `não é seu: ${fora}`);
  }
});

test("o número de arquivos lidos é o que foi lido, não o que existe", async () => {
  const nomes = Array.from({ length: 75 }, (_, i) => `/a${i}.js`), s = await servidor({ "/": () => [200, BONS, nomes.map((n) => `<script src="${n}"></script>`).join("")], ...Object.fromEntries(nomes.map((n) => [n, () => [200, { "content-type": "text/javascript" }, "1"]])) });
  const rel = new Relatorio(); await site(s.u, {}, rel); s.fecha();
  assert.match(le(rel).item("navegador").item, /60 de 75/);
  const p = await servidor({ "/": () => [200, BONS, '<script src="/a.js"></script><script src="/sumiu.js"></script>'], "/a.js": () => [200, { "content-type": "text/javascript" }, "1"] });
  const r2 = new Relatorio(); await site(p.u, {}, r2); p.fecha();
  assert.match(le(r2).item("navegador").item, /1 de 2/, "o que não abriu não foi lido");
});

test("a conferência de imagem diz quantas testou", async () => {
  const pega = async () => ({ s: 200, h: new Headers({ "content-length": "10" }), t: "" }), roda = async (n) => { const rel = new Relatorio(); await paginaNoAr({ base: "https://ze.com.br", casa: { s: 200, h: new Headers(), em: "https://ze.com.br/", t: `<html>${Array.from({ length: n }, (_, i) => `<img alt="" src="/${i}.png">`).join("")}</html>` }, pega, local: false }, {}, rel); return le(rel).item("imagem-pesada").item; };
  assert.match(await roda(20), /12 de 20/); assert.match(await roda(3), /3 testadas/);
});

test("cookie de login sem SameSite avisa; com ele, passa", async () => {
  const roda = async (c) => { const s = await servidor({ "/": () => [200, { ...BONS, "set-cookie": c }, ""] }), rel = new Relatorio(); await site(s.u, {}, rel); s.fecha(); return le(rel); };
  assert.equal((await roda("session=1; HttpOnly")).nivel("cookie-de-fora"), "avisa");
  for (const c of ["session=1; HttpOnly; SameSite=Lax", "session=1; HttpOnly; SameSite=None", "tema=escuro"]) assert.equal((await roda(c)).nivel("cookie-de-fora"), undefined, c);
  assert.equal((await roda("session=1; HttpOnly")).nivel("cookie"), "ok", "não vira trava");
});

test("fontes: next/font, @fontsource e o espelho do Bunny contam; o mesmo nome duas vezes é uma só", () => {
  assert.deepEqual([...familiasDeFonte('import { Inter, Roboto_Mono as Mono } from "next/font/google";')], ["inter", "roboto mono"]);
  assert.deepEqual([...familiasDeFonte('import "@fontsource/inter/400.css"; import "@fontsource-variable/playfair-display";')], ["inter", "playfair display"]);
  assert.deepEqual([...familiasDeFonte('<link href="https://fonts.bunny.net/css?family=inter:400|lora:400">')], ["inter", "lora"]);
  assert.equal(familiasDeFonte('import { Inter } from "next/font/google"; import "@fontsource/inter"; @font-face{font-family:"Inter"}').size, 1);
  assert.equal(familiasDeFonte('import localFont from "next/font/local"; import { useState } from "react";').size, 0);
  const roda = (fontes) => { const rel = new Relatorio(); aparencia(new ProjetoMemoria({ "package.json": '{"dependencies":{"next":"16.0.0"}}', "app/layout.tsx": `import { ${fontes} } from "next/font/google";` }), {}, rel, { lista: ["Next.js"] }); return le(rel).nivel("aparencia:fontes"); };
  assert.equal(roda("Inter, Lora, Oswald"), "avisa"); assert.equal(roda("Inter, Lora"), "ok");
  // Alarme falso visto num projeto de verdade: script que desenha imagem lê a fonte do disco e monta HTML com letra provisória.
  const rel = new Relatorio(), desenha = ["caprasimo", "figtree", "lora"].map((n) => `readFile("node_modules/@fontsource/${n}/files/a.woff");`).join("") + "const html = `<style>@font-face{font-family:T;src:url(a)}@font-face{font-family:A;src:url(b)}@font-face{font-family:C;src:url(c)}</style>`;";
  aparencia(new ProjetoMemoria({ "package.json": '{"dependencies":{"next":"16.0.0"}}', "scripts/cartao.tsx": desenha }), {}, rel, { lista: ["Next.js"] }); assert.equal(le(rel).nivel("aparencia:fontes"), "ok");
});

test("projeto com páginas demais: o que não foi lido vira dúvida, não acusação", () => {
  const cheia = `<html lang="pt-BR"><body><p>R$ 10,00 comprar agora</p>${"texto ".repeat(180_000)}</body></html>`, paginas = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`a${i}.html`, cheia]));
  const roda = (a) => { const rel = new Relatorio(); privacidade(new ProjetoMemoria(a), {}, rel, { lista: [], pagamento: true }); return le(rel); };
  const grande = roda({ ...paginas, "z-rodape.html": "<html><body><footer>CNPJ 11.222.333/0001-81 Rua das Flores, 10, Centro, Florianópolis SC 88000-000 contato@loja.com.br</footer></body></html>" });
  assert.ok(grande.item("legal:id").nivel === "ok" || grande.item("legal:id").incompleto || grande.item("legal:id").duvida, "o rodapé existe, só não foi lido");
  assert.equal(roda({ "a.html": '<html lang="pt-BR"><body><p>R$ 10,00 comprar agora</p></body></html>' }).item("legal:id").nivel, "avisa");
});

// ---- Regras novas: o par ruim é acusado, o par bom passa, e o que não deu para ver não vira nem um nem outro.

const DIA = 86_400_000;
const roda = async (arquivos, cfg = {}) => { const rel = new Relatorio(); await confere(new ProjetoMemoria(arquivos), cfg, rel, { semRede: true, soSeguranca: true, semProvas: true }); return le(rel); };
const temNome = (r, id, nivel = "avisa") => { const i = r.item(id); assert.equal(i?.nivel, nivel, id); assert.ok(FALHA[id] && risco(id) && i.risco && i.conserto, `${id} tem nome, risco e conserto`); };

test("certificado: a régua é a validade dele, e quem renova sozinho não é acusado", () => {
  const agora = Date.parse("2026-12-28"), c = (vida, falta) => ({ inicio: agora - (vida - falta) * DIA, fim: agora + falta * DIA });
  for (const [vida, falta] of [[90, 30], [90, 11], [45, 6], [6.6, 1], [198, 12], [365, 40]]) assert.equal(atrasado(c(vida, falta), agora), null, `${vida}/${falta}`);
  assert.equal(atrasado(c(90, 5), agora), 5); assert.equal(atrasado(c(365, 9), agora), 9); assert.equal(atrasado(c(6.6, 0.5), agora), 0); assert.equal(atrasado(c(90, -1), agora), 0);
});
test("certificado: avisa perto do fim, explica o recusado e cala quando não deu para ver", async () => {
  const casa = "https://www.loja.com.br/", rotas = { [casa]: [200, BONS, "<html></html>"] }, com = (x, r = rotas) => dominioFalso(casa, r, {}, { certificado: async () => x });
  const agora = Date.now();
  const ruim = await com({ inicio: agora - 87 * DIA, fim: agora + 3 * DIA }); temNome(ruim, "certificado"); assert.match(ruim.item("certificado").detalhe, /vence em \d\d\/\d\d\/\d{4}/);
  assert.equal((await com({ inicio: agora - 30 * DIA, fim: agora + 60 * DIA })).nivel("certificado"), "ok");
  assert.equal((await com(null)).nivel("certificado"), undefined);
  const caiu = { [casa]: new TypeError("fetch failed") };
  const vencido = await com({ erro: "CERT_HAS_EXPIRED" }, caiu); assert.equal(vencido.nivel("site"), "trava"); assert.match(vencido.item("site").detalhe, /venceu/);
  assert.match(vencido.item("site").conserto, /aviso de perigo/); assert.match((await com({ erro: "UNABLE_TO_VERIFY_LEAF_SIGNATURE" }, caiu)).item("site").conserto, /cadeia completa/);
  assert.match((await com(null, caiu)).item("site").detalhe, /não respondeu/);
});
test("certificado: servidor que não fala TLS, ou porta fechada, não vira acusação", async () => {
  const s = await servidor({ "/": () => [200, {}, "oi"] }), porta = new URL(s.u).port;
  assert.equal(await leCertificado("127.0.0.1", porta, 3000), null); s.fecha();
  assert.equal(await leCertificado("127.0.0.1", 1, 3000), null);
});

const noAr = async (html, rotas = {}, { h = {}, ...cfg } = {}) => {
  const rel = new Relatorio(), pedidos = [];
  const pega = async (u) => { pedidos.push(u); const p = new URL(u).pathname, [s, t = "", tipo = "text/html"] = rotas[p] ?? rotas["*"] ?? [404, "nada"]; return { s, t, h: new Headers({ "content-type": tipo }), barrado: s === 429 }; };
  await paginaNoAr({ base: "https://www.loja.com.br", casa: { s: 200, h: new Headers(h), em: "https://www.loja.com.br/", t: html }, pega, local: false }, cfg, rel);
  return { ...le(rel), pedidos };
};
test("endereço inventado: 200 com página avisa; 404, senha na frente, proteção e site escondido não", async () => {
  const pag = "<html><body><h1>Loja</h1></body></html>";
  temNome(await noAr(pag, { "*": [200, pag] }), "erro-404");
  assert.equal((await noAr(pag)).nivel("erro-404"), "ok");
  for (const [porque, resposta] of [["senha", [200, '<html><input type="password"></html>']], ["proteção", [429, "<html>"]], ["vai para outra página", [302, ""]], ["pede para não ser guardada", [200, '<html><meta name="robots" content="noindex"></html>']]]) assert.notEqual((await noAr(pag, { "*": resposta })).nivel("erro-404"), "avisa", porque);
  assert.equal((await noAr(pag, { "*": [200, pag] }, { h: { "x-robots-tag": "noindex" } })).nivel("erro-404"), undefined);
});
test("página de erro: a tela padrão avisa; com link, busca ou montada no navegador, não", async () => {
  const pag = "<html><body><h1>Loja</h1></body></html>", com = (t404) => noAr(pag, { "*": [404, t404] });
  temNome(await com("<html><body><center><h1>404 Not Found</h1></center><hr><center>nginx</center></body></html>"), "erro-404-saida");
  assert.equal((await com("")).nivel("erro-404-saida"), "avisa");
  assert.equal((await com('<html><a href="https://outro.com/">Hospedado por</a></html>')).nivel("erro-404-saida"), "avisa", "link da hospedagem não é volta");
  assert.equal((await com('<html><!-- <a href="/">volta</a> --></html>')).nivel("erro-404-saida"), "avisa");
  for (const bom of ['<html><a href="/">Voltar ao início</a></html>', "<html><a href='https://loja.com.br/ajuda'>Ajuda</a></html>", '<html><form action="/busca"><input name="q"></form></html>']) assert.equal((await com(bom)).nivel("erro-404-saida"), "ok", bom);
  assert.equal((await com('<html><div id="root"></div><script type="module" src="/a.js"></script></html>')).nivel("erro-404-saida"), undefined);
  assert.equal((await noAr(pag, { "*": [200, pag] })).nivel("erro-404-saida"), undefined, "quem responde 200 já é avisado no outro item");
});
test("título de cada página: repetido, sem título ou sem descrição avisam; página certa, de lei, escondida e cópia declarada não", async () => {
  const p = (titulo, resto = "") => `<html><head>${titulo ? `<title>${titulo}</title>` : ""}<meta name="description" content="Uma descrição com tamanho de verdade, a de ${titulo}">${resto}</head><body>x</body></html>`;
  const casa = p("Loja", "").replace("<body>", '<body><a href="/a">a</a><a href="/b">b</a>'), com = (a, b) => noAr(casa, { "/a": [200, a], "/b": [200, b] });
  assert.equal((await com(p("Camisas"), p("Calças"))).nivel("titulo-paginas"), "ok");
  const rep = await com(p("Loja"), p("Calças")); temNome(rep, "titulo-paginas"); assert.match(rep.item("titulo-paginas").detalhe, /\/a título repetido/);
  assert.match((await com(p(""), p("Calças"))).item("titulo-paginas").detalhe, /\/a sem título/);
  assert.match((await com("<html><title>Camisas</title></html>", p("Calças"))).item("titulo-paginas").detalhe, /\/a sem descrição/);
  assert.match((await com(p("Camisas").replace("a de Camisas", "a de Calças"), p("Calças"))).item("titulo-paginas").detalhe, /\/a descrição repetida/);
  assert.match((await com(p("Página 1"), p("Calças"))).item("titulo-paginas").detalhe, /título que não diz nada/);
  assert.equal((await com(p("Loja", '<meta name="robots" content="noindex">'), p("Calças"))).nivel("titulo-paginas"), "ok");
  assert.equal((await com(p("Loja", '<link rel="canonical" href="https://www.loja.com.br/">'), p("Calças"))).nivel("titulo-paginas"), "ok");
  assert.equal((await com('<html><title>Loja</title><div id="root"></div><script type="module" src="/x.js"></script></html>', p("Calças"))).nivel("titulo-paginas"), "ok");
  assert.equal((await noAr(p("Loja"))).nivel("titulo-paginas"), undefined, "uma página só não se compara");
  const volta = await noAr(casa.replace("/b", "/"), { "/a": [200, p("Camisas")], "/": [200, casa] }); assert.equal(volta.nivel("titulo-paginas"), "ok", "o link para o início é a própria home");
  const lei = await noAr(casa.replace("/a", "/termos"), { "/termos": [200, "<html><title>Termos</title></html>"], "/b": [200, p("Calças")] }); assert.equal(lei.nivel("titulo-paginas"), "ok");
  const barrou = await noAr(casa, { "/a": [429, ""], "/b": [200, p("Loja")] }); assert.equal(barrou.nivel("titulo-paginas"), undefined);
});
test("título repetido na pasta também avisa", async () => {
  const p = (x) => `<!doctype html><html lang="pt-BR"><head><title>${x}</title></head><body><h1>${x}</h1></body></html>`;
  const tudo = async (arquivos) => { const rel = new Relatorio(); await confere(new ProjetoMemoria(arquivos), {}, rel, { semRede: true, semProvas: true }); return le(rel); };
  temNome(await tudo({ "index.html": p("Loja"), "sobre.html": p("Loja") }), "titulo-paginas");
  assert.equal((await tudo({ "index.html": p("Loja"), "sobre.html": p("Sobre a loja") })).nivel("titulo-paginas"), "ok");
});
test("foto do link: quebrada, página no lugar e localhost avisam; a que abre passa; a de fora não se afirma", async () => {
  const com = (u) => `<html><meta property="og:image" content="${u}"></html>`;
  temNome(await noAr(com("https://www.loja.com.br/og.png")), "og-imagem");
  assert.equal((await noAr(com("/og.png"), { "/og.png": [200, "<html>", "text/html; charset=utf-8"] })).nivel("og-imagem"), "avisa");
  const local = await noAr(com("http://localhost:3000/opengraph-image.png")); assert.equal(local.nivel("og-imagem"), "avisa"); assert.ok(!local.pedidos.some((u) => u.includes("localhost")), "não abre endereço que a página escolheu");
  assert.equal((await noAr(com("https://cdn.loja.com.br/og.png"), { "/og.png": [200, "", "image/png"] })).nivel("og-imagem"), "ok");
  const fora = await noAr(com("https://imagens.outro.com/og.png")); assert.equal(fora.nivel("og-imagem"), undefined); assert.ok(!fora.pedidos.some((u) => u.includes("outro.com")));
  for (const r of [[429, ""], [500, ""], [302, ""]]) assert.equal((await noAr(com("/og.png"), { "/og.png": r })).nivel("og-imagem"), undefined, String(r[0]));
});
test("botão de rede social: página inicial da rede e WhatsApp de ninguém avisam; perfil, frase e compartilhar não", () => {
  for (const [s, acha] of [
    ['<footer><a href="https://instagram.com/"><svg></svg></a></footer>', "instagram"], ['<li><a href="https://www.facebook.com">Facebook</a></li>', "facebook"], ['<a href="https://wa.me/5511999999999">Chame</a>', "WhatsApp"], ['<a href="https://api.whatsapp.com/send?phone=5500000000000&amp;text=oi">Chame</a>', "WhatsApp"], ['<a href="https://wa.me/"><i class="zap"></i></a>', "WhatsApp"],
    ['<a href="https://twitter.com" className={cn("a", { b: x > 1 })} onClick={() => abre()}><Twitter size={20} /></a>', "twitter"], ['<Link href={"https://youtube.com"}><Youtube /></Link>', "youtube"],
  ]) assert.equal(redesVazias(s), acha, s);
  for (const s of ['<a href="https://instagram.com/loja"><svg></svg></a>', '<p>Abra o <a href="https://instagram.com/">Instagram</a> e toque em seguir</p>', '<a href="https://wa.me/5548912345670">Chame</a>', '<a href="https://wa.me/?text=veja">Compartilhar</a>', '<a href="https://twitter.com/intent/tweet?text=a"><svg></svg></a>', '<a href="https://github.com">a página do GitHub</a>', "<a href={rede.url}><Instagram /></a>", '<a href="https://meuinstagram.com/"><svg></svg></a>']) assert.equal(redesVazias(s), "", s);
  return rapido(3000, "links", () => redesVazias("<a href=".repeat(60_000)));
});
test("botão de rede social: aparece na pasta e no site no ar, com o arquivo", async () => {
  const rel = new Relatorio(), ruim = 'export const F = () => <footer><a href="https://instagram.com"><Instagram /></a></footer>;';
  await confere(new ProjetoMemoria({ "package.json": '{"dependencies":{"next":"16.0.0"}}', "src/Footer.tsx": ruim }), {}, rel, { semRede: true, semProvas: true });
  temNome(le(rel), "link-social"); assert.match(le(rel).item("link-social").detalhe, /instagram \(src\/Footer\.tsx\)/);
  temNome(await noAr('<html><footer><a href="https://instagram.com"><svg></svg></a></footer></html>'), "link-social");
});

const falta = (c) => Object.assign(new Error(c), { code: c });
const dnsDe = (t) => ({ resolveTxt: async (n) => { if (t[n] instanceof Error) throw t[n]; if (!t[n]) throw falta("ENODATA"); return [[t[n]]]; }, resolveCname: async () => { throw falta("ENODATA"); } });
test("SPF: conta o que vem dentro de cada include e só acusa acima de 10", async () => {
  const roda = async (t) => { const rel = new Relatorio(); await dominio({ base: "https://ze.com.br", home: "", pega: async () => ({ s: 404, t: "", h: new Headers() }), dns: dnsDe({ "_dmarc.ze.com.br": "v=DMARC1; p=reject", ...t }) }, {}, rel); return le(rel); };
  const dentro = { "a.com": "v=spf1 a mx ip4:1.2.3.4 include:b.com -all", "b.com": "v=spf1 include:c.com exists:%{i}.x.com ~all", "c.com": "v=spf1 ip4:1.1.1.1 ptr -all" }; // a.com vale 1+a+mx+(b: 1+exists+(c: 1+ptr)) = 7
  temNome(await roda({ ...dentro, "ze.com.br": "v=spf1 include:a.com include:a.com -all" }), "spf-longo");
  assert.match((await roda({ ...dentro, "ze.com.br": "v=spf1 include:a.com include:a.com -all" })).item("spf-longo").detalhe, /pede 14/);
  assert.equal((await roda({ ...dentro, "ze.com.br": "v=spf1 a mx ptr include:a.com ~all" })).nivel("spf-longo"), "ok", "10 é o limite, e cabe");
  assert.equal((await roda({ ...dentro, "ze.com.br": "v=spf1 include:a.com -all include:a.com" })).nivel("spf-longo"), "ok", "depois do all nada vale");
  assert.equal((await roda({ ...dentro, "c.com": falta("ETIMEOUT"), "ze.com.br": "v=spf1 include:a.com ~all" })).nivel("spf-longo"), undefined, "faltou uma parte: não diz que está certo");
  assert.equal((await roda({ "x.com": "v=spf1 include:ze.com.br ~all", "ze.com.br": "v=spf1 include:x.com ~all" })).nivel("spf-longo"), "avisa", "um chama o outro sem fim, e a conta para");
});

const base = "create table public.pedidos (id int, dono uuid);\nalter table pedidos enable row level security;\ncreate policy p on pedidos for select using (auth.uid() = dono);\n";
const sql = (s, antes = base) => roda({ "supabase/migrations/1.sql": antes + s });
test("visão do Supabase: sem security_invoker sobre tabela fechada avisa", async () => {
  for (const s of ["create view public.resumo as select * from pedidos;", "create or replace view resumo as select p.id from public.pedidos p;", 'CREATE VIEW "public"."resumo" WITH (security_invoker = false) AS SELECT * FROM "public"."pedidos";',
    "create view resumo with (security_invoker = on) as select * from pedidos; create or replace view resumo as select id from pedidos;", "create view resumo as select * from pedidos; revoke select on resumo from anon;", "create view a as select * from pedidos; alter view a rename to resumo;",
    "create view resumo as select dono, count(*) from pedidos group by dono;", "alter default privileges in schema public revoke all on tables from anon, authenticated; create view resumo as select * from pedidos; grant select on resumo to authenticated;"]) { const r = await sql(s); temNome(r, "visao-aberta"); assert.match(r.item("visao-aberta").detalhe, /resumo \(lê pedidos\)/, s); }
});
test("visão do Supabase: a que respeita a RLS, a fechada e a pública não são acusadas", async () => {
  for (const s of ["create view resumo with (security_invoker = true) as select * from pedidos;", "create view resumo with (security_invoker) as select * from pedidos;", "create view resumo as select * from pedidos; alter view resumo set (security_invoker = on);", "create view resumo as select * from pedidos; revoke all on resumo from anon, authenticated;",
    "create view resumo as select * from pedidos; drop view if exists resumo;", "create view privado.resumo as select * from pedidos;", "create view resumo as select * from privado.pedidos;", "create view resumo as select * from pedidos where dono = auth.uid();", "create view resumo as select count(*) from pedidos;", "create view perfis_publicos as select id from pedidos;",
    "create materialized view resumo as select * from pedidos;", "create view resumo as select * from outra;", "-- create view resumo as select * from pedidos;", "create function f() returns void as $$ begin create view resumo as select * from pedidos; end $$ language plpgsql set search_path = '';",
    "alter default privileges in schema public revoke all on tables from anon, authenticated; create view resumo as select * from pedidos;", "create view resumo as select * from pedidos; do $$ begin execute format('alter view %I set (security_invoker = true)', v); end $$;"]) assert.equal((await sql(s)).nivel("visao-aberta"), undefined, s);
  assert.equal((await sql("create view vitrine as select * from produtos;", "create table produtos (id int); alter table produtos enable row level security; create policy p on produtos for select using (true);")).nivel("visao-aberta"), undefined, "tabela que todos já leem");
  assert.equal((await roda({ "supabase/migrations/1.sql": `${base}create view resumo as select * from pedidos;` }, { aceitos: { "visao-aberta:resumo": "é para todos" } })).nivel("visao-aberta"), undefined);
});

const funcao = (codigo, config = "[functions.limpa]\nverify_jwt = false\n", mais = {}) => roda({ "supabase/config.toml": config, "supabase/functions/limpa/index.ts": codigo, ...mais });
const PODER = 'import { createClient } from "npm:@supabase/supabase-js@2";\nconst cors = { "Access-Control-Allow-Headers": "authorization, x-client-info, apikey" };\nDeno.serve(async (req) => { const b = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!); const { id } = await req.json(); ';
test("função do Supabase sem porta: avisa só com as três provas", async () => {
  const ruim = await funcao(`${PODER}await b.from("contas").delete().eq("id", id); return new Response("ok", { headers: cors }); });`); temNome(ruim, "funcao-sem-porta"); assert.equal(ruim.item("funcao-sem-porta").detalhe, "limpa");
  const mexe = 'await b.from("contas").update({ ativo: false }).eq("id", id); });';
  for (const [porque, codigo, config, mais] of [
    ["confere a pessoa", `${PODER}const { data } = await b.auth.getUser(req.headers.get("Authorization")!.slice(7)); ${mexe}`], ["compara um segredo", `${PODER}if (req.headers.get("x-cron") !== Deno.env.get("CRON")) return new Response("", { status: 401 }); ${mexe}`], ["confere num arquivo ao lado", `import { exige } from "../_shared/porta.ts";\n${PODER}await exige(req); ${mexe}`, undefined, { "supabase/functions/_shared/porta.ts": 'export const exige = (r) => { if (!r.headers.get("authorization")) throw 1; };' }],
    ["o arquivo ao lado não está aqui", `import { exige } from "../_shared/porta.ts";\n${PODER}await exige(req); ${mexe}`], ["só lê", `${PODER}return Response.json(await b.from("produtos").select()); });`], ["não usa a chave que passa por cima", `${PODER.replace("SERVICE_ROLE", "ANON")}${mexe}`],
    ["verify_jwt ligado", PODER + mexe, "[functions.limpa]\nverify_jwt = true\n"], ["linha comentada", PODER + mexe, "[functions.limpa]\n# verify_jwt = false\n"], ["é de outra função", PODER + mexe, "[functions.outra]\nverify_jwt = false\n[functions.limpa]\nenabled = true\n"], ["desligada", PODER + mexe, "[functions.limpa]\nverify_jwt = false\nenabled = false\n"],
  ]) assert.equal((await funcao(codigo, config, mais)).nivel("funcao-sem-porta"), undefined, porque);
  assert.equal((await roda({ "supabase/config.toml": "[functions.stripe-webhook]\nverify_jwt = false\n", "supabase/functions/stripe-webhook/index.ts": PODER + mexe })).nivel("funcao-sem-porta"), undefined, "aviso de pagamento tem regra própria");
});

test("next.config: imagem de qualquer site avisa; endereço escrito, sem tratamento ou site exportado não", async () => {
  const cfg = (x) => roda({ "next.config.ts": `export default { ${x} };` });
  temNome(await cfg('images: { remotePatterns: [{ protocol: "https", hostname: "**" }] }'), "imagem-de-fora");
  for (const x of ['images: { remotePatterns: [{ hostname: "**.loja.com.br" }] }', 'images: { unoptimized: true, remotePatterns: [{ hostname: "**" }] }', 'output: "export", images: { remotePatterns: [{ hostname: "**" }] }', 'images: { loader: "custom", loaderFile: "./l.ts", remotePatterns: [{ hostname: "**" }] }', '// images: { remotePatterns: [{ hostname: "**" }] }']) assert.equal((await cfg(x)).nivel("imagem-de-fora"), undefined, x);
});

const VALOR = ["q8Zr2Lx9", "Vw4Tn7Bc", "Yk1Hs6Pd"].join(""); // montado em pedaços: nenhum leitor confunde com vazamento
test("wrangler: segredo em vars trava, e o valor nunca aparece", async () => {
  for (const [f, s] of [["wrangler.toml", `name = "x"\n[vars]\nADMIN_TOKEN = "${VALOR}"\n`], ["wrangler.toml", `[env.production.vars]\nJWT_SECRET = '${VALOR}'\n`], ["wrangler.toml", `vars = { DB_PASSWORD = "${VALOR}" }\n`], ["api/wrangler.jsonc", `{\n  // nota\n  "vars": { "COR": "azul", "RESEND_API_KEY": "${VALOR}" }\n}`], ["wrangler.json", `{"env":{"production":{"vars":{"SESSION_SECRET":"${VALOR}"}}}}`]]) {
    const r = await roda({ [f]: s }); temNome(r, "segredo-wrangler", "trava"); assert.ok(r.item("segredo-wrangler").voce); assert.ok(!JSON.stringify(r.itens).includes(VALOR), "o valor não sai");
  }
});
test("wrangler: valor público, de exemplo, de desenvolvimento ou só o nome não trava", async () => {
  for (const [f, s] of [["wrangler.toml", '[vars]\nAPI_KEY = "coloque-a-sua-chave-aqui"\n'], ["wrangler.toml", `[vars]\nTURNSTILE_SITE_KEY = "${VALOR}"\nPUBLIC_API_KEY = "${VALOR}"\nCLIENT_ID = "${VALOR}"\n`], ["wrangler.toml", `[env.dev.vars]\nJWT_SECRET = "${VALOR}"\n`], ["wrangler.toml", `[[kv_namespaces]]\nAPI_KEY = "${VALOR}"\n`], ["wrangler.toml", '[vars]\nPOSTHOG_API_KEY = "phc_q8Zr2Lx9Vw4Tn7BcYk1Hs6Pd"\nAPI_TOKEN = "https://api.loja.com.br/v1/token/1"\n'],
    ["wrangler.jsonc", `{ "env": { "local": { "vars": { "JWT_SECRET": "${VALOR}" } } } }`], ["wrangler.jsonc", `{\n  // "vars": { "JWT_SECRET": "${VALOR}" }\n}`], ["testes/wrangler.toml", `[vars]\nJWT_SECRET = "${VALOR}"\n`]]) assert.equal((await roda({ [f]: s })).nivel("segredo-wrangler"), undefined, s);
  assert.equal((await roda({ "wrangler.toml": `[vars]\nSTRIPE_SECRET_KEY = "${chave.stripe}"\n` })).nivel("segredo-wrangler"), undefined, "essa já trava em chave escrita nos arquivos");
});

const loja = (naoTem, erro) => { const pedidos = []; return Object.assign(async (u) => { pedidos.push(String(u)); if (erro) { if (erro instanceof Error) throw erro; return new Response(null, { status: erro }); } return new Response(null, { status: naoTem.some((n) => String(u).split("/").includes(n)) ? 404 : 200 }); }, { pedidos }); };
const lista = async (arquivos, busca, op = {}) => { const rel = new Relatorio(); await pacotes(new ProjetoMemoria(arquivos), op.cfg ?? {}, rel, { busca, ambiente: {}, ...op }); return le(rel); };
const mapa = (deps, mais = {}) => ({ "package.json": JSON.stringify({ name: "loja", dependencies: deps, ...mais }) });
test("pacote inventado trava no npm e no PyPI; o que existe passa", async () => {
  const r = await lista(mapa({ react: "^19.0.0", "react-pix-facil": "^1.0.0" }), loja(["react-pix-facil"])); temNome(r, "pacote-inventado", "trava"); assert.match(r.item("pacote-inventado").detalhe, /^react-pix-facil \(npm, package\.json\)$/);
  assert.equal((await lista(mapa({ react: "^19.0.0" }), loja([]))).nivel("pacote-inventado"), "ok");
  const py = await lista({ "requirements.txt": "flask==3.0.0\nFlask_Pix.Facil>=1.0  # nota\n" }, loja(["flask-pix-facil"])); assert.equal(py.nivel("pacote-inventado"), "trava"); assert.match(py.item("pacote-inventado").detalhe, /flask-pix-facil \(PyPI/);
  assert.equal((await lista(mapa({ "react-pix-facil": "1" }), loja(["react-pix-facil"]), { cfg: { aceitos: { "pacote:react-pix-facil": "é nosso" } } })).nivel("pacote-inventado"), undefined);
});
test("pacote que a loja pública não tem como conhecer nem é perguntado", async () => {
  const nada = async (arquivos, op) => { const b = loja(["x"]); const r = await lista(arquivos, b, op); assert.equal(r.nivel("pacote-inventado"), undefined, JSON.stringify(arquivos)); assert.deepEqual(b.pedidos, []); };
  for (const v of ["file:../x", "link:../x", "workspace:*", "github:dono/x", "dono/x", "git+https://github.com/dono/x.git", "https://loja.com/x.tgz", "npm:outro@1", "jsr:@a/x", "catalog:", "portal:../x"]) await nada(mapa({ x: v }));
  await nada(mapa({ "@minha-empresa/x": "^1.0.0" })); await nada({ ...mapa({ x: "1" }), "pacotes/x/package.json": '{"name":"x"}' }); await nada({ ...mapa({ x: "1" }), ".npmrc": "registry=https://npm.minhaempresa.com.br/\n" }); await nada(mapa({ x: "1" }), { ambiente: { npm_config_registry: "https://npm.minhaempresa.com.br/" } });
  await nada({ ...mapa({ x: "^1.0.0" }), "package-lock.json": '{"packages":{"node_modules/x":{"version":"1.0.0"}}}' }); await nada({ ...mapa({ x: "^1.0.0" }), "pnpm-lock.yaml": "packages:\n  x@1.0.0:\n    resolution: {}\n" }); await nada({ "docs/package.json": '{"dependencies":{"x":"1"}}' }); await nada({ "templates/app/package.json": '{"dependencies":{"x":"1"}}' });
  for (const s of ["--extra-index-url https://pip.minhaempresa.com.br\nx==1\n", "x @ file:///home/eu/x\n", "-e git+https://github.com/dono/x#egg=x\n./x\n", "# x\n", "pkg-resources==0.0.0\n"]) await nada({ "requirements.txt": s });
});
test("loja de pacotes fora do ar, ou só uma das duas respostas dizendo 404: não conferi", async () => {
  for (const e of [new TypeError("sem rede"), 500, 429, 403]) { const r = await lista(mapa({ x: "1" }), loja([], e)); assert.equal(r.nivel("pacote-inventado"), "avisa"); assert.ok(r.item("pacote-inventado").duvida, String(e)); }
  const cai = loja([], new TypeError("sem rede")); await lista(mapa(Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`p${i}`, "1"]))), cai); assert.ok(cai.pedidos.length <= 16, `insistiu ${cai.pedidos.length} vezes`);
  let n = 0; const meia = await lista(mapa({ x: "1" }), async () => new Response(null, { status: n++ ? 200 : 404 })); assert.ok(meia.item("pacote-inventado").duvida);
  const muitos = await lista(mapa(Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`p${i}`, "1"]))), loja([])); assert.ok(muitos.item("pacote-inventado").duvida); assert.match(muitos.item("pacote-inventado").detalhe, /150 de 200/);
  assert.ok((await lista(mapa({ x: "1" }), loja(["x"]), { semRede: true })).item("pacote-inventado").duvida);
});
test("no navegador a loja de pacotes não é chamada: a página só fala com a osv.dev e o GitHub", async () => {
  const antes = globalThis.fetch, pedidos = []; globalThis.fetch = async (u) => { pedidos.push(String(u)); return Response.json({ results: [] }); };
  try { const r = await trabalha({ tipo: "pasta", arquivos: [{ caminho: "loja/package.json", arquivo: new File(['{"dependencies":{"react-pix-facil":"1"}}'], "package.json") }] }); assert.ok(!r.itens.some((i) => i.id === "pacote-inventado")); assert.ok(pedidos.every((u) => u.startsWith("https://api.osv.dev/")), pedidos.join()); } finally { globalThis.fetch = antes; }
});
test("segredo do wrangler nunca vira falha antiga; os outros podem", async () => {
  const p = new ProjetoMemoria({ "wrangler.toml": `[vars]\nADMIN_TOKEN = "${VALOR}"\n`, "next.config.ts": 'export default { images: { remotePatterns: [{ hostname: "**" }] } };' }), rel = new Relatorio(); await confere(p, {}, rel, { semRede: true, soSeguranca: true, semProvas: true });
  const base = junta(rel.itens, p); assert.ok(base.fora.some((i) => i.id === "segredo-wrangler")); assert.ok(![...base.trava.keys()].some((k) => k.startsWith("segredo-wrangler"))); assert.ok([...base.avisa.keys()].some((k) => k.startsWith("imagem-de-fora")));
});
test("arquivo feito para travar não prende as regras novas", () => rapido(10_000, "regras novas", () => {
  const cheio = (x) => x.repeat(Math.ceil(600_000 / x.length));
  for (const x of ["create view v as select a from ", 'create policy "', "$a$ ", "drop view a,"]) visaoAberta(`create view z as select 1;${cheio(x)}`, new Set(["a"]));
  for (const x of ['"vars": {', "[vars]\n", 'A_KEY = "']) for (const f of ["wrangler.toml", "wrangler.jsonc"]) segredoNoWrangler(cheio(x), f);
  for (const x of ["<a ", '<a href="https://instagram.com">', "<a href={`"]) redesVazias(cheio(x));
  familiasDeFonte(cheio("import {")); semTrava(new ProjetoMemoria({ "requirements.txt": cheio("a[") }), {});
}));
test("cada regra nova tem nome e risco nas duas línguas", () => {
  for (const id of ["cookie-de-fora", "certificado", "erro-404", "erro-404-saida", "titulo-paginas", "og-imagem", "link-social", "spf-longo", "pacote-inventado", "visao-aberta", "funcao-sem-porta", "imagem-de-fora", "segredo-wrangler"]) { assert.equal(FALHA[id]?.length, 2, id); assert.equal(risco(id)?.length, 2, id); assert.notEqual(...FALHA[id]); }
});
