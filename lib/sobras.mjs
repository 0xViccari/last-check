import { DE_TESTE, git, t } from "./base.mjs";
import { cpfValido } from "./pessoas.mjs";

const GRUPO = () => t("Sobras (IA, exemplo e rascunho)", "Leftovers (AI, sample data, drafts)");
const JS = /\.[mc]?[jt]sx?$/, MOLDE = /\.(?:html?|vue|svelte|astro|php|erb|ejs|hbs|liquid)$/i, CSS = /\.(?:css|scss|less)$/i, CERQUILHA = /\.(?:py|rb|sh|ya?ml|toml)$|(?:^|\/)Dockerfile$/i;
const TELA = /\.(?:html?|vue|svelte|astro|jsx|tsx|php|erb|ejs|hbs|liquid)$/i;
/** Gerado por programa ou trazido pronto: ninguém daqui escreveu, então ninguém daqui limpa. */
const DE_FORA = /\.min\.\w+$|\.bundle\.\w+$|(^|\/)(?:vendors?|third[-_]?party|libs?\/(?:vendor|external)|generated|__generated__|snapshots?|locales?|i18n)\/|\.(?:d\.ts|generated\.\w+|stories\.\w+)$/i;
const linhaDe = (s, i) => { let n = 1; for (let p = s.indexOf("\n"); p >= 0 && p < i; p = s.indexOf("\n", p + 1)) n++; return n; };

