// Uma skill não é um arquivo: é o SKILL.md, os textos que ele manda a IA abrir e os programas que ele manda rodar.
// A ordem ruim mora no texto que ninguém abre. Aqui se descobre até onde a skill alcança e o que os programas dela fazem.
import { t } from "./base.mjs";

const TEXTO = /\.(?:mdc?|txt)$/i, PROGRAMA = /\.(?:sh|bash|zsh|ps1|bat|cmd|py|rb|[mc]?[jt]s)$/i, TETO = 400_000;
export const eGuia = (f) => /(^|\/)SKILL\.md$/i.test(f), ePrograma = (f) => PROGRAMA.test(f);

/** Os caminhos escritos num texto, e o fim de cada um: "~/a/scripts/x.py" também cita "scripts/x.py". */
function citados(s) {
  const tem = new Set();
  for (const [m] of s.slice(0, TETO).matchAll(/[\w@.~-]+(?:\/[\w@.~-]+)*\/?/g)) {
    if (m.length > 300 || !/[./]/.test(m)) continue;
    const p = m.replace(/[.]+$/, "").split("/");
    for (let i = 0; i < p.length && i < 8; i++) tem.add(p.slice(i).join("/"));
  }
  return tem;
}

/** Os arquivos que a skill alcança: os que ela cita, os da pasta que ela cita inteira, e o que esses citam. O resto do repositório não é instrução. */
export function alcance(proj, arquivos, guia) {
  const pasta = guia.slice(0, guia.lastIndexOf("/") + 1), vistos = new Set(), fila = [guia];
  const espera = new Set(arquivos.filter((f) => f !== guia && f.startsWith(pasta) && (TEXTO.test(f) || PROGRAMA.test(f))));
  for (let de; (de = fila.pop());) {
    const tem = citados(proj.le(de)), daqui = de.slice(0, de.lastIndexOf("/") + 1);
    for (const f of espera) {
      const nome = f.slice(pasta.length), pastas = nome.split("/").slice(0, -1).map((_, i, p) => `${p.slice(0, i + 1).join("/")}/`);
      if (!tem.has(nome) && !(daqui && f.startsWith(daqui) && tem.has(f.slice(daqui.length))) && !pastas.some((p) => tem.has(p))) continue;
      vistos.add(f); espera.delete(f);
      if (TEXTO.test(f)) fila.push(f);
    }
  }
  return [...vistos];
}

