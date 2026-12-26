// Repositório pelo link: baixa numa pasta temporária, confere e apaga. O código baixado nunca é executado:
// sem gancho, sem submódulo, sem ligação simbólica, sem LFS, e a configuração do próprio repositório não é obedecida.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { GIT } from "./base.mjs";

const LINK = /^https:\/\/(?:www\.)?(github\.com|gitlab\.com|bitbucket\.org)\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?(?:[?#].*)?$/i;
/** "https://github.com/dono/projeto" vira { nome, origem }. Qualquer outro endereço é site: null. */
export function doRepositorio(url) {
  const m = LINK.exec(url);
  if (!m || /^\.+$/.test(m[2]) || /^\.+$/.test(m[3])) return null;
  return { nome: `${m[2]}/${m[3]}`, origem: `https://${m[1].toLowerCase()}/${m[2]}/${m[3]}.git` };
}

/** Devolve { raiz, apaga } ou { erro: "tempo" | "git" | "baixar" }. */
export function baixa(origem, { semHistorico = false, protocolo = "https", limite = 180_000 } = {}) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "sectest-repo-")), raiz = path.join(base, "projeto");
  const apaga = () => { try { fs.rmSync(base, { recursive: true, force: true, maxRetries: 3 }); } catch { /* o sistema limpa a pasta temporária */ } };
  const r = spawnSync("git", [...GIT, "clone", "--quiet", "--template=", "--no-recurse-submodules", "-c", "core.symlinks=false", ...(semHistorico ? ["--depth=1"] : []), "--", origem, raiz], {
    encoding: "utf8", timeout: limite, stdio: ["ignore", "ignore", "pipe"],
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never", GIT_LFS_SKIP_SMUDGE: "1", GIT_ALLOW_PROTOCOL: protocolo },
  });
  if (r.status === 0) return { raiz, apaga };
  apaga();
  return { erro: r.error?.code === "ETIMEDOUT" ? "tempo" : r.error ? "git" : "baixar" };
}
