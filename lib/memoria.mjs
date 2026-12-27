// Um projeto que está só na memória: o exemplo (`exemplo`) e o navegador usam. Mesmos métodos do Projeto do disco.
import { BINARIO, eEnv, PASTA_FORA } from "./base.mjs";

/** O bastante do .gitignore para responder "este arquivo vai para o git?": comentário, negação, pasta, * e **. */
export function ignorados(texto) {
  const regras = String(texto).split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).slice(0, 500).map((l) => {
    const nega = l.startsWith("!"), p = (nega ? l.slice(1) : l).replace(/\/+$/, ""), preso = p.includes("/");
    const re = p.replace(/^\//, "").replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\/|\*+|\?/g, (m) => (m === "**/" ? "(?:[^/]+/)*" : m === "?" ? "[^/]" : "[^/]*"));
    return [nega, new RegExp(`${preso ? "^" : "(?:^|/)"}${re}(?:/|$)`)];
  });
  return (f) => { let fora = false; for (const [nega, re] of regras) if (re.test(f)) fora = !nega; return fora; };
}

export const daPasta = (f) => !f.split("/").slice(0, -1).some((p) => PASTA_FORA.has(p));

export class ProjetoMemoria {
  raiz = "";
  temGit = false;
  #texto; #tamanho; #json = new Map();
  /**
   * textos: { caminho: conteúdo } · tamanhos: { caminho: bytes } dos que não foram lidos (imagem, binário).
   * veioDoGit: a lista é o que está publicado (repositório ou zip do GitHub). Senão é uma pasta, e o .gitignore decide o que conta.
   */
  constructor(textos, { tamanhos = {}, veioDoGit = true } = {}) {
    this.#texto = new Map(Object.entries(textos)); this.#tamanho = new Map(Object.entries(tamanhos)); this.veioDoGit = veioDoGit;
    this.ignora = ignorados(this.#texto.get(".gitignore") ?? "");
    this.arquivos = [...new Set([...this.#texto.keys(), ...this.#tamanho.keys()])].filter((f) => daPasta(f) && (veioDoGit || !this.ignora(f))).sort();
  }
  tem = (re) => this.arquivos.some((f) => re.test(f));
  le(f) { return eEnv(f) || BINARIO.test(f) ? "" : this.#texto.get(f) ?? ""; }
  /** O arquivo, exista ele na lista ou não; null quando não existe. */
  texto(f) { return this.#texto.get(f) ?? null; }
  tamanho(f) { return this.#tamanho.get(f) ?? this.#texto.get(f)?.length ?? 0; }
  json(f) { if (!this.#json.has(f)) { let j = null; try { j = JSON.parse(this.le(f)); } catch { /* não é JSON */ } this.#json.set(f, j); } return this.#json.get(f); }
}
