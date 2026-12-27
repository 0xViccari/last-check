import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { relatorioHtml } from "../lib/relatorio-html.mjs";

function rel() {
  const r = new Relatorio();
  r.nota("Segredos", "stripe", "Chave do Stripe no histórico", "trava", "src/a.ts", "Troque a chave.");
  r.nota("Injeção", "inj:api.js:2", "Consulta montada com texto", "avisa", "api.js:2", "Use parâmetro e um teste.");
  r.nota("Dependências", "ok", "Nenhuma falha conhecida", "ok");
  return r;
}

test("relatório traz veredito, contas e consertos", () => {
  opcoes.en = false;
  const h = relatorioHtml({ nome: "minha-loja", itens: rel().itens, trava: 1, avisa: 1, ok: 1, quando: new Date("2026-12-26T18:00:00Z") });
  assert.match(h, /<!DOCTYPE html>/);
  assert.match(h, /Ainda não\./); // tem trava → não vai
  assert.match(h, /minha-loja/);
  assert.match(h, /Troque a chave\./);
  assert.match(h, /<b>1<\/b>/);
  assert.match(h, /Injeção/);
  assert.doesNotMatch(h, /<script/i); // relatório nunca roda script
});

test("escapa o que veio do projeto e nunca injeta HTML", () => {
  opcoes.en = false;
  const r = new Relatorio();
  r.nota("X", "x", "<img src=x onerror=alert(1)>", "avisa", "a&b<c>", 'fecha "aspas"');
  const h = relatorioHtml({ nome: "<b>eu</b>", itens: r.itens, trava: 0, avisa: 1, ok: 0 });
  assert.doesNotMatch(h, /<img src=x/);
  assert.match(h, /&lt;img src=x/);
  assert.match(h, /&lt;b&gt;eu&lt;\/b&gt;/);
});

test("em inglês muda os rótulos", () => {
  opcoes.en = true;
  const h = relatorioHtml({ nome: "my-shop", itens: rel().itens.filter((i) => i.nivel === "ok"), trava: 0, avisa: 0, ok: 3 });
  assert.match(h, /Ship it\./);
  assert.match(h, /Blocking/);
  opcoes.en = false;
});
