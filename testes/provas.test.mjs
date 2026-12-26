import assert from "node:assert/strict";
import { test } from "node:test";
import { projeto } from "./ajuda.mjs";
import { pulado } from "../lib/provas.mjs";

const LOJA = { "package.json": { dependencies: { stripe: "20.0.0", "next-auth": "5.0.0" } }, "package-lock.json": { packages: {} } };
const T = 'it("o mesmo aviso duas vezes credita uma vez", () => {})', cfg = (p) => ({ "security-test.json": { provas: { webhook: { arquivo: "testes/pagar.test.js", trecho: "o mesmo aviso duas vezes", ...p } } } });
const com = (arqs, f) => { const p = projeto({ ...LOJA, ...arqs }); try { f(p); } finally { p.fim(); } };

test("sem teste apontado, avisa e diz o que provar; com `exigir`, trava", () => com({}, (p) => {
  const r = p.roda();
  assert.equal(r.nivel("prova:webhook"), "avisa"); assert.equal(r.nivel("prova:preco"), "avisa"); assert.equal(r.nivel("prova:dono"), "avisa");
  assert.match(r.item("prova:webhook").conserto, /duas vezes/);
  assert.equal(r.nivel("prova:arquivo"), undefined, "não sugere regra de envio de arquivo para quem não recebe arquivo");
  p.poe({ "security-test.json": { provas: { preco: { exigir: true } } } });
  assert.equal(p.roda().nivel("prova:preco"), "trava");
}));
test("teste presente passa; sumiu, foi pulado ou mudou de nome: trava", () => com({ "testes/pagar.test.js": T, ...cfg({}) }, (p) => {
  assert.equal(p.roda().nivel("prova:webhook"), "ok");
  for (const [novo, motivo] of [["it.skip" + T.slice(2), /pulado/], ["", /sumiu o teste/], ['it("outra coisa", () => {})', /sumiu o teste/]]) {
    p.poe({ "testes/pagar.test.js": novo });
    const r = p.roda();
    assert.equal(r.nivel("prova:webhook"), "trava", novo); assert.match(r.item("prova:webhook").detalhe, motivo); assert.equal(r.codigo, 1);
  }
}));
test("--provar roda o comando: passou é ok, falhou trava; sem a opção não roda nada", () => {
  for (const [saida, nivel] of [[0, "ok"], [1, "trava"]]) com({ "testes/pagar.test.js": T, "roda.js": `require("fs").writeFileSync("rodou.txt", "1"); process.exit(${saida})`, ...cfg({ comando: "node roda.js" }) }, (p) => {
    assert.equal(p.roda().nivel("prova:webhook"), "ok");
    assert.equal(p.roda("--provar").nivel("prova:webhook"), nivel);
  });
});
test("não se aplica pede motivo e passa; caminho fora do projeto trava", () => com({ "security-test.json": { provas: { cupom: { naoSeAplica: "não temos cupom" }, preco: { arquivo: "../../segredo.test.js" } } } }, (p) => {
  const r = p.roda();
  assert.equal(r.nivel("prova:cupom"), "ok"); assert.match(r.item("prova:cupom").detalhe, /não temos cupom/); assert.equal(r.nivel("prova:preco"), "trava");
}));
test("regra própria, com o nome que a pessoa der", () => com({ "t.test.js": "it('x', f)", "security-test.json": { provas: { estoque: { titulo: "Não vende o que não tem", arquivo: "t.test.js" } } } }, (p) => assert.match(p.roda().texto, /✓ Não vende o que não tem/)));
test("teste pulado é reconhecido em cinco linguagens", () => {
  for (const [s, n] of [["it.skip('a', f)", "a"], ["xit('a', f)", "a"], ["@pytest.mark.skip\ndef test_a():", "test_a"], ["func TestA(t *testing.T) {\n t.Skip()", "TestA"], ["@Disabled\nvoid a() {}", "void a"], ["public function test_a() {\n $this->markTestSkipped('x');", "test_a"]]) assert.ok(pulado(s, n), s);
  for (const [s, n] of [["it('a', f)\n\n\nit.skip('b', f)", "it('a'"], ["def test_a():\n  pass", "test_a"], ["it('pula o skip da fila', f)", "pula"]]) assert.ok(!pulado(s, n), s);
});
test("iniciar cria o arquivo com as regras do tipo de projeto e não passa por cima do que existe", () => com({}, (p) => {
  assert.equal(p.roda("iniciar").codigo, 0);
  const r = p.roda();
  assert.equal(r.nivel("prova:webhook"), "avisa");
  assert.equal(p.roda("iniciar").codigo, 1);
}));
