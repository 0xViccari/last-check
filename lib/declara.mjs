// O que a página declara para quem não a vê: buscador, WhatsApp e IA. Aqui a pergunta não é "tem?", é "é verdade?":
// a nota e o preço dos dados estruturados aparecem na página, o cartão do link está inteiro, a página interna pediu para ficar fora da busca.
import { casca, foraDaBusca, metas } from "./achavel.mjs";
import { t } from "./base.mjs";
import { exemplos } from "./sobras.mjs";

const ACHAVEL = () => t("Achável (busca e IA)", "Discoverable (search & AI)");
/** Tira do meio o que vai de `abre` até `fecha(o que abriu)`. Anda para a frente uma vez só: página feita para travar não trava. */
function semMiolo(s, abre, fecha) {
  let saida = "", i = 0; const baixo = s.toLowerCase(), semFim = new Set();
  for (const m of s.matchAll(abre)) {
    if (m.index < i) continue;
    const f = fecha(m[0].toLowerCase()); if (semFim.has(f)) continue;
    const fim = baixo.indexOf(f, m.index + m[0].length); if (fim < 0) { semFim.add(f); continue; }
    saida += `${s.slice(i, m.index)} `; i = fim + f.length;
  }
  return saida + s.slice(i);
}
const semTags = (s) => semMiolo(semMiolo(s, /<(?:script|style|template|noscript)\b/gi, (a) => `</${a.slice(1)}`), /<!--/g, () => "-->").replace(/<[^<>]*>/g, " ").replace(/&nbsp;|\u00a0/g, " ").replace(/\s+/g, " ");
const valor = (html, nome) => { for (const m of metas(html)) if (new RegExp(`\\b(?:property|name)=["']${nome}["']`, "i").test(m)) { const v = /\bcontent=(?:"([^"]*)"|'([^']*)')/i.exec(m); if (v) return (v[1] ?? v[2]).trim().replace(/&amp;/g, "&"); } return ""; };
const semWww = (h) => h.replace(/^www\./, "");
const host = (u) => { try { return semWww(new URL(u).hostname); } catch { return ""; } };

/** O cartão do link: o que falta e o que não é seu. Página sem nenhuma etiqueta já é cobrada em "og". */
export function cartao(html, casaHost = "") {
  const og = Object.fromEntries(["title", "description", "image", "url"].map((k) => [k, valor(html, `og:${k}`)])); if (!og.image) og.image = valor(html, "og:image:url") || valor(html, "og:image:secure_url");
  if (!og.title && !og.image) return null;
  const falta = Object.entries(og).filter(([, v]) => !v).map(([k]) => `og:${k}`); if (!valor(html, "twitter:card")) falta.push("twitter:card");
  const diz = falta.length ? [t(`falta ${falta.join(", ")}`, `missing ${falta.join(", ")}`)] : [];
  if (og.image && exemplos(`<img src="${og.image.replace(/"/g, "")}">`).length) diz.push(t("a foto é a do modelo", "the image is the template's"));
  if (casaHost && /^https?:/i.test(og.url) && !/^(?:localhost|127\.)/.test(host(og.url)) && host(og.url) !== semWww(casaHost)) diz.push(t(`og:url aponta para ${host(og.url)}`, `og:url points to ${host(og.url)}`));
  return diz.join("; ");
}

const DEVE = {
  Product: ["name"], Offer: ["priceCurrency"], AggregateRating: ["ratingValue"], Review: ["author"], FAQPage: ["mainEntity"], BreadcrumbList: ["itemListElement"], WebSite: ["name", "url"], Organization: ["name"], LocalBusiness: ["name", "address"],
  Article: ["headline"], BlogPosting: ["headline"], NewsArticle: ["headline"], Event: ["name", "startDate", "location"], Recipe: ["name", "image"], VideoObject: ["name", "thumbnailUrl", "uploadDate"], SoftwareApplication: ["name"], Hotel: ["name", "address"], LodgingBusiness: ["name", "address"], Restaurant: ["name", "address"], Store: ["name", "address"],
};
/** Todos os itens declarados, inclusive os que moram dentro de outros. Item que só aponta para outro não é ficha: `{ "@id": … }`, ou o mesmo com tipo, nome e endereço, dentro de outro item. */
const APONTA = (x) => x["@id"] && Object.keys(x).every((k) => ["@type", "@id", "name", "url"].includes(k));
export function fichas(html) {
  const saida = [], anda = (x, fundo = 0, dentro = false) => {
    if (!x || typeof x !== "object" || fundo > 12 || saida.length > 500) return;
    if (Array.isArray(x)) return x.forEach((y) => anda(y, fundo + 1, dentro));
    if (x["@type"] && !(dentro && APONTA(x))) saida.push(x);
    for (const [k, v] of Object.entries(x)) if (k !== "@context") anda(v, fundo + 1, k !== "@graph");
  };
  for (const m of [...html.matchAll(/<script\b[^<>]{0,300}application\/ld\+json[^<>]{0,300}>/gi)].slice(0, 30)) {
    const a = m.index + m[0].length, f = html.indexOf("</script", a); if (f < 0) continue;
    try { anda(JSON.parse(html.slice(a, f))); } catch { /* quem não abre já é apontado em jsonld-valido */ }
  }
  return saida;
}
const tiposDe = (x) => [x["@type"]].flat().map(String);
/** Campo que o tipo exige e a ficha não traz, ou que veio com dado de exemplo. */
export function fichaIncompleta(html) {
  for (const x of fichas(html)) for (const k of tiposDe(x)) {
    const falta = (Object.hasOwn(DEVE, k) ? DEVE[k] : []).filter((c) => x[c] === undefined || x[c] === null || x[c] === "" || (Array.isArray(x[c]) && !x[c].length));
    if (k === "Offer" && x.price === undefined && x.priceSpecification === undefined) falta.push("price"); if (k === "Offer" && x.priceSpecification !== undefined) falta.splice(falta.indexOf("priceCurrency") >>> 0, 1);
    if (k === "AggregateRating" && x.ratingCount === undefined && x.reviewCount === undefined) falta.push("reviewCount");
    if (falta.length) return t(`${k} sem ${falta.join(", ")}`, `${k} with no ${falta.join(", ")}`);
    for (const c of ["name", "email", "telephone", "url", "streetAddress"]) if (typeof x[c] === "string" && x[c].length < 300 && (exemplos(`<p>${x[c].replace(/[<>]/g, "")}</p>`).length || exemplos(`<h1>${x[c].replace(/[<>]/g, "")}</h1>`).length || /^https?:\/\/(?:www\.)?example\./i.test(x[c]))) return t(`${k}: ${c} é de exemplo ("${x[c].slice(0, 40)}")`, `${k}: ${c} is sample data ("${x[c].slice(0, 40)}")`);
  }
  return "";
}
/** Um número escrito de qualquer jeito: 1299.9 aparece como 1.299,90, 1299,90 ou 1,299.90. */
function aparece(n, txt, casas = 2) {
  const v = Number(String(n).replace(",", ".")); if (!Number.isFinite(v)) return true; // texto livre: não dá para conferir
  const formas = new Set();
  for (const l of ["pt-BR", "en-US"]) for (const g of [true, false]) for (const [a, b] of [[0, casas], [casas, casas], [1, 1]]) formas.add(v.toLocaleString(l, { useGrouping: g, minimumFractionDigits: a, maximumFractionDigits: b }));
  return [...formas].some((f) => new RegExp(`(?<![\\d.,])${f.replace(/\./g, "\\.")}(?![\\d]|[.,]\\d)`).test(txt));
}
const liso = (x) => String(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** A nota declarada que ninguém vê na página. Basta a média ou a quantidade estar à vista. */
export function avaliacaoInventada(html) {
  const txt = semTags(html);
  for (const x of fichas(html)) if (tiposDe(x).includes("AggregateRating") && x.ratingValue !== undefined) {
    const n = x.reviewCount ?? x.ratingCount;
    if (!aparece(x.ratingValue, txt, 1) && !(n !== undefined && aparece(n, txt, 0))) return t(`nota ${x.ratingValue}${n === undefined ? "" : ` de ${n}`} só existe nos dados estruturados`, `rating ${x.ratingValue}${n === undefined ? "" : ` from ${n}`} exists only in the structured data`);
  }
  return "";
}
/** Preço ou endereço declarado que não está em nenhuma página lida. */
export function naoBate(html, textos) {
  for (const x of fichas(html)) {
    const k = tiposDe(x);
    if (k.includes("Offer") && x.price !== undefined && Number(x.price) > 0 && !textos.some((s) => aparece(x.price, s))) return t(`preço ${x.price} não aparece na página`, `price ${x.price} is not on the page`);
    const rua = k.includes("PostalAddress") && typeof x.streetAddress === "string" ? liso(x.streetAddress).split(" ") : [];
    const chave = rua.filter((p) => p.length > 3 && !/^(?:avenida|alameda|estrada|rodovia|travessa|street|road|avenue|apto|sala|loja|andar|quadra|lote)$/.test(p)).slice(0, 2);
    const numero = rua.find((p) => /^\d+$/.test(p)); if (numero) chave.push(numero);
    if (chave.length > 1 && !textos.some((s) => { const l = ` ${liso(s)} `; return chave.every((p) => l.includes(` ${p} `)); })) return t(`endereço "${x.streetAddress.slice(0, 50)}" não aparece na página`, `address "${x.streetAddress.slice(0, 50)}" is not on the page`);
  }
  return "";
}

/** Página de uso interno ou de passagem: aparecer no Google só atrapalha. A de entrar (login) fica de fora: muita gente a procura pelo nome. */
export const DE_DENTRO = /(?:^|\/)(?:admin|painel|dashboard|checkout|carrinho|cart|obrigad[oa]|thank-?you|minha-conta|busca|search)(?:\/|\.html?$|$)/i;
const CASA = /^\/?(?:index\.html?|home|inicio|pt(?:-br)?|en|es)?\/?$/i;
/** `loja/public/index.html` é a home do site que sai daquela pasta; `precos/index.html` continua sendo página interna. */
const RAIZ_DO_SITE = /(?:^|\/)(?:public|public_html|htdocs|www|html|static|dist|build|out|docs|site|web|landing|frontend|client|src|app)\/index\.html?$/i;
/** A página interna que diz ser a home: o Google tira ela da busca. */
export function canonicalNaHome(html, caminho) {
  if (CASA.test(caminho) || RAIZ_DO_SITE.test(caminho)) return false;
  const l = (html.match(/<link\b[^<>]{0,1000}>/gi) ?? []).find((x) => /\brel=["']?canonical/i.test(x)), h = l && /\shref=["']([^"']+)/i.exec(l)?.[1]; if (!h) return false;
  try { const u = new URL(h, "https://x.invalid"); return CASA.test(u.pathname) && !u.search; } catch { return false; }
}

/** `paginas` = [caminho, html] das páginas lidas; `fechada(caminho)` responde pelo robots.txt e pelo cabeçalho. */
export function declara(paginas, rel, aceito = {}, { casaHost = "", fechada = () => false, escondida = () => false } = {}) {
  const lista = paginas.filter(([, s]) => /<html/i.test(s)); if (!lista.length) return;
  const nota = (id, item, maus, conserto, certo = true, nivel = "avisa", grupo = ACHAVEL()) => { if (aceito[id] || (!maus.length && !certo)) return; rel.nota(grupo, id, t(...item), maus.length ? nivel : "ok", maus.slice(0, 3).map(([f, d]) => [f, d].filter(Boolean).join(": ")).join(", ") + (maus.length > 3 ? t(` e mais ${maus.length - 3}`, ` and ${maus.length - 3} more`) : ""), t(...conserto)).em(maus.map(([f, d]) => ({ onde: f || "/", texto: [f, d].filter(Boolean).join(": ") }))); };
  const acha = (fn) => lista.map(([f, s]) => [f, fn(s, f)]).filter(([, d]) => d);
  const publicas = lista.filter(([f, s]) => !foraDaBusca(s) && !escondida(f)), comOg = publicas.filter(([, s]) => cartao(s) !== null);
  nota("og-completo", ["O cartão do link está inteiro e é seu", "The link card is complete and yours"], comOg.map(([f, s]) => [f, cartao(s, casaHost)]).filter(([, d]) => d), ["Preencha `og:title`, `og:description`, `og:image`, `og:url` (o endereço da própria página) e `twitter:card` com `summary_large_image`.", "Fill in `og:title`, `og:description`, `og:image`, `og:url` (the page's own address) and `twitter:card` with `summary_large_image`."], comOg.length > 0);
  const comFicha = lista.filter(([, s]) => fichas(s).length), prontas = lista.filter(([, s]) => !casca(s)), textos = prontas.map(([, s]) => semTags(s));
  nota("jsonld-campos", ["Os dados estruturados têm os campos que o tipo pede", "Structured data has the fields its type needs"], acha(fichaIncompleta), ["Complete com o dado de verdade, ou tire a ficha. Não invente para preencher.", "Fill in with real data, or remove the block. Do not make it up."], comFicha.length > 0);
  const vistas = comFicha.filter(([, s]) => !casca(s));
  nota("jsonld-avaliacao", ["Toda nota declarada ao Google está à vista na página", "Every rating declared to Google is visible on the page"], vistas.map(([f, s]) => [f, avaliacaoInventada(s)]).filter(([, d]) => d), ["Tire `aggregateRating`, ou mostre na página as avaliações de verdade de onde a nota saiu.", "Remove `aggregateRating`, or show on the page the real reviews the rating came from."], vistas.length > 0, "trava");
  nota("jsonld-confere", ["Preço e endereço declarados ao Google batem com a página", "Price and address declared to Google match the page"], vistas.map(([f, s]) => [f, naoBate(s, textos)]).filter(([, d]) => d), ["Deixe os dois iguais. De preferência, tire os dois do mesmo lugar no código.", "Make both match. Better yet, read both from the same place in the code."], vistas.length > 0);
  nota("canonical-home", ["Nenhuma página interna diz ser a home (canonical)", "No inner page claims to be the home page (canonical)"], lista.filter(([f, s]) => canonicalNaHome(s, f)).map(([f]) => [f, ""]), ["O `canonical` de cada página aponta para ela mesma.", "Each page's `canonical` points to itself."], lista.length > 1);
  const internas = lista.filter(([f]) => DE_DENTRO.test(f));
  nota("interna-na-busca", ["Página interna fica fora da busca", "Internal pages stay out of search"], internas.filter(([f, s]) => !foraDaBusca(s) && !fechada(f)).map(([f]) => [f, ""]), ["Ponha `<meta name=\"robots\" content=\"noindex\">` no painel, no carrinho, no pagamento, na busca interna e na página de obrigado.", "Add `<meta name=\"robots\" content=\"noindex\">` to the panel, cart, checkout, internal search and thank-you page."], internas.length > 0);
}

/** Largura e altura de uma imagem pelos primeiros bytes: PNG, JPEG, GIF e WebP. */
export function medida(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), ascii = (i, n) => String.fromCharCode(...b.subarray(i, i + n)); if (b.length < 30) return null;
  if (v.getUint32(0) === 0x89504e47) return [v.getUint32(16), v.getUint32(20)];
  if (ascii(0, 3) === "GIF") return [v.getUint16(6, true), v.getUint16(8, true)];
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") {
    const q = ascii(12, 4);
    if (q === "VP8X") return [1 + (b[24] | (b[25] << 8) | (b[26] << 16)), 1 + (b[27] | (b[28] << 8) | (b[29] << 16))];
    if (q === "VP8 ") return [v.getUint16(26, true) & 0x3fff, v.getUint16(28, true) & 0x3fff];
    if (q === "VP8L") { const n = v.getUint32(21, true); return [(n & 0x3fff) + 1, ((n >>> 14) & 0x3fff) + 1]; }
  }
  if (v.getUint16(0) === 0xffd8) for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [v.getUint16(i + 7), v.getUint16(i + 5)]; if (m === 0xff || m === 0 || (m >= 0xd0 && m <= 0xd9)) { i += m === 0xff ? 1 : 2; continue; } i += 2 + v.getUint16(i + 2); }
  return null;
}
/** O que o WhatsApp pede da foto (documentação da Meta, conferida em 30/12/2026): 300 px de largura ou mais, até 4 por 1, menos de 600 KB. */
export function fotoServe([l, a], bytes) {
  if (l < 300) return t(`tem ${l} x ${a}: o mínimo são 300 de largura`, `it is ${l} x ${a}: 300 wide is the minimum`);
  if (a && l / a > 4) return t(`tem ${l} x ${a}: comprida demais`, `it is ${l} x ${a}: too wide`);
  return bytes > 600_000 ? t(`pesa ${Math.round(bytes / 1000)} KB: o limite são 600`, `it weighs ${Math.round(bytes / 1000)} KB: the limit is 600`) : "";
}
