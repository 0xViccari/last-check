// Linha de base: projeto que já tem falhas guarda as de hoje e passa a travar só no que é novo.
// O arquivo só encolhe. Falha nova nunca entra sozinha: senão, a IA apagaria o aviso rodando o comando de novo.
import { createHash } from "node:crypto";
import { git, limpo } from "./base.mjs";

export const BASE = "security-test-base.json";

const semLugar = (i) => (i.regra ?? i.id).replace(/^(dep|sem-trava):.*$/s, "$1");
/** `arquivo:linha` só é linha quando o arquivo existe no projeto: tabela e pacote também têm nome. */
export function lugar(onde, proj) {
  if (proj.arquivos.includes(onde)) return { arquivo: onde, linha: 0 }; // um arquivo pode se chamar "a:99"
  const m = /^(.+):(\d+)$/s.exec(onde);
  return m && proj.arquivos.includes(m[1]) ? { arquivo: m[1], linha: Number(m[2]) } : null;
}
/** A linha muda de número quando alguém escreve acima dela. O que identifica é o texto, resumido: o arquivo não guarda código. */
const marca = (s) => createHash("sha256").update(s.replace(/\s+/g, " ").trim()).digest("hex").slice(0, 12);
export function chave(i, l, proj) {
  const onde = l && lugar(l.onde, proj), nome = l?.regra ?? semLugar(i);
  if (!l) return nome;
  const partes = [nome, onde?.arquivo ?? l.onde];
  if (l.chave) partes.push(l.chave);
  // Texto de várias linhas começa sempre igual (const sql = `): junto vai a linha em que o dado de fora entra.
  if (onde?.linha) { const ls = proj.le(onde.arquivo).split("\n"); partes.push(marca([onde.linha, l.na].filter(Boolean).map((n) => ls[n - 1] ?? "").join("\n"))); }
  return partes.join(" · ");
}

/** Chave que ainda está no projeto, golpe contra a IA e teste que não prova a regra: nada disso vira "antigo". */
const nunca = (i, l, proj) => /^(?:ia-(?:escondida|comentario|cala|baixa|leva)|segredo-(?:arquivos|escrito|fixo|reserva)|docker-chave|flutter-env|ia-navegador|arquivo-de-chave|nome-publico|segredo-wrangler)$/.test(i.id) || (i.nivel === "trava" && i.id.startsWith("prova:")) || (i.id === "env-no-git" && (!l || proj.arquivos.includes(l.onde)));
const abertos = (i) => i.nivel !== "ok" && !i.duvida;
const lugares = (i) => (i.lugares?.length ? i.lugares : [null]);

/** Tudo o que pode ser guardado hoje: { trava: { chave: quantas }, avisa: { … } }. */
export function junta(itens, proj) {
  const r = { trava: new Map(), avisa: new Map() }, fora = [];
  for (const i of itens.filter(abertos)) for (const l of lugares(i)) {
    if (nunca(i, l, proj)) { if (!fora.includes(i)) fora.push(i); continue; }
    const k = chave(i, l, proj); r[i.nivel].set(k, (r[i.nivel].get(k) ?? 0) + 1);
  }
  return { ...r, fora };
}
export const quantas = (b) => [b.trava, b.avisa].map((m) => [...m.values()].reduce((a, n) => a + n, 0));

