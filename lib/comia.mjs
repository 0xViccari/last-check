/** `--com-ia`: a segunda leitura feita pelo Claude Code que a pessoa já tem, na conta dela. Ele só lê: não roda comando, não grava e não abre `.env`. Quem grava a resposta é a ferramenta. */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { t } from "./base.mjs";
import { RESPOSTA } from "./fundo.mjs";

export const LOTE = 40;
const MINUTOS = 25, ABRE = "<<<RESPOSTA", FECHA = "RESPOSTA>>>";
const SEM_LER = ["**/.env", "**/.env.*", "**/*.pem", "**/*.key", "**/id_rsa*", "**/.npmrc"].map((x) => `Read(${x})`);

/** O programa no PATH, sem perguntar ao terminal. */
export function programa(nome = "claude", env = process.env, windows = process.platform === "win32") {
  const lista = String(env.PATH ?? env.Path ?? "").split(windows ? ";" : ":").filter(Boolean), fins = windows ? [".exe", ".cmd"] : [""];
  for (const d of lista.filter((x) => path.isAbsolute(x))) for (const x of fins) { const p = path.join(d, nome + x); try { if (fs.statSync(p).isFile()) return p; } catch { } }
  return null;
}
export const ARGUMENTOS = ["-p", "--restricted", "--tools", "Read,Grep,Glob", "--disallowedTools", ...SEM_LER, "--strict-mcp-config", "--no-session-persistence", "--permission-prompts", "none", "--output-format", "text"];

/** O roteiro de sempre, trocando só o jeito de entregar. */
export const pedido = (roteiro) => `${roteiro}\n\n## ${t("Como entregar desta vez", "How to deliver this time")}\n\n${t(`Você só tem leitura. Não grave ${RESPOSTA}: escreva o mesmo JSON no fim da sua resposta, entre uma linha ${ABRE} e uma linha ${FECHA}, sem mais nada depois.`, `You only have read access. Do not save ${RESPOSTA}: write the same JSON at the end of your answer, between a line ${ABRE} and a line ${FECHA}, with nothing after it.`)}\n`;

/** Tira o JSON da resposta. Sem as marcas, aceita o último bloco que tenha `arquivos`. */
export function tira(s) {
  const i = s.lastIndexOf(ABRE), j = s.lastIndexOf(FECHA), bruto = i >= 0 && j > i ? s.slice(i + ABRE.length, j) : s.slice(Math.max(0, s.lastIndexOf('{"arquivos"') >= 0 ? s.lastIndexOf('{"arquivos"') : s.indexOf("{")));
  try { const o = JSON.parse(bruto.replace(/^\s*```(?:json)?/, "").replace(/```\s*$/, "").trim()).arquivos; return o && typeof o === "object" && !Array.isArray(o) ? o : null; } catch { return null; }
}

/** Uma leitura. O texto vai pela entrada, nunca pela linha de comando. */
export function leCom(raiz, texto, { modelo, roda = spawnSync, onde = programa() } = {}) {
  if (!onde) return { erro: "falta" };
  const cmd = /\.cmd$/i.test(onde), args = [...ARGUMENTOS, ...(typeof modelo === "string" && /^\w[\w.-]{0,59}$/.test(modelo) ? ["--model", modelo] : [])];
  const r = roda(cmd ? `"${onde}"` : onde, cmd ? args.map((a) => `"${a}"`) : args, { cwd: raiz, input: pedido(texto), encoding: "utf8", maxBuffer: 64e6, timeout: MINUTOS * 60_000, shell: cmd, windowsHide: true });
  if (r.error?.code === "ETIMEDOUT") return { erro: "tempo" };
  if (r.error || r.status) return { erro: "saiu", detalhe: String(r.stderr || r.stdout || r.error?.message || "").trim().split("\n").slice(-2).join(" ").slice(0, 200) };
  const arquivos = tira(r.stdout ?? ""); return arquivos ? { arquivos } : { erro: "formato" };
}

/** Lote por lote, guardando a cada um: parou no meio, a próxima rodada continua de onde estava. */
export function leTudo(raiz, lista, monta, opc = {}) {
  const alvo = path.join(raiz, RESPOSTA), lotes = []; let guardado = {};
  try { guardado = JSON.parse(fs.readFileSync(alvo, "utf8")).arquivos ?? {}; } catch { }
  for (let i = 0; i < lista.length; i += LOTE) lotes.push(lista.slice(i, i + LOTE));
  for (const [n, l] of lotes.entries()) {
    opc.conta?.(n + 1, lotes.length, l.length);
    const r = leCom(raiz, monta(l), opc); if (r.erro) return { ...r, lidos: n * LOTE };
    const pedidos = new Set(l.map((x) => x.arquivo)); for (const [f, x] of Object.entries(r.arquivos)) if (pedidos.has(f)) guardado[f] = x;
    fs.writeFileSync(alvo, `${JSON.stringify({ arquivos: guardado }, null, 1)}\n`);
  }
  return { lidos: lista.length };
}
export const PORQUE = (r) => ({
  falta: t("Não achei o Claude Code neste computador. Com outra IA, use --a-fundo.", "Claude Code was not found on this computer. With another AI, use --deep."),
  tempo: t(`Passou de ${MINUTOS} minutos. Rode de novo: ele continua de onde parou.`, `It took over ${MINUTOS} minutes. Run again: it picks up where it stopped.`),
  formato: t("A resposta da IA veio fora do formato. Rode de novo.", "The AI answered in the wrong format. Run again."),
  saiu: `${t("O Claude Code parou", "Claude Code stopped")}${r.detalhe ? `: ${r.detalhe}` : "."}`,
})[r.erro];
