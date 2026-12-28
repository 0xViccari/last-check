// O bloco "cole na sua IA" aparece sozinho no terminal de quem roda, sem precisar achar uma flag.
import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes } from "../lib/base.mjs";
import { ofereceIa, paraIa } from "../lib/relatorio-html.mjs";

test("aparece sozinho só com achado, em terminal de gente e sem --ia", () => {
  assert.equal(ofereceIa({ trava: 1, avisa: 0, temIa: false, tty: true }), true);
  assert.equal(ofereceIa({ trava: 0, avisa: 2, temIa: false, tty: true }), true);
  assert.equal(ofereceIa({ trava: 0, avisa: 0, temIa: false, tty: true }), false); // nada a corrigir
  assert.equal(ofereceIa({ trava: 2, avisa: 1, temIa: true, tty: true }), false); // a pessoa já pediu --ia
  assert.equal(ofereceIa({ trava: 2, avisa: 1, temIa: false, tty: false }), false); // CI: sem terminal, fica quieto
});

test("o prompt pede para a IA apontar alarme falso", () => {
  opcoes.en = false;
  const itens = [{ nivel: "avisa", id: "x", item: "Algo para ajustar", detalhe: "", conserto: "Conserte assim." }];
  assert.match(paraIa("proj", itens), /alarme falso/i);
  opcoes.en = true;
  assert.match(paraIa("proj", itens), /false alarm/i);
  opcoes.en = false;
});
