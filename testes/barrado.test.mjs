import assert from "node:assert/strict";
import http from "node:http";
import { test } from "node:test";
import { barrados } from "../lib/barrado.mjs";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { FALHA } from "../lib/falhas.mjs";
import { risco } from "../lib/riscos.mjs";
import { site } from "../lib/site.mjs";

const CASA = "https://loja.example/", s = (src, mais = "") => `<script ${mais} src="${src}"></script>`;
const ve = (html, csp) => barrados(html, csp, CASA);

test("script de fora que a política não autoriza é apontado", () => {
  const u = "https://medidor.example/a.js";
  assert.deepEqual(ve(s(u), "script-src 'self'"), ["medidor.example"]);
  assert.deepEqual(ve(s(u), "default-src 'self'; img-src *"), ["medidor.example"]);
  assert.deepEqual(ve(s(u), "script-src *; script-src-elem 'none'"), ["medidor.example"]);
  assert.deepEqual(ve(s(u), "script-src https://medidor.example, script-src 'self'"), ["medidor.example"], "com duas políticas, as duas mandam");
  assert.deepEqual(ve(s("https://x.medidor.example/b/a.js"), "script-src https://x.medidor.example/c/"), ["x.medidor.example"]);
  assert.deepEqual(ve(s("https://medidor.example/a.js"), "script-src *.medidor.example"), ["medidor.example"], "o asterisco não vale para o próprio domínio");
});
test("o que a política deixa passar não vira aviso", () => {
  const u = "https://x.medidor.example/b/a.js";
  for (const f of ["*", "https:", "https://x.medidor.example", "x.medidor.example", "*.medidor.example", "https://x.medidor.example/b/", "https://x.medidor.example/b/a.js", "https://x.medidor.example:443", "'strict-dynamic' 'nonce-abc'"]) assert.deepEqual(ve(s(u), `script-src 'self' ${f}`), [], f);
  assert.deepEqual(ve(s(u, 'nonce="abc"'), "script-src 'nonce-abc'"), []);
  assert.deepEqual(ve(s(u, 'integrity="sha384-AAAA"'), "script-src 'sha384-AAAA'"), []);
  assert.deepEqual(ve(s("/a.js") + s("https://loja.example/b.js"), "script-src 'self'"), []);
  assert.deepEqual(ve(s(u), "img-src 'self'"), [], "sem regra de script, nada é barrado");
});
test("etiqueta que não roda, em comentário ou dentro de texto não conta", () => {
  const u = "https://medidor.example/a.js";
  for (const h of [`<!-- ${s(u)} -->`, s(u, 'type="text/plain"'), `<script>const a = '<script src="${u}">';</script>`, '<script type="application/ld+json">{}</script>']) assert.deepEqual(ve(h, "script-src 'self'"), [], h);
});
test("página enorme e quebrada não prende o teste", () => {
  for (const x of ["<!--", "<script ", "<script>", "<script src='https://a.example/", "<"]) {
    const antes = performance.now();
    ve(x.repeat(200_000), "script-src 'self'");
    assert.ok(performance.now() - antes < 1500, x);
  }
});
test("o script que a hospedagem só põe para navegador é visto, e a pessoa pode aceitar", async () => {
  opcoes.en = false;
  const srv = http.createServer((q, r) => {
    if (q.url !== "/") { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": "text/html", "content-security-policy": "script-src 'self'" });
    r.end(`<!doctype html><html><body>oi${/text\/html/.test(q.headers.accept ?? "") ? s("https://medidor.example/a.js") : ""}</body></html>`);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const roda = async (cfg) => { const rel = new Relatorio(); await site(`http://127.0.0.1:${srv.address().port}/`, cfg, rel); return rel.itens.find((i) => i.id === "csp-barra"); };
  const achou = await roda({}), aceito = await roda({ aceitos: { "csp-barra": "é da hospedagem" } });
  srv.close();
  assert.equal(achou?.nivel, "avisa");
  assert.match(JSON.stringify(achou), /medidor\.example/);
  assert.equal(aceito, undefined);
  assert.equal(FALHA["csp-barra"].length, 2);
  assert.equal(risco("csp-barra").length, 2);
});
