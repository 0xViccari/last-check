// Cria um projeto de mentira numa pasta temporária, roda a ferramenta de verdade e devolve o resultado.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("../security-test.mjs", import.meta.url));
/** Chave de mentira montada em pedaços, para nenhum leitor confundir este arquivo com um vazamento. */
export const chave = { stripe: ["sk", "live", "9fK2mQ7xT4bV8nR3pL6s"].join("_"), github: ["ghp", "q8W3eR5tY7uI9oP1aS2dF4gH6jK8lZ0xC2vB"].join("_"), banco: `postgres://dono:${"Zk39fjQpLw"}@db.minhaloja.com.br/loja` };

const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
/** Pega regra que volta atrás sem fim. Conta tempo de processador e só reprova se estourar duas vezes: máquina ocupada não é defeito nosso. */
export async function rapido(limite, nome, f) {
  let ms = 0;
  for (let i = 0; i < 2; i++) { const a = cpu(); await f(); ms = cpu() - a; if (ms < limite) return; }
  throw new Error(`${Math.round(ms)} ms em ${nome} (limite ${limite})`);
}

export function projeto(arquivos, { git = true, ignora = ".env*\n!.env.example\n" } = {}) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sectest-"));
  const poe = (o) => { for (const [f, c] of Object.entries(o)) { const p = path.join(raiz, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof c === "string" ? c : JSON.stringify(c, null, 2)); } };
  const g = (...a) => { const r = spawnSync("git", ["-C", raiz, "-c", "user.name=t", "-c", "user.email=t@t.invalid", "-c", "core.autocrlf=false", "-c", "commit.gpgsign=false", ...a], { encoding: "utf8" }); if (r.status) throw new Error(r.stderr); };
  poe({ ...(ignora ? { ".gitignore": ignora } : {}), ...arquivos });
  if (git) { g("init", "-q"); g("add", "-A"); g("commit", "-q", "-m", "um"); }
  return {
    raiz, poe, git: g, grava: (m) => { g("add", "-A"); g("commit", "-q", "-m", m); },
    roda(...op) {
      const saida = path.join(raiz, "..", `${path.basename(raiz)}.json`);
      const r = spawnSync(process.execPath, [CLI, `--pasta=${raiz}`, `--json=${saida}`, ...(op.includes("--com-rede") ? [] : ["--offline"]), ...(op.some((x) => x.startsWith("--lang")) ? [] : ["--lang=pt"]), ...op.filter((x) => x !== "--com-rede")], { encoding: "utf8", timeout: 60_000 });
      const j = fs.existsSync(saida) ? JSON.parse(fs.readFileSync(saida, "utf8")) : { itens: [] };
      fs.rmSync(saida, { force: true });
      return { codigo: r.status, texto: r.stdout + r.stderr, ...j, nivel: (id) => j.itens.find((i) => i.id === id)?.nivel, item: (id) => j.itens.find((i) => i.id === id) };
    },
    fim: () => fs.rmSync(raiz, { recursive: true, force: true }),
  };
}
