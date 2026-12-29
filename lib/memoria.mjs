// Um projeto que está só na memória: o exemplo (`exemplo`) e o navegador usam. Mesmos métodos do Projeto do disco.
import { BINARIO, daPasta, eEnv, ignorados, pronta } from "./base.mjs";

export { daPasta, ignorados, pronta };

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
    const conta = [...new Set([...this.#texto.keys(), ...this.#tamanho.keys()])].filter((f) => veioDoGit || !this.ignora(f)).sort();
    this.arquivos = conta.filter(daPasta); this.prontos = conta.filter(pronta);
  }
  tem = (re) => this.arquivos.some((f) => re.test(f));
  le(f) { return eEnv(f) || BINARIO.test(f) ? "" : this.#texto.get(f) ?? ""; }
  /** O arquivo, exista ele na lista ou não; null quando não existe. */
  texto(f) { return this.#texto.get(f) ?? null; }
  tamanho(f) { return this.#tamanho.get(f) ?? this.#texto.get(f)?.length ?? 0; }
  json(f) { if (!this.#json.has(f)) { let j = null; try { j = JSON.parse(this.le(f)); } catch { /* não é JSON */ } this.#json.set(f, j); } return this.#json.get(f); }
}
