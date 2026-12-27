// O resumo aparece na página do GitHub: texto de um projeto estranho não pode virar link, imagem, HTML nem chamar ninguém.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { opcoes } from "../lib/base.mjs";
import { mudou, resumo } from "../lib/resumo.mjs";

const CLI = fileURLToPath(new URL("../security-test.mjs", import.meta.url));

test("resumo: texto do projeto não vira link, imagem, HTML nem menção", () => {
  opcoes.en = false;
  const r = resumo({ nome: "loja", vereda: "Ainda não.", trava: 1, avisa: 0, ok: 3, itens: [{ nivel: "trava", item: "Chave no código", detalhe: "![x](https://mau.example/a.png) <img src=x> @alguem `rm`\n## título", conserto: "Rode `a < b`." }] });
  assert.ok(!/!\[|\]\(|<img|https:\/\/mau|@alguem|\n## título/.test(r), r);
  assert.ok(r.includes("<code>a &lt; b</code>") && r.includes("| 1 | 0 | 3 |") && r.includes("### Resolva antes de publicar"));
});

test("--resumo acrescenta ao arquivo, sem apagar o que já estava lá", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sectest-")), arq = path.join(dir, "r.md");
  try {
    fs.writeFileSync(arq, "de outro passo\n");
    const r = spawnSync(process.execPath, [CLI, "exemplo", "--lang=pt", `--resumo=${arq}`], { encoding: "utf8" }), texto = fs.readFileSync(arq, "utf8");
    assert.equal(r.status, 1);
    assert.ok(texto.startsWith("de outro passo\n") && texto.includes("## minha\\-loja: Ainda não.") || texto.includes("## minha-loja: Ainda não."), texto);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("diário: diz o que foi resolvido e o que apareceu desde a última vez", () => {
  const linha = (nome, ...ruins) => ({ quando: "2026-12-27T00:00:00Z", nome, modo: "pasta", itens: [{ grupo: "A", id: "certo", nivel: "ok" }, ...ruins.map((id) => ({ grupo: "A", id, nivel: "trava" }))] });
  const texto = [JSON.stringify(linha("loja", "a", "b")), JSON.stringify(linha("outra", "z")), "{cortada"].join("\n");
  assert.equal(mudou("", linha("loja")), undefined);
  assert.equal(mudou(texto, linha("nova", "a")), undefined);
  const m = mudou(texto, linha("loja", "b", "c", "d"));
  assert.deepEqual([m.resolvidos, m.novos], [1, 2]);
});
