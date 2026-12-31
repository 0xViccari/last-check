import { analisaHtml, casca, fechadaNoRobots, foraDaBusca, metas, paginasDoSite } from "./achavel.mjs";
import { DE_TESTE, t } from "./base.mjs";
import { DE_DENTRO, declara, fotoServe, medida } from "./declara.mjs";
import { mesmoDono } from "./donos.mjs";
import { sobrasNoAr } from "./sobras.mjs";

const ACHAVEL = () => t("Achável (busca e IA)", "Discoverable (search & AI)"), TEXTO = () => t("Aparência (visual e celular)", "Appearance (visual & mobile)");
const ACESSO = () => t("Acessibilidade", "Accessibility"), RAPIDO = () => t("Velocidade", "Speed");
/** Tela interna fora da busca é o certo, não defeito. */
const INTERNA = /(login|entrar|admin|painel|dashboard|conta|account|checkout|obrigado|thank)/i;
const PESADA = 512_000;

/** Tira o que não é página à vista: comentário, código, estilo e molde. Sem expressão que volte atrás. */
export function semOculto(s, nomes = ["script", "style", "template", "noscript"]) {
  const tira = (x, abre, fecha) => {
    const baixo = x.toLowerCase(); let saida = "", i = 0;
    for (let a; (a = baixo.indexOf(abre, i)) >= 0;) { const f = baixo.indexOf(fecha, a + abre.length); if (f < 0) break; saida += x.slice(i, a); i = f + fecha.length; }
    return saida + x.slice(i);
  };
  let r = tira(s, "<!--", "-->");
  for (const n of nomes) r = tira(r, `<${n}`, `</${n}>`);
  return r;
}
/** Recado de quem estava montando a página, entre colchetes: "[colocar aqui a foto nova]". */
const RECADO = /\[(?:\s*(?:aqui\s+)?(?:colocar|coloque|colocamos|inserir|insira|p[oô]r|botar|preencher|preencha|trocar|troque|substituir|escrever|adicionar|acrescentar|completar|confirmar|conferir|revisar|falta(?:ndo)?|pendente|aguardando|a definir|definir|texto (?:de|da|do|aqui|provis)|foto (?:de|da|do|aqui)|insert|add|replace|fill in|your|todo|tbd|placeholder)\b)[^\[\]{}<>]{2,200}\]/i;
const PROVISORIO = /\btexto (?:provis[oó]rio|a definir)\b|\b(?:TODO|FIXME|TBD)\s*:|(?<!\w)R\$\s?(?:X{2,}|_{2,}|0{2,},00)(?!\w)|\(X{2}\)\s?X{4,5}-?X{4}/;
/** O mesmo recado entre parênteses: "(trocar este texto pelo que a Ana vai mandar)". */
const ENTRE = /\((?:colocar|coloque|inserir|insira|preencher|trocar|troque|substituir|escrever|completar|confirmar|conferir|revisar|falta|pendente|aguardando)\b[^()]{0,60}\b(?:aqui|este texto|este par[aá]grafo|esta foto|esta parte|depois|vai mandar|vai passar|ver com|confirmar com|falta definir)\b[^()]{0,160}\)/i;
const texto = (s) => s.replace(/<[^<>]*>/g, " ").replace(/\s+/g, " ").trim();
const etiquetas = (s, nome) => s.match(new RegExp(`<${nome}\\b[^<>]{0,3000}>`, "gi")) ?? [];
const attr = (tag, nome) => { const m = new RegExp(`\\s${nome}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i").exec(tag); return m ? (m[1] ?? m[2] ?? m[3] ?? "").trim() : null; };
const semBarra = (p) => p.replace(/\/$/, "") || "/";
const semWww = (h) => h.replace(/^www\./, "");

/** Os defeitos de uma página, por nome. `host` só existe quando ela está no ar. */
export function defeitos(html, { host = "" } = {}) {
  const d = {}, limpa = semOculto(html), corpo = semOculto(limpa, ["pre", "code", "textarea"]), visivel = texto(corpo);
  const m = metas(html);

  if (foraDaBusca(html)) d.noindex = "noindex";
  const canon = etiquetas(html, "link").filter((x) => /\brel=["']?[^"'>]*\bcanonical\b/i.test(x)).map((x) => attr(x, "href") ?? "");
  if (canon.length > 1) d.canonical = t("mais de um", "more than one");
  else if (canon.length) {
    const c = canon[0];
    if (!/^https?:\/\//i.test(c)) { if (!/[{<$]/.test(c)) d.canonical = c || t("vazio", "empty"); }
    else if (/^https?:\/\/(?:localhost|127\.0\.0\.1|(?:www\.)?example\.com)/i.test(c)) d.canonical = c;
    else if (host) try { if (semWww(new URL(c).hostname) !== semWww(host)) d.canonical = c; } catch { d.canonical = c; }
  }
  const titulo = /<title(?:\s[^<>]{0,500})?>([^<]{0,300})/i.exec(html)?.[1].trim() ?? "";
  if (/^(?:vite(?:\s*\+\s*\w+)*|create next app|react app|document|untitled(?: document)?|nuxt(?: app)?|astro(?: basics)?|my app|meu site|título)$/i.test(titulo)) d.modelo = titulo;
  for (const x of [...html.matchAll(/<script\b[^<>]{0,300}application\/ld\+json[^<>]{0,300}>/gi)].slice(0, 30)) {
    const a = x.index + x[0].length, f = html.indexOf("</script", a), bloco = html.slice(a, f < 0 ? a : f);
    if (f < 0 || /\{\{|\{%|<\?|\$\{/.test(bloco)) continue;
    try { const j = JSON.parse(bloco); if (![j].flat().every((y) => y?.["@type"] || y?.["@graph"])) d.jsonld = t("sem @type", "no @type"); } catch { d.jsonld = t("não abre: JSON com erro", "broken JSON"); }
  }

  const enchimento = /\blorem ipsum\b/i.exec(visivel)?.[0] ?? /\[(?:seu nome|sua empresa|nome da empresa|inserir [^\]]{2,30}|your (?:name|company)|company name)\]/i.exec(visivel)?.[0] ?? RECADO.exec(visivel)?.[0] ?? ENTRE.exec(visivel)?.[0] ?? PROVISORIO.exec(visivel)?.[0];
  if (enchimento) d.rascunho = enchimento;
  const doPc = etiquetas(corpo, "(?:a|form|img|script|iframe)").map((x) => attr(x, "href") ?? attr(x, "src") ?? attr(x, "action") ?? "").find((x) => /^https?:\/\/(?:localhost|127\.0\.0\.1)\b/i.test(x));
  if (doPc) d.rascunho = doPc.slice(0, 100);
  const mortos = etiquetas(corpo, "a").filter((a) => !AO_TOPO(a) && /^(?:#!?|javascript:\s*(?:void\(0\)|;)?;?)?$/i.test(attr(a, "href") ?? "x") && !/\s(?:role=["']button|on\w+=|data-|aria-(?:expanded|haspopup|controls)|id=|x-|@|:|v-)/i.test(a)).length;
  if (mortos) d.link = String(mortos);
  const redes = redesVazias(corpo);
  if (redes) d.social = redes;

  const vp = m.find((x) => /\bname=["']viewport["']/i.test(x)) ?? "";
  if (/user-scalable\s*=\s*(?:no|0)\b/i.test(vp) || Number(/maximum-scale\s*=\s*([\d.]+)/i.exec(vp)?.[1] ?? 9) < 2) d.zoom = /(?:user-scalable|maximum-scale)\s*=\s*[\w.]+/i.exec(vp)?.[0] ?? "";
  const semAlt = etiquetas(corpo, "img").filter((i) => !/\s:?alt(?:\s*=|[\s/>])/i.test(i) && !/\srole=["'](?:presentation|none)|\saria-hidden=["']true|\saria-label/i.test(i) && !/\{\.\.\./.test(i)).length;
  if (semAlt) d.alt = String(semAlt);
  const nomeados = new Set([...corpo.matchAll(/<label\b[^<>]{0,1000}?\sfor=["']([^"']+)/gi)].map((x) => x[1]));
  const soltos = semOculto(corpo, ["label"]), campos = ["input", "select", "textarea"].flatMap((n) => etiquetas(n === "textarea" ? semOculto(limpa, ["label"]) : soltos, n));
  const mudos = campos.filter((c) => !/\stype=["']?(?:hidden|submit|reset|button|image)\b/i.test(c) && !/\s(?:disabled|hidden)\b|\saria-hidden=["']true|\saria-label|\stitle=["']\s*\S/i.test(c) && !nomeados.has(attr(c, "id")) && !/\btabindex=["']-1/i.test(c)).length;
  if (mudos) d.campo = String(mudos);
  let botoes = 0;
  for (const b of [...corpo.matchAll(/<button\b([^<>]{0,2000})>/gi)].slice(0, 2000)) {
    if (/\saria-label|\stitle=["']\s*\S|\saria-hidden=["']true|\shidden\b/i.test(b[1])) continue;
    const resto = corpo.slice(b.index + b[0].length, b.index + b[0].length + 4000), f = resto.search(/<\/button/i), dentro = resto.slice(0, Math.max(0, f));
    if (/<(?:svg|i|img)\b/i.test(dentro) && !texto(dentro) && !/<title>|\salt=["']\s*\S|aria-label/i.test(dentro)) botoes++;
  }
  if (botoes) d.botao = String(botoes);

  if (casca(html) && texto(corpo.slice(Math.max(0, corpo.search(/<body/i)))).length < 40) d.vazia = "1";
  return d;
}

/** Onde a etiqueta que começa em `i` fecha: em JSX o ">" aparece no meio (`onClick={() => x}`), então conta as chaves. */
function fimDaEtiqueta(s, i) {
  let nivel = 0, aspas = "";
  for (const fim = Math.min(s.length, i + 4000); i < fim; i++) {
    const c = s[i];
    if (aspas) { if (c === aspas) aspas = ""; } else if (c === '"' || (nivel && (c === "'" || c === "`"))) aspas = c;
    else if (c === "{") nivel++; else if (c === "}") nivel--; else if (c === ">" && !nivel) break;
  }
  return i;
}
const etiquetasJsx = (s, nome) => [...s.matchAll(new RegExp(`<${nome}(?=[\\s/>])`, "g"))].slice(0, 500).map((m) => s.slice(m.index, fimDaEtiqueta(s, m.index) + 1));

