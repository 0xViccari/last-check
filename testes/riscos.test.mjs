// O README promete dizer o que um estranho faria. Aqui isso é cobrado.
import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { confere } from "../lib/confere.mjs";
import { loja } from "../lib/exemplo.mjs";
import { FALHA } from "../lib/falhas.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { REGRAS } from "../lib/provas.mjs";
import { risco, RISCO } from "../lib/riscos.mjs";

test("todo risco pertence a um problema que existe, nas duas línguas", () => {
  for (const [id, r] of Object.entries(RISCO)) { assert.ok(id in FALHA || id.startsWith("inj:"), id); assert.ok(r.length === 2 && r.every((x) => x.endsWith(".")), id); }
  for (const id of Object.keys(REGRAS)) assert.ok(risco(`prova:${id}`), id);
  for (const id of ["constructor", "prova:toString", "sitemap"]) assert.equal(risco(id), undefined);
});

test("a loja de exemplo diz o risco de tudo que acusa, e o que só a pessoa resolve", async () => {
  for (const en of [false, true]) {
    opcoes.en = en;
    const l = loja(), rel = new Relatorio(); await confere(new ProjetoMemoria(l.textos), l.cfg, rel, { semRede: true });
    const ruins = rel.itens.filter((i) => i.nivel !== "ok" && i.id !== "dependencias"); // "sem internet, não conferi" não é um problema achado
    assert.ok(ruins.length >= 4);
    for (const i of ruins) assert.ok(i.risco, i.id);
    assert.deepEqual(ruins.filter((i) => i.voce).map((i) => i.id), ["segredo-arquivos"]);
    assert.ok(rel.itens.every((i) => i.nivel !== "ok" || (!i.risco && !i.voce)));
  }
  opcoes.en = false;
});
