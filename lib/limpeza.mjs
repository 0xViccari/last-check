// --limpar: tira o que dá para tirar sem mudar o que o programa faz. Mostra antes, só mexe em arquivo que já está guardado no Git,
// e com --provar roda os testes do próprio projeto depois: se algum quebra, tudo volta como estava.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { git, limpo, t } from "./base.mjs";
import { arquivosDeSobra, limpaSobras } from "./sobras.mjs";

/** Os testes do projeto, pelo programa que ele usa. */
function testes(raiz, proj) {
  if (!proj.json("package.json")?.scripts?.test) return null;
  const qual = proj.tem(/^pnpm-lock\.yaml$/) ? "pnpm" : proj.tem(/^yarn\.lock$/) ? "yarn" : "npm";
  return { nome: `${qual} test`, ok: spawnSync(`${qual} test`, { cwd: raiz, shell: true, stdio: "ignore", timeout: 1_200_000, env: { ...process.env, CI: "1" } }).status === 0 };
}

export function limpeza(proj, { aplica = false, prova = false, diz }) {
  const mudam = arquivosDeSobra(proj).map((f) => { const antes = fs.readFileSync(path.join(proj.raiz, f), "utf8"); return { f, antes, ...limpaSobras(antes, f) }; }).filter((x) => x.linhas.length), n = mudam.reduce((a, x) => a + x.linhas.length, 0);
  if (!n) { diz(t("Nada para limpar.", "Nothing to clean.")); return 0; }
  diz(t(`\n${n} linha${n === 1 ? "" : "s"} para tirar:`, `\n${n} line${n === 1 ? "" : "s"} to remove:`));
  for (const x of mudam) for (const l of x.linhas) diz(`  - ${limpo(l.onde)}  ${limpo(l.trecho)}`);
  if (!aplica) { diz(t("\nNada mudou. Para tirar: --limpar --aplicar. Com --provar junto, roda os seus testes e desfaz se algum quebrar.", "\nNothing changed. To remove: --clean --apply. Add --prove to run your tests and undo if any breaks.")); return 0; }
  // Só o que o Git já guarda: assim um "git restore" traz tudo de volta.
  const soltos = proj.temGit ? new Set((git(proj.raiz, "status", "--porcelain", "-z", "--", ...mudam.map((x) => x.f)).stdout ?? "").split("\0").filter(Boolean).map((l) => l.slice(3))) : null;
  if (!soltos || soltos.size) { diz(t(`\nNão mexi: ${soltos ? `${[...soltos].slice(0, 5).map(limpo).join(", ")} tem mudanças que ainda não estão no Git` : "sem Git não há como voltar atrás"}. Guarde primeiro e rode de novo.`, `\nNothing touched: ${soltos ? `${[...soltos].slice(0, 5).map(limpo).join(", ")} has changes not in Git yet` : "without Git there is no way back"}. Commit first and run again.`).replace("tem mudanças que ainda não estão", soltos?.size === 1 ? "tem mudanças que ainda não estão" : "têm mudanças que ainda não estão")); return 1; }
  const grava = (qual) => { for (const x of mudam) fs.writeFileSync(path.join(proj.raiz, x.f), x[qual]); };
  grava("texto");
  if (!prova) { diz(t("\nTirei. Rode os seus testes agora e confira com git diff. Para voltar: git restore no arquivo.", "\nRemoved. Run your tests now and check git diff. To undo: git restore on the file.")); return 0; }
  const r = testes(proj.raiz, proj);
  if (!r) { diz(t("\nTirei, mas não achei testes no package.json: NÃO VERIFICADO. Confira com git diff.", "\nRemoved, but no tests found in package.json: NOT VERIFIED. Check git diff.")); return 0; }
  if (!r.ok) { grava("antes"); diz(t(`\nDesfiz: ${r.nome} não passou depois da limpeza. Os arquivos voltaram como estavam.`, `\nUndone: ${r.nome} did not pass after cleaning. Files are back as they were.`)); return 1; }
  diz(t(`\nTirei, e ${r.nome} passou. Confira com git diff antes de guardar.`, `\nRemoved, and ${r.nome} passed. Check git diff before committing.`)); return 0;
}
