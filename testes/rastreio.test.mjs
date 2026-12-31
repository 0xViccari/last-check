import assert from "node:assert/strict";
import { test } from "node:test";
import { Relatorio } from "../lib/base.mjs";
import { antesDoSim, quais } from "../lib/rastreio.mjs";
import { privacidade, privacidadeNoAr } from "../lib/privacidade.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";

const GA = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-1"></script><script>gtag("config","G-1")</script>';
const AVISO = "<button>Recusar cookies</button>";
const pagina = (x) => `<html lang="pt-BR"><body><form><input name="email"></form>${x}</body></html>`;
const pasta = (arqs, cfg = {}) => { const r = new Relatorio(); privacidade(new ProjetoMemoria(arqs), cfg, r); return (id) => r.itens.find((i) => i.id === id); };

test("cada rastreador é reconhecido pelo nome; medidor sem cookie e texto que só cita o nome, não", () => {
  for (const [s, n] of [[GA, "Google Analytics"], ["https://www.googletagmanager.com/gtm.js?id=GTM-ABCD12", "Google Tag Manager"], ["gtag('config', 'AW-123456789')", "Google Ads"], ["fbq('init','1')", "Meta Pixel"], ["https://www.clarity.ms/tag/x", "Microsoft Clarity"], ["https://static.hotjar.com/c/x.js", "Hotjar"], ["https://analytics.tiktok.com/i18n/pixel/events.js", "TikTok Pixel"], ["https://snap.licdn.com/li.lms-analytics/insight.min.js", "LinkedIn"], ["posthog.init('phc_x')", "PostHog"], ["mixpanel.init('x')", "Mixpanel"]]) assert.ok(quais(s).includes(n), n);
  for (const s of ["https://plausible.io/js/script.js", "https://cloud.umami.is/script.js", "Este site não usa Google Analytics nem Meta Pixel.", "import posthog from 'posthog-js'", 'placeholder="GTM-XXXXXXX"']) assert.deepEqual(quais(s), [], s);
});

test("TikTok e PostHog também pedem aviso; endereço só liberado na CSP não é rastreador", () => {
  for (const s of ["https://analytics.tiktok.com/i18n/pixel/events.js", "posthog.init('phc_x')"]) assert.equal(pasta({ "index.html": pagina(`<script>${s}</script>`) })("lgpd:cookie").nivel, "avisa", s);
  assert.match(pasta({ "index.html": pagina("oi"), "csp.js": 'export const csp = "script-src https://www.googletagmanager.com";' })("lgpd:cookie").detalhe, /não se aplica/);
});

test("carrega direto: acusa, mesmo com o aviso na tela", () => {
  assert.deepEqual(antesDoSim(pagina(AVISO + GA)), ["Google Analytics"]);
  const i = pasta({ "index.html": pagina(AVISO + GA), "sobre.html": pagina("oi") })("rastreio-antes");
  assert.equal(i.nivel, "avisa"); assert.match(i.detalhe, /Google Analytics: index\.html$/); assert.deepEqual(i.lugares, [{ onde: "index.html" }]);
});

test("esperando o sim, passa: script parado, modo de consentimento, aviso que segura e carga no clique", () => {
  for (const x of [
    '<script type="text/plain" data-category="medir" src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>',
    `<script>gtag('consent','default',{ad_storage:'denied',analytics_storage:'denied'})</script>${GA}`,
    `<script src="https://consent.cookiebot.com/uc.js" data-blockingmode="auto"></script>${GA}`,
    "<script>botao.addEventListener('click', () => fbq('init','1'))</script>",
    "<script>if (localStorage.getItem('cookie-ok')) fbq('init','1')</script>",
  ]) { assert.deepEqual(antesDoSim(pagina(x)), [], x); assert.equal(pasta({ "index.html": pagina(AVISO + x) })("rastreio-antes").nivel, "ok", x); }
  assert.deepEqual(antesDoSim(pagina(`<script>gtag('consent','default',{ad_storage:'denied'})</script><script>fbq('init','1')</script>`)), ["Meta Pixel"], "o modo do Google não segura o da Meta");
});

test("sem rastreador: não se aplica, e nunca vira falha nem pedido para pôr um", () => {
  const i = pasta({ "index.html": pagina("oi") });
  assert.equal(i("rastreio-antes"), undefined); assert.equal(i("lgpd:cookie").nivel, "ok"); assert.match(i("lgpd:cookie").detalhe, /^não se aplica/);
});

test("ligado pelo código: diz que não conferiu, em vez de aprovar", () => {
  const i = pasta({ "index.html": pagina(AVISO), "app.js": "export const mede = () => fbq('init','1');" })("rastreio-antes");
  assert.equal(i.nivel, "avisa"); assert.equal(i.duvida, true); assert.match(i.detalhe, /não conferi.*app\.js/);
  assert.equal(pasta({ "index.html": pagina(AVISO), "app.js": "fbq('init','1')" }, { aceitos: { "rastreio-antes": "só liga no clique" } })("rastreio-antes"), undefined);
});

test("no ar: a página diz qual rastreador e onde", async () => {
  const ve = async (home) => { const r = new Relatorio(); await privacidadeNoAr({ home, base: "https://a.com.br/", pega: async () => ({ s: 404, t: "", h: new Headers() }) }, {}, r); return r.itens.find((i) => i.id === "rastreio-antes"); };
  assert.match((await ve(pagina(GA))).detalhe, /^Google Analytics: \/$/); assert.equal(await ve(pagina("oi")), undefined);
});

test("página feita para travar não trava", () => {
  const antes = Date.now();
  antesDoSim("<script ".repeat(60_000)); antesDoSim(`<script>${"gtag('consent','default',".repeat(30_000)}</script>`); antesDoSim("<script></script>".repeat(40_000));
  assert.ok(Date.now() - antes < 2500, `${Date.now() - antes} ms`);
});

test("avisar o Google do sim ou do não, sozinho, não é rastrear", () => {
  assert.deepEqual(quais("gtag('consent', 'default', { ad_storage: 'denied' })"), []);
  assert.deepEqual(quais("gtag('consent', 'default', {}); gtag('config', 'G-ABC')"), ["Google Analytics"]);
});