export function escreve(b, versao) {
  const poe = (m) => Object.fromEntries([...m].sort(([x], [y]) => (x < y ? -1 : 1)));
  return `${JSON.stringify({ versao, trava: poe(b.trava), avisa: poe(b.avisa) }, null, 2)}\n`;
}
/** Devolve null quando o arquivo não serve. Número estranho, chave repetida em massa e texto no lugar de número não perdoam nada. */
export function le(texto) {
  let j; try { j = JSON.parse(texto); } catch { return null; }
  const mapa = (o) => (o && typeof o === "object" && !Array.isArray(o) ? new Map(Object.entries(o).filter(([, n]) => Number.isInteger(n) && n > 0 && n < 100_000)) : null);
  const trava = mapa(j?.trava), avisa = mapa(j?.avisa);
  return trava && avisa ? { versao: limpo(j.versao ?? ""), trava, avisa } : null;
}
/** O que está nas duas. É assim que o arquivo só encolhe, e que um PR não consegue perdoar a si mesmo. */
export function menor(a, b) {
  const corta = (x, y) => new Map([...x].map(([k, n]) => [k, Math.min(n, y.get(k) ?? 0)]).filter(([, n]) => n));
  return { versao: a.versao, trava: corta(a.trava, b.trava), avisa: corta(a.avisa, b.avisa) };
}

/** Guardar de novo: sai o que foi resolvido, e nada entra. `semOlhar`: regra que não deu para conferir desta vez fica como estava. */
export function encolhe(salva, hoje, semOlhar = new Set()) {
  const s = { trava: new Map(salva.trava), avisa: new Map(salva.avisa) };
  for (const k of hoje.avisa.keys()) if (!s.avisa.has(k) && s.trava.has(k) && !hoje.trava.has(k)) { s.avisa.set(k, s.trava.get(k)); s.trava.delete(k); } // travava e agora só avisa: continua antiga
  const r = menor(s, hoje);
  for (const n of ["trava", "avisa"]) for (const [k, v] of s[n]) if ([...semOlhar].some((p) => k === p || k.startsWith(`${p} · `))) r[n].set(k, v);
  return r;
}
export const semOlhar = (itens) => new Set(itens.filter((i) => i.duvida || i.incompleto).map((i) => (i.id === "dependencias" ? "dep" : i.id.replace(/^dep:/, "dep · "))));

/** Num pull request, vale o arquivo do ramo de destino. undefined: não é PR ou não deu para ler; null: o destino não tem o arquivo. */
export function doDestino(raiz, ramo) {
  if (!ramo) return undefined;
  const ref = `refs/remotes/origin/${ramo}`;
  if (git(raiz, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`).status !== 0) return undefined;
  const r = git(raiz, "show", `${ref}:./${BASE}`);
  return r.status === 0 ? r.stdout : null;
}

const texto = (l) => l.texto ?? l.onde;
function so(i, ls, mais) {
  const nomes = [...new Set(ls.map(texto))];
  return { ...i, lugares: ls, detalhe: limpo(`${nomes.slice(0, 5).join(", ")}${nomes.length > 5 ? ` +${nomes.length - 5}` : ""}`), ...mais };
}
/** Separa o antigo do novo. O item com os dois vira dois, para o lugar novo não se esconder entre os antigos. */
export function aplica(itens, base, proj) {
  const resta = { trava: new Map(base.trava), avisa: new Map(base.avisa) }, saida = [];
  const gasta = (m, k) => { const n = m.get(k) ?? 0; if (n) m.set(k, n - 1); return n > 0; };
  for (const i of itens) {
    if (!abertos(i)) { saida.push(i); continue; }
    const novas = [], velhas = [];
    // O que era aviso e agora trava piorou: conta como novo.
    for (const l of lugares(i)) { const k = chave(i, l, proj); (!nunca(i, l, proj) && (gasta(resta[i.nivel], k) || (i.nivel === "avisa" && gasta(resta.trava, k))) ? velhas : novas).push(l); }
    const antiga = { nivel: "antiga", era: i.nivel };
    if (!velhas.length) saida.push(i);
    else if (!novas.length) saida.push({ ...i, ...antiga });
    else saida.push(so(i, novas.map(({ perto, ...l }) => l), novas.some((l) => l.certo) ? { nivel: "trava" } : {}), so(i, velhas, antiga));
  }
  return { itens: saida, sobrou: quantas(resta).reduce((a, n) => a + n, 0) };
}
