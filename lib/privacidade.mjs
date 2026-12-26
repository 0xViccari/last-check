// Legal (identificação e LGPD): o que dá para conferir por fora. Não diz que você está conforme a lei —
// isso é jurídico. Diz se dá para saber quem responde pelo site, se há política e termos, se avisa do rastreador
// e se dado pessoal não escapa pela URL ou pelo log. Nada trava: são ajustes, não vazamento de segredo.
import { DE_TESTE, t } from "./base.mjs";

const CODIGO = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|php|py|rb|html?|ejs|hbs|liquid|go)$/i;
const TEMPLATE = /\.(html?|vue|svelte|astro|jsx|tsx|ejs|hbs|liquid|php|erb)$/i; // onde form e rodapé moram (não .mjs: a ferramenta não casa com o próprio regex)
const PAGINA = /\.(html?|vue|svelte|astro|jsx|tsx|php|erb)$/i;
// Rastreador que depende de cookie: usá-lo sem avisar é o ponto que a LGPD cobra. Plausible, Umami e afins não entram.
const RASTREIO = /googletagmanager\.com|gtag\s*\(|google-analytics\.com|\bga\s*\(\s*['"](?:create|send)|fbq\s*\(|connect\.facebook\.net|static\.hotjar|clarity\.ms|cdn\.mixpanel|fullstory\.com|snap\.licdn\.com|_linkedin_partner/i;
const CONSENT = /cookie[-\s]?consent|cookiebot|onetrust|osano|tarteaucitron|consentmanager|\bklaro\b|cookieyes|aceitar cookies|gerenciar cookies|política de cookies|lgpd/i;
/** Rota montada pelo código: link("privacidade"), urlDe(i, "pt", "termos"). A palavra solta não conta: "termos" pode ser termo de busca. */
const rota = (nomes) => new RegExp("\\b(?:href|link|url|rota|route|path|navigate)\\w*\\s*[(=:][^)\\n]{0,60}[\"'`/](?:" + nomes + ")[\"'`]", "i");
const ROTA_POLITICA = rota("(?:politica-de-)?privacidade|privacy(?:-policy)?"), ROTA_TERMOS = rota("termos(?:-de-uso)?|terms(?:-of-(?:use|service))?");
const POLITICA = /privacidade|privacy[-\s]?policy|pol[íi]tica-de-privacidade|\/privacy\b|data-protection|protecao-de-dados/i;
const TERMOS = /termos[-\s]?de[-\s]?uso|termos-de-uso|\/termos\b|terms[-\s]?of[-\s]?(?:use|service)|\/terms\b/i;
// Quem responde pelo site: CNPJ, endereço (CEP) e um contato.
const CNPJ = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b|\bCNPJ\b/i;
const CEP = /\bCEP\b|\b\d{5}-\d{3}\b/i;
const CONTATO = /mailto:|tel:|wa\.me\/|api\.whatsapp|fale[-\s]?conosco|\bcontato\b|\+?55\s*\(?\d{2}\)?\s*9?\d{4}[-\s]?\d{4}/i;
// Loja: o CDC (Decreto 7.962) pede CNPJ e endereço à mostra.
const LOJA = /adicionar ao carrinho|add[-\s]?to[-\s]?cart|finalizar compra|comprar agora|meu carrinho|ir para (?:o )?checkout|data-(?:cart|add-to-cart)|class=["'][^"']*\b(?:cart|carrinho|add-to-cart)\b/i;
// Dado que não pode viajar à mostra: credencial e documento. E-mail sozinho é comum e legítimo, fica de fora.
const SENSIVEL = /\b(senha|password|cpf|cnpj|secret|api[_-]?key|authorization|access[_-]?token|private[_-]?key)\b/i;
const PII_NA_URL = /["'`][^"'`\s]*\?[^"'`]*\b(?:senha|password|cpf|cnpj|secret|access[_-]?token)=(?:\$\{|\{|<\?|%s|["'`]\s*[+.])/i; // o valor vem de variável; "?senha=nova" é aviso de tela, não dado
const NO_LOG = /\b(?:console\.(?:log|info|debug|warn|error)|print|println!?|System\.out\.print\w*|fmt\.Print\w*|echo|var_dump|logger?\.\w+)\s*\(/i;
/** Tira do log o texto fixo e deixa o que muda: "CPF válido" é mensagem; cpf, ${cpf} e "cpf: " + x são dado. */
const ROTULO = /\b(?:senha|password|cpf|cnpj|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*(?:%\w|\{\})?\s*$/i;
const SO_RESPOSTA = /\?\s*(["'])[^"']*\1\s*:\s*(["'])[^"']*\2\s*$/; // guardou ? "ok" : "falhou" não mostra o valor
const soDado = (l) => l.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g, (s, i) => {
  const dentro = s.slice(1, -1);
  if (ROTULO.test(dentro) && /^\s*[,+.%]/.test(l.slice(i + s.length))) return dentro;
  return [" ", ...[...dentro.matchAll(/\{([^{}]*)\}|\$(\w+)/g)].map((m) => m[1] ?? m[2]).filter((v) => !SO_RESPOSTA.test(v)), " "].join(" ");
});
const COMENTARIO = /^\s*(\/\/|#|\*|<!--|--\s)/;
const GRUPO = () => t("Legal (identificação e LGPD)", "Legal (identity & privacy)");

const C = {
  id: (t) => t("Mostre no rodapé quem responde: CNPJ e razão social (ou seu nome), endereço e um contato. Loja precisa do CNPJ à mostra (CDC).", "Show in the footer who is responsible: company id and name, an address and a contact. A store must display its company id."),
  termos: (t) => t("Publique os termos de uso e ligue-os no rodapé e no cadastro.", "Publish terms of use and link them in the footer and at sign-up."),
  politica: (t) => t("Publique uma página de política de privacidade e ligue-a no rodapé e nos formulários.", "Publish a privacy policy page and link it in the footer and on forms."),
  cookie: (t) => t("Você usa um rastreador com cookie. Mostre um aviso que deixa recusar antes de carregá-lo.", "You use a cookie-based tracker. Show a notice that lets people refuse before it loads."),
  dado: (t) => t("Tire o dado pessoal da URL e do log: na URL fica no histórico e no servidor; no log, qualquer um que leia vê.", "Keep personal data out of URLs and logs: URLs are kept in history and by servers; anyone reading the log sees it."),
};

function achaNoCodigo(proj, re) {
  for (const f of proj.arquivos) {
    if (!CODIGO.test(f) || DE_TESTE.test(f)) continue;
    const s = proj.le(f);
    if (s && s.length <= 2_000_000 && re.test(s)) return f;
  }
  return "";
}

/** Nota de identificação: loja pede CNPJ; site que coleta dado pede ao menos um contato. */
function notaId(rel, { loja, coleta, txt, rotaTermos }, aceito) {
  if (aceito["legal:id"]) return;
  const temCNPJ = CNPJ.test(txt), temContato = CONTATO.test(txt);
  const temId = temCNPJ || (CEP.test(txt) && temContato);
  const falta = loja ? !temCNPJ : (coleta && !temId && !temContato);
  rel.nota(GRUPO(), "legal:id", t("Mostra quem responde pelo site", "Shows who is responsible"), falta ? "avisa" : "ok", falta ? (loja ? t("loja sem CNPJ à vista", "store with no company id shown") : t("sem CNPJ, endereço ou contato", "no company id, address or contact")) : "", C.id(t));
  if ((loja || coleta) && !aceito["legal:termos"]) rel.nota(GRUPO(), "legal:termos", t("Tem termos de uso", "Has terms of use"), TERMOS.test(txt) || rotaTermos ? "ok" : "avisa", TERMOS.test(txt) || rotaTermos ? "" : t("não achei", "not found"), C.termos(t));
}

/** Na pasta. Roda se o projeto tem páginas ou coleta dado de alguém. */
export function privacidade(proj, cfg, rel, quem = {}) {
  const aceito = cfg.aceitos ?? {};
  const paginas = proj.arquivos.filter((f) => PAGINA.test(f) && !DE_TESTE.test(f));
  let txt = ""; // o rodapé pode estar em qualquer página
  for (const f of paginas) { if (txt.length > 5_000_000) break; txt += `${proj.le(f)}\n`; }
  const temForm = proj.arquivos.some((f) => TEMPLATE.test(f) && !DE_TESTE.test(f) && /<form\b/i.test(proj.le(f)));
  const deApp = /\.(html?|vue|svelte|astro|jsx|tsx|ts|js|php|erb|ejs|hbs|liquid)$/i;
  const rastreia = proj.arquivos.some((f) => deApp.test(f) && !DE_TESTE.test(f) && RASTREIO.test(proj.le(f)));
  const loja = quem.pagamento || LOJA.test(txt);
  const coleta = quem.login || quem.pagamento || quem.ia || quem.envio || temForm || rastreia;
  if (!coleta && !paginas.length) return; // biblioteca ou CLI: não há a quem responder
  const g = GRUPO();

  notaId(rel, { loja, coleta, txt, rotaTermos: !!achaNoCodigo(proj, ROTA_TERMOS) }, aceito);

  const temPol = proj.arquivos.some((f) => POLITICA.test(f) && !DE_TESTE.test(f)) || achaNoCodigo(proj, new RegExp(`href=["'][^"']*(?:${POLITICA.source})`, "i")) || achaNoCodigo(proj, ROTA_POLITICA);
  if (coleta && !aceito["lgpd:politica"]) rel.nota(g, "lgpd:politica", t("Tem política de privacidade", "Has a privacy policy"), temPol ? "ok" : "avisa", temPol ? "" : t("não achei a página nem o link", "no page or link found"), C.politica(t));

  if (coleta && !aceito["lgpd:cookie"]) {
    const consent = achaNoCodigo(proj, CONSENT);
    rel.nota(g, "lgpd:cookie", t("Avisa antes de rastrear", "Warns before tracking"), !rastreia || consent ? "ok" : "avisa", !rastreia ? t("não usa rastreador com cookie", "no cookie tracker") : "", C.cookie(t));
  }

  const naUrl = achaNoCodigoLinha(proj, PII_NA_URL);
  const noLog = achaNoCodigoLinha(proj, NO_LOG, SENSIVEL);
  const onde = naUrl || noLog;
  if (coleta && !aceito["lgpd:dado"]) rel.nota(g, "lgpd:dado", t("Nenhum dado pessoal na URL ou no log", "No personal data in the URL or the log"), onde ? "avisa" : "ok", onde || "", C.dado(t));
}

/** Procura uma linha (fora de comentário) que casa `re` e, se dado, também `re2`. */
function achaNoCodigoLinha(proj, re, re2) {
  for (const f of proj.arquivos) {
    if (!CODIGO.test(f) || DE_TESTE.test(f)) continue;
    const s = proj.le(f); if (!s || s.length > 2_000_000) continue;
    for (const l of s.split("\n")) {
      const m = l.length < 2000 && !COMENTARIO.test(l) && re.exec(l);
      if (m && (!re2 || re2.test(soDado(l.slice(m.index).split(/\)\s*;/)[0])))) return f; // só o que está dentro da chamada
    }
  }
  return "";
}

/** No ar: lê a home. */
export function privacidadeNoAr({ home, local }, rel) {
  if (local || !home) return;
  const g = GRUPO(), texto = home.replace(/<[^>]+>/g, " ");
  const loja = LOJA.test(home) || LOJA.test(texto);
  notaId(rel, { loja, coleta: true, txt: home }, {});
  const temPol = new RegExp(`href=["'][^"']*(?:${POLITICA.source})`, "i").test(home) || POLITICA.test(texto);
  rel.nota(g, "lgpd:politica", t("Liga para a política de privacidade", "Links to a privacy policy"), temPol ? "ok" : "avisa", temPol ? "" : t("não achei o link na home", "no link on the home page"), C.politica(t));
  const rastreia = RASTREIO.test(home), consent = CONSENT.test(home);
  rel.nota(g, "lgpd:cookie", t("Avisa antes de rastrear", "Warns before tracking"), !rastreia || consent ? "ok" : "avisa", !rastreia ? t("não vi rastreador com cookie na home", "no cookie tracker on the home page") : "", C.cookie(t));
}
