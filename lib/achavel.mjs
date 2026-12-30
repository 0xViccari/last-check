// Achável: o que faz o Google e as IAs (ChatGPT, Claude) encontrarem e entenderem o site.
// Não é segurança, então nada trava a publicação — só avisa o que falta para brilhar.
// Na pasta, confere fatos de arquivo (robots, sitemap, llms) e, em site estático, as meta tags.
// No ar, confere tudo de verdade: busca os arquivos e lê o HTML da home.
import { DE_TESTE, mesmoSite, t } from "./base.mjs";

export const WEB = new Set(["Next.js", "Nuxt", "Astro", "SvelteKit", "React", "Vue", "Express", "NestJS", "Django", "Flask", "FastAPI", "Laravel", "WordPress", "Rails", "Cloudflare Workers"]);
/** Tela em HTML não faz site: Electron, Tauri e extensão também têm. React e Vue sozinhos servem aos dois. */
export const eSite = (quem, temHtml) => {
  const programa = quem.lista.some((x) => x === "Electron" || x === "Tauri" || /extens/i.test(x));
  return quem.lista.some((x) => WEB.has(x) && !(programa && (x === "React" || x === "Vue"))) || (temHtml && !programa);
};
export const SO_APP = ["Flutter", "Android", "iOS", "Electron", "React Native", "Tauri"];
// HTML que não é página publicada: ferramenta de build, pedaço reaproveitado, molde de imagem, página de erro.
export const NAO_PAGINA = /(^|\/)(tools|scripts|build|\.github|partials|includes|fragments|supabase\/templates|provas?|evid[eê]ncias?|sa[ií]das?|outputs?|amostras?|samples?|snapshots?|e-?mails?|(?:e-?)?mail[-_]?templates?|_[\w-]+)\/|(^|\/)(og[-_]|_)[^/]*\.html?$|(^|\/)(404|500|50x|offline)\.html?$/i;

