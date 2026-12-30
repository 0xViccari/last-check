// O que todas as partes usam: idioma, lista de resultados e leitura de arquivos do projeto.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { falha } from "./falhas.mjs";
import { risco, SO_VOCE } from "./riscos.mjs";

export const opcoes = { en: false };
/** Português primeiro; inglês quando a pessoa pede ou quando o computador não está em português. */
export const t = (pt, en) => (opcoes.en ? en : pt);

/** Nome de arquivo e resposta de site podem trazer código de terminal: só passa texto. */
// eslint-disable-next-line no-control-regex
export const limpo = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").slice(0, 400);

/** Mesmo site, com ou sem www. Todo endereço que vem de dentro da página conferida passa por aqui antes de virar pedido: ela não escolhe para onde a ferramenta vai. */
export function mesmoSite(a, b) {
  try { const x = new URL(a), y = new URL(b), n = (u) => u.hostname.replace(/^www\./, ""); return /^https?:$/.test(x.protocol) && n(x) === n(y); } catch { return false; }
}

export class Relatorio {
  itens = [];
  /** nivel: trava (não publica) · avisa (resolva nesta semana) · ok. duvida: não deu para conferir, então o nome continua sendo o da regra. */
  nota(grupo, id, item, nivel, detalhe = "", conserto = "", duvida = false, regra = id) {
    if (nivel !== "ok" && !duvida) { const f = falha(id, nivel); if (f) item = t(...f); }
    const r = nivel !== "ok" && !duvida && risco(regra);
    this.itens.push({ grupo, id, item: limpo(item), nivel, detalhe: limpo(detalhe), conserto: nivel === "ok" ? "" : conserto, ...(r ? { risco: t(...r) } : {}), ...(nivel !== "ok" && !duvida && SO_VOCE.test(id) ? { voce: true } : {}), ...(regra !== id ? { regra } : {}), ...(nivel !== "ok" && duvida ? { duvida: true } : {}) });
    return this;
  }
  /** Todos os lugares do último item, sem o corte que o texto faz: "arquivo", "arquivo:linha" ou { onde, texto, chave }. */
  em(lista) { const i = this.itens.at(-1); if (i.nivel !== "ok" && lista.length) i.lugares = lista.map((x) => (typeof x === "string" ? { onde: x } : x)); }
  conta = (n) => this.itens.filter((i) => i.nivel === n).length;
}

/** Repositório de outra pessoa pode trazer configuração que roda programa: tudo isso fica desligado. */
export const GIT = ["-c", "core.fsmonitor=false", "-c", "core.hooksPath=/dev/null", "-c", "core.quotePath=false"];
export const git = (raiz, ...a) => spawnSync("git", [...GIT, "-C", raiz, ...a], { encoding: "utf8", maxBuffer: 1 << 28 });

export const PASTA_FORA = new Set(["node_modules", ".git", "vendor", "dist", "build", ".next", ".venv", "venv", "__pycache__", "target", "Pods", ".dart_tool", ".wrangler", ".vercel", "coverage"]);
/** O bastante do .gitignore para responder "este arquivo vai para o git?": comentário, negação, pasta, * e **. */
export function ignorados(texto) {
  const regras = String(texto).split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).slice(0, 500).map((l) => {
    const nega = l.startsWith("!"), p = (nega ? l.slice(1) : l).replace(/\/+$/, ""), preso = p.includes("/");
    const re = p.replace(/^\//, "").replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\/|\*+|\?/g, (m) => (m === "**/" ? "(?:[^/]+/)*" : m === "?" ? "[^/]" : "[^/]*"));
    return [nega, new RegExp(`${preso ? "^" : "(?:^|/)"}${re}(?:/|$)`)];
  });
  return (f) => { let fora = false; for (const [nega, re] of regras) if (re.test(f)) fora = !nega; return fora; };
}
/** Pasta que não é código de ninguém daqui: pacote instalado, coisa gerada. */
export const daPasta = (f) => !f.split("/").slice(0, -1).some((p) => PASTA_FORA.has(p));
/** O site já compilado que foi junto. As regras de código não valem ali, mas chave lá dentro qualquer visitante lê. */
export const pronta = (f) => { const p = f.split("/").slice(0, -1).filter((x) => PASTA_FORA.has(x)); return p.length > 0 && p.every((x) => x === "dist" || x === "build"); };
export const BINARIO = /\.(png|jpe?g|gif|webp|avif|ico|icns|pdf|zip|gz|7z|mp[34]|mov|webm|wav|ogg|woff2?|ttf|otf|eot|exe|dll|so|dylib|class|jar|aar|sqlite|db|psd|wasm|bin)$/i;
/** Arquivo de trava de projeto grande passa fácil de 3 MB, e é o que mais importa ler. */
export const TRAVA = /(?:-lock\.(?:json|yaml)|\.lock(?:\.json|file)?|npm-shrinkwrap\.json)$/;
/** Exemplo, teste e documentação não vão ao ar: defeito plantado ali é de propósito. */
// `app/api/docs/` é rota de verdade: documento e exemplo só valem fora da pasta de rotas.
export const DE_TESTE = /(^|\/)(tests?|testes?|spec|e2e|__tests__|__mocks__|fixtures?|testdata)\/|(?<!(?:^|\/)(?:api|app|pages|routes|functions)\/(?:[^/]+\/){0,5})(?<=^|\/)(?:examples?|exemplos?|docs?|samples?)\/|\.(test|spec)\.\w+$|_test\.(go|py|rb|dart)$|(^|\/)test_[^/]+\.py$|(?<!(?:^|\/)(?:api|app|pages|routes|functions)\/(?:[^/]+\/){0,5})(?<=^|\/)testar[-_][^/]+\.(?:[mc]?[jt]s|py|sh|rb|php|go)$/i;

