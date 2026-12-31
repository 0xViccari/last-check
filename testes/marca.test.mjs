import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { navegador } from "../lib/papel.mjs";
import { relatorioHtml } from "../lib/relatorio-html.mjs";
import { outrasPaginas, tarefaPrimeiro, tela } from "../lib/tela.mjs";

opcoes.en = false;
const PAG = (x) => `<!doctype html><html lang="pt-BR"><head><title>Padaria</title><meta name="viewport" content="width=device-width"></head><body style="margin:0;font:16px sans-serif;background:#fff;color:#222">${x}</body></html>`;
const SVG = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M6 7h12"/></svg>';
const RUIM = PAG(`<h1>Pão da casa</h1><p class="claro" style="color:#c9c9c9">Aberto todos os dias até as 20h</p><p class="miuda" style="font-size:8px">Consulte as condições da promoção</p>
<button class="lixo" style="width:48px;height:48px">${SVG}</button><div style="position:relative;height:60px"><button class="fecha" style="width:200px;height:48px">Fechar pedido</button><div class="zap" style="position:absolute;left:0;top:0;width:200px;height:48px;background:#0b6b46"></div></div>`);
const BOA = PAG(`<h1>Pão da casa</h1><p>Aberto todos os dias até as 20h</p><button aria-label="Apagar" style="width:48px;height:48px">${SVG}</button><button style="width:200px;height:48px">Fechar pedido</button>
<label style="display:block;color:#bbb"><input type="radio" disabled> 01/01 fechado</label><del style="color:#bbb">R$ 20,00</del><div style="background:url(/f.png);color:#ddd"><p>Texto por cima da foto</p></div>
<div style="background:#111;color:#eee"><p>Faixa escura com letra clara</p></div><span aria-hidden="true" style="color:#ddd">enfeite</span>`);
const NOVAS = ["tela-contraste", "tela-letra", "tela-nome", "tela-coberto"];

test("no Chrome de verdade: apagado, miúdo, sem nome e tampado acusam, com a foto marcada", { skip: !navegador() && "sem Chrome nesta máquina", timeout: 180_000 }, async () => {
  const srv = http.createServer((q, r) => (q.url === "/f.png" ? r.setHeader("content-type", "image/png").end() : r.setHeader("content-type", "text/html; charset=utf-8").end(q.url === "/ruim" ? RUIM : BOA))), pasta = fs.mkdtempSync(path.join(os.tmpdir(), "marca-"));
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  try {
    const ve = async (p, o) => { const r = new Relatorio(); await tela(`http://127.0.0.1:${srv.address().port}${p}`, {}, r, o); return r; }, [mau, bom] = [await ve("/ruim", { fotos: pasta }), await ve("/")], pega = (r) => (id) => r.itens.find((i) => i.id === id), ruim = pega(mau), certa = pega(bom);
    assert.match(ruim("tela-contraste").detalhe, /p\.claro.*1\.\d:1/); assert.match(ruim("tela-letra").detalhe, /p\.miuda.*8 px/); assert.match(ruim("tela-nome").detalhe, /button\.lixo/); assert.match(ruim("tela-coberto").detalhe, /button\.fecha.*← div\.zap/);
    for (const id of NOVAS) { assert.equal(ruim(id).nivel, "avisa", id); assert.equal(certa(id)?.nivel, "ok", `${id}: ${certa(id)?.detalhe}`); assert.ok(ruim(id).foto?.jpeg, `sem foto: ${id}`); }
    assert.ok(fs.readdirSync(pasta).some((f) => /tela-coberto\.jpg$/.test(f)));
    const pagina = (r) => relatorioHtml({ nome: "a", itens: r.itens, trava: 0, avisa: r.itens.length, ok: 0, noAr: true, site: true }), html = pagina(mau); assert.match(html, /class="vista"/); assert.match(html, /img-src data:/); assert.doesNotMatch(pagina(bom), /class="vista"/);
  } finally { srv.close(); fs.rmSync(pasta, { recursive: true, force: true }); }
});

test("a página da tarefa vem primeiro, e index.html é a própria entrada", () => {
  const b = "https://a.com.br/";
  assert.deepEqual(outrasPaginas([`${b}index.html`, `${b}sobre`, `${b}reserva`], b), [`${b}sobre`, `${b}reserva`]);
  assert.deepEqual(tarefaPrimeiro([`${b}sobre`, `${b}reserva`, `${b}blog`, `${b}checkout`]), [`${b}reserva`, `${b}checkout`, `${b}sobre`, `${b}blog`]);
});
