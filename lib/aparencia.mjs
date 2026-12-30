// Aparência: o mínimo de layout que dá pra medir sem abrir o olho — ajuste ao celular, quantas fontes a página carrega, ícone na aba.
// Não julga bom gosto (isso é olho, não scanner): só aponta o que pesa ou quebra no celular. Nada trava, só avisa.
import { eSite, metas, paginasDoSite, SO_APP } from "./achavel.mjs";
import { DE_TESTE, semComentario, t } from "./base.mjs";

/** Página que só leva a outra na hora: ninguém chega a ver o tamanho dela. */
const soDesvia = (s) => metas(s).some((m) => /\bhttp-equiv=["']?refresh/i.test(m) && /\bcontent=["']?\s*0\s*;/i.test(m));
const temViewport = (s) => metas(s).some((m) => /\bname=["']viewport["']/i.test(m) && /\bcontent=["'][^"']*width=device-width/i.test(m));
const TEM_ICONE = /<link[^<>]+rel=["'][^"']*icon/i;
const GRUPO = () => t("Aparência (visual e celular)", "Appearance (visual & mobile)");

const CONSERTO = {
  viewport: () => t('Ponha <meta name="viewport" content="width=device-width, initial-scale=1"> no <head>: sem isto o celular mostra a página encolhida.', 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>: without it phones show the page shrunk.'),
  favicon: () => t('Aponte um ícone: <link rel="icon" href="/favicon.svg">. É o que aparece na aba e nos favoritos.', 'Point to an icon: <link rel="icon" href="/favicon.svg">. It shows in the browser tab and in bookmarks.'),
  fontes: () => t("Use uma ou duas fontes. Mais que isso pesa no celular e dilui a identidade — o padrão aqui é uma.", "Use one or two fonts. More than that is heavy on mobile and dilutes identity — the standard here is one."),
};

const norma = (x) => x.replace(/\+/g, " ").replace(/[\\"']/g, "").trim().toLowerCase();

/** As que o código importa: next/font e @fontsource. Só o `import`: arquivo que lê a fonte do disco para desenhar uma imagem não a manda para ninguém. */
function fontesImportadas(s) {
  const nomes = [];
  for (const m of s.matchAll(/import\s*\{([^{}]{1,500})\}\s*from\s*["']next\/font\/google["']/g)) for (const n of m[1].split(",")) nomes.push(n.trim().split(/\s+as\s+/)[0].replace(/_/g, " "));
  for (const m of s.matchAll(/(?:import|from|require\()\s*["']@fontsource(?:-variable)?\/([\w-]+)/g)) if (!/icon|symbol/.test(m[1])) nomes.push(m[1].replace(/-/g, " "));
  return nomes;
}
/** As famílias de fonte que o texto (HTML + CSS) manda o navegador baixar: Google Fonts e o espelho do Bunny, @font-face, Adobe, next/font e @fontsource. Fonte do sistema não conta.
 * Ignora as faces de *fallback* que Next/Nuxt geram para a MESMA fonte (ex.: "Inter Fallback") — não é tipografia a mais, é ajuste de salto de layout. */
export function familiasDeFonte(s) {
  const fam = new Set(), poe = (x) => { const n = norma(x); if (n && /[a-z]/.test(n) && !/\bfallback\b/.test(n)) fam.add(n); };
  for (const m of s.matchAll(/fonts\.bunny\.net\/css[^"'<>\s]*/gi)) for (const parte of /family=([^&"]+)/i.exec(m[0])?.[1].split("|") ?? []) poe(parte.split(":")[0].replace(/-/g, " "));
  fontesImportadas(s).forEach(poe);
  for (const m of s.matchAll(/fonts\.googleapis\.com[^"'<>\s]*/gi)) for (const f of m[0].matchAll(/family=([^&":]+)/gi)) for (const parte of f[1].split("|")) poe(parte);
  for (const m of s.matchAll(/@font-face\s*\{[^}]{0,2000}?font-family\s*:\s*["']?([^;"'}]+)/gi)) poe(m[1]);
  if (/use\.typekit\.net|typekit\.com|adobe-fonts/i.test(s)) fam.add("adobe");
  return fam;
}

/** A letra de código e de número alinhado não disputa com a do texto. */
// Letra só da marca ("Marca Loja", "Loja Logo") desenha o logotipo, não o texto.
const paraLer = (fam) => new Set([...fam].filter((n) => !/\b(?:mono|code|logo|logotipo|logotype)\b|^marca\b/i.test(n)));

function conta(x, n) {
  return x === n ? t("todas", "all") : `${x}/${n}`;
}

/** Na pasta: viewport e ícone por página de HTML; o número de fontes some HTML e CSS (aqui dá pra ler o CSS de verdade). */
export function aparencia(proj, cfg, rel, quem = { lista: [] }) {
  const aceito = cfg.aceitos ?? {};
  const paginas = paginasDoSite(proj), htmls = paginas.map(([, s]) => s);
  const ehSite = eSite(quem, htmls.length > 0);
  const soApp = !ehSite && quem.lista.some((x) => SO_APP.includes(x) || /extens/i.test(x));
  if (!ehSite || soApp) return; // app de celular, programa de PC ou extensão não vivem de uma página no navegador
  const g = GRUPO();

  if (htmls.length) {
    const maus = paginas.filter(([, s]) => !temViewport(s) && !soDesvia(s)).map(([f]) => f), sem = maus.length;
    if (!aceito["aparencia:viewport"]) rel.nota(g, "aparencia:viewport", t("Cada página se ajusta ao celular (viewport)", "Every page fits the phone (viewport)"), sem ? "avisa" : "ok", sem ? `${t(`${conta(sem, paginas.length)} sem a meta viewport`, `${conta(sem, paginas.length)} with no viewport meta`)}: ${maus.slice(0, 3).join(", ")}` : "", CONSERTO.viewport()).em(maus);
    const semIcone = htmls.every((s) => !TEM_ICONE.test(s)) && !proj.arquivos.some((f) => /(^|\/)(favicon\.(ico|png|svg)|apple-touch-icon\.png)$/i.test(f));
    if (!aceito["aparencia:favicon"]) rel.nota(g, "aparencia:favicon", t("Tem ícone na aba (favicon)", "Has a tab icon (favicon)"), semIcone ? "avisa" : "ok", semIcone ? t("nenhuma página aponta um ícone", "no page points to an icon") : "", CONSERTO.favicon());
  }

  // Conta o que uma página carrega, não a soma do projeto: três páginas com uma fonte cada não fazem ninguém baixar três.
  const folhas = proj.arquivos.filter((f) => /\.css$/i.test(f) && !DE_TESTE.test(f)), codigo = proj.arquivos.filter((f) => /\.(?:[mc]?[jt]sx?|vue|svelte|astro)$/.test(f) && !DE_TESTE.test(f)).map((f) => [f, proj.le(f)]);
  const acha = (c) => { const x = c.replace(/^(?:https?:\/\/[^/]+)?[./@~]*/, ""); return folhas.find((f) => f === x || f.endsWith(`/${x}`)); };
  // Arquivo de fonte minúsculo é o recorte de um logotipo, não uma letra a mais para o texto.
  const semLogo = (s) => s.replace(/@font-face\s*\{[^{}]{0,2000}\}/gi, (b) => { const u = /url\(\s*["']?([^"')?#]{1,300})/.exec(b)?.[1].replace(/^[./]*/, ""), f = u && proj.arquivos.find((x) => x === u || x.endsWith(`/${u}`)), n = f ? proj.tamanho(f) : 0; return n > 0 && n < 9_000 ? "" : b; });
  const le = (l) => semLogo([...new Set(l.filter(Boolean))].map((c) => proj.le(c)).join("\n"));
  const doCodigo = codigo.filter(([, s]) => /next\/font\/google|@fontsource|\.css["']/.test(s)).map(([f, s]) => [f, semComentario(s, f)]);
  const candidatas = [["", `${le(paginas.length ? doCodigo.flatMap(([, s]) => [...s.matchAll(/import\s*(?:[\w*{}\s,]{1,200}from\s*)?["']([^"']{1,300}\.css)["']/g)].map((m) => acha(m[1]))) : folhas.slice(0, 40))}\n${doCodigo.flatMap(([, s]) => fontesImportadas(s)).map((x) => `@font-face{font-family:${x}}`).join("\n")}`],
    ...paginas.map(([f, s]) => [f, `${semLogo(s)}\n${le([...s.matchAll(/<link\b[^<>]{0,600}?\shref=["']([^"'?#]{1,300}\.css)/gi)].map((m) => acha(m[1])))}`])];
  let fam = new Set(), onde = "";
  for (const [f, s] of candidatas) { const x = paraLer(familiasDeFonte(s)); if (x.size > fam.size) { fam = x; onde = f; } }
  if (!aceito["aparencia:fontes"]) rel.nota(g, "aparencia:fontes", t("Uma ou duas fontes (uma identidade)", "One or two fonts (one identity)"), fam.size <= 2 ? "ok" : "avisa", fam.size <= 2 ? "" : t(`${fam.size} fontes carregadas${onde ? ` em ${onde}` : ""}: ${[...fam].slice(0, 6).join(", ")}`, `${fam.size} fonts loaded${onde ? ` in ${onde}` : ""}: ${[...fam].slice(0, 6).join(", ")}`), CONSERTO.fontes());
}

/** No ar: lê a home. Viewport e ícone são certos; o número de fontes conta só o que a home carrega direto (fonte vinda de CSS externo não entra, então nunca acusa à toa). */
export async function aparenciaNoAr({ home, local, base, pega }, rel) {
  if (!home || local) return; // site local de desenvolvimento não precisa de polimento
  const g = GRUPO();
  rel.nota(g, "aparencia:viewport", t("A home se ajusta ao celular (viewport)", "The home fits the phone (viewport)"), temViewport(home) ? "ok" : "avisa", temViewport(home) ? "" : t("sem a meta viewport", "no viewport meta"), CONSERTO.viewport());
  // Sem a etiqueta, o navegador pede /favicon.ico sozinho: se ele existe, a aba tem ícone.
  const ico = TEM_ICONE.test(home) || !pega ? null : await pega(new URL("/favicon.ico", base).href), tem = TEM_ICONE.test(home) || (ico?.s === 200 && !/html/i.test(ico.h.get("content-type") ?? "") && !/^\s*</.test(ico.t ?? ""));
  if (!ico?.barrado) rel.nota(g, "aparencia:favicon", t("Tem ícone na aba (favicon)", "Has a tab icon (favicon)"), tem ? "ok" : "avisa", tem ? "" : t("a home não aponta um ícone", "the home points to no icon"), CONSERTO.favicon());
  const fam = paraLer(familiasDeFonte(home));
  if (fam.size > 2) rel.nota(g, "aparencia:fontes", t("Uma ou duas fontes (uma identidade)", "One or two fonts (one identity)"), "avisa", t(`${fam.size} fontes na home: ${[...fam].slice(0, 6).join(", ")}`, `${fam.size} fonts on the home: ${[...fam].slice(0, 6).join(", ")}`), CONSERTO.fontes());
}