const FAZ = [
  ["rede", () => t("vai à internet", "goes online"), /\bfetch\s*\(|\baxios\b|\bnew\s+WebSocket\b|\brequire\s*\(\s*["'](?:node:)?(?:https?|net|tls|dgram)["']|\bfrom\s+["'](?:node:)?(?:https?|net|tls|dgram|undici)["']|^\s*(?:import|from)\s+(?:requests|httpx|urllib\d?|aiohttp|socket|http\.client|websockets?)\b|(?:^|[\s;&|`"'(])(?:curl|wget|iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\s+\S/m],
  ["navegador", () => t("abre um navegador", "opens a browser"), /\b(?:playwright|puppeteer|selenium)\b/i],
  ["comando", () => t("roda outro programa", "runs another program"), /\bchild_process\b|\bsubprocess\b|\bos\.(?:system|popen|exec\w*)\s*\(|\bBun\.spawn|\bDeno\.(?:Command|run)\b/],
  ["apaga", () => t("apaga arquivo", "deletes files"), /(?:^|[\s;&|`"'(])rm\s+-\w*[rf]|\b(?:unlink|rm|rmdir)(?:Sync)?\s*\(|\bshutil\.rmtree\b|\bos\.(?:remove|unlink|rmdir)\s*\(|\bRemove-Item\b|\bDeno\.remove\b/m],
  ["grava", () => t("grava arquivo", "writes files"), /\b(?:writeFile|appendFile|createWriteStream)(?:Sync)?\b|\bopen\s*\([^)\n]{0,200},\s*["'][wax]|\.write_(?:text|bytes)\s*\(|\b(?:Out-File|Set-Content)\b|\bDeno\.write/],
];
/** Lugar onde o computador guarda senha: a chave do SSH, a da Amazon, a do cofre do sistema, as do navegador. */
const COFRE = /(?<![\w)])\.(?:ssh|aws|gnupg|kube)\b[\\/"']|\bid_(?:rsa|ed25519)\b|\.netrc\b|\blogin data\b|\bwallet\.dat\b|\bfind-generic-password\b/i;
const semNota = (s) => s.slice(0, TETO).split("\n").filter((l) => !/^\s*(?:\/\/|#|\*|\/\*)/.test(l)).join("\n");

/** O que o texto do programa mostra que ele faz. Lido, não rodado. */
export function oQueFaz(cru) {
  const s = semNota(cru);
  return { faz: FAZ.filter(([, , re]) => re.test(s)).map(([id]) => id), cofre: COFRE.test(s) };
}
export const emPalavras = (ids) => FAZ.filter(([id]) => ids.includes(id)).map(([, nome]) => nome()).join(", ");

const topoDe = (guia) => /^\uFEFF?---\r?\n([\s\S]{0,20000}?)\r?\n---/.exec(guia)?.[1] ?? "";
/** O valor de um campo do topo, em uma linha ou no bloco recuado (`>` e `|`). */
function campo(topo, nome) {
  const m = new RegExp(`^${nome}:[ \\t]*([^\\n]*(?:\\n[ \\t]+[^\\n]*)*)`, "m").exec(topo); if (!m) return "";
  return m[1].replace(/^[>|][-+\d]*[ \t]*\n/, "").replace(/\s+/g, " ").trim().replace(/^(["'])([\s\S]*)\1$/, "$2");
}
/** O que impede a skill de carregar, pela especificação aberta (agentskills.io): sem nome ou descrição válidos, a IA nem fica sabendo que ela existe. */
export function fichaRuim(guia) {
  const topo = topoDe(guia), nome = campo(topo, "name"), descricao = campo(topo, "description");
  if (!topo) return t("sem o topo com nome e descrição", "no header with name and description");
  if (!nome) return t("sem nome", "no name");
  if (nome.length > 64 || !/^[\p{Ll}\p{Lo}\d]+(?:-[\p{Ll}\p{Lo}\d]+)*$/u.test(nome)) return t("nome fora da regra: até 64 letras minúsculas, números e hífen", "name breaks the rule: up to 64 lowercase letters, numbers and hyphens");
  if (!descricao) return t("sem descrição", "no description");
  if (descricao.length > 1024) return t(`descrição com ${descricao.length} letras, e o limite é 1024`, `description has ${descricao.length} characters, and the limit is 1024`);
  return "";
}

/** Os links de um texto da skill para arquivo que não veio junto. Só link de verdade: caminho solto no meio da frase pode ser do projeto de quem usa. */
export function linksSoltos(proj, arquivos, f) {
  const tem = arquivos instanceof Set ? arquivos : new Set(arquivos), pasta = f.split("/").slice(0, -1), falta = [];
  let dentro = false;
  for (const l of proj.le(f).slice(0, TETO).split("\n")) {
    if (/^\s*(?:```|~~~)/.test(l)) { dentro = !dentro; continue; }
    if (dentro || l.length > 5000) continue;
    for (const [, alvo] of l.replace(/`[^`]*`/g, "").matchAll(/\]\(([\w.@/-]{1,200}\.(?:md|txt|py|sh|mjs|cjs|js|ts))(?:#[^)\s]{0,200})?\)/g)) {
      const p = [...pasta]; for (const x of alvo.split("/")) if (x === "..") p.pop(); else if (x && x !== ".") p.push(x);
      if (!alvo.startsWith("/") && !tem.has(p.join("/"))) falta.push(alvo);
    }
  }
  return [...new Set(falta)];
}
/** Para onde a skill aponta: o domínio de cada endereço escrito nela. */
export function enderecos(textos) {
  const conta = new Map();
  for (const s of textos) for (const [, d] of s.slice(0, TETO).matchAll(/https?:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi)) {
    const x = d.toLowerCase().replace(/^www\./, "");
    if (!/(?:^|\.)(?:example|exemplo)\.|\.(?:test|local|invalid)$|^[\d.]+$|^(?:seu|your|meu|my)[a-z-]*\./.test(x)) conta.set(x, (conta.get(x) ?? 0) + 1);
  }
  return [...conta].sort((a, b) => b[1] - a[1]).map(([d]) => d);
}

/** `allowed-tools: Bash` sem limite: enquanto a skill está ligada, a IA roda comando sem perguntar. */
export function semPerguntar(guia) {
  const m = /^allowed-tools:([^\n]*(?:\n[ \t]*-[^\n]*)*)/m.exec(topoDe(guia));
  return !!m && /(?:^|[\s,[\-"'])Bash(?:\s*\(\s*\*\s*\))?(?=$|[\s,\]"'])/m.test(m[1]);
}
