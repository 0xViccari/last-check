import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("../security-test.mjs", import.meta.url));
const RAIZ = fileURLToPath(new URL("..", import.meta.url));

test("--diario acrescenta uma linha por rodada, sem o detalhe", () => {
  const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sectest-")), "diario.jsonl");
  try {
    for (let i = 0; i < 2; i++) execFileSync(process.execPath, [CLI, "--pasta=.", "--offline", `--diario=${arq}`], { cwd: RAIZ, encoding: "utf8" });
    const linhas = fs.readFileSync(arq, "utf8").trim().split("\n");
    assert.equal(linhas.length, 2, "duas rodadas, duas linhas");
    const r = JSON.parse(linhas[0]);
    for (const k of ["quando", "nome", "modo", "versao", "trava", "avisa", "ok", "itens"]) assert.ok(k in r, `falta ${k}`);
    assert.equal(r.modo, "pasta");
    assert.ok(Array.isArray(r.itens) && r.itens.length, "tem itens");
    for (const it of r.itens) {
      assert.ok(it.grupo && it.id && it.nivel, "item com grupo, id e nível");
      assert.ok(!("detalhe" in it), "o diário nunca guarda o detalhe");
    }
  } finally { fs.rmSync(path.dirname(arq), { recursive: true, force: true }); }
});