/** As etiquetas <meta> de uma página, uma a uma: tempo linear mesmo com arquivo feito para travar. */
export const metas = (s) => s.match(/<meta\b[^<]{0,4000}/gi) ?? [];
const TEM_DESCRICAO = /\bcontent=(?:"\s*[^"\s][^"]{19,}"|'\s*[^'\s][^']{19,}')/i;
/** O robots.txt fecha o site para todos? Bloquear só um robô (GPTBot, por exemplo) é escolha do dono, não defeito. */
export function bloqueiaTudo(txt) {
  let paraTodos = false, lendoNomes = false, fecha = false, abre = false;
  for (const l of txt.split(/\r?\n/)) {
    const m = /^\s*([a-z-]+)\s*:\s*([^#]*)/i.exec(l);
    if (!m) continue;
    const chave = m[1].toLowerCase(), v = m[2].trim();
    if (chave === "user-agent") { if (!lendoNomes) paraTodos = false; lendoNomes = true; if (v === "*") paraTodos = true; continue; }
    if (chave !== "allow" && chave !== "disallow") continue;
    lendoNomes = false;
    if (paraTodos && chave === "disallow" && v === "/") fecha = true;
    if (paraTodos && chave === "allow" && v) abre = true;
  }
  return fecha && !abre;
}

/** Robôs que fazem o site ser citado na busca das IAs. Os de treino (GPTBot, ClaudeBot, Google-Extended) ficam fora: bloquear esses é escolha. */
const BUSCA_IA = ["oai-searchbot", "chatgpt-user", "claude-searchbot", "claude-user", "perplexitybot"];
export function iaBloqueada(txt) {
  let nomes = [], lendo = false; const fecha = new Set(), abre = new Set();
  for (const l of txt.split(/\r?\n/)) {
    const m = /^\s*(user-agent|allow|disallow)\s*:\s*([^#]*)/i.exec(l); if (!m) continue;
    const v = m[2].trim();
    if (/user-agent/i.test(m[1])) { if (!lendo) nomes = []; lendo = true; nomes.push(v.toLowerCase()); continue; }
    lendo = false;
    for (const n of nomes) if (BUSCA_IA.includes(n)) { if (/disallow/i.test(m[1])) { if (v === "/") fecha.add(n); } else if (v) abre.add(n); }
  }
  return [...fecha].filter((n) => !abre.has(n));
}
function notaIa(g, txt, rel) {
  const b = bloqueiaTudo(txt) ? [] : iaBloqueada(txt);
  if (b.length) rel.nota(g, "robots-ia", t("As buscas com IA podem citar o site", "AI search can cite the site"), "avisa", b.join(", "), t("Você bloqueou o robô que busca, não só o que treina. Libere estes e, se quiser, bloqueie só GPTBot e ClaudeBot.", "You blocked the crawler that searches, not just the one that trains. Allow these and, if you want, block only GPTBot and ClaudeBot."));
}

/** `<div id="root">` e um script: a página só existe depois que o JavaScript roda. */
export const casca = (s) => /<(?:div|main)\b[^<>]{0,300}\sid=["'](?:root|app|__next|__nuxt|svelte)["']/i.test(s) && /<script\b[^<>]{0,400}(?:\ssrc=|type=["']module)/i.test(s);

/** Página com várias telas e uma aberta por vez (`<section hidden>`): conta o H1 da que aparece. Só vale quando sobra exatamente um. */
function titulosDaTela(s) {
  const total = (s.match(/<h1[\s>]/gi) || []).length; if (total < 2) return total;
  let fundo = 0, visiveis = 0, oculto = 0; const pilha = [];
  for (const [, fecha, nome, resto] of s.matchAll(/<(\/?)(section|div|main|article|dialog|template|h1)\b((?:"[^"]{0,2000}"|'[^']{0,2000}'|[^<>"']){0,60})>/gi)) {
    const n = nome.toLowerCase();
    if (n === "h1") { if (!fecha && !oculto) visiveis++; continue; }
    if (fecha) { const i = pilha.map((x) => x.n).lastIndexOf(n); if (i >= 0) for (const x of pilha.splice(i)) if (x.some) oculto--; continue; }
    if (++fundo > 20_000 || pilha.length > 300) return total;
    const nu = resto.replace(/"[^"]*"|'[^']*'/g, ""), some = n === "template" || (n === "dialog" ? !/(?:^|\s)open(?=[\s=/]|$)/i.test(nu) : /(?:^|\s)hidden(?=[\s=/]|$)/i.test(nu));
    pilha.push({ n, some }); if (some) oculto++;
  }
  return visiveis === 1 ? 1 : total;
}

/** Lê um HTML e diz o que tem: título, descrição, idioma, quantos h1, canonical, Open Graph, dados estruturados. */
export function analisaHtml(s) {
  return {
    title: /<title(?:\s[^<>]{0,500})?>\s*\S/i.test(s),
    desc: metas(s).some((m) => /\bname=["']description["']/i.test(m) && TEM_DESCRICAO.test(m)),
    lang: /<html[^<>]*\slang=["'][a-z]/i.test(s),
    h1: titulosDaTela(s),
    canonical: /<link[^<>]+rel=["']canonical["']/i.test(s),
    og: metas(s).some((m) => /\b(?:property|name)=["']og:(?:image|title)["']/i.test(m)),
    jsonld: /<script[^<>]+type=["']application\/ld\+json["']/i.test(s),
  };
}

const CONSERTO = {
  robots: (t) => t("Crie um robots.txt na raiz liberando os buscadores e apontando o sitemap.", "Add a robots.txt at the root that allows search engines and points to the sitemap."),
  robotsBloqueia: (t) => t("Há `Disallow: /`: o site está pedindo para não ser achado. Tire, ou deixe só as páginas privadas.", "There is a `Disallow: /`: the site is asking not to be found. Remove it, or block only private pages."),
  sitemap: (t) => t("Gere um sitemap.xml só com as páginas que abrem e aponte-o no robots.txt.", "Generate a sitemap.xml with the pages that open and reference it in robots.txt."),
  llms: (t) => t("Crie um llms.txt na raiz: título, uma linha do que o site faz e os links principais, para as IAs resumirem certo (llmstxt.org). Poucos têm — é vantagem.", "Add an llms.txt at the root: a title, one line on what the site does and the main links, so AIs summarize it right (llmstxt.org). Few sites have it — it is an edge."),
  titulo: (t) => t("Dê a cada página um <title> e uma <meta name=\"description\"> próprios: é o que aparece no Google.", "Give each page its own <title> and <meta name=\"description\">: that is what shows in Google."),
  og: (t) => t("Ponha Open Graph (og:title, og:image) para o link virar um cartão com foto quando compartilham.", "Add Open Graph (og:title, og:image) so the link becomes a card with an image when shared."),
  jsonld: (t) => t("Adicione dados estruturados (JSON-LD: Organization, WebSite) para o Google mostrar mais sobre você.", "Add structured data (JSON-LD: Organization, WebSite) so Google can show more about you."),
  h1lang: (t) => t("Use um só <h1> por página e declare o idioma em <html lang=\"pt-BR\">.", "Use a single <h1> per page and declare the language in <html lang=\"pt-BR\">."),
};

/** As páginas que vão ao ar. Havendo a pasta do site (a que tem index.html ou robots.txt), o que está fora dela é peça solta: arte, rascunho, anotação. */
export function paginasDoSite(proj) {
  const vale = (f) => !DE_TESTE.test(f) && !NAO_PAGINA.test(f), arqs = proj.arquivos.filter((f) => /\.html?$/i.test(f) && vale(f)), casas = [];
  for (const c of proj.arquivos.filter((f) => /(^|\/)(?:index\.html?|robots\.txt)$/i.test(f) && vale(f)).map((f) => f.slice(0, f.lastIndexOf("/") + 1)).sort((x, y) => x.length - y.length)) if (!casas.some((x) => c.startsWith(x))) casas.push(c);
  const dentro = arqs.filter((f) => casas.some((c) => f.startsWith(c)));
  return (dentro.length ? dentro : arqs).slice(0, 400).map((f) => [f, proj.le(f)]).filter(([, s]) => /<html/i.test(s)).slice(0, 200);
}
/** Ninguém manda a página de termos para um amigo: ela não precisa virar cartão com foto. */
const NINGUEM_MANDA = /termos|terms|priva|politica|policy|cookies|legal|obrigad|thank/i;

/** Uma nota por ponto, com o nome das páginas. `paginas` = [nome, o que analisaHtml viu]; a primeira é a de entrada. No ar, só ela. */
function notasHtml(g, paginas, rel) {
  if (!paginas.length) return;
  const n = paginas.length, quais = (ruim) => paginas.filter(([f, p]) => ruim(p, f)).map(([f]) => f);
  const nota = (id, item, maus, diz, conserto) => {
    const nomes = maus.filter(Boolean), lista = nomes.length ? `: ${nomes.slice(0, 3).join(", ")}${nomes.length > 3 ? t(` e mais ${nomes.length - 3}`, ` and ${nomes.length - 3} more`) : ""}` : "";
    rel.nota(g, id, item, maus.length ? "avisa" : "ok", maus.length ? `${n > 1 ? `${maus.length === n ? t("todas", "all") : `${maus.length}/${n}`} ` : ""}${diz}${lista}` : "", conserto).em(nomes);
  };
  nota("titulo", t("Cada página tem título e descrição", "Every page has a title and description"), quais((p) => !p.title || !p.desc), t("sem título ou descrição", "with no title or description"), CONSERTO.titulo(t));
  nota("og", t("Vira um cartão com foto quando compartilham", "Becomes a card with an image when shared"), quais((p, f) => !p.og && !NINGUEM_MANDA.test(f)), t("sem Open Graph", "with no Open Graph"), CONSERTO.og(t));
  // Quem é a empresa se diz uma vez, na página de entrada. Cobrar das outras seria inventar trabalho.
  rel.nota(g, "jsonld", t("Tem dados estruturados para o Google", "Has structured data for Google"), paginas[0][1].jsonld ? "ok" : "avisa", paginas[0][1].jsonld ? "" : t("a página de entrada vem sem JSON-LD", "the entry page has no JSON-LD"), CONSERTO.jsonld(t));
  nota("h1lang", t("Um só H1 por página e idioma declarado", "One H1 per page and the language declared"), quais((p) => p.h1 !== 1 || !p.lang), t("com H1 repetido, faltando, ou sem idioma", "with a repeated or missing H1, or no language"), CONSERTO.h1lang(t));
}

/** Na pasta: fatos de arquivo sempre; meta tags só quando há HTML estático (em site gerado, elas moram no código — rode contra o ar). */
export function achavel(proj, cfg, rel, quem = { lista: [] }) {
  const aceito = cfg.aceitos ?? {};
  const htmls = paginasDoSite(proj);
  const ehSite = eSite(quem, htmls.length > 0);
  const soApp = !ehSite && quem.lista.some((x) => SO_APP.includes(x) || /extens/i.test(x));
  if (!ehSite || soApp) return; // app de celular, programa de PC ou extensão não vivem de busca
  // A página de entrada pede para ficar fora da busca: não se cobra dela o que serve para aparecer. O aviso do `noindex` já conta.
  const fundo = ([f]) => f.split("/").length + (/(^|\/)index\.html?$/i.test(f) ? 0 : 100); // a de entrada vem primeiro
  htmls.sort((x, y) => fundo(x) - fundo(y));
  if (htmls.length && /(^|\/)index\.html?$/i.test(htmls[0][0]) && foraDaBusca(htmls[0][1])) return;
  const g = t("Achável (busca e IA)", "Discoverable (search & AI)");
  const pkg = proj.arquivos.filter((f) => /(^|\/)package\.json$/.test(f)).map((f) => proj.le(f)).join("\n");
  const temArq = (re) => proj.arquivos.some((f) => re.test(f) && !DE_TESTE.test(f));

  // Amostra numa subpasta, com o próprio robots fechado e páginas com noindex: está escondida de propósito, e não fala pelo site.
  const pastaDe = (f) => f.slice(0, f.lastIndexOf("/") + 1);
  const amostra = (f) => { const p = pastaDe(f), perto = p ? proj.arquivos.filter((x) => /\.html?$/i.test(x) && pastaDe(x) === p) : []; return perto.length > 0 && bloqueiaTudo(proj.le(f)) && perto.every((x) => foraDaBusca(proj.le(x))); };
  const robotsArq = proj.arquivos.filter((f) => /(^|\/)robots\.txt$/i.test(f) && !DE_TESTE.test(f) && !amostra(f)).sort((a, b) => a.split("/").length - b.split("/").length)[0];
  const robotsCod = temArq(/(^|\/)(app\/)?robots(?:\.txt)?(?:[/\\]route)?\.(ts|js|mjs)$/i); // Next e afins geram o robots em código
  const robotsTxt = robotsArq ? proj.le(robotsArq) : "";
  const bloqueia = bloqueiaTudo(robotsTxt);
  if (!aceito["robots"]) rel.nota(g, "robots", t("Tem robots.txt", "Has robots.txt"), !robotsArq && !robotsCod ? "avisa" : bloqueia ? "avisa" : "ok", !robotsArq && !robotsCod ? t("não achei", "not found") : bloqueia ? t("bloqueia o site inteiro", "blocks the whole site") : "", bloqueia ? CONSERTO.robotsBloqueia(t) : CONSERTO.robots(t));

  if (!aceito["robots-ia"]) notaIa(g, robotsTxt, rel);

  const temMapa = temArq(/(^|\/)sitemap(_index|-\d+)?\.xml$/i) || temArq(/(^|\/)(app\/)?sitemap(?:[-_]?index)?(?:\.xml)?\.(ts|js|mjs)$/i) || /"(?:next-sitemap|@astrojs\/sitemap|gatsby-plugin-sitemap|vite-plugin-sitemap|sitemap)"/.test(pkg) || /sitemap:/i.test(robotsTxt);
  const deTeste = proj.arquivos.filter((f) => /(^|\/)sitemap(_index|-\d+)?\.xml$/i.test(f) && !DE_TESTE.test(f)).map((f) => mapaDeTeste(proj.le(f))).find(Boolean);
  if (!aceito["sitemap"]) rel.nota(g, "sitemap", t("Tem sitemap.xml", "Has a sitemap.xml"), temMapa && !deTeste ? "ok" : "avisa", deTeste ? t(`aponta para ${deTeste}`, `points to ${deTeste}`) : temMapa ? "" : t("não achei", "not found"), CONSERTO.sitemap(t));

  const temLlms = temArq(/(^|\/)llms(-full)?\.txt$/i) || temArq(/(^|\/)(app\/)?llms\.txt(?:[/\\]route)?\.(ts|js|mjs)$/i);
  if (!aceito["llms"]) rel.nota(g, "llms", t("Tem llms.txt (as IAs resumem o site certo)", "Has llms.txt (AIs summarize the site right)"), temLlms ? "ok" : "avisa", temLlms ? "" : t("não achei", "not found"), CONSERTO.llms(t));

  // Casca de app (Vite e afins): o H1 mora no código, então não dá para cobrar aqui. Título, descrição e idioma moram mesmo nela.
  // Painel, conta e "obrigado" pedem para ficar fora da busca: nada disto se cobra deles.
  const fechada = robotsArq && !bloqueia ? fechadaNoRobots(robotsTxt, robotsArq) : () => false;
  notasHtml(g, htmls.filter(([f, s]) => !foraDaBusca(s) && !fechada(f)).map(([f, s]) => [f, casca(s) ? { ...analisaHtml(s), h1: 1 } : analisaHtml(s)]), rel);
}

/** O robots.txt fecha a área logada e abre só o que é público: das telas fechadas não se cobra descrição nem Open Graph. Vale a regra mais comprida; no empate, a que abre. */
export function fechadaNoRobots(txt, arq) {
  const pasta = arq.slice(0, arq.lastIndexOf("/") + 1), regras = []; let vale = false, lendo = false;
  for (const l of txt.split(/\r?\n/).slice(0, 2000)) {
    const m = /^\s*(user-agent|allow|disallow)\s*:\s*([^#\s]{0,200})/i.exec(l); if (!m) continue;
    const campo = m[1].toLowerCase();
    if (campo === "user-agent") { vale = m[2] === "*" || (lendo && vale); lendo = true; continue; }
    lendo = false; if (!vale || !m[2] || m[2].split("*").length > 4) continue;
    const fim = m[2].endsWith("$"), r = m[2].replace(/\$$/, "").replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*+/g, "[^]{0,300}");
    regras.push({ abre: campo === "allow", n: m[2].length, re: new RegExp(`^${r}${fim ? "$" : ""}`) });
  }
  const barrado = (c) => { let melhor = { n: -1, abre: true }; for (const r of regras) if (r.re.test(c) && (r.n > melhor.n || (r.n === melhor.n && r.abre))) melhor = r; return !melhor.abre; };
  return (f) => { if (!f.startsWith(pasta)) return false; const c = `/${f.slice(pasta.length)}`, sem = c.replace(/\.html?$/i, ""); return [c, sem, sem.replace(/(^|\/)index$/i, "$1")].every(barrado); };
}

/** A página diz "não me mostre na busca". */
export const foraDaBusca = (html) => metas(html).some((x) => /\bname=["'](?:robots|googlebot)["']/i.test(x) && /\bcontent=["'][^"']*\b(?:noindex|none)\b/i.test(x));

/** Mapa do site que manda o buscador para o computador de quem fez, ou para o endereço de exemplo. */
const mapaDeTeste = (s) => /<loc>\s*(https?:\/\/(?:localhost|127\.0\.0\.1|(?:www\.)?example\.com)[^<\s]{0,80})/i.exec(s)?.[1];

/** No ar: busca robots/sitemap/llms e lê o HTML da home. `pega` é o mesmo de site.mjs (respeita a proteção contra robô). */
export async function achavelNoAr({ base, home, pega, local }, rel) {
  if (local) return; // site local de desenvolvimento não precisa ser achado
  const g = t("Achável (busca e IA)", "Discoverable (search & AI)"), origin = new URL(base).origin;
  const ehTexto = (r) => r.s === 200 && r.t && !/^\s*</.test(r.t); // 200 que devolve HTML não é o arquivo pedido
  let declarado = "";

  const rob = await pega(origin + "/robots.txt");
  if (!rob.barrado) {
    const tem = ehTexto(rob) && /user-agent/i.test(rob.t);
    const bloqueia = tem && bloqueiaTudo(rob.t);
    rel.nota(g, "robots", t("Tem robots.txt", "Has robots.txt"), !tem ? "avisa" : bloqueia ? "avisa" : "ok", !tem ? t("não achei", "not found") : bloqueia ? t("bloqueia o site inteiro", "blocks the whole site") : "", bloqueia ? CONSERTO.robotsBloqueia(t) : CONSERTO.robots(t));
    declarado = /^[ \t]*sitemap:\s*(https?:\/\/\S+)/im.exec(rob.t)?.[1] ?? "";
    if (tem) notaIa(g, rob.t, rel);
  }
  const longe = declarado && !mesmoSite(declarado, base);
  if (longe) rel.nota(g, "sitemap", t("Tem sitemap.xml", "Has a sitemap.xml"), "ok", t("fica em outro endereço, que não conferi", "it lives at another address, not checked"), CONSERTO.sitemap(t));
  const map = longe ? { barrado: true } : await pega(declarado || origin + "/sitemap.xml");
  if (!map.barrado) {
    const comprimido = /\.gz$/i.test(declarado) && map.s === 200, tem = comprimido || (map.s === 200 && /<(?:urlset|sitemapindex)/i.test(map.t));
    const teste = mapaDeTeste(map.t);
    rel.nota(g, "sitemap", t("Tem sitemap.xml", "Has a sitemap.xml"), tem && !teste ? "ok" : "avisa", teste ? t(`aponta para ${teste}`, `points to ${teste}`) : tem ? "" : declarado ? t(`o robots.txt aponta ${declarado}, que não abre`, `robots.txt points to ${declarado}, which does not open`) : t("não achei", "not found"), CONSERTO.sitemap(t));
  }
  const llms = await pega(origin + "/llms.txt");
  if (!llms.barrado) {
    const tem = ehTexto(llms) && llms.t.trim().length > 20;
    rel.nota(g, "llms", t("Tem llms.txt (as IAs resumem o site certo)", "Has llms.txt (AIs summarize the site right)"), tem ? "ok" : "avisa", tem ? "" : t("não achei", "not found"), CONSERTO.llms(t));
  }
  if (home) notasHtml(g, [["", casca(home) ? { ...analisaHtml(home), h1: 1 } : analisaHtml(home)]], rel); // a casca vazia já é apontada no item dela
}