const SO_O_SITE = /^https?:\/\/(?:www\.|m\.|web\.|pt-br\.|br\.)?(instagram\.com|facebook\.com|twitter\.com|x\.com|linkedin\.com|youtube\.com|tiktok\.com|threads\.(?:com|net)|pinterest\.com|github\.com|discord\.(?:gg|com)|t\.me|wa\.me)\/?#?$/i;
/** Número que ninguém tem: o que a IA põe no lugar do seu. */
const ZAP_FALSO = /^https?:\/\/(?:wa\.me\/|(?:api|web)\.whatsapp\.com\/send\/?\?phone=)\+?(?:55)?\d{0,2}(?:9{8,9}|0{8,}|9?12345678\d?)(?:[?&#]|$)/i;
const NOME_DE_REDE = /^(?:instagram|facebook|twitter|x|linkedin|youtube|tiktok|threads|pinterest|github|discord|telegram|whatsapp)$/i;
/**
 * Botão de rede social que leva à página inicial da rede, ou ao WhatsApp de ninguém. Só o que é botão: ícone sem texto ou o nome da rede
 * sozinho. "Abra o Instagram e toque em..." no meio de uma frase é texto, não botão. Devolve os nomes, ou nada.
 */
export function redesVazias(s) {
  const achou = new Set();
  for (const m of [...s.matchAll(/<(a|Link|motion\.a)(?=\s)/g)].slice(0, 2000)) {
    const fim = fimDaEtiqueta(s, m.index), abre = s.slice(m.index, fim + 1), alvo = (/\shref=(?:["']|\{\s*["'`])([^"'`{}<>\s]{8,300})["'`]/.exec(abre)?.[1] ?? "").replace(/&amp;/g, "&");
    if (ZAP_FALSO.test(alvo)) { achou.add("WhatsApp"); continue; }
    const rede = SO_O_SITE.exec(alvo)?.[1].toLowerCase(); if (!rede) continue;
    const ate = s.slice(fim, fim + 4000).indexOf(`</${m[1]}`), fecha = fim + ate; if (ate < 0) continue;
    const dentro = texto(s.slice(fim + 1, fecha).replace(/\{[^{}]*\}/g, " ")), antes = s.slice(Math.max(0, m.index - 80), m.index).trimEnd().at(-1) ?? ">", depois = s.slice(fecha, fecha + 100).replace(/^[^>]*>/, "").trimStart()[0] ?? "<";
    if (!dentro || (NOME_DE_REDE.test(dentro) && /[>})]/.test(antes) && /[<{}]/.test(depois))) achou.add(rede.replace(/\.(?:com|net|gg)$/, "").replace("t.me", "Telegram").replace("wa.me", "WhatsApp"));
  }
  return [...achou].slice(0, 6).join(", ");
}
const COMPONENTE = /\.(?:jsx|tsx|vue|svelte|astro)$/;
/** `href="#"` no logo ou no "voltar ao topo" leva ao topo da página: é o que a pessoa espera dele. */
const AO_TOPO = (x) => /\shref=["']#["']/.test(x) && /\s(?:class(?:Name)?|id|aria-label|title)=["'][^"']*(?<![\w])(?:brand|logo(?:tipo)?|marca|topo|top)(?![a-z])/i.test(x);
/** O que dá para afirmar olhando um componente: imagem sem descrição, link vazio e texto de enchimento. */
export function defeitosTela(s) {
  const d = {}, limpa = semBlocos(s);
  const semAlt = etiquetasJsx(limpa, "img").filter((x) => !/\s:?alt\b|\{\s*\.\.\.|v-bind=|\srole=["'](?:presentation|none)|\saria-hidden\b|\saria-label/.test(x)).length;
  if (semAlt) d.alt = String(semAlt);
  const mortos = etiquetasJsx(limpa, "a").filter((x) => !AO_TOPO(x) && /\shref=["']#?["']/.test(x) && !/\son\w+=|@click|\{\s*\.\.\.|\srole=/.test(x)).length;
  if (mortos) d.link = String(mortos);
  const redes = redesVazias(semOculto(limpa, []));
  if (redes) d.social = redes;
  const enche = />[^<>{}]*?(\blorem ipsum\b|\[(?:seu nome|sua empresa|nome da empresa|your (?:name|company)|company name)\])/i.exec(limpa)?.[1];
  const recado = enche ?? [...limpa.matchAll(/>[^<>{}]*?(\[[^<>{}[\]]{4,200}\])/g)].map((m) => RECADO.exec(m[1])?.[0]).find(Boolean) ?? [...limpa.matchAll(/>([^<>{}]{0,40}\([^<>{}()]{10,260}\))/g)].map((m) => ENTRE.exec(m[1])?.[0]).find(Boolean);
  if (recado) d.rascunho = recado.slice(0, 100);
  let botoes = 0;
  for (const m of [...limpa.matchAll(/<button(?=[\s>])/g)].slice(0, 500)) {
    const fim = fimDaEtiqueta(limpa, m.index), abre = limpa.slice(m.index, fim + 1); if (/\/>$/.test(abre) || /\saria-label|\stitle=|\{\s*\.\.\.|\saria-hidden|:aria-label|v-bind/.test(abre)) continue;
    const fecha = limpa.indexOf("</button", fim); if (fecha < 0 || fecha - fim > 6000) continue;
    const dentro = limpa.slice(fim + 1, fecha).trim(); if (/<title|sr-only|aria-label|\salt=["'{]\s*[^"'\s]|visually/i.test(dentro)) continue;
    if (/^<svg\b[^]*<\/svg>$/.test(dentro) ? !/<\/svg>\s*[^<\s]/.test(dentro) && dentro.split("<svg").length === 2 : /^<(?:[A-Z]\w*(?:Icon|Icone)|Icon|Icone|X|Trash2?|Menu|Search|Plus|Minus|Pencil|Edit|Close|Chevron\w+|Arrow\w+|Fa[A-Z]\w+|Md[A-Z]\w+)(?:\s[^<>{}]*(?:\{[^{}<>]*\}[^<>{}]*)*)?\/>$/.test(dentro)) botoes++;
  }
  if (botoes) d.botao = String(botoes);
  return d;
}
const semBlocos = (s) => { let r = "", i = 0; for (let a; (a = s.indexOf("/*", i)) >= 0;) { const f = s.indexOf("*/", a + 2); if (f < 0) break; r += s.slice(i, a); i = f + 2; } return r + s.slice(i); };

/** A página pede para ficar fora da busca? */
export const escondida = (casa) => /\b(?:noindex|none)\b/i.test(casa.h.get("x-robots-tag") ?? "") || foraDaBusca(casa.t);

/** id, grupo, item, conserto, e como contar o detalhe */
const NOTAS = [
  ["noindex", ACHAVEL, ["As páginas públicas aparecem na busca", "Public pages can show up in search"], ["Tire o `noindex`: ele pede ao Google para esconder a página. Se é de propósito (painel, área interna), anote em `aceitos`.", "Remove `noindex`: it asks Google to hide the page. If intended (panel, internal area), record it in `aceitos`."]],
  ["vazia", ACHAVEL, ["A página já chega com texto", "The page arrives with text in it"], ["Sem JavaScript a página vem em branco, e WhatsApp e boa parte das IAs não rodam JavaScript. Gere o HTML no servidor ou na publicação.", "Without JavaScript the page is blank, and WhatsApp and most AI crawlers do not run it. Render the HTML on the server or at build time."]],
  ["canonical", ACHAVEL, ["O endereço oficial da página está certo (canonical)", "The page's official address is right (canonical)"], ["Deixe um só `<link rel=\"canonical\">`, com o endereço completo do seu domínio.", "Keep one `<link rel=\"canonical\">` with the full address on your own domain."]],
  ["modelo", ACHAVEL, ["O título é seu, não o do modelo", "The title is yours, not the template's"], ["Troque o `<title>` que veio com o modelo pelo nome do que você faz.", "Replace the template's `<title>` with what you actually do."]],
  ["jsonld", ACHAVEL, ["Os dados estruturados abrem", "Structured data parses"], ["Conserte o JSON: com erro, o Google ignora o bloco inteiro.", "Fix the JSON: with an error, Google ignores the whole block."], "jsonld-valido"],
  ["rascunho", TEXTO, ["Nenhum texto de rascunho no ar", "No draft text left"], ["Troque o texto de enchimento e o endereço de teste pelos de verdade.", "Replace filler text and test addresses with the real ones."]],
  ["link", TEXTO, ["Todo link leva a algum lugar", "Every link goes somewhere"], ["Aponte o link para uma página, ou use `<button>` se ele faz algo na tela.", "Point the link to a page, or use `<button>` if it acts on the screen."], "link-vazio"],
  ["social", TEXTO, ["O botão de rede social leva ao seu perfil", "Social buttons lead to your profile"], ["Ponha o endereço do seu perfil, ou o seu número com 55 e DDD, ou tire o botão.", "Use your profile's address, or your own number, or remove the button."], "link-social"],
  ["zoom", ACESSO, ["Dá para aumentar a página com os dedos", "People can zoom in"], ["Tire `user-scalable=no` e `maximum-scale` do viewport.", "Remove `user-scalable=no` and `maximum-scale` from the viewport."]],
  ["alt", ACESSO, ["Toda imagem diz o que é", "Every image says what it is"], ["Ponha `alt` com uma descrição curta, ou `alt=\"\"` se for enfeite.", "Add a short `alt`, or `alt=\"\"` when decorative."]],
  ["campo", ACESSO, ["Todo campo tem nome", "Every field has a name"], ["Ligue um `<label for>` a cada campo, ou use `aria-label`. O texto cinza dentro dele não conta: some ao digitar.", "Tie a `<label for>` to each field, or use `aria-label`. Placeholder does not count: it disappears while typing."]],
  ["botao", ACESSO, ["Botão só de ícone tem nome", "Icon-only buttons have a name"], ["Ponha `aria-label` no botão que só tem desenho.", "Add `aria-label` to buttons that only have an icon."]],
];

/** Junta as páginas e escreve uma nota por assunto. */
function anota(lista, rel, aceito, noAr = true, certo = () => true) {
  for (const [k, grupo, item, conserto, outro] of NOTAS) {
    if (!noAr && k === "vazia") continue;
    const id = outro ?? k, maus = lista.filter(([, d]) => d[k]);
    if (aceito[id] || (!maus.length && !certo(k))) continue;
    const num = maus.reduce((n, [, d]) => n + (Number(d[k]) || 0), 0), onde = maus.slice(0, 4).map(([f]) => f).filter(Boolean).join(", ");
    const det = !maus.length ? "" : k === "vazia" ? onde : num ? `${num}${onde ? ` ${t("em", "in")} ${onde}` : ""}` : `${maus[0][1][k]}${onde ? ` (${onde})` : ""}`;
    rel.nota(grupo(), id, t(...item), maus.length ? "avisa" : "ok", maus.length > 4 ? `${det}…` : det, t(...conserto)).em(maus.map(([f]) => f).filter(Boolean));
  }
}

const tituloDe = (s) => texto(/<title(?:\s[^<>]{0,500})?>([^<]{0,500})/i.exec(s)?.[1] ?? "").toLowerCase();
const descDe = (s) => (metas(s).filter((m) => /\bname=["']description["']/i.test(m)).map((m) => attr(m, "content"))[0] ?? "").toLowerCase();
const SEM_NOME = /^(?:home|in[ií]cio|p[aá]gina inicial|index|p[aá]gina \d*|page \d*|nova p[aá]gina|new page|site|website|sem t[ií]tulo)$/i;
/** Página de lei quase nunca tem descrição, e ninguém a procura pelo resumo. */
const DE_LEI = /termos|terms|priva|politica|policy|cookies|legal/i;
const RETICENCIAS = /(?:…|\.{3})\s*$/, FIM_DE_FRASE = /[.!?)"'”»…]\s*$/;
/** "Pizza, esfiha e muito mais…" é jeito de falar, não corte. */
const DE_PROPOSITO = /(?:mais|more|etc|muito|além|beyond)\W*$/i;
/**
 * Título ou descrição que o próprio site cortou antes de o Google ler. Dois jeitos: termina em "…", ou duas páginas com o mesmo tamanho
 * exato e sem fim de frase, que é o que sobra de um `.slice(0, 160)`. `lista` = [nome, html]; devolve [nome, o que houve].
 */
export function cortadas(lista) {
  const lidas = lista.map(([f, s]) => [f, tituloDe(s).replace(/\s+[|·–—-]\s+[^|·–—-]*$/, ""), descDe(s)]), tamanhos = new Map(), maus = [];
  const fatiada = (d) => d.length >= 120 && !FIM_DE_FRASE.test(d);
  for (const d of new Set(lidas.map(([, , x]) => x))) if (fatiada(d)) tamanhos.set(d.length, (tamanhos.get(d.length) ?? 0) + 1);
  for (const [f, x, d] of lidas) {
    if (d.length >= 80 && RETICENCIAS.test(d) && !DE_PROPOSITO.test(d)) maus.push([f, t("descrição cortada", "cut description")]);
    else if (fatiada(d) && tamanhos.get(d.length) > 1) maus.push([f, t(`descrição cortada em ${d.length} letras`, `description cut at ${d.length} characters`)]);
    else if (x.length >= 40 && RETICENCIAS.test(x) && !DE_PROPOSITO.test(x)) maus.push([f, t("título cortado", "cut title")]);
  }
  return maus;
}

/** O título de cada página, das que querem aparecer na busca. `lista` = [nome, html]. Página que só se monta no navegador não diz: fica de fora. */
function titulos(lista, rel, aceito, noAr) {
  const vale = lista.filter(([f, s]) => /<html/i.test(s) && !casca(s) && !foraDaBusca(s) && !INTERNA.test(f)), conta = new Map(), descs = new Map(), maus = [];
  const meio = aceito["busca-cortada"] ? [] : cortadas(vale);
  if (vale.length && !aceito["busca-cortada"]) rel.nota(ACHAVEL(), "busca-cortada", t("O texto que o Google mostra não para no meio da frase", "The text Google shows does not stop mid-sentence"), meio.length ? "avisa" : "ok",
    meio.slice(0, 4).map(([f, d]) => `${f} ${d}`.trim()).join(", ") + (meio.length > 4 ? t(` e mais ${meio.length - 4}`, ` and ${meio.length - 4} more`) : ""),
    t("Corte na última frase inteira que couber em 155 letras (60 no título), em vez de fatiar o texto e pôr reticências.", "Cut at the last whole sentence that fits in 155 characters (60 for the title), instead of slicing the text and adding an ellipsis.")).em(meio.map(([f]) => f));
  if (aceito["titulo-paginas"] || vale.length < 2) return;
  for (const [, s] of vale) { const x = tituloDe(s); if (x) conta.set(x, (conta.get(x) ?? 0) + 1); const y = descDe(s); if (y) descs.set(y, (descs.get(y) ?? 0) + 1); }
  for (const [f, s] of vale) {
    const p = analisaHtml(s), x = tituloDe(s), vezes = conta.get(x) ?? 0;
    if (noAr && !p.title) maus.push([f, t("sem título", "no title")]);
    else if (x && vezes > 1) maus.push([f, t("título repetido", "repeated title")]);
    else if (SEM_NOME.test(x)) maus.push([f, t(`título que não diz nada ("${x}")`, `title that says nothing ("${x}")`)]);
    else if (descs.get(descDe(s)) > 1) maus.push([f, t("descrição repetida", "repeated description")]);
    else if (noAr && !p.desc && !DE_LEI.test(f)) maus.push([f, t("sem descrição", "no description")]);
  }
  rel.nota(ACHAVEL(), "titulo-paginas", t(`Cada página tem o próprio título (${vale.length} lidas)`, `Every page has its own title (${vale.length} read)`), maus.length ? "avisa" : "ok",
    maus.slice(0, 4).map(([f, d]) => `${f} ${d}`).join(", ") + (maus.length > 4 ? t(` e mais ${maus.length - 4}`, ` and ${maus.length - 4} more`) : ""),
    t("Escreva em cada página um `<title>` e uma `<meta name=\"description\">` que digam o que há nela, sem repetir os da home.", "Give each page a `<title>` and a `<meta name=\"description\">` that say what is on it, without repeating the home page's.")).em(maus.map(([f]) => f));
}

/** Na pasta: só HTML pronto. Em site gerado, a página nasce na publicação: confira o endereço no ar. */
export function pagina(proj, cfg, rel) {
  const aceito = cfg.aceitos ?? {};
  const arqs = paginasDoSite(proj);
  const telas = proj.arquivos.filter((f) => COMPONENTE.test(f) && !DE_TESTE.test(f)).slice(0, 2000).map((f) => [f, proj.le(f)]).filter(([, s]) => s && s.length < 1_000_000);
  if (!arqs.length && !telas.length) return;
  const fundo = (f) => f.split("/").length, topo = Math.min(...arqs.map(([f]) => (/(^|\/)index\.html?$/i.test(f) ? fundo(f) : 99)));
  anota(arqs.map(([f, s]) => { const d = defeitos(s); if (INTERNA.test(f) || !/(^|\/)index\.html?$/i.test(f) || fundo(f) !== topo) delete d.noindex; delete d.vazia; return [f, d]; }).concat(telas.map(([f, s]) => [f, defeitosTela(s)])), rel, aceito, false,
    (k) => arqs.some(([, s]) => !casca(s)) || (telas.length && ["alt", "link", "social", "rascunho", "botao"].includes(k)) || (arqs.length && !["alt", "link", "social", "rascunho", "campo", "botao"].includes(k)));
  titulos(arqs, rel, aceito, false);
  const robos = proj.arquivos.find((f) => /(^|\/)robots\.txt$/i.test(f) && !DE_TESTE.test(f));
  declara(arqs, rel, aceito, { fechada: robos ? fechadaNoRobots(proj.le(robos), robos) : undefined });
  if (!aceito["imagem-pesada"]) {
    const pesadas = [];
    for (const f of proj.arquivos) if (/\.(png|jpe?g|gif|bmp|webp|avif)$/i.test(f) && !DE_TESTE.test(f)) { const n = proj.tamanho(f); if (n > PESADA) pesadas.push([n, f]); }
    const usadas = [...arqs, ...telas].map(([, s]) => s).join("\n"), maus = pesadas.filter(([, f]) => usadas.includes(f.slice(f.lastIndexOf("/") + 1))).sort((a, b) => b[0] - a[0]);
    imagens(maus.map(([n, f]) => `${f} ${kb(n)}`), rel).em(maus.map(([n, f]) => ({ onde: f, texto: `${f} ${kb(n)}` })));
  }
}
const kb = (n) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.round(n / 1000)} KB`);
const imagens = (maus, rel, quantas = "") => rel.nota(RAPIDO(), "imagem-pesada", `${t("Nenhuma imagem passa de 500 KB", "No image over 500 KB")}${quantas}`, maus.length ? "avisa" : "ok", maus.slice(0, 4).join(", "), t("Reduza para o tamanho em que ela aparece e salve em WebP ou AVIF.", "Resize it to the size it is shown at and save as WebP or AVIF."));

/** A foto do link: é o que aparece quando alguém manda o site no WhatsApp. Só olha a que mora no próprio site; a de fora não se afirma. */
async function foto({ casa, u, pega }, aceito, rel) {
  const x = metas(casa.t).filter((m) => /\b(?:property|name)=["']og:image(?::url|:secure_url)?["']/i.test(m)).map((m) => attr(m, "content")).find(Boolean);
  if (!x || aceito["og-imagem"]) return;
  let i; try { i = new URL(x.replace(/&amp;/g, "&"), casa.em); } catch { return; }
  const diz = (nivel, d = "") => rel.nota(ACHAVEL(), "og-imagem", t("A foto do link abre", "The link's preview image opens"), nivel, d, t("Aponte `og:image` para uma imagem que abre, com o endereço completo do seu site. No Next, preencha `metadataBase`.", "Point `og:image` to an image that opens, with your site's full address. On Next, set `metadataBase`."));
  if (/^(?:localhost|127\.0\.0\.1)$/.test(i.hostname)) return diz("avisa", t("aponta para o seu computador (localhost)", "points to your own computer (localhost)"));
  if (!/^https?:$/.test(i.protocol) || !mesmoDono(i.hostname, u.hostname)) return;
  const r = await pega(i.href), tipo = r.h.get("content-type") ?? "";
  if (r.barrado) return;
  if (r.s === 404 || r.s === 410) diz("avisa", `${i.pathname} ${r.s}`);
  else if (r.s === 200 && /^text\/html/i.test(tipo)) diz("avisa", t(`${i.pathname} abre uma página, não uma imagem`, `${i.pathname} opens a page, not an image`));
  else if (r.s === 200 && /^image\//i.test(tipo)) {
    diz("ok");
    const b = !aceito["og-medida"] && !/svg/i.test(tipo) && (await pega.bytes?.(i.href)), m = b && medida(b), ruim = m && fotoServe(m, b.length);
    if (m) rel.nota(ACHAVEL(), "og-medida", t("A foto do link tem o tamanho que o WhatsApp aceita", "The link image has a size WhatsApp accepts"), ruim ? "avisa" : "ok", ruim || `${m[0]} x ${m[1]}, ${kb(b.length)}`, t("Use 1200 x 630 em JPG ou PNG, abaixo de 600 KB.", "Use 1200 x 630 in JPG or PNG, under 600 KB."));
  }
}

/** Telefone escrito como gente escreve. Número colado em ponto, barra ou traço é outra coisa: CNPJ, protocolo, preço, data. */
const FONE = /(?<![\d.,/-])(?:[+]?55 ?)?(?:[(]0?[1-9]{2}[)] ?|0?[1-9]{2} )(?:9[ .]?\d|[2-9])\d{3}[-. ]\d{4}(?![\d/-])|(?<!\d)(?:400[34]|300[34]|4020|4062)-\d{4}(?!\d)|(?<![\d.])0800[ -]\d{3}[ -]?\d{4}(?!\d)/;
const TOCA = /\btel:|wa\.me|whatsapp|\bcallto:/i;
/** O número está escrito e não há nada para tocar. Página sem telefone não deve nada: nem todo negócio atende assim. */
export function foneSolto(s) {
  const m = FONE.exec(texto(semOculto(s)).replace(/\u00a0/g, " "));
  return m ? { fone: m[0].trim(), solto: !TOCA.test(s) } : null;
}
const LENTO = 1000, segundos = (ms) => (ms / 1000).toFixed(1).replace(".", t(",", "."));

/** No ar: a home e o que ela puxa. `pega` só faz GET. */
export async function paginaNoAr({ base, casa, pega, local, scripts = [] }, cfg, rel) {
  if (local || !/<html/i.test(casa.t)) return;
  const aceito = cfg.aceitos ?? {}, u = new URL(base), previa = /\.(?:vercel|netlify|onrender)\.(?:app|com)$|\.pages\.dev$|\.fly\.dev$|^(?:staging|dev|preview|homolog|hml)\./i.test(u.hostname);
  const d = defeitos(casa.t, { host: u.hostname });
  if (/\b(?:noindex|none)\b/i.test(casa.h.get("x-robots-tag") ?? "")) d.noindex = "X-Robots-Tag";
  if (previa) { delete d.noindex; delete d.canonical; }
  if (/^(?:app|play|painel|admin|conta|minha|dashboard|console|portal|my|login|central)\.[^.]+\../i.test(u.hostname)) delete d.noindex;
  anota([["", d]], rel, aceito);

  const corpo = semOculto(casa.t), dentro = (x) => { try { const y = new URL(x.replace(/&amp;/g, "&"), casa.em); y.hash = ""; return semWww(y.hostname) === semWww(u.hostname) && /^https?:$/.test(y.protocol) ? y.href : ""; } catch { return ""; } };
  const links = [...new Set(etiquetas(corpo, "a").map((a) => attr(a, "href")).filter((x) => x && !/^(?:#|mailto:|tel:|javascript:|data:)/i.test(x)).map(dentro).filter((x) => x && !/\/(?:logout|sair|signout|delete|apagar|remove|api|cdn-cgi)\b/i.test(x)))].slice(0, 15);
  const fotos = [...new Set(etiquetas(corpo, "img").map((x) => attr(x, "src")).filter((x) => x && !x.startsWith("data:")).map(dentro).filter(Boolean))];
  await pega.junto?.([...links, ...fotos.slice(0, 12)]);
  const inicio = semBarra(new URL(casa.em).pathname), quebrados = [], abertas = new Map([[inicio, casa.t]]), lidas = new Map([[inicio, casa.t]]), escondidas = new Set(); let parou = false;
  for (const l of links) {
    const r = await pega(l), y = new URL(l); if (r.barrado) { parou = true; break; }
    if (r.s === 404 || r.s === 410 || r.s >= 500) quebrados.push(`${y.pathname} ${r.s}`);
    if (r.s === 200 && !y.search) { lidas.set(semBarra(y.pathname), r.t); if (escondida(r)) escondidas.add(semBarra(y.pathname)); }
    const oficial = attr(etiquetas(r.t ?? "", "link").find((x) => /\brel=["']?canonical/i.test(x)) ?? "", "href");
    if (r.s === 200 && !y.search && !abertas.has(semBarra(y.pathname)) && !escondida(r) && (!oficial || dentro(oficial).replace(/\/$/, "") === y.href.replace(/\/$/, ""))) abertas.set(semBarra(y.pathname), r.t);
  }
  if (!parou && !previa && !escondida(casa)) titulos([...abertas], rel, aceito, true);
  sobrasNoAr([...lidas], cfg, rel);
  if (!previa) {
    if (escondida(casa)) escondidas.add(inicio);
    const rob = [...lidas.keys()].some((p) => DE_DENTRO.test(p)) ? await pega(`${u.origin}/robots.txt`) : null, fecha = rob?.s === 200 && !rob.barrado ? fechadaNoRobots(rob.t, "robots.txt") : () => false;
    declara([...lidas], rel, aceito, { casaHost: u.hostname, escondida: (p) => escondidas.has(p), fechada: (p) => escondidas.has(p) || fecha(p.slice(1)) });
  }
  if (links.length && !aceito["link-quebrado"]) rel.nota(TEXTO(), "link-quebrado", t(`Os links da home abrem (${links.length} testados)`, `Links on the home page open (${links.length} tested)`), quebrados.length ? "avisa" : "ok", quebrados.join(", "), t("Conserte o endereço ou tire o link.", "Fix the address or remove the link."));

  if (!aceito["erro-404"] && !escondida(casa)) {
    const r = await pega(`${u.origin}/pagina-que-nao-existe-${Math.random().toString(36).slice(2, 10)}`), abriu = r.s === 200 && /<html/i.test(r.t) && !escondida(r) && !/\stype=["']?password/i.test(r.t);
    if (!r.barrado && (abriu || r.s === 404 || r.s === 410)) rel.nota(ACHAVEL(), "erro-404", t("Endereço que não existe responde 404", "An address that does not exist answers 404"), abriu ? "avisa" : "ok", abriu ? t("um endereço inventado abriu como se fosse uma página", "a made-up address opened as if it were a page") : "", t("Faça a página de erro responder 404. Em site de uma página só (Vite e afins), a regra que manda tudo para o `index.html` causa isso: liste nela só os endereços que existem.", "Make the error page answer 404. On single-page apps (Vite and the like) the rule that sends everything to `index.html` causes this: list only the addresses that exist."));
    if (!r.barrado && (r.s === 404 || r.s === 410) && !aceito["erro-404-saida"] && !casca(r.t ?? "")) {
      const tem = etiquetas(semOculto(r.t ?? ""), "a").some((a) => dentro(attr(a, "href") ?? "")) || /<form\b/i.test(r.t ?? "");
      rel.nota(ACHAVEL(), "erro-404-saida", t("A página de erro mostra um caminho de volta", "The error page offers a way back"), tem ? "ok" : "avisa", tem ? "" : t("é a tela padrão, sem nenhum link", "it is the default screen, with no link"), t("Crie a sua página 404: uma frase, o link para o início e os endereços mais procurados. No Next é `not-found.tsx`; em site estático, `404.html`.", "Make your own 404 page: one sentence, a link home and your most visited pages. In Next it is `not-found.tsx`; on a static site, `404.html`."));
    }
  }
  await foto({ casa, u, pega }, aceito, rel);

  const grandes = []; let vistas = 0;
  for (const i of fotos.slice(0, 12)) { const r = await pega(i); if (r.barrado) break; vistas++; const n = Number(r.h.get("content-length") ?? 0); if (r.s === 200 && n > PESADA) grandes.push(`${new URL(i).pathname} ${kb(n)}`); }
  if (!aceito["imagem-pesada"] && (vistas || !fotos.length)) imagens(grandes, rel, !vistas ? "" : vistas === fotos.length ? t(` (${vistas} testadas)`, ` (${vistas} tested)`) : t(` (${vistas} de ${fotos.length} testadas)`, ` (${vistas} of ${fotos.length} tested)`));
  const fone = foneSolto(casa.t);
  if (fone && !aceito["fone-solto"]) rel.nota(TEXTO(), "fone-solto", t("O telefone abre com um toque", "The phone number opens with a tap"), fone.solto ? "avisa" : "ok", fone.solto ? fone.fone : "", t("Troque o número escrito por um link: `tel:` para ligar ou `https://wa.me/55` com o número para o WhatsApp. Quem está no celular não copia telefone.", "Turn the written number into a link: `tel:` to call or `https://wa.me/` for WhatsApp. People on phones do not copy numbers."));
  if (Number.isFinite(casa.ms) && !aceito["resposta-lenta"]) {
    let ms = casa.ms;
    if (ms > LENTO) { const r = await pega(casa.em); if (!r.barrado && r.s === 200 && Number.isFinite(r.ms)) ms = Math.min(ms, r.ms); }
    rel.nota(RAPIDO(), "resposta-lenta", t("O servidor responde em até 1 segundo", "The server answers within 1 second"), ms > LENTO ? "avisa" : "ok", ms > LENTO ? `${segundos(ms)} s` : "", t("Enquanto o servidor pensa, a tela fica em branco. Guarde a página pronta em cache ou use uma hospedagem mais perto de quem visita.", "While the server thinks, the screen stays blank. Cache the finished page or use a host closer to your visitors."));
  }
  const crus = [["/", casa], ...scripts].filter(([, r]) => r.s === 200 && r.t.length > 10_240 && !/gzip|br|zstd|deflate/i.test(r.h.get("content-encoding") ?? ""));
  if (!aceito.compressao && !pega.jaAberto) rel.nota(RAPIDO(), "compressao", t("O servidor comprime o que manda", "The server compresses what it sends"), crus.length ? "avisa" : "ok", crus.slice(0, 4).map(([p]) => p).join(", "), t("Ligue Gzip ou Brotli no servidor ou na hospedagem: a página chega em um terço do tamanho.", "Turn on Gzip or Brotli at the server or host: the page arrives at a third of the size."));
  const peso = scripts.reduce((n, [, r]) => n + r.t.length, 0);
  if (!aceito["js-pesado"]) rel.nota(RAPIDO(), "js-pesado", t("A home não carrega código demais", "The home page does not load too much code"), peso > 2_000_000 ? "avisa" : "ok", peso > 2_000_000 ? kb(peso) : "", t("Celular simples trava lendo isso. Carregue só o que a primeira tela usa e deixe o resto para depois.", "Budget phones choke on this. Load only what the first screen needs and defer the rest."));
}
