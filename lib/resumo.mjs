// O resultado em Markdown, para a tela da execução no GitHub, e a diferença entre duas rodadas do diário.
import { t } from "./base.mjs";

/** Nome de arquivo e trecho vêm do projeto, que pode ser de um estranho: aqui nada vira link, imagem, HTML nem menção. */
const limpo = (s) => String(s ?? "").replace(/[\r\n]+/g, " ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/[\\`*_[\]()|~#]/g, "\\$&").replace(/!(?=\\\[)/g, "\\!").replace(/@/g, "&#64;").replace(/:\/\//g, "&#58;//");
const codigo = (s) => String(s ?? "").split(/`([^`]+)`/).map((x, i) => (i % 2 ? `<code>${x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</code>` : limpo(x))).join("");

export function resumo({ nome, itens, trava, avisa, ok, antigas = 0, vereda, recados = [] }) {
  const lista = (nivel) => itens.filter((i) => i.nivel === nivel).map((i) => `- **${limpo(i.item)}**${i.detalhe ? `: ${limpo(i.detalhe)}` : ""}${i.risco ? `<br>${limpo(i.risco)}` : ""}${i.conserto ? `<br>${codigo(i.conserto)}` : ""}`).join("\n");
  const partes = [`## ${limpo(nome)}: ${limpo(vereda)}`, `| ${t("Trava", "Blocking")} | ${t("Avisa", "Warnings")} | ${t("Certo", "Fine")} |\n|---|---|---|\n| ${trava} | ${avisa} | ${ok} |`];
  for (const r of recados) partes.push(`> ${limpo(r)}`);
  if (trava) partes.push(`### ${t("Resolva antes de publicar", "Fix before shipping")}\n\n${lista("trava")}`);
  if (avisa) partes.push(`<details><summary>${t("Avisos", "Warnings")} (${avisa})</summary>\n\n${lista("avisa")}\n\n</details>`);
  if (antigas) partes.push(`<details><summary>${t("Antigas, ainda abertas", "Old, still open")} (${antigas})</summary>\n\n${lista("antiga")}\n\n</details>`);
  partes.push(t("Passar aqui diz o que foi conferido, não que está seguro.", "Passing means these things were checked, not that you are secure."));
  return `${partes.join("\n\n")}\n`;
}

/** O que mudou desde a última rodada do mesmo projeto, do mesmo modo. Devolve undefined na primeira. */
export function mudou(texto, linha) {
  let antes;
  for (const l of texto.split("\n")) { if (!l.trim()) continue; try { const j = JSON.parse(l); if (j.nome === linha.nome && j.modo === linha.modo && Array.isArray(j.itens)) antes = j; } catch { /* linha cortada no meio: não vale para comparar */ } }
  if (!antes) return undefined;
  const chaves = (r) => new Set(r.itens.filter((i) => i.nivel !== "ok").map((i) => `${i.grupo}|${i.id}`)), a = chaves(antes), b = chaves(linha);
  return { quando: antes.quando, resolvidos: [...a].filter((x) => !b.has(x)).length, novos: [...b].filter((x) => !a.has(x)).length };
}
