// O achado na linha do PR: o GitHub lê estas mensagens e mostra o aviso ao lado do código, na aba "Files changed".
// Nome de arquivo e trecho podem ser de um estranho: sem o escape, um nome de arquivo mandaria outro comando para o GitHub.
import { t } from "./base.mjs";

const texto = (s) => String(s ?? "").replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const campo = (s) => texto(s).replace(/:/g, "%3A").replace(/,/g, "%2C");
/** O GitHub mostra dez de cada tipo por passo. */
const MAX = 10;

/** `lugares`: os arquivos do projeto. Só vira anotação o que aponta um deles; o resto já está no resumo da execução. */
export function anotacoes(itens, lugares, pasta = "") {
  const tem = new Set(lugares), saida = { trava: [], avisa: [] }, base = pasta.replace(/\\/g, "/").replace(/^\.\/?|\/$/g, "");
  for (const i of itens) {
    if (!Object.hasOwn(saida, i.nivel)) continue;
    const vistos = new Set();
    for (const p of i.lugares?.filter((l) => !l.perto).map((l) => l.onde) ?? String(i.detalhe).split(/[,;]\s+|\s(?:em|in)\s|\s\(|\)|…/)) {
      const m = /^(.+?)(?::(\d+))?$/.exec(p.trim());
      if (!m || !tem.has(m[1]) || vistos.has(m[0])) continue;
      vistos.add(m[0]);
      saida[i.nivel].push(`::${i.nivel === "trava" ? "error" : "warning"} file=${campo(base ? `${base}/${m[1]}` : m[1])},line=${m[2] ?? 1},title=${campo(i.item)}::${texto([i.risco, i.conserto && `${t("Conserto", "Fix")}: ${i.conserto}`].filter(Boolean).join("\n"))}`);
    }
  }
  return [...saida.trava.slice(0, MAX), ...saida.avisa.slice(0, MAX)];
}
