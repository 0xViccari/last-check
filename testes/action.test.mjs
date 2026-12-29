// Roda o passo de verdade do action.yml, com o mesmo bash da Action: opção que não chega na ferramenta é promessa vazia.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const yml = fs.readFileSync(path.join(RAIZ, "action.yml"), "utf8").replaceAll("\r\n", "\n"), passo = yml.split("      run: |\n")[1].replace(/^ {8}/gm, "");
// No Windows, `bash` solto pode ser o do WSL: usa o que veio com o git, como a Action.
const bash = process.platform === "win32" ? path.join(execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim(), "../../../bin/bash.exe") : "bash";

/** Troca a ferramenta por um eco dos argumentos: aqui interessa o que o passo manda, não o que ela acha. */
function manda(entradas) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "acao-"));
  try {
    fs.writeFileSync(path.join(d, "security-test.mjs"), "console.log(JSON.stringify(process.argv.slice(2)))");
    const r = spawnSync(bash, ["-c", passo], { encoding: "utf8", env: { ...process.env, GITHUB_ACTION_PATH: d.split(path.sep).join("/"), GITHUB_STEP_SUMMARY: "", GITHUB_BASE_REF: "", SITE: "", PASTA: ".", PROVAR: "false", SARIF: "", SO: "", OFFLINE: "false", ...entradas } });
    return { codigo: r.status, saida: r.stdout + r.stderr, vezes: r.stdout.split("\n").filter((l) => l.startsWith("[")).map((l) => JSON.parse(l)) };
  } finally {
    fs.rmSync(d, { recursive: true, force: true });
  }
}

test("sem opção, confere tudo e usa a internet", () => {
  const { codigo, vezes } = manda({});
  assert.equal(codigo, 0);
  assert.deepEqual(vezes, [["--pasta=.", "--anotar"]]);
});
test("so e offline chegam na ferramenta, nas duas línguas", () => {
  for (const so of ["seguranca", "security"]) assert.deepEqual(manda({ SO: so, OFFLINE: "true" }).vezes, [["--pasta=.", "--anotar", "--so=seguranca", "--offline"]]);
});
test("o site no ar é conferido inteiro, com ou sem as opções do projeto", () => {
  assert.deepEqual(manda({ SO: "seguranca", OFFLINE: "true", SITE: "https://exemplo.com" }).vezes[1], ["https://exemplo.com"]);
});
test("valor errado em so para com erro, em vez de conferir outra coisa calada", () => {
  const { codigo, saida, vezes } = manda({ SO: "segurança total" });
  assert.equal(codigo, 2);
  assert.equal(vezes.length, 0);
  assert.match(saida, /::error::/);
});
test("toda entrada do action.yml chega no passo", () => {
  const nomes = [...yml.split("inputs:\n")[1].split("runs:")[0].matchAll(/^ {2}(\w+):$/gm)].map((m) => m[1]);
  assert.ok(nomes.length >= 7, nomes.join());
  for (const n of nomes) assert.ok(yml.includes("${{ inputs." + n + " }}"), n);
});