/** A marca que alguns editores põem no começo do arquivo. Com ela, o package.json não abria e a conferência passava reto. */
const semMarca = (s) => (s.charCodeAt(0) === 0xfeff ? s.slice(1) : s);
export class Projeto {
  constructor(raiz) {
    this.raiz = path.resolve(raiz);
    this.temGit = git(this.raiz, "rev-parse", "--is-inside-work-tree").stdout?.trim() === "true";
    const l = this.temGit ? git(this.raiz, "ls-files", "-z", "-co", "--exclude-standard") : null;
    // Sem git, vale o que o .gitignore da pasta diz, como na página: o que ele deixa de fora não vai para lugar nenhum.
    if (l?.status !== 0) this.ignora = ignorados(this.texto(".gitignore") ?? "");
    const conta = l?.status === 0 ? [...new Set(l.stdout.split("\0").filter(Boolean))] : this.#anda("").filter((f) => !this.ignora(f));
    this.arquivos = conta.filter(daPasta); this.prontos = conta.filter(pronta);
    this.memoria = new Map();
  }
  #anda(rel, nivel = 0) {
    if (nivel > 40) return [];
    let nomes = [];
    try { nomes = fs.readdirSync(path.join(this.raiz, rel), { withFileTypes: true }); } catch { return []; }
    return nomes.flatMap((n) => {
      const p = rel ? `${rel}/${n.name}` : n.name;
      return n.isDirectory() ? (PASTA_FORA.has(n.name) && !pronta(`${p}/x`) ? [] : this.#anda(p, nivel + 1)) : n.isFile() ? [p] : [];
    });
  }
  tem = (re) => this.arquivos.some((f) => re.test(f));
  /** Texto de um arquivo, ou "" se for binário, grande demais ou arquivo de chaves (.env nunca é aberto). */
  le(f) {
    if (this.memoria.has(f)) return this.memoria.get(f);
    let s = "";
    try {
      const p = path.join(this.raiz, f), e = fs.lstatSync(p);
      if (e.isFile() && e.size <= (TRAVA.test(f) ? 40_000_000 : 3_000_000) && !BINARIO.test(f) && !eEnv(f)) s = semMarca(fs.readFileSync(p, "utf8"));
    } catch { /* sumiu no meio, ou link quebrado */ }
    if (s.length < 200_000) this.memoria.set(f, s);
    return s;
  }
  json(f) { try { return JSON.parse(this.le(f)); } catch { return null; } }
  /** O arquivo, mesmo fora da lista do git; null quando não existe. */
  texto(f) { try { return semMarca(fs.readFileSync(path.join(this.raiz, f), "utf8")); } catch { return null; } }
  tamanho(f) { try { return fs.lstatSync(path.join(this.raiz, f)).size; } catch { return 0; } }
}
export const eEnv = (f) => /(^|\/)(\.env(\.[^/]+)?|\.dev\.vars(\.[^/]+)?|[^/]+\.env)$/i.test(f) && !/example|exemplo|sample|template|dist$|\.(?:diff|patch)$/i.test(f);

