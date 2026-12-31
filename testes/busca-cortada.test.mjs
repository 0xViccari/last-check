import { test } from "node:test";
import assert from "node:assert/strict";
import { cortadas } from "../lib/pagina.mjs";

const p = (nome, titulo, desc) => [nome, `<html><head><title>${titulo}</title><meta name="description" content="${desc}"></head><body>x</body></html>`];
const LONGA = "Pão quente das seis às vinte no centro da cidade, com entrega no bairro e encomenda de bolo para festa pelo telefone da loja, todos os dias da semana, também no feriado";
const nomes = (...lista) => cortadas(lista).map(([f]) => f);

test("texto da busca: reticências no fim avisam, na descrição e no título", () => {
  assert.deepEqual(nomes(p("/a", "Padaria do Zé", `${LONGA.slice(0, 120)}…`)), ["/a"]);
  assert.deepEqual(nomes(p("/a", "Padaria do Zé", `${LONGA.slice(0, 120)}...`)), ["/a"]);
  assert.deepEqual(nomes(p("/a", "Encomenda de bolo de casamento com recheio de… | Padaria do Zé", "Bolo sob encomenda.")), ["/a"]);
});
test("texto da busca: duas páginas fatiadas no mesmo tamanho avisam, com o tamanho", () => {
  const maus = cortadas([p("/a", "A", LONGA.slice(0, 141)), p("/b", "B", `Bolo ${LONGA}`.slice(0, 141)), p("/c", "C", "Doce de festa feito no dia.")]);
  assert.deepEqual(maus.map(([f]) => f), ["/a", "/b"]);
  assert.match(maus[0][1], /141/);
});
test("texto da busca: o que está certo não vira aviso", () => {
  assert.deepEqual(nomes(p("/a", "Padaria", `${LONGA}.`), p("/b", "Bolos", `${LONGA}!`)), []);
  assert.deepEqual(nomes(p("/a", "Padaria", LONGA)), [], "uma só, sem ponto no fim, é estilo");
  assert.deepEqual(nomes(p("/a", "Padaria", LONGA), p("/b", "Bolos", LONGA)), [], "a mesma descrição nas duas é o item da repetida");
  assert.deepEqual(nomes(p("/a", "Padaria", `${LONGA}, e muito mais…`), p("/b", "Esperando…", "Já vem…")), [], "jeito de falar e texto curto");
});
