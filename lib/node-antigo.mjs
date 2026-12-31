/** Comando que só existe num Node mais novo que o prometido: funciona no computador de quem fez e quebra no de quem instala. */
import { linhaDe } from "./trechos.mjs";

/** [desde qual Node, o que procurar, nome para mostrar] */
const NOVOS = [
  [20, /\.(toSorted|toReversed|toSpliced)\(/, (m) => `.${m[1]}()`],
  [21, /\b(Object|Map)\.groupBy\(/, (m) => `${m[1]}.groupBy()`],
  [22, /\b(Promise\.withResolvers|Array\.fromAsync)\(/, (m) => `${m[1]}()`],
  [22, /(?:from\s*|import\(\s*|require\(\s*)["'](node:sqlite)["']/, (m) => m[1]],
  [23, /\b(Promise\.try)\(/, (m) => `${m[1]}()`],
  [24, /\b(RegExp\.escape)\(/, (m) => `${m[1]}()`],
];
const DO_ITERADOR = /^\s*\.(toArray|map|filter|some|every|find|flatMap|reduce|take|drop|forEach)\(/;
/** Roda no navegador, ou já traz o comando junto. */
const NAO_E_NODE = /^\s*["']use client["']|\b(?:document|window)\.\w|\bcore-js\b|\b(?:lodash|underscore)\b/m;

/** O menor Node que a faixa aceita: ">=18.17 <23" é 18, "^20 || >=22" é 20. */
export function menorNode(faixa) {
  const n = String(faixa ?? "").split("||").map((x) => /^\s*(?:>=|\^|~|=|v)?\s*v?(\d{1,3})(?![\d])/.exec(x)?.[1]).filter(Boolean).map(Number);
  return n.length ? Math.min(...n) : null;
}

/** Onde fecha o parêntese aberto em `i`, sem se perder em texto nem em expressão regular. */
function fecha(s, i) {
  const fim = Math.min(s.length, i + 600);
  let nivel = 0, antes = "";
  for (let k = i; k < fim; k++) {
    const c = s[k];
    if (c === '"' || c === "'" || c === "`") { for (k++; k < fim && s[k] !== c; k++) if (s[k] === "\\") k++; antes = c; continue; }
    if (c === "/" && /[(,=:[!&|?{};]/.test(antes)) { for (let classe = false, j = k + 1; ; j++) { if (j >= fim || s[j] === "\n") return -1; if (s[j] === "\\") j++; else if (s[j] === "[") classe = true; else if (s[j] === "]") classe = false; else if (s[j] === "/" && !classe) { k = j; break; } } antes = "/"; continue; }
    if (c === "(") nivel++; else if (c === ")" && !--nivel) return k;
    if (!/\s/.test(c)) antes = c;
  }
  return -1;
}

/** Map, Set e matchAll devolvem um iterador; `.map()` direto nele só existe do Node 22 em diante. */
function iterador(s) {
  for (const m of [...s.matchAll(/matchAll\]?\(/g)].slice(0, 200)) {
    const f = fecha(s, m.index + m[0].length - 1), x = f > 0 && DO_ITERADOR.exec(s.slice(f + 1, f + 60));
    if (x) return [m.index, `matchAll().${x[1]}()`];
  }
  const v = /[\w\])]\.(values|keys|entries)\(\)\.(toArray|map|filter|some|every|find|flatMap|reduce|take|drop|forEach)\(/.exec(s);
  return v && [v.index, `.${v[1]}().${v[2]}()`];
}

/** Qual Node o projeto promete para aquele arquivo. Programa seu vale pelo servidor; pacote para os outros, pelo que ele declara. */
export function nodePrometido(proj, le) {
  const de = (nome) => proj.arquivos.filter((f) => f === nome || f.endsWith(`/${nome}`)), pasta = (f) => f.slice(0, f.lastIndexOf("/") + 1);
  const fixo = (casa) => { for (const n of [".nvmrc", ".node-version"]) { const v = proj.arquivos.includes(casa + n) && menorNode(le(casa + n).trim()); if (v) return v; } const d = proj.arquivos.includes(`${casa}Dockerfile`) && [...le(`${casa}Dockerfile`).matchAll(/^FROM\s+(?:--\S+\s+)?node:(\d{1,3})/gim)].pop()?.[1]; return d ? Number(d) : null; };
  const casas = de("package.json").flatMap((f) => { try { const p = JSON.parse(le(f)), casa = pasta(f), quer = menorNode(p.engines?.node), roda = fixo(casa) ?? fixo(""), v = p.private ? roda ?? quer : quer ?? roda; return [[casa, "core-js" in { ...p.dependencies, ...p.devDependencies } ? null : v]]; } catch { return []; } }).sort((a, b) => b[0].length - a[0].length);
  return (f) => casas.find(([c]) => f.startsWith(c))?.[1] ?? null;
}

/** [linha, "comando (Node N)"] ou nada. */
export function novoDemais(s, f, prometido) {
  if (!prometido || !/\.(?:[mc]?js|[mc]?ts)$/.test(f) || /\.d\.ts$|(^|\/)(?:public|static|assets|dist|build|vendor|web)\//.test(f) || NAO_E_NODE.test(s)) return null;
  const vistos = NOVOS.filter(([desde]) => desde > prometido).flatMap(([desde, re, nome]) => { const m = re.exec(s); return m ? [[m.index, nome(m), desde]] : []; });
  if (prometido < 22) { const x = iterador(s); if (x) vistos.push([...x, 22]); }
  const certo = vistos.filter(([, nome]) => { const cru = nome.replace(/\(\)$/, "").replace(/^\./, "").replace(/[.]/g, "\\."); return !new RegExp(`typeof [\\w.]*${cru}\\b|\\b${cru}\\s*(?:\\?\\?|\\?\\.|&&|\\|\\||\\?\\s)|\\.prototype\\.${cru}\\b|["']${cru}["']\\s+in\\b`).test(s); }).sort((a, b) => a[0] - b[0])[0];
  return certo ? [linhaDe(s, certo[0]), `${certo[1]}, Node ${certo[2]}+`] : null;
}