/**
 * Tira tudo entre `abre` e `fecha` e mantém a conta das linhas. Sem expressão regular: comentário que nunca fecha não pode prender a leitura.
 * O `/*` de `'/api/*'`, `"image/*"` e `src/**` é endereço, não comentário: tratado como comentário, engolia o código até o próximo fechamento.
 */
function semBloco(s, abre, fecha) {
  let saida = "", i = 0, de = 0;
  for (let a; (a = s.indexOf(abre, de)) >= 0;) {
    if (abre === "/*" && a && /[\w'"`*\]-]/.test(s[a - 1])) { de = a + 2; continue; }
    const f = s.indexOf(fecha, a + abre.length); if (f < 0) break;
    saida += s.slice(i, a) + s.slice(a, f).replace(/[^\n]+/g, ""); i = de = f + fecha.length;
  }
  return saida + s.slice(i);
}
const COMECA_CODIGO = /^\s*(?:(?:\/\/|#)[^\n]*(?:\n|\\n)\s*)*(?:["']use (?:server|client)["']|import\s|export\s|const\s|let\s|var\s|(?:async\s+)?function\b|def\s+\w|class\s+\w|from\s+[\w.]+\s+import\s|<\?php|@\w+|(?:app|router)\.\w+\(|\(\s*(?:async\s*)?(?:function\b|\(\)\s*=>))/;
/**
 * Aula, documentação e demonstração guardam código errado dentro de um texto, e texto não roda. Tira esse texto e mantém a conta das linhas.
 * Só sai texto constante, de mais de uma linha, que já começa como código. Fica tudo quando o arquivo grava, roda ou serve o que escreveu,
 * menos no campo de um objeto (`errado: "..."`), que é como a demonstração já compilada fica.
 */
export function semAula(s, f, soCampo = false) {
  if (!/\.(?:[mc]?[jt]sx?|vue|svelte)$/.test(f)) return s;
  let saida = "", feito = 0, solto = false;
  for (let i = 0; i < s.length; i++) {
    const aspas = s[i];
    if (aspas !== '"' && aspas !== "'" && aspas !== "`") continue;
    if (!/[=:(,[{?]\s*$/.test(s.slice(Math.max(0, i - 40), i)) || !COMECA_CODIGO.test(s.slice(i + 1, i + 600))) continue;
    let fim = i + 1, vivo = false;
    for (; fim < s.length && s[fim] !== aspas; fim++) {
      if (s[fim] === "\\") fim++;
      else if (aspas === "`" ? s[fim] === "$" && s[fim + 1] === "{" : s[fim] === "\n") { vivo = true; break; }
    }
    if (vivo || fim >= s.length) continue;
    const dentro = s.slice(i + 1, fim);
    if (!/\n|\\n/.test(dentro) || /<script|<html/i.test(dentro)) continue;
    if (aspas === "`" || !/[{,]\s*\w+\s*:\s*$/.test(s.slice(Math.max(0, i - 80), i))) { if (soCampo) { i = fim; continue; } solto = true; }
    saida += s.slice(feito, i + 1) + dentro.replace(/[^\n]+/g, "");
    feito = fim; i = fim;
  }
  saida += s.slice(feito);
  return solto && /\b(?:writeFile|outputFile|appendFile)|\beval\s*\(|new\s+Function\b|\bvm\b|(?:text|application)\/javascript/.test(saida) ? semAula(s, f, true) : saida;
}
/** Regra escrita em comentário não vale. */
export const semComentario = (s, f) => (/\.(py|rb|ya?ml)$|Dockerfile/.test(f) ? s.replace(/(^|\s)#[^\n]*/g, "$1") : /\.(xml|html|plist)$/.test(f) ? semBloco(s, "<!--", "-->") : /\.sql$/.test(f) ? semBloco(s, "/*", "*/").replace(/--[^\n]*/g, "") : semBloco(s, "/*", "*/").replace(/(^|[^:"'`])\/\/[^\n]*/g, "$1"));

/** Página compactada chega sem aspas (`<meta name=viewport …>`), e o navegador lê igual. Aqui ela ganha as aspas uma vez, na entrada, para nenhuma regra precisar lembrar disso. */
export const comAspas = (html) => html.replace(/<[a-z][^<>]{0,5000}>/gi, (tag) => tag.replace(/(\s[\w:@.-]{1,60})\s*=\s*(?:("[^"]*"|'[^']*')|([^\s"'<>`\\]+)(?=[\s>]))/g, (_, nome, entre, solto) => `${nome}=${entre ?? `"${solto}"`}`));
