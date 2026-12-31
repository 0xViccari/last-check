import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { gemeoDe } from "../lib/gemeo.mjs";
import { site } from "../lib/site.mjs";

const vazio = async () => { throw Object.assign(new Error("x"), { code: "ENODATA" }); };
const PAGINA = '<html><head><title>Loja da Ana</title><link rel="canonical" href="https://loja.com.br/"></head><body><h1>Loja</h1></body></html>', vai = (para) => [301, { location: para }, ""];
/** `rotas`: endereço inteiro → [status, cabeçalhos, corpo], ou "cai" para sem resposta. O que não está aqui responde 404. */
async function olha(rotas, cfg = {}, pedido = "https://loja.com.br/", extra = {}) {
  opcoes.en = false;
  const antes = globalThis.fetch, pedidos = [];
  globalThis.fetch = async (u) => { pedidos.push(String(u)); const r = rotas[String(u)] ?? [404, {}, "nada"]; if (r === "cai") throw new Error("sem rede"); return new Response(r[2], { status: r[0], headers: { "content-type": "text/html", ...r[1] } }); };
  const rel = new Relatorio();
  try { await site(pedido, cfg, rel, { dns: { resolveTxt: vazio, resolveMx: vazio, resolveNs: vazio, resolveCname: vazio }, certificado: async () => null, confirma: vazio, ...extra }); } finally { globalThis.fetch = antes; }
  const item = (id) => rel.itens.find((i) => i.id === id);
  return { par: item("outro-endereco"), http: item("http-aberto"), pedidos };
}
const CASA = { "https://loja.com.br/": [200, {}, PAGINA], "http://loja.com.br/": vai("https://loja.com.br/"), "https://www.loja.com.br/": vai("https://loja.com.br/") };

test("quem tem par: domínio com e sem www; subdomínio, IP e hospedagem emprestada, não", () => {
  assert.deepEqual(["loja.com.br", "www.loja.com.br", "ana.dev", "app.loja.com.br", "loja.vercel.app", "www.app.loja.com", "10.0.0.1", "localhost"].map(gemeoDe), ["www.loja.com.br", "loja.com.br", "www.ana.dev", null, null, null, null, null]);
});
test("os dois nomes levam ao mesmo lugar, e http vai para https: tudo certo", async () => {
  const r = await olha(CASA);
  assert.equal(r.par.nivel, "ok"); assert.equal(r.http.nivel, "ok");
  const w = await olha({ "https://www.loja.com.br/": [200, {}, PAGINA], "https://loja.com.br/": vai("https://www.loja.com.br/") }, {}, "https://www.loja.com.br/");
  assert.equal(w.par.nivel, "ok");
});
test("o outro nome caído, com erro, inexistente ou de outra pessoa aparece com o que houve", async () => {
  for (const [r, diz] of [["cai", /www\.loja\.com\.br não abre/], [[522, {}, ""], /responde 522/], [[404, {}, ""], /responde 404/], [vai("https://vende-se.example/"), /outro endereço: vende-se\.example/]]) {
    const x = await olha({ ...CASA, "https://www.loja.com.br/": r });
    assert.equal(x.par.nivel, "avisa"); assert.match(x.par.detalhe, diz); assert.match(x.par.conserto, /cadastre também www\.loja\.com\.br/);
  }
});
test("cópia só é defeito quando não aponta o endereço certo", async () => {
  assert.equal((await olha({ ...CASA, "https://www.loja.com.br/": [200, {}, PAGINA] })).par.nivel, "ok");
  assert.match((await olha({ ...CASA, "https://www.loja.com.br/": [200, {}, "<html><h1>Loja</h1></html>"] })).par.detalhe, /abre uma cópia/);
});
test("proteção contra robô e página fechada não viram acusação", async () => {
  for (const r of [[403, { "x-vercel-mitigated": "challenge" }, "<html>"], [429, {}, ""], [401, {}, ""]]) assert.equal((await olha({ ...CASA, "https://www.loja.com.br/": r })).par, undefined);
});
test("http que não muda para https aparece; porta fechada, não", async () => {
  const r = await olha({ ...CASA, "http://loja.com.br/": [200, {}, PAGINA] });
  assert.equal(r.http.nivel, "avisa"); assert.match(r.http.detalhe, /abre sem cadeado/);
  assert.equal((await olha({ ...CASA, "http://loja.com.br/": "cai" })).http, undefined);
});
test("aceito no security-test.json, ou aberto pela página do site, nem pergunta", async () => {
  const a = await olha(CASA, { aceitos: { "outro-endereco": "o www é de outro sistema", "http-aberto": "legado" } });
  assert.equal(a.par, undefined); assert.ok(!a.pedidos.some((u) => u.includes("www.") || u.startsWith("http:")));
  const b = await olha({}, {}, "https://loja.com.br/", { abrir: async (u) => ({ s: u.includes("www.") ? 522 : 200, h: new Headers(), t: PAGINA }) });
  assert.equal(b.par, undefined);
});
