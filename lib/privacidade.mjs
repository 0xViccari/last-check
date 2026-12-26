// Privacidade (sinais de LGPD): o que dá para conferir por fora. Não diz que você está conforme a lei —
// isso é jurídico. Diz se há política, se avisa do rastreador e se dado pessoal não escapa pela URL ou pelo log.
// Nada trava: são ajustes, não vazamento de segredo.
import { DE_TESTE, t } from "./base.mjs";

const CODIGO = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|php|py|rb|html?|ejs|hbs|liquid|go)$/i;
// Onde um formulário de verdade mora (não .mjs/.cjs, para a ferramenta não casar com o próprio código de regex).
const TEMPLATE = /\.(html?|vue|svelte|astro|jsx|tsx|ejs|hbs|liquid|php|erb)$/i;
// Rastreador que depende de cookie: usá-lo sem avisar é o ponto que a LGPD cobra. Plausible, Umami e afins não entram (não usam cookie).
const RASTREIO = /googletagmanager\.com|gtag\s*\(|google-analytics\.com|\bga\s*\(\s*['"](?:create|send)|fbq\s*\(|connect\.facebook\.net|static\.hotjar|clarity\.ms|cdn\.mixpanel|fullstory\.com|snap\.licdn\.com|_linkedin_partner/i;
const CONSENT = /cookie[-\s]?consent|cookiebot|onetrust|osano|tarteaucitron|consentmanager|\bklaro\b|cookieyes|aceitar cookies|gerenciar cookies|política de cookies|lgpd/i;
const POLITICA = /privacidade|privacy[-\s]?policy|pol[íi]tica-de-privacidade|\/privacy\b|data-protection|protecao-de-dados/i;
// Dado que não pode viajar à mostra: credencial e documento. E-mail sozinho é comum e legítimo, então fica de fora.
const SENSIVEL = /\b(senha|password|cpf|cnpj|secret|api[_-]?key|authorization|access[_-]?token|private[_-]?key)\b/i;
const PII_NA_URL = /["'`][^"'`\s]*\?[^"'`]*\b(?:senha|password|cpf|cnpj|secret|api[_-]?key|access[_-]?token)=/i;
const NO_LOG = /\b(?:console\.(?:log|info|debug|warn|error)|print|println!?|System\.out\.print\w*|fmt\.Print\w*|echo|var_dump|logger?\.\w+)\s*\(/i;
const COMENTARIO = /^\s*(\/\/|#|\*|<!--|--\s)/;

const C = {
  politica: (t) => t("Publique uma página de política de privacidade e ligue-a no rodapé e nos formulários.", "Publish a privacy policy page and link it in the footer and on forms."),
  cookie: (t) => t("Você usa um rastreador com cookie. Mostre um aviso que deixa recusar antes de carregá-lo.", "You use a cookie-based tracker. Show a notice that lets people refuse before it loads."),
  dado: (t) => t("Tire o dado pessoal da URL e do log: na URL fica no histórico e no servidor; no log, qualquer um que leia o log vê.", "Keep personal data out of URLs and logs: URLs are kept in history and by servers; anyone reading the log sees it."),
};

function achaNoCodigo(proj, re, { emComentario = true } = {}) {
  for (const f of proj.arquivos) {
    if (!CODIGO.test(f) || DE_TESTE.test(f)) continue;
    const s = proj.le(f);
    if (!s || s.length > 2_000_000) continue;
    if (emComentario) { if (re.test(s)) return f; continue; }
    for (const l of s.split("\n")) { if (l.length < 2000 && !COMENTARIO.test(l) && re.test(l)) return f; }
  }
  return "";
}

/** Na pasta. Só roda se o projeto coleta dado de alguém (login, pagamento, IA, upload, formulário ou rastreador). */
export function privacidade(proj, cfg, rel, quem = {}) {
  const aceito = cfg.aceitos ?? {};
  const temForm = proj.arquivos.some((f) => TEMPLATE.test(f) && !DE_TESTE.test(f) && /<form\b/i.test(proj.le(f)));
  const deApp = /\.(html?|vue|svelte|astro|jsx|tsx|ts|js|php|erb|ejs|hbs|liquid)$/i; // onde rastreador de verdade mora (sem .mjs)
  const rastreia = proj.arquivos.some((f) => deApp.test(f) && !DE_TESTE.test(f) && RASTREIO.test(proj.le(f)));
  const coleta = quem.login || quem.pagamento || quem.ia || quem.envio || temForm || rastreia;
  if (!coleta) return;
  const g = t("Privacidade (sinais de LGPD)", "Privacy (LGPD signals)");

  const temPol = proj.arquivos.some((f) => POLITICA.test(f) && !DE_TESTE.test(f)) || achaNoCodigo(proj, new RegExp(`href=["'][^"']*(?:${POLITICA.source})`, "i"));
  if (!aceito["lgpd:politica"]) rel.nota(g, "lgpd:politica", t("Tem política de privacidade", "Has a privacy policy"), temPol ? "ok" : "avisa", temPol ? "" : t("não achei a página nem o link", "no page or link found"), C.politica(t));

  if (!aceito["lgpd:cookie"]) {
    const consent = achaNoCodigo(proj, CONSENT);
    rel.nota(g, "lgpd:cookie", t("Avisa antes de rastrear", "Warns before tracking"), !rastreia || consent ? "ok" : "avisa", !rastreia ? t("não usa rastreador com cookie", "no cookie tracker") : "", C.cookie(t));
  }

  const naUrl = achaNoCodigo(proj, PII_NA_URL, { emComentario: false });
  const noLog = (() => {
    for (const f of proj.arquivos) {
      if (!CODIGO.test(f) || DE_TESTE.test(f)) continue;
      const s = proj.le(f); if (!s || s.length > 2_000_000) continue;
      for (const l of s.split("\n")) if (l.length < 2000 && !COMENTARIO.test(l) && NO_LOG.test(l) && SENSIVEL.test(l)) return f;
    }
    return "";
  })();
  const onde = naUrl || noLog;
  if (!aceito["lgpd:dado"]) rel.nota(g, "lgpd:dado", t("Nenhum dado pessoal na URL ou no log", "No personal data in the URL or the log"), onde ? "avisa" : "ok", onde || "", C.dado(t));
}

/** No ar: link para a política na home e rastreador sem aviso. */
export function privacidadeNoAr({ home, local }, rel) {
  if (local || !home) return;
  const g = t("Privacidade (sinais de LGPD)", "Privacy (LGPD signals)");
  const temPol = new RegExp(`href=["'][^"']*(?:${POLITICA.source})`, "i").test(home) || POLITICA.test(home.replace(/<[^>]+>/g, " "));
  rel.nota(g, "lgpd:politica", t("Liga para a política de privacidade", "Links to a privacy policy"), temPol ? "ok" : "avisa", temPol ? "" : t("não achei o link na home", "no link on the home page"), C.politica(t));
  const rastreia = RASTREIO.test(home), consent = CONSENT.test(home);
  rel.nota(g, "lgpd:cookie", t("Avisa antes de rastrear", "Warns before tracking"), !rastreia || consent ? "ok" : "avisa", !rastreia ? t("não vi rastreador com cookie na home", "no cookie tracker on the home page") : "", C.cookie(t));
}
