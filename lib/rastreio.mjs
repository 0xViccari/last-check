// Rastreador que depende de cookie: qual é, em que página está e se carrega antes de a pessoa dizer sim.
// Site sem nenhum está em ordem por não ter o que avisar. A ferramenta nunca pede para pôr um.
import { t } from "./base.mjs";

/** Os que gravam cookie ou seguem a pessoa entre sites. Plausible, Umami e afins não entram. */
export const RASTREADORES = [
  ["Google Tag Manager", /googletagmanager\.com\/(?:gtm|ns)|\bGTM-[A-Z0-9]{4,}\b/],
  ["Google Ads", /googleadservices\.com|googleads\.g\.doubleclick|["']AW-\d{6,}/],
  ["Google Analytics", /googletagmanager\.com\/gtag|google-analytics\.com|\bgtag\s*\(|\bga\s*\(\s*['"](?:create|send)/i],
  ["Meta Pixel", /connect\.facebook\.net|\bfbq\s*\(/i],
  ["Microsoft Clarity", /clarity\.ms/i],
  ["Hotjar", /static\.hotjar/i],
  ["TikTok Pixel", /analytics\.tiktok\.com|\bttq\.(?:load|page|track)\s*\(/i],
  ["LinkedIn", /snap\.licdn\.com|_linkedin_partner_id\s*=/i],
  ["Mixpanel", /cdn\.mxpnl|cdn\.mixpanel|\bmixpanel\.init\s*\(/i],
  ["PostHog", /\bposthog\.init\s*\(/i],
  ["FullStory", /fullstory\.com/i],
];
export const quais = (s) => RASTREADORES.filter(([, re]) => re.test(s)).map(([n]) => n);

/** Os mesmos, pelo pedido que o navegador fez. Carregar o programa do Google não conta: ele pode estar esperando o sim. */
const PEDIDOS = [
  ["Google Ads", /googleadservices\.com|googleads\.g\.doubleclick|google\.com\/(?:pagead|ccm)\//],
  ["Google Analytics", /google-analytics\.com\/(?:[gj]\/)?collect/],
  ["Meta Pixel", /connect\.facebook\.net|facebook\.com\/tr\b/],
  ["Microsoft Clarity", /\bclarity\.ms\//],
  ["Hotjar", /\.hotjar\.(?:com|io)\//],
  ["TikTok Pixel", /analytics\.tiktok\.com/],
  ["LinkedIn", /snap\.licdn\.com|px\.ads\.linkedin\.com/],
  ["Mixpanel", /cdn\.mxpnl|(?:api|cdn)[\w-]*\.mixpanel\.com/],
  ["PostHog", /\bi\.posthog\.com|app\.posthog\.com/],
  ["FullStory", /fullstory\.com/],
];
/** `gcs=G100`: o Google avisa que a pessoa ainda não aceitou e não grava nada. */
export function rastreadoresPedidos(urls, cookies = []) {
  const achou = new Set();
  for (const u of urls) for (const [n, re] of PEDIDOS) if (re.test(u) && !(/^Google/.test(n) && /[?&]gcs=G100\b/.test(u))) achou.add(n);
  if (cookies.some((c) => /^_ga(?:_|$)/.test(c))) achou.add("Google Analytics");
  if (cookies.some((c) => /^_gcl_/.test(c))) achou.add("Google Ads");
  return [...achou];
}

/** Programa de aviso que segura os outros sozinho, se for o primeiro da página. */
const SEGURA = /data-blockingmode=["']auto|cdn-cookieyes\.com|otautoblock|usercentrics[^"']*autoblocker/i;
/** O Google começa com tudo negado e só grava depois do sim (modo de consentimento). */
const NEGADO = /gtag\s*\(\s*['"]consent['"]\s*,\s*['"]default['"][^)]{0,600}['"]denied['"]/i;
/** `type="text/plain"`: o navegador não roda; quem roda é o aviso, depois do sim. */
const PARADO = /\stype\s*=\s*["']?(?:text\/plain|text\/partytown-wait|application\/consent)/i;

/** Os rastreadores que a própria página já manda carregar, sem esperar resposta. */
export function antesDoSim(html) {
  const achou = new Set();
  let negado = false;
  for (let i = html.search(/<script\b/i); i >= 0;) {
    const abre = html.indexOf(">", i); if (abre < 0) break;
    let fim = html.indexOf("</script", abre); if (fim < 0) fim = html.length;
    const etiqueta = html.slice(i, abre + 1), dentro = html.slice(abre + 1, Math.min(fim, abre + 200_000));
    if (SEGURA.test(etiqueta)) return [];
    if (NEGADO.test(dentro)) negado = true;
    // Função que só roda ao tocar em "aceitar" traz o nome do rastreador, mas não o carrega.
    const espera = /addEventListener\s*\(\s*["'](?:click|submit)|\.onclick\s*=|localStorage\.getItem\s*\(\s*["'][^"']*(?:consent|cookie|lgpd)|\bconsent\w*\s*(?:===?|&&|\?)/i.test(dentro);
    if (!PARADO.test(etiqueta) && !espera) for (const n of quais(etiqueta + dentro)) if (!(negado && /^Google/.test(n))) achou.add(n);
    const resto = html.slice(fim).search(/<script\b/i); i = resto < 0 ? -1 : fim + resto;
  }
  return [...achou];
}

const conserto = () => t("Só carregue o rastreador depois que a pessoa aceitar: deixe o script com `type=\"text/plain\"` e ligue no clique do aviso. No Google, comece com `gtag('consent', 'default', {…: 'denied'})`.", "Load the tracker only after the person accepts: keep the script as `type=\"text/plain\"` and turn it on from the notice. For Google, start with `gtag('consent', 'default', {…: 'denied'})`.");

/**
 * `paginas`: [[onde, html]]. `escondido`: arquivos de código com rastreador que não são página (não dá para ver quando rodam).
 * Sem rastreador não há nota: `lgpd:cookie` já diz que não se aplica.
 */
export function rastreio({ grupo, paginas, escondido = [], aceito = {} }, rel) {
  if (aceito["rastreio-antes"]) return;
  const item = t("Rastreador só carrega depois do sim", "Trackers load only after consent");
  const ruins = paginas.map(([onde, html]) => [onde, antesDoSim(html)]).filter(([, n]) => n.length);
  if (ruins.length) {
    const nomes = [...new Set(ruins.flatMap(([, n]) => n))].join(", ");
    rel.nota(grupo, "rastreio-antes", item, "avisa", `${nomes}: ${ruins.slice(0, 5).map(([o]) => o).join(", ")}${ruins.length > 5 ? t(` e mais ${ruins.length - 5}`, ` and ${ruins.length - 5} more`) : ""}`, conserto()).em(ruins.map(([o]) => o));
  } else if (escondido.length) {
    rel.nota(grupo, "rastreio-antes", item, "avisa", t(`não conferi: o rastreador é ligado pelo código (${escondido.slice(0, 3).join(", ")}), e só abrindo o site dá para ver quando`, `not checked: the tracker is started by code (${escondido.slice(0, 3).join(", ")}), and only opening the site shows when`), conserto(), true).em(escondido);
  } else if (paginas.some(([, h]) => quais(h).length)) rel.nota(grupo, "rastreio-antes", item, "ok");
}