/** Os comentários de um trecho em JavaScript: [começo, fim, miolo, bloco]. Anda letra a letra para `"https://x"`, `/a\/\/b/` e o texto entre crases não virarem comentário. */
function comentariosJs(s, de = 0, ate = s.length) {
  const fora = [], pilha = []; let antes = "", palavra = "";
  for (let i = de; i < ate; i++) {
    const c = s[i];
    if (c === "/" && s[i + 1] === "/" && !(antes === ":" && /\w:$/.test(s.slice(Math.max(0, i - 2), i)))) { let f = s.indexOf("\n", i); if (f < 0 || f > ate) f = ate; fora.push([i, f, s.slice(i + 2, f), false]); i = f - 1; continue; }
    if (c === "/" && s[i + 1] === "*") { let f = s.indexOf("*/", i + 2); if (f < 0 || f > ate) break; fora.push([i, f + 2, s.slice(i + 2, f), true]); i = f + 1; continue; }
    if (c === '"' || c === "'") { let f = i + 1; while (f < ate && s[f] !== c && s[f] !== "\n") f += s[f] === "\\" ? 2 : 1; i = f; antes = c; palavra = ""; continue; }
    if (c === "`" || (c === "}" && pilha.at(-1) === "`" )) {
      if (c === "}") pilha.pop();
      let f = i + 1; while (f < ate && s[f] !== "`" && !(s[f] === "$" && s[f + 1] === "{")) f += s[f] === "\\" ? 2 : 1;
      if (s[f] === "$") { pilha.push("`"); i = f + 1; antes = "{"; } else { i = f; antes = "`"; }
      palavra = ""; continue;
    }
    if (c === "{") pilha.push("{"); else if (c === "}" && pilha.at(-1) === "{") pilha.pop();
    if (c === "/" && (/^[(,=:[!&|?{};+*%~^<>-]?$/.test(antes) || /^(?:return|typeof|case|in|of|delete|void|throw|new|await|yield)$/.test(palavra))) {
      let f = i + 1, classe = false; while (f < ate && s[f] !== "\n" && (classe || s[f] !== "/")) { if (s[f] === "\\") f++; else if (s[f] === "[") classe = true; else if (s[f] === "]") classe = false; f++; }
      if (s[f] === "/") { i = f; antes = "/"; palavra = ""; continue; }
    }
    if (/\s/.test(c)) continue;
    palavra = /\w/.test(c) ? (/\w/.test(s[i - 1] ?? "") ? palavra + c : c) : ""; antes = c;
  }
  return fora;
}
/** Todos os comentários do arquivo, com a linha. As linhas `//` seguidas viram uma conversa só: é assim que a pessoa lê. */
export function comentarios(s, f) {
  let crus = [];
  if (JS.test(f)) crus = comentariosJs(s);
  else if (CSS.test(f)) for (let a = 0; (a = s.indexOf("/*", a)) >= 0;) { const b = s.indexOf("*/", a + 2); if (b < 0) break; crus.push([a, b + 2, s.slice(a + 2, b), true]); a = b + 2; }
  else if (CERQUILHA.test(f)) for (const m of s.matchAll(/^[ \t]*#(?!!)([^\n]*)/gm)) crus.push([m.index + m[0].indexOf("#"), m.index + m[0].length, m[1], false]);
  else if (MOLDE.test(f)) {
    for (let a = 0; (a = s.indexOf("<!--", a)) >= 0;) { const b = s.indexOf("-->", a + 4); if (b < 0) break; crus.push([a, b + 3, s.slice(a + 4, b), true]); a = b + 3; }
    for (const m of [...s.matchAll(/<script\b([^<>]{0,1000})>/gi)].slice(0, 200)) { if (/\bsrc=|ld\+json|text\/template/i.test(m[1])) continue; const de = m.index + m[0].length, ate = s.toLowerCase().indexOf("</script", de); if (ate > de) crus.push(...comentariosJs(s, de, ate)); }
    crus.sort((a, b) => a[0] - b[0]);
  }
  const saida = [];
  for (const [de, ate, txt, bloco] of crus) {
    const p = saida.at(-1);
    if (p && !bloco && !p.bloco && /^[ \t]*\r?\n[ \t]*$/.test(s.slice(p.ate, de)) && p.sozinho) { p.ate = ate; p.texto += `\n${txt}`; continue; }
    const inicio = s.lastIndexOf("\n", de - 1) + 1, fimLinha = s.indexOf("\n", ate) < 0 ? s.length : s.indexOf("\n", ate);
    saida.push({ de, ate, texto: txt, bloco, sozinho: !s.slice(inicio, de).trim() && !s.slice(ate, fimLinha).trim() });
  }
  let i = 0, n = 1;
  for (const c of saida) { for (; i < c.de; i++) if (s.charCodeAt(i) === 10) n++; c.linha = n; }
  return saida;
}

const NOME_IA = "(?:ias?|ai|intelig[eê]ncia artificial|artificial intelligence|chat ?gpt|gpt-?\\d[\\w.]*|openai|claude(?: code)?|copilot|cursor|gemini|codex|lovable|bolt(?:\\.new)?|v0(?:\\.dev)?|windsurf|devin)";
const LINHA_UTIL = /^[\s*\-#=!/<>{}\u{1F300}-\u{1FAFF}\u2700-\u27bf]*/u;
/** Marca de quem escreveu, e o recado que a IA deixa para a pessoa. Só no começo da linha: "a legenda gerada por IA passa por aqui" explica o sistema, e fica. */
const ASSINA = new RegExp(`^(?:(?:este|esse|esta|o|a|this|the|c[oó]digo|code|arquivo|file|componente?|component|fun[cç][aã]o|function|script|p[aá]gina|page|auto(?:maticamente|matically)?|was|foi|is|[eé])[\\s-]+){0,5}(?:gerad[oa]|criad[oa]|escrit[oa]|feit[oa]|generated|created|written|made|built)(?:[\\s-]+(?:automaticamente|automatically|inteiramente|entirely))?\\s+(?:por|pel[oa]|com|by|with|using|via)\\s+(?:(?:uma?|o|a|the|an?)\\s+)?${NOME_IA}(?![\\w-])`, "i");
/** "(o texto / gerado pela IA não vai para o prompt)": a frase começou na linha de cima, e aqui é só a continuação. */
const MEIO = /^(?:gerad|criad|escrit|feit|generated|created|written|made|built)/;
const CONVERSA = [
  /\b(?:as an ai(?: language)? model|como (?:um |uma )?(?:modelo de linguagem|intelig[eê]ncia artificial|ia),? (?:eu|n[aã]o))/i,
  /^(?:(?:claro|certo|perfeito|certainly|sure|absolutely|of course)[!,.]\s*)?(?:aqui est[aá]|segue|here(?:'s| is)) (?:o |a |the |your |seu |sua )?(?:c[oó]digo|vers[aã]o|arquivo|componente|code|version|file|component|implementation|implementa[cç][aã]o)\b.{0,40}\b(?:atualizad|corrigid|complet|final|updated|fixed|corrected|complete|full|pronto)/i,
  /^(?:claro|certainly|sure|absolutely)!\s/i,
  /\b(?:espero que (?:isso|isto) ajude|hope this helps|let me know if you|me avise se (?:precisar|quiser)|posso ajudar (?:com|em) mais)\b/i,
  /(?:^|\.{3}\s*|…\s*)\(?(?:o )?(?:resto|restante) do (?:c[oó]digo|componente|arquivo)(?=\s*(?:\)|\.{3}|…|$|(?:permanece|continua|segue|fica|igual|sem mudan|aqui|remains|stays|unchanged|here|goes|is the same|as before)))/i, /(?:^|\.{3}\s*|…\s*)\(?(?:the )?rest of (?:the |your )?(?:code|component|file|implementation)(?=\s*(?:\)|\.{3}|…|$|(?:permanece|continua|segue|fica|igual|sem mudan|aqui|remains|stays|unchanged|here|goes|is the same|as before)))/i,
  /^(?:\.{3}|…)\s*(?:c[oó]digo (?:existente|anterior)|existing code|(?:manter|mantenha|keep) )/i, /^(?:existing code|c[oó]digo existente)(?: (?:here|remains|unchanged|aqui|continua|permanece)\b|\s*(?:\.{3}|…)?$)/i,
  /^(?:(?:adicione|coloque|insira|escreva|ponha|add|put|insert|write|place) )?(?:(?:aqui )?(?:a )?(?:sua|o seu|seu) (?:l[oó]gica|c[oó]digo)|your (?:code|logic|implementation))(?: \w+)? (?:aqui|here)\b/i,
  /^(?:revisar|revise|conferir|confira|checar|validar|review|verify|check|double-check)(?: \w+){0,2} (?:antes de|before)(?: \w+)? (?:publicar|subir|usar|colocar|ir|produ[cç][aã]o|deploy|publish|merg|production|using|shipping|going)/i,
  /^(?:prompt|instru[cç][aã]o para a ia|instructions? for the ai|system prompt)\s*:(?!\s*(?:['"`{[]|z\.|string\b|\w+\())/i,
  /^(?:voc[eê] [eé]|you are) (?:um|uma|an?) (?:assistente|especialista|desenvolvedor|engenheir|programador|expert|senior|helpful|professional|world-class|assistant)/i,
  /^(?:conforme|como) (?:solicitado|pedido|voc[eê] pediu)\b|^(?:as requested|per your request|as per (?:the|your) (?:prompt|instructions?))\b/i,
];
/** Regra, licença e ordem para programa: nunca é sobra. */
const RESPEITA = /licen[sc]|copyright|©|spdx|eslint-|prettier-|@ts-|biome-|istanbul|c8 ignore|webpack|vite-ignore|noinspection|pragma|#region/i;

/** "TODO" em português é palavra comum ("TODO pedido passa por aqui"). Só conta a marca: TODO:, TODO(ana), FIXME. */
const TAREFA = /^[\s*/#@-]{0,40}(?:(?:TODO|XXX|HACK|A FAZER)(?=\s?(?:[:(\[]|-\s))|FIXME\b)/;
const TEM_DONO = /@\w|\(\s*[a-zà-ú][\wà-ú .-]{1,30}[,)\s]|\b(?:dono|respons[aá]vel|owner)\s*:/i, TEM_DATA = /\b\d{4}-\d{2}(?:-\d{2})?\b|\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/, TEM_FICHA = /#\d+|https?:\/\/\S+|\b[A-Z]{2,8}-\d+\b/;

const semAcento = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** O verbo do comentário e o que o código da linha de baixo tem de mostrar para ele ser só repetição. */
const REPETE = [
  [/^(?:import(?:a|ar|ing|s)?|importando)\b/, /^\s*(?:import\b|(?:const|var|let)\b.*\brequire\()/], [/^(?:retorna|retornar|return|returns|devolve)\b/, /^\s*return\b/],
  [/^(?:incrementa|incrementar|increment|increments|soma 1|aumenta)\b/, /\+\+|\+=\s*1\b/], [/^(?:define|definir|seta|set|sets|setting|atualiza|update)\b/, /\bset[A-Z]\w*\(|^\s*[\w.$]+\s*=[^=]/],
  [/^(?:percorre|percorrer|itera|loop|iterate|loops)\b/, /\bfor\s*\(|\.(?:forEach|map)\(|\bwhile\s*\(/], [/^(?:cria|criar|create|creates|declara|declare|inicializa|initialize)\b/, /^\s*(?:export\s+)?(?:const|let|var|function|class)\b/],
  [/^(?:chama|chamar|call|calls)\b/, /^\s*(?:await\s+)?[\w.$]+\(/], [/^(?:exporta|exportar|export|exports)\b/, /^\s*export\b/],
];
const LIGACAO = /^(?:a|o|as|os|um|uma|de|do|da|dos|das|para|com|em|no|na|the|an|to|of|for|with|in|and|e|true|false|novo|nova|new|variavel|variable|funcao|function|constante|constant|valor|value|estado|state|componente|component|hook|lista|list|over|through|sobre|que|is|by|por|1)$/;
function repete(txt, abaixo) {
  const c = semAcento(txt).replace(LINHA_UTIL, "").trim(); if (!c || c.length > 60 || /[?!:;({]|\bporque\b|\bpra\b|\bbecause\b|\bsenao\b|\bso\b|\bnunca\b|\bantes\b|\bdepois\b/.test(c)) return false;
  const r = REPETE.find(([v]) => v.test(c)); if (!r || !r[1].test(abaixo)) return false;
  const resto = c.replace(r[0], "").match(/[a-z0-9]+/g)?.filter((x) => !LIGACAO.test(x)) ?? [], alvo = semAcento(abaixo);
  return resto.length > 0 && resto.length < 5 && resto.every((x) => alvo.includes(x.length > 5 ? x.slice(0, 5) : x));
}

const LINHA_CODIGO = /^\s*(?:(?:const|let|var|return|import|export|await|throw)\b.*[;,({[)\]"'`]\s*$|(?:if|for|while|switch)\s*\(.*[{;)]\s*$|(?:async\s+)?function\b|\}?\s*else\b.*\{?\s*$|[\w.$[\]"']+\s*(?:[+-]?=)[^=].*;\s*$|[\w.$]+\(.*\)?\s*[;{,]\s*$|[)}\]]+[;,)]*\s*$|<\/?[a-zA-Z][^<>]*>.*$|.*=>\s*[{(]\s*$|[a-z-]+\s*:\s*[^:]+;\s*$)/;
/** Três linhas ou mais de código guardado em comentário. Exemplo de uso, documentação e desenho feito com texto ficam. */
function morto(c) {
  if (c.bloco && /^\*/.test(c.texto)) return false;
  if (/\b(?:exemplo|example|uso|usage|ex\.?:|e\.g\.|formato|antes era|como usar|how to)\b/i.test(c.texto)) return false;
  const l = c.texto.split("\n").map((x) => x.replace(/^\s*\*\s?/, "")).filter((x) => x.trim()), cod = l.filter((x) => LINHA_CODIGO.test(x)).length;
  return cod >= 3 && cod / l.length >= 0.7 && l.some((x) => /[;{}]\s*$|<\/?[a-z]/i.test(x) && /\w/.test(x));
}

/** O que só roda no navegador do visitante. No servidor o registro é ferramenta de trabalho. */
const NO_NAVEGADOR = (s, f) => {
  if (/(^|\/)(?:scripts?|tools?|bin|dev|cli|server|api|functions|workers?|cron|jobs?|e2e|qa|ferramentas)\/|(?:^|\/)[\w.-]*config\.\w+$|(?:^|\/)(?:sw|service-worker|gulpfile|server)\.\w+$/i.test(f)) return false;
  if (MOLDE.test(f)) return !/\.(?:php|erb)$/i.test(f);
  if (!JS.test(f)) return false;
  if (/^\s*(?:\/\/[^\n]*\n\s*)*["']use client["']/.test(s)) return true;
  if (/["']use server["']|\bprocess\.(?!env\.NODE_ENV)|\brequire\(|from\s+["'](?:node:|fs|path|express)|\bmodule\.exports\b|^#!/m.test(s)) return false;
  return /(^|\/)(?:public|static|assets|www|js)\//i.test(f) || /\b(?:document|window)\.\w/.test(s);
};
const CONSOLE = /^[ \t]*(?:console\.(?:log|debug|table|dir)\(|debugger\b)/;

const semAspas = (x) => x.replace(/\s+/g, " ").trim().slice(0, 80);

const IMAGEM_FALSA = /https?:\/\/(?:via\.placeholder\.com|(?:www\.)?placehold(?:er)?\.(?:co|it|com)|dummyimage\.com|picsum\.photos|loremflickr\.com|placekitten\.com|fakeimg\.pl|source\.unsplash\.com\/random)[^\s"'()<>]{0,80}|(?<=["'(/])placeholder(?:-image|-logo|-user)?\.(?:svg|png|jpe?g|webp)\b/i;
const FRASE_FALSA = /\b(?:(?:o )?seu texto (?:vai )?aqui|insira (?:o |seu )?texto(?: aqui)?|texto de exemplo|(?:your|insert|add) (?:text|content|title|headline) (?:goes )?here|(?:sample|placeholder|dummy) text|t[ií]tulo (?:do site )?aqui|descri[cç][aã]o (?:do (?:produto|servi[cç]o) )?aqui|lorem ipsum)\b/i;
const DADO_FALSO = [
  /(?<![\d-])\(?(?:\d{2}|xx)\)?\s?(?:9\s?9999[-\s]?9999|9?0000[-\s]?0000|9\s?1234[-\s]?5678|1234[-\s]?5678|x{4,5}-x{4})(?![\d-])/i, /(?<![\w.+-])(?:seu|sua|your|voc[eê]|e-?mail|contato|contact|info|user|nome|name|hello|ola|teste?|john|jane)[\w.]{0,12}@(?:example|exemplo|email|empresa|suaempresa|yourcompany|domain|dominio|seudominio|yourdomain|seusite|yoursite|site|test|teste)\.(?:com(?:\.br)?|org|net)\b/i,
  /\b(?:john|jane) doe\b|\bfulano de tal\b/i, /\bR\$\s?(?:X{1,4}(?:[.,]X{2})?|99[.]?999,99|0{1,3},00 \(exemplo\))/, /\b(?:rua|av\.?|avenida) (?:exemplo|example|teste)\b|\b123 (?:main|example) st(?:reet)?\b/i, /\b(?:00\.000\.000\/000[01]-00|XX\.XXX\.XXX\/XXXX-XX|12\.345\.678\/0001-(?:00|90))/i,
];
/** "recado esquecido, texto de exemplo, código morto": item de uma lista, a página está falando disso. */
const NA_LISTA = (s, a, b) => /[,;]\s*$/.test(s.slice(Math.max(0, a - 12), a)) && /^\s*(?:[,;]|(?:e|ou|and|or)\b)/.test(s.slice(b, b + 12));
const EXPLICA = /(?:\bex(?:\.|emplo)?s?|e\.g\.|formato|tipo assim|como em|for example|format)\s*:?\s*["'“(]?$/i;
const EMPRESA_FALSA = /<(h[1-4]|title)\b[^<>]{0,500}>\s*(sua empresa|nome da empresa|seu nome|nome do site|seu site|your (?:company|name|brand|site)(?: name)?|company name|t[ií]tulo do site|site title)\s*<\/\1>|(?:©|&copy;)\s*(?:\d{4}\s*)?(sua empresa|nome da empresa|your company(?: name)?|company name)\b/i;
/** Troca por espaços o que não é texto à vista, mantendo as posições: a linha do achado continua certa. */
function soTela(s) {
  const tapa = (x) => x.replace(/[^\n]/g, " "); let r = s;
  for (const [a, b] of [["<!--", "-->"], ...["script", "style", "pre", "code", "kbd", "samp", "textarea", "template"].map((n) => [`<${n}`, `</${n}>`])]) {
    const baixo = r.toLowerCase(); let saida = "", i = 0;
    for (let p; (p = baixo.indexOf(a, i)) >= 0;) { if (a !== "<!--" && /[\w-]/.test(baixo[p + a.length] ?? "")) { saida += r.slice(i, p + a.length); i = p + a.length; continue; } const f = baixo.indexOf(b, p); if (f < 0) break; saida += r.slice(i, p) + tapa(r.slice(p, f + b.length)); i = f + b.length; }
    r = saida + r.slice(i);
  }
  return r;
}
/** Dado de exemplo no lugar do de verdade: [posição, trecho]. O texto cinza de um campo (`placeholder="voce@exemplo.com"`) mora dentro da etiqueta e não entra. */
export function exemplos(s, f = "a.html") {
  const achou = [], jsx = /\.[jt]sx$/.test(f);
  let tela = soTela(jsx ? comentariosJs(s).reduceRight((x, [a, b]) => x.slice(0, a) + x.slice(a, b).replace(/[^\n]/g, " ") + x.slice(b), s) : s);
  for (const m of [...tela.matchAll(/<(?:img|source|a|video|link|meta)\b[^<>]{0,3000}/gi)].slice(0, 5000)) {
    const im = /\s(?:src|srcset|poster|href|content)\s*=\s*\{?["'`]([^"'`]{1,600})/gi; let a;
    while ((a = im.exec(m[0]))) {
      const x = IMAGEM_FALSA.exec(a[0]); if (x) { achou.push([m.index, x[0]]); break; }
      const alvo = /^(?:https?:\/\/(?:www\.)?(?:example|exemplo|seusite|yoursite|yourdomain|seudominio)\.(?:com|org|net)(?:\.br)?(?:[/?#]|$)|mailto:[^"']*@(?:example|exemplo|seudominio|yourdomain|seusite|yoursite)\.)/i.exec(a[1]);
      if (alvo && !/^<link/i.test(m[0])) { achou.push([m.index, a[1]]); break; }
    }
  }
  const e = EMPRESA_FALSA.exec(tela); if (e) achou.push([e.index, semAspas(e[2] ?? e[3])]);
  tela = tela.replace(/<(label|option|legend|button)\b[^<>]{0,2000}>[^<>]{0,200}/gi, (x) => x.replace(/[^\n]/g, " ")).replace(/<[^<>]{0,5000}>/g, (x) => x.replace(/[^\n]/g, " "));
  if (jsx) tela = tela.replace(/(["'`])(?:(?!\1)[^\n\\]|\\.){0,500}\1/g, (x) => x.replace(/[^\n]/g, " "));
  for (const re of [FRASE_FALSA, ...DADO_FALSO]) { const m = re.exec(tela); if (m && !(re === FRASE_FALSA && NA_LISTA(tela, m.index, m.index + m[0].length)) && !EXPLICA.test(tela.slice(Math.max(0, m.index - 30), m.index).trimEnd())) achou.push([m.index, semAspas(m[0])]); }
  return achou.sort((a, b) => a[0] - b[0]);
}
/** Resto de conversa que o visitante lê: a frase da IA, a cerca de código e o negrito que não virou negrito. */
export function conversaNaTela(s) {
  const tela = soTela(s).replace(/<[^<>]{0,5000}>/g, (x) => x.replace(/[^\n]/g, " "));
  for (const re of [CONVERSA[0], CONVERSA[3], /\bcomo (?:um )?modelo de linguagem\b/i, /(?:^|\s)\*\*[\p{L}\d][^*\n]{1,60}\*\*(?=[\s.,:;!?]|$)/u, /(?:^|\n)[ \t]{0,40}```\w{0,12}[ \t]{0,9}\r?\n/]) { const m = re.exec(tela); if (m) return [m.index, semAspas(m[0])]; }
  return null;
}

/** Tudo que sobrou num arquivo: { tipo, linha, trecho, de, ate, limpa }. `limpa` é o que dá para tirar sem mudar o que o programa faz. */
export function sobras(s, f) {
  if (!s || s.length > 1_000_000 || DE_TESTE.test(f) || DE_FORA.test(f)) return [];
  if (s.length > 5000 && s.length / (s.split("\n").length) > 400) return [];
  const r = [], linhas = s.split("\n");
  for (const c of comentarios(s, f)) {
    if (RESPEITA.test(c.texto)) continue;
    const partes = c.texto.split("\n").map((x) => x.replace(LINHA_UTIL, "").trim()), poe = (tipo, k, limpa = false) => r.push({ tipo, linha: c.linha + Math.max(0, k), trecho: semAspas(partes[Math.max(0, k)]), de: c.de, ate: c.ate, limpa: limpa && c.sozinho && partes.filter(Boolean).length === 1 });
    const ia = partes.findIndex((x, k) => (ASSINA.test(x) && !(MEIO.test(x) && /[\p{L},(]$/u.test(partes[k - 1] ?? ""))) || CONVERSA.some((re) => re.test(x)));
    if (ia >= 0) { poe("sobra-ia", ia, true); continue; }
    const k = c.texto.split("\n").findIndex((x) => TAREFA.test(x));
    if (k >= 0) { if (!(TEM_FICHA.test(c.texto) || (TEM_DONO.test(c.texto) && TEM_DATA.test(c.texto)))) poe("sobra-tarefa", k); continue; }
    if (morto(c)) { const n = partes.findIndex(Boolean); poe("sobra-morto", n); continue; }
    if (c.sozinho && partes.filter(Boolean).length === 1 && (JS.test(f) || MOLDE.test(f)) && repete(c.texto, linhas[c.linha + c.texto.split("\n").length - 1] ?? "")) poe("sobra-obvio", 0, true);
  }
  if (/^\s*```/.test(s) && !/\.mdx?$/i.test(f)) r.push({ tipo: "sobra-ia", linha: 1, trecho: semAspas(s.trimStart().split("\n")[0]), de: 0, ate: 0, limpa: false });
  if (NO_NAVEGADOR(s, f)) {
    const com = comentarios(s, f); let pos = 0;
    linhas.forEach((l, n) => {
      const de = pos; pos += l.length + 1;
      if (!CONSOLE.test(l) || com.some((c) => c.de <= de + l.search(/\S/) && c.ate > de)) return;
      const antes = linhas.slice(Math.max(0, n - 40), n).reverse().find((x) => x.trim() && !/^\s*\/\//.test(x)) ?? "";
      if (/\b(?:debug|isDev|DEV|NODE_ENV|verbose|localhost)\b/i.test(antes) && /\bif\b|&&/.test(antes)) return;
      const inteiro = /^\s*(?:console\.\w+\((?:[^()]|\([^()]*\))*\)|debugger)\s*;?\s*$/.test(l) && /(?:[{};]|\*\/|<script\b[^<>]*>)\s*$/.test(antes) && !/[+-]{2}|[^=!<>]=[^=>]|\bawait\b|\b(?!log|debug|table|dir)\w+\(/.test(l.replace(/(["'`])(?:(?!\1).)*\1/g, ""));
      r.push({ tipo: "sobra-console", linha: n + 1, trecho: semAspas(l), de, ate: de + l.length, limpa: inteiro });
    });
  }
  if (TELA.test(f)) {
    for (const [i, x] of exemplos(s, f)) if (!/^lorem ipsum$/i.test(x)) r.push({ tipo: "sobra-exemplo", linha: linhaDe(s, i), trecho: x, de: i, ate: i, limpa: false });
    const c = !/\.[jt]sx$/.test(f) && conversaNaTela(s); if (c) r.push({ tipo: "sobra-ia", linha: linhaDe(s, c[0]), trecho: c[1], de: c[0], ate: c[0], limpa: false, naTela: true });
  }
  return r;
}

const TEXTO = /\.(?:mdx?|txt|html?|json|ya?ml|toml|sh|ps1|cmd|bat|sql|[mc]?[jt]sx?|vue|svelte|astro|php|py|rb|go|css)$|(?:^|\/)\.env[\w.-]*\.(?:example|sample|template)$/i;
const CASA = /(?:\b[A-Za-z]:[\\/]{1,2}[Uu]sers[\\/]{1,2}|(?<![\w.:/-])(?:\/c)?\/Users\/|(?<![\w.:/-])\/home\/(?=[\w.-]+\/(?:Desktop|Documents|Downloads|projects?|projetos?|repos?|git|code|dev|src|work|workspace|www|\.\w)[\w-]*(?:\/|\b)))([\p{L}\d][\p{L}\d._-]{0,40})/gu;
const NOME_COMUM = /^(?:users?|usu[aá]rios?|you|your[\w-]*|seu[\w-]*|sua[\w-]*|username|user_?name|nome|name|eu|me|voc[eê]|fulano|john|jane|joe|foo|bar|alice|bob|dev|runner\w*|node|app|web|www\S*|ubuntu|debian|admin\w*|root|git|vscode|codespace|coder|deno|bun|expo|gitpod|circleci|vercel|sandbox|public|default|shared|test\w*|exemplo|example|x{2,}|\.+)$/i;
/** Pasta do computador de quem fez, com o nome da pessoa: [linha, trecho]. */
export function caminhos(s) {
  const r = [];
  for (const m of s.matchAll(CASA)) if (!NOME_COMUM.test(m[1].replace(/[._-]+$/, ""))) r.push([linhaDe(s, m.index), semAspas(m[0])]);
  return r;
}
const SESSAO = /\b(?:claude\.ai\/(?:code\/session_|chat\/)|chatgpt\.com\/c\/|chat\.openai\.com\/c\/|gemini\.google\.com\/app\/)[\w-]{8,}/i;
/** Endereço da conversa com a IA, no arquivo ou no texto de um commit. */
export const sessaoDaIa = (s) => { const m = SESSAO.exec(s); return m ? [linhaDe(s, m.index), `${m[0].slice(0, m[0].length - 8)}…`] : null; };
/** Diário, plano e conversa que o assistente guarda na pasta. CLAUDE.md, AGENTS.md e skill são instrução do projeto e ficam de fora. */
export const DIARIO = /(^|\/)(?:\.claude\/(?:memory|plans|projects|todos|sessions)\/|\.specstory\/|\.cursor\/(?:chats?|plans)\/|\.aider\.(?:chat|input)\.history|CLAUDE\.local\.md$|.claude\/settings\.local\.json$|(?:session|sess[aã]o|conversa|chat)[-_](?:log|history|hist[oó]rico)[^/]*\.(?:md|txt|jsonl?)$)/i;
const PEDIDO = /\b(?:o|a|meu|minha) (?:dono|dona|chefe) (?:pediu|mandou|quer(?! saber| dizer)|decidiu|reclamou|exigiu|aprovou|n[aã]o gostou)\b|\b(?:a )?pedido d[oa] (?:dono|dona|chefe)\b(?! d[aeo]s?\b)|(?:\bpor |\(|\d, )(?:decis[aã]o|ordem|escolha) d[oa] (?:dono|dona|chefe)\b(?! d[aeo]s?\b)|\b(?:decis[aã]o|ordem|escolha) d[oa] (?:dono|dona|chefe)\s*[,:]?\s*\(?\d{1,2}\/\d|\((?:[oa] )?(?:dono|dona|cliente|chefe|owner|client|boss),? (?:em )?\d{1,2}\/\d{1,2}|\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?[,:)]? (?:[oa] )?(?:dono|dona|cliente|chefe|owner|client|boss)\s*:|\ba pedido d[oa] cliente\b|\bo cliente (?:nos |me )(?:pediu|mandou)\b|\b(?:my|the) boss (?:asked|wants|told|decided|complained)\b|\b(?:client|customer|owner) (?:asked|told) (?:me|us)\b|\bat the (?:client|owner|boss)'s request\b/i;
/** Todo comentário que conta quem pediu, em vez do que o código faz: [linha, trecho]. */
/** Conversa contada no comentário: só vale com fala, data ou verbo de quem conversa, porque "dono" também é o dono do álbum, da carteira, do pedido. */
const CONTADA = /\b(?:o|a|meu|minha) (?:dono|dona|chefe) (?:perguntou|levantou que|sugeriu|comentou que|achou (?:que|feio|ruim|estranho|confuso)|foi direto\s*:|estava vendo)|\b(?:defini[cç][aã]o|regra|ideia|decis[aã]o|escolha|pedido) d[oa] (?:dono|dona|chefe)\s*[,:]?\s*(?:em |de )?\(?(?:20\d\d-\d|\d{1,2}\/\d)|\b(?:decidid|definid|escolhid|aprovad|reprovad|pedid|combinad)[oa]s? (?:pel[oa]|com [oa]) (?:dono|dona|chefe|cliente) (?:em |no dia )?\(?(?:20\d\d-\d|\d{1,2}\/\d)|(?:^|[\s(])\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\s*:[^\n]{3,90}\bpel[oa] (?:dono|dona|chefe)\b(?! d[aeo]s?\b)|["”»]\s*,?\s*(?:dono|dona|chefe|cliente|owner|client|boss)\)|\ba ideia (?:[\wéã]+ ){0,7}d[oa] (?:dono|dona|chefe)\b(?! d[aeo]s?\b)/i;
export const pedidosInternos = (s, f) => comentarios(s, f).filter((c) => !RESPEITA.test(c.texto)).flatMap((c) => c.texto.split("\n").flatMap((x, k) => (PEDIDO.test(x) || CONTADA.test(x) ? [[c.linha + k, semAspas(x.replace(LINHA_UTIL, ""))]] : [])));
export const pedidoInterno = (s, f) => pedidosInternos(s, f)[0] ?? null;

const CPF = /(?<![\d.])\d{3}\.\d{3}\.\d{3}-\d{2}(?!\d)/g, CPF_DE_EXEMPLO = /^(?:123\.456\.789-09|111\.444\.777-35|529\.982\.247-25|987\.654\.321-00|012\.345\.678-90)$/;
const CORREIO = /(?<![\w.+-])([\w.+-]{2,40})@((?:gmail|googlemail|hotmail|outlook|live|yahoo|icloud|proton|protonmail|bol|uol|terra)\.(?:com(?:\.br)?|me))\b/gi;
const CORREIO_COMUM = /^(?:(?:[a-z][.]?){1,4}(?![a-z])|voce|you|your?|seu|sua|nome|name|e?-?mail|user\w*|usuario|fulan[oa]|cicran[oa]|beltran[oa]|ana|maria|joao|jose|john|jane|joe|foo|bar|alice|bob|test\w*|teste\w*|exemplo\w*|example\w*|cliente|customer|someone|alguem|contato|contact|a+|x+)(?:[._+-]?(?:nome|name|silva|souza|santos|doe|smith|email|\d+))*$/i;
const SERVIDOR = /\b(?:ssh|scp|rsync|sftp)\b[^\n]{0,160}?\b[\w-]+@((?:\d{1,3}\.){3}\d{1,3})\b|\b(?:VPS|SSH|SERVER|SERVIDOR|DEPLOY|PROD)_?(?:HOST|IP|ADDR\w*)["']?\s*[:=]\s*["']?(?:[\w-]+@)?((?:\d{1,3}\.){3}\d{1,3})\b|\b(?:(?:VPS|servidor|server)\b[^\n\d]{0,20}|IP )((?:\d{1,3}\.){3}\d{1,3})\b/gi;
const DE_DENTRO = /^(?:0|10|127|169\.254|192\.168|172\.(?:1[6-9]|2\d|3[01])|192\.0\.2|198\.51\.100|203\.0\.113|1\.2\.3|255)\./;
const EXPLICADO = /\b(?:ex(?:emplo)?s?|example|placeholder|formato|format|fake|fict[ií]ci[oa]|mock)\b/i;
/** Página que a lei manda identificar o responsável, e arquivo cujo lugar é o contato. */
const LUGAR_DO_CONTATO = /(?:termos|terms|privacidade|privacy|legal|contrato|imprint|contato|contact)[^/]*$|(?:^|\/)(?:package|composer)\.json$|(?:^|\/)(?:pyproject\.toml|SECURITY\.md|CODE_OF_CONDUCT\.md|CONTRIBUTING\.md|AUTHORS\S*)$/i;
/** CPF, e-mail pessoal e endereço de servidor no código: [linha, trecho com o dado coberto]. */
export function dadosPessoais(s, f) {
  if (LUGAR_DO_CONTATO.test(f)) return [];
  const r = [], linha = (i) => s.slice(s.lastIndexOf("\n", i - 1) + 1, (s.indexOf("\n", i) + 1 || s.length + 1) - 1);
  const poe = (i, x) => { if (!EXPLICADO.test(linha(i))) r.push([linhaDe(s, i), x]); };
  for (const m of s.matchAll(CPF)) if (cpfValido(m[0]) && !CPF_DE_EXEMPLO.test(m[0])) poe(m.index, `CPF ***.***.***-${m[0].slice(-2)}`);
  if (!TELA.test(f)) for (const m of s.matchAll(CORREIO)) if (!CORREIO_COMUM.test(m[1])) poe(m.index, `${m[1].slice(0, 2)}***@${m[2]}`);
  for (const m of s.matchAll(SERVIDOR)) { const ip = m[1] ?? m[2] ?? m[3]; if (!DE_DENTRO.test(ip) && ip.split(".").every((x) => x <= 255)) poe(m.index, `servidor ${ip.split(".")[0]}.***.***.***`); }
  return r.sort((a, b) => a[0] - b[0]);
}
const DOCUMENTO = /(?:^|\/)docs?\/[^\n]*\.(?:mdx?|txt|html?)$/i;
function rastros(proj) {
  const r = proj.arquivos.filter((f) => DIARIO.test(f)).map((arquivo) => ({ tipo: "sobra-diario", arquivo, linha: 0, trecho: t("diário da IA", "AI journal") }));
  for (const f of proj.arquivos.filter((x) => TEXTO.test(x) && !DE_FORA.test(x)).slice(0, 5000)) {
    const s = proj.le(f); if (!s || s.length > 1_000_000) continue;
    for (const p of pedidosInternos(s, f)) r.push({ tipo: "sobra-diario", arquivo: f, linha: p[0], trecho: p[1] });
    if (DE_TESTE.test(f) && !DOCUMENTO.test(f)) continue;
    const i = sessaoDaIa(s);
    for (const c of caminhos(s)) r.push({ tipo: "sobra-caminho", arquivo: f, linha: c[0], trecho: c[1] });
    for (const d of dadosPessoais(s, f)) r.push({ tipo: "sobra-pessoal", arquivo: f, linha: d[0], trecho: d[1] });
    if (i) r.push({ tipo: "sobra-sessao", arquivo: f, linha: i[0], trecho: i[1] });
  }
  if (proj.temGit) {
    const l = (git(proj.raiz, "log", "--all", "--format=%h%x09%B%x00").stdout ?? "").split("\0").filter((x) => SESSAO.test(x));
    if (l.length) r.push({ tipo: "sobra-sessao", arquivo: t("histórico do Git", "Git history"), linha: 0, trecho: t(`${l.length} commit(s), o mais novo é ${l[0].trim().split("\t")[0]}`, `${l.length} commit(s), latest is ${l[0].trim().split("\t")[0]}`) });
  }
  return r;
}

/** Tira o que é seguro tirar, de baixo para cima, com a linha inteira. Devolve o texto novo e quantas saíram. */
export function limpaSobras(s, f) {
  const tira = sobras(s, f).filter((x) => x.limpa).sort((a, b) => b.de - a.de); let r = s;
  for (const x of tira) { const de = r.lastIndexOf("\n", x.de - 1) + 1, fim = r.indexOf("\n", x.ate); r = r.slice(0, de) + (fim < 0 ? "" : r.slice(fim + 1)); }
  return { texto: r, linhas: tira.map((x) => ({ onde: `${f}:${x.linha}`, trecho: x.trecho })).reverse() };
}

const ITENS = {
  "sobra-ia": [["Nenhum recado da IA esquecido", "No forgotten note from the AI"], ["Apague a linha. Se ela explica algo que importa, reescreva com o porquê.", "Delete the line. If it explains something that matters, rewrite it with the reason."]],
  "sobra-exemplo": [["Nenhum dado de exemplo no lugar do verdadeiro", "No sample data in place of the real thing"], ["Troque pelo dado de verdade ou tire o bloco. Não invente telefone, preço nem depoimento.", "Put the real data in or remove the block. Do not make up phones, prices or testimonials."]],
  "sobra-tarefa": [["Toda tarefa no código tem dono e data", "Every task left in code has an owner and a date"], ["Resolva, ou escreva quem faz e até quando: `TODO(ana, 2027-01-30): ...`. O número de uma tarefa também serve.", "Do it, or write who and by when: `TODO(ana, 2027-01-30): ...`. An issue number works too."]],
  "sobra-console": [["Nenhum console.log vai para o navegador do visitante", "No console.log reaches visitors' browsers"], ["Tire a linha. Se precisa dela para achar defeito, deixe atrás de uma chave de teste.", "Remove the line. If you need it to find bugs, put it behind a debug flag."]],
  "sobra-morto": [["Nenhum código guardado em comentário", "No code parked in comments"], ["Apague: o Git guarda a versão antiga.", "Delete it: Git keeps the old version."]],
  "sobra-obvio": [["Comentário diz o porquê, não repete a linha", "Comments say why, they do not repeat the line"], ["Apague o comentário que só repete o código de baixo.", "Delete comments that only repeat the code below."]],
  "sobra-caminho": [["Nenhuma pasta do seu computador nos arquivos", "No folder from your computer in the files"], ["Troque pelo caminho a partir da pasta do projeto. Anotação que só serve para você vai para o .gitignore.", "Use a path relative to the project. Notes that only serve you belong in .gitignore."]],
  "sobra-pessoal": [["Nenhum CPF, e-mail pessoal nem endereço de servidor no código", "No personal ID, private email or server address in the code"], ["Leve para o .env o que o programa usa e apague o resto. Se é contato público, use o e-mail do negócio.", "Move what the program needs to .env and delete the rest. For public contact, use the business email."]],
  "sobra-diario": [["Nenhum diário da IA nem pedido interno no projeto", "No AI journal or internal request in the project"], ["Ponha a pasta no .gitignore e tire do Git com `git rm -r --cached pasta`: ela continua no seu computador. No comentário, diga o que o código faz, não quem pediu.", "Add the folder to .gitignore and untrack it with `git rm -r --cached folder`: it stays on your computer. In comments, say what the code does, not who asked."]],
  "sobra-sessao": [["Nenhum endereço de conversa com a IA", "No link to an AI conversation"], ["Tire a linha, confira se a conversa está como privada e desligue a assinatura automática nas configurações da sua IA. O que já está no histórico do Git só sai reescrevendo o histórico.", "Remove the line, check that the conversation is private and turn off automatic attribution in your AI's settings. What is already in the Git history only goes away by rewriting it."]],
};
export const SOBRAS = Object.keys(ITENS);
const SO_NA_PASTA = new Set(["sobra-caminho", "sobra-pessoal", "sobra-diario", "sobra-sessao"]);
/** Uma nota por tipo, com arquivo, linha e trecho. */
export function notaSobras(achados, rel, aceito = {}, tipos = SOBRAS) {
  for (const id of tipos) {
    if (aceito[id]) continue;
    const l = achados.filter((x) => x.tipo === id && !aceito[`${id}:${x.arquivo}`]), [item, conserto] = ITENS[id];
    const poe = (x) => `${x.arquivo ? `${x.arquivo}${x.linha ? `:${x.linha}` : ""} ` : ""}"${x.trecho}"`;
    rel.nota(GRUPO(), id, t(...item), l.length ? "avisa" : "ok", l.slice(0, 3).map(poe).join(", ") + (l.length > 3 ? t(` e mais ${l.length - 3}`, ` and ${l.length - 3} more`) : ""), t(...conserto))
      .em(l.map((x) => ({ onde: x.linha ? `${x.arquivo}:${x.linha}` : x.arquivo, texto: poe(x), chave: `${x.arquivo} ${x.trecho}` })));
  }
}
const LE = (f) => (JS.test(f) || MOLDE.test(f) || CSS.test(f) || CERQUILHA.test(f)) && !DE_TESTE.test(f) && !DE_FORA.test(f);
export const arquivosDeSobra = (proj) => proj.arquivos.filter(LE).slice(0, 5000);
/** Na pasta. */
export function sobrasDaPasta(proj, cfg, rel) {
  const aceito = cfg.aceitos ?? {};
  notaSobras(rastros(proj), rel, aceito, [...SO_NA_PASTA]);
  const arqs = arquivosDeSobra(proj); if (!arqs.length) return;
  const temTela = arqs.some((f) => TELA.test(f)), temNavegador = arqs.some((f) => NO_NAVEGADOR(proj.le(f), f));
  notaSobras(arqs.flatMap((f) => sobras(proj.le(f), f).map((x) => ({ ...x, arquivo: f }))), rel, aceito, SOBRAS.filter((id) => !SO_NA_PASTA.has(id) && (id !== "sobra-exemplo" || temTela) && (id !== "sobra-console" || temNavegador)));
}
/** No ar: o que o visitante recebe. `paginas` = [caminho, html]. */
export function sobrasNoAr(paginas, cfg, rel) {
  const l = paginas.flatMap(([p, s]) => sobras(s, "pagina.html").map((x) => ({ ...x, arquivo: p, linha: 0 })));
  notaSobras(l, rel, cfg.aceitos ?? {}, SOBRAS.filter((id) => !SO_NA_PASTA.has(id)));
}
