import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { baixa, doRepositorio } from "../lib/repo.mjs";
import { projeto } from "./ajuda.mjs";

const CLI = fileURLToPath(new URL("../security-test.mjs", import.meta.url));

test("link de repositório é reconhecido; site e página de dentro do GitHub não", () => {
  for (const u of ["https://github.com/dono/projeto", "https://github.com/dono/projeto.git", "https://www.github.com/dono/projeto/", "https://github.com/dono/projeto?tab=readme"])
    assert.deepEqual(doRepositorio(u), { nome: "dono/projeto", origem: "https://github.com/dono/projeto.git" });
  assert.equal(doRepositorio("https://gitlab.com/a/b.c").nome, "a/b.c");
  for (const u of ["https://github.com", "https://github.com/dono", "https://github.com/dono/projeto/issues/1", "https://github.com.golpe.com/a/b", "https://x@github.com/a/b", "http://github.com/a/b", "https://github.com/../..", "https://minhaloja.com/a/b"])
    assert.equal(doRepositorio(u), null, u);
});

test("baixa com o histórico, sem ele quando pedido, e apaga tudo no fim", () => {
  const p = projeto({ "a.js": "1" });
  try {
    p.poe({ "b.js": "2" }); p.grava("dois");
    const origem = pathToFileURL(p.raiz).href;
    for (const [semHistorico, commits] of [[false, 2], [true, 1]]) {
      const r = baixa(origem, { semHistorico, protocolo: "file" });
      assert.ok(fs.existsSync(path.join(r.raiz, "b.js")));
      assert.equal(Number(spawnSync("git", ["-C", r.raiz, "rev-list", "--count", "HEAD"], { encoding: "utf8" }).stdout), commits);
      r.apaga();
      assert.ok(!fs.existsSync(path.dirname(r.raiz)), "a pasta temporária some");
    }
  } finally { p.fim(); }
});

test("só https: outro protocolo e endereço que não existe viram erro, sem travar", () => {
  const p = projeto({ "a.js": "1" });
  try { assert.equal(baixa(pathToFileURL(p.raiz).href).erro, "baixar"); } finally { p.fim(); }
});

test("código baixado nunca roda: --provar com link é recusado antes de baixar", () => {
  for (const extra of ["--provar", "--offline", "https://minhaloja.com"]) {
    const r = spawnSync(process.execPath, [CLI, "https://github.com/dono/projeto", extra, "--lang=pt"], { encoding: "utf8" });
    assert.equal(r.status, 2, extra);
    assert.doesNotMatch(r.stdout, /Baixando/);
  }
});
