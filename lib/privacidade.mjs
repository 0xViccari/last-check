// Legal (identificação e LGPD): o que dá para conferir por fora. Não diz que você está conforme a lei —
// isso é jurídico. Diz se dá para saber quem responde pelo site, se há política e termos, se avisa do rastreador
// e se dado pessoal não escapa pela URL ou pelo log. Nada trava: são ajustes, não vazamento de segredo.
import { casca } from "./achavel.mjs";
import { DE_TESTE, mesmoSite, opcoes, t } from "./base.mjs";
import { quais, rastreio } from "./rastreio.mjs";
import { cnpjDeVariavel, leis, temCnpj, temEndereco } from "./leis.mjs";

const CODIGO = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|php|py|rb|html?|ejs|hbs|liquid|go)$/i;
const TEMPLATE = /\.(html?|vue|svelte|astro|jsx|tsx|ejs|hbs|liquid|php|erb)$/i; // onde form e rodapé moram (não .mjs: a ferramenta não casa com o próprio regex)
const PAGINA = /\.(html?|vue|svelte|astro|jsx|tsx|ejs|hbs|liquid|php|erb)$/i;
// Rastreador que depende de cookie: a ANPD recomenda deixar recusar antes; na União Europeia é lei. Plausible, Umami e afins não entram.
const RASTREIO = { test: (s) => quais(s).length > 0 };
const CONSENT = /cookie[-\s]?consent|cookiebot|onetrust|osano|tarteaucitron|consentmanager|\bklaro\b|cookieyes|aceitar cookies|gerenciar cookies|recusar cookies|rejeitar cookies|prefer[eê]ncias de cookies|accept (?:all )?cookies|reject (?:all )?cookies|gtag\s*\(\s*['"]consent['"]/i; // a sigla LGPD no rodapé não é aviso
/** Rota montada pelo código: link("privacidade"), urlDe(i, "pt", "termos"). A palavra solta não conta: "termos" pode ser termo de busca. */
const rota = (nomes) => new RegExp("\\b(?:href|link|url|rota|route|path|navigate)\\w*\\s*[(=:][^)\\n]{0,60}[\"'`/](?:" + nomes + ")[\"'`]", "i");
const ROTA_POLITICA = rota("(?:politica-de-)?privacidade|privacy(?:-policy)?"), ROTA_TERMOS = rota("termos(?:-de-uso)?|terms(?:-of-(?:use|service))?");
const POLITICA = /privacidade|privacy[-\s]?policy|pol[íi]tica-de-privacidade|\/privacy\b|data-protection|protecao-de-dados/i;
const TERMOS = /termos[-\s]?de[-\s]?uso|termos-de-uso|\/termos\b|terms[-\s]?of[-\s]?(?:use|service)|\/terms\b/i;
// Quem responde pelo site: CNPJ, endereço (CEP) e um contato.
const CONTATO = /mailto:|tel:|wa\.me\/|api\.whatsapp|fale[-\s]?conosco|\bcontato\b|\+?55\s*\(?\d{2}\)?\s*9?\d{4}[-\s]?\d{4}/i;
// Loja: o CDC (Decreto 7.962) pede CNPJ e endereço à mostra.
const LOJA = /adicionar ao carrinho|add[-\s]?to[-\s]?cart|finalizar compra|comprar agora|meu carrinho|ir para (?:o )?checkout|data-(?:cart|add-to-cart)|class=["'][^"']*\b(?:cart|carrinho|add-to-cart)\b/i;
/** Também vende quem mostra preço e um botão de assinar ou contratar. */
const vende = (s) => LOJA.test(s) || (/R\$\s*\d/.test(s) && /<(?:a|button)\b[^<>]{0,1000}>\s*(?:<span[^<>]{0,300}>\s*)?(?:assinar|assine|contratar|contrate|comprar)\b/i.test(s));
// Dado que não pode viajar à mostra: credencial e documento. E-mail sozinho é comum e legítimo, fica de fora.
const SENSIVEL = /\b(senha|password|cpf|cnpj|secret|api[_-]?key|authorization|access[_-]?token|private[_-]?key)\b/i;
const PII_NA_URL = /["'`](?!otpauth:)[^"'`\s]*\?[^"'`]*\b(?:senha|password|cpf|cnpj|secret|access[_-]?token)=(?:\$\{|\{|<\?|%s|["'`]\s*[+.])/i; // o valor vem de variável; "?senha=nova" é aviso de tela, não dado
/** As outras duas formas: o endereço está numa variável (`${url}&access_token=${t}`), ou a chave entra no dicionário que vira endereço (Python). */
// `api_key=` fica de fora: chave de mapa e de catálogo vai na URL por regra do serviço.
const CHAVE_NA_URL = /["'`][^"'`\n]{0,200}[?&](?:access[_-]?token|client[_-]?secret|secret|senha|password)=(?:\$\{|\{|%s|["'`]\s*[+.])/i, CHAVE_NO_DICIONARIO = /\bparams\s*=\s*(?:dict\s*\(|\{)[^\n]{0,300}\b(?:access_token|api_key|client_secret|password)["']?\s*[=:]/i;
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
  id: (t) => t("Mostre no rodapé quem responde: razão social e CNPJ (ou seu nome e CPF, se vende como pessoa), endereço e um contato. Loja precisa dos três à vista (Decreto 7.962/2013, art. 2º).", "Show in the footer who is responsible: company id and name, an address and a contact. In Brazil a store must show all three."),
  termos: (t) => t("Publique os termos de uso e ligue-os no rodapé e no cadastro.", "Publish terms of use and link them in the footer and at sign-up."),
  politica: (t) => t("Publique uma página de política de privacidade e ligue-a no rodapé e nos formulários.", "Publish a privacy policy page and link it in the footer and on forms."),
  cookie: (t) => t("Você usa um rastreador com cookie. Mostre um aviso que deixa recusar antes de carregá-lo: é o que a ANPD recomenda no Brasil, e é lei para quem atende a Europa.", "You use a cookie-based tracker. Show a notice that lets people refuse before it loads: recommended in Brazil, mandatory in the EU."),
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

/** Nota de identificação: loja mostra CNPJ, endereço e contato; site que coleta dado, ao menos um contato. */
function notaId(rel, { loja, coleta, txt, rotaTermos, naPasta, cortou = false, br = true }, aceito) {
  if (aceito["legal:id"]) return;
  const cnpj = temCnpj(txt) || /\bCPF\b(?:<\/?\w{1,10}>|[^\w<]){0,12}\d{3}\.\d{3}\.\d{3}-\d{2}/i.test(txt) || (naPasta && cnpjDeVariavel(txt)), endereco = temEndereco(txt) || (naPasta && /\{[^{}\n]{0,60}(?:endereco|address|cep)\w*\s*\}/i.test(txt)), contato = CONTATO.test(txt);
  const falta = loja && br ? [!cnpj && t("CNPJ", "company id"), !endereco && t("endereço", "address"), !contato && t("contato", "contact")].filter(Boolean) : coleta && !contato && !(cnpj || endereco) ? [t("CNPJ, endereço ou contato", "company id, address or contact")] : [];
  // Página que não vende nem coleta não deve nada; sem identificação nenhuma, também não ganha um certo.
  if (falta.length && cortou) return rel.nota(GRUPO(), "legal:id", t("Mostra quem responde pelo site", "Shows who is responsible"), "avisa", t(`não conferi: são páginas demais e, nas que li, não achei ${falta.join(", ")}`, `not checked: too many pages and, in the ones read, no ${falta.join(", ")}`), t("Confira no rodapé do site no ar.", "Check the footer of the live site."), true);
  if (falta.length || cnpj || endereco || contato) rel.nota(GRUPO(), "legal:id", t("Mostra quem responde pelo site", "Shows who is responsible"), falta.length ? "avisa" : "ok", falta.length ? `${loja && br ? t("loja sem", "store with no") : t("sem", "no")} ${falta.join(", ")}${loja && br ? t(" à vista", " shown") : ""}` : "", C.id(t));
  if ((loja || coleta) && !aceito["legal:termos"]) rel.nota(GRUPO(), "legal:termos", t("Tem termos de uso", "Has terms of use"), TERMOS.test(txt) || rotaTermos ? "ok" : "avisa", TERMOS.test(txt) || rotaTermos ? "" : t("não achei", "not found"), C.termos(t));
}

/** Página que se declara em outra língua. Sem declaração, vale a língua de quem roda. */
const ESTRANGEIRO = /<html[^>]{0,200}\slang=["'{]{1,2}(?!pt)[a-z]{2}\b/i;
/** As leis daqui valem para quem vende aqui: preço em real, página em português ou CNPJ. */
const brasil = (s) => /R\$\s*\d|lang=["']pt-?BR|\bCNPJ\b|\bCPF\b/i.test(s) || (/lang=["']pt["']/i.test(s) && !/€|\bNIF\b/.test(s));

/** A página pede algum dado: formulário, campo de e-mail, telefone ou senha, ou a porta de entrada da conta. Vale igual nos arquivos e no ar. */
const PEDE_DADO = /\btype=["']?(?:email|tel|password)\b|<a\b[^<>]{0,2000}\shref=["'][^"']*\/(?:login|entrar|cadastro|signup|sign-?in|sign-?up|register|registrar|criar-conta)\b/i;
/** Campo que não diz quem a pessoa é: data, número, marcação, busca. */
const CAMPO_NEUTRO = /\btype=["']?(?:date|month|time|number|range|search|hidden|checkbox|radio|submit|button|reset|image)\b|\bname=["']?(?:q|s|search|busca|buscar|query|pesquisa|pergunta|termo)["'\s/>]/i;
/** Busca ou escolha de datas também é formulário, mas não coleta dado de ninguém. Na dúvida (campo de texto solto, componente, formulário sem fim) conta como quem coleta. */
function pedeDado(s) {
  if (PEDE_DADO.test(s)) return true;
  for (let i = s.search(/<form\b/i); i >= 0;) {
    const fim = s.slice(i).search(/<\/form/i); if (fim < 0) return true;
    const f = s.slice(i, i + fim), campos = f.match(/<input\b[^<>]*/gi) ?? [];
    if (/<textarea\b|<[A-Z]/.test(f) || campos.some((c) => !CAMPO_NEUTRO.test(`${c}>`)) || (!campos.length && !/^<form\b[^<>]*\bmethod=["']?get\b/i.test(f))) return true;
    const resto = s.slice(i + fim).search(/<form\b/i); i = resto < 0 ? -1 : i + fim + resto;
  }
  return false;
}

/** Na pasta. Roda se o projeto tem páginas ou coleta dado de alguém. */
export function privacidade(proj, cfg, rel, quem = {}) {
  const aceito = cfg.aceitos ?? {};
  const paginas = proj.arquivos.filter((f) => PAGINA.test(f) && !DE_TESTE.test(f));
  let txt = "", cortou = false; // o rodapé pode estar em qualquer página: as que costumam dizer quem responde vêm primeiro
  const DIZ_QUEM = /footer|rodap|layout|contat|contact|sobre|about|termos|terms|priva|legal/i;
  for (const f of [...paginas].sort((a, b) => DIZ_QUEM.test(b) - DIZ_QUEM.test(a))) { if (txt.length > 5_000_000) { cortou = true; break; } txt += `${proj.le(f)}\n`; }
  const temForm = proj.arquivos.some((f) => TEMPLATE.test(f) && !DE_TESTE.test(f) && pedeDado(proj.le(f)));
  const deApp = /\.(html?|vue|svelte|astro|jsx|tsx|ts|js|php|erb|ejs|hbs|liquid)$/i;
  const rastreia = proj.arquivos.some((f) => deApp.test(f) && !DE_TESTE.test(f) && RASTREIO.test(proj.le(f)));
  const loja = quem.pagamento || vende(txt);
  const coleta = loja || quem.login || quem.ia || quem.envio || temForm || rastreia;
  if (!coleta && !paginas.length) return; // biblioteca ou CLI: não há a quem responder
  const g = GRUPO();

  notaId(rel, { loja, coleta, txt, rotaTermos: !!achaNoCodigo(proj, ROTA_TERMOS), naPasta: true, cortou, br: opcoes.en ? brasil(txt) : !ESTRANGEIRO.test(txt) || brasil(txt) }, aceito);
  // O código inteiro só serve para achar o que existe (uma rota de cancelar, um texto de reembolso), nunca para acusar.
  const codigo = proj.arquivos.filter((f) => CODIGO.test(f) && !DE_TESTE.test(f)).slice(0, 3000).map((f) => proj.le(f)).join("\n").slice(0, 20_000_000);
  if (paginas.length) leis({ html: txt, codigo, loja, br: brasil(txt) }, cfg, rel);

  const temPol = proj.arquivos.some((f) => POLITICA.test(f) && !DE_TESTE.test(f)) || achaNoCodigo(proj, new RegExp(`href=["'][^"']*(?:${POLITICA.source})`, "i")) || achaNoCodigo(proj, ROTA_POLITICA);
  if (coleta && !aceito["lgpd:politica"]) rel.nota(g, "lgpd:politica", t("Tem política de privacidade", "Has a privacy policy"), temPol ? "ok" : "avisa", temPol ? "" : t("não achei a página nem o link", "no page or link found"), C.politica(t));

  if (coleta && !aceito["lgpd:cookie"]) {
    const consent = achaNoCodigo(proj, CONSENT);
    rel.nota(g, "lgpd:cookie", t("Avisa antes de rastrear", "Warns before tracking"), !rastreia || consent ? "ok" : "avisa", !rastreia ? t("não se aplica: não usa rastreador com cookie", "does not apply: no cookie tracker") : "", C.cookie(t));
  }
  if (rastreia) {
    const com = proj.arquivos.filter((f) => deApp.test(f) && !DE_TESTE.test(f) && RASTREIO.test(proj.le(f))), ehPagina = (f) => /\.(?:html?|php|erb|ejs|hbs|liquid)$/i.test(f);
    rastreio({ grupo: g, paginas: com.filter(ehPagina).map((f) => [f, proj.le(f)]), escondido: com.filter((f) => !ehPagina(f)), aceito }, rel);
  }

  const onde = [...new Set([PII_NA_URL, CHAVE_NA_URL].flatMap((re) => achaNoCodigoLinha(proj, re)).concat(achaNoCodigoLinha(proj, CHAVE_NO_DICIONARIO, undefined, /urlencode|requests\.get|httpx\.get|\.get\s*\(/), achaNoCodigoLinha(proj, NO_LOG, SENSIVEL)))];
  if (coleta && !aceito["lgpd:dado"]) rel.nota(g, "lgpd:dado", t("Nenhum dado pessoal na URL ou no log", "No personal data in the URL or the log"), onde.length ? "avisa" : "ok", `${onde.slice(0, 5).join(", ")}${onde.length > 5 ? t(` e mais ${onde.length - 5}`, ` and ${onde.length - 5} more`) : ""}`, C.dado(t)).em(onde);
}

/** Os arquivos com uma linha (fora de comentário) que casa `re` e, se dado, também `re2`. `junto`: o que o arquivo precisa ter em outro lugar. */
function achaNoCodigoLinha(proj, re, re2, junto) {
  const achou = [];
  for (const f of proj.arquivos) {
    if (!CODIGO.test(f) || DE_TESTE.test(f) || (re2 && /(^|\/)(?:scripts?|tools?|bin|seeds?)\//.test(f))) continue; // programa que a pessoa roda na mão escreve na tela dela, não no registro do servidor
    const s = proj.le(f); if (!s || s.length > 2_000_000 || (junto && !junto.test(s))) continue;
    for (const l of s.split("\n")) {
      const m = l.length < 2000 && !COMENTARIO.test(l) && !/otpauth:\/\//.test(l) && re.exec(l); // o QR do código em duas etapas leva o segredo de propósito, e nunca vira pedido
      if (m && (!re2 || re2.test(soDado(l.slice(m.index).split(/\)\s*;/)[0])))) { achou.push(f); break; } // só o que está dentro da chamada
    }
  }
  return achou;
}

/** No ar: lê a home e as páginas de política, termos, contato e troca que ela liga. São elas que guardam endereço e canal de contato. */
export async function privacidadeNoAr({ home, base, local, pega }, cfg, rel) {
  if (local || !home) return;
  const g = GRUPO(), aceito = cfg.aceitos ?? {}, loja = vende(home), links = new Map();
  for (const m of home.matchAll(/<a\b[^<>]{0,2000}?\shref=["']([^"'#]+)["'][^<>]{0,2000}>([^<]{0,80})/gi)) {
    const que = [["politica", POLITICA], ["termos", TERMOS], ["contato", /contato|contact|sobre|about|quem-somos|atendimento|suporte|fale/i], ["troca", /troca|devolu|reembolso|refund|garantia|arrependimento/i]].find(([k, re]) => !links.has(k) && (re.test(m[1]) || re.test(m[2]) || (k === "termos" && /^\s*termos\b|^\s*terms\b/i.test(m[2]))));
    if (que) try { const u = new URL(m[1].replace(/&amp;/g, "&"), base); if (u.hostname.replace(/^www\./, "") === new URL(base).hostname.replace(/^www\./, "")) links.set(que[0], u.href); } catch { /* endereço torto */ }
  }
  const lidas = new Map(); let barrou = false;
  for (const [k, u] of links) { let r = await pega(u); if (r.s >= 300 && r.s < 400) try { const para = new URL(r.h.get("location") ?? "/", u); if (mesmoSite(para, base)) r = await pega(para.href); } catch { /* endereço torto */ } if (r.barrado) { barrou = true; break; } lidas.set(k, r); }
  const tudo = [home, ...[...lidas.values()].filter((r) => r.s === 200).map((r) => r.t)].join("\n");
  // A mesma pergunta que se faz na pasta: a página pede algum dado? Página que só mostra não deve política nem termos. A que chega vazia não diz, então fica cobrada.
  const rastreia = RASTREIO.test(home), vazia = casca(home) && links.size === 0, coleta = !vazia && (loja || rastreia || pedeDado(home));
  // Página que nasce vazia, montada no navegador: daqui não dá para ver o rodapé dela. Dizer "não tem" seria chute.
  if (vazia && !aceito["lgpd:politica"]) rel.nota(g, "lgpd:politica", t("Liga para a política de privacidade", "Links to a privacy policy"), "avisa", t("não conferi: a página chega vazia e só se monta no navegador", "not checked: the page arrives empty and is built in the browser"), t("Teste também o repositório ou a pasta: ali dá para ver.", "Check the repository or the folder too: it is visible there."), true);
  notaId(rel, { loja, coleta, txt: tudo, rotaTermos: links.has("termos"), br: brasil(home) }, aceito);

  const pol = lidas.get("politica"), temLink = links.has("politica") || new RegExp(`href=["'][^"']*(?:${POLITICA.source})`, "i").test(home), quebrada = pol && pol.s >= 400;
  if (coleta && !aceito["lgpd:politica"]) rel.nota(g, "lgpd:politica", t("Liga para a política de privacidade", "Links to a privacy policy"), temLink && !quebrada ? "ok" : "avisa", !temLink ? t("não achei o link na home", "no link on the home page") : quebrada ? t(`o link responde ${pol.s}`, `the link answers ${pol.s}`) : "", C.politica(t));
  // Só dá para cobrar o canal quando o texto veio na página: política montada por JavaScript chega vazia.
  const lida = pol?.s === 200 ? pol.t.replace(/<[^<>]*>/g, " ") : "";
  if (lida.length > 1500 && !aceito["lgpd:canal"]) {
    const canal = /(?<![\w.+-])[\w.+-]{1,64}@[\w-]{1,63}\.[\w.]{2,}|mailto:|wa\.me\/|\[email.{0,3}protected\]|cdn-cgi\/l\/email-protection|href=["'][^"']*(?:contato|contact|suporte|lgpd|titular)/i.test(pol.t);
    rel.nota(g, "lgpd:canal", t("A política diz com quem falar sobre os dados", "The policy says who to contact about data"), canal ? "ok" : "avisa", canal ? "" : t("sem e-mail nem formulário", "no email or form"), t("Ponha na política um e-mail ou formulário para a pessoa pedir, corrigir ou apagar os dados dela (LGPD, arts. 18 e 41).", "Add an email or form to the policy so people can request, correct or delete their data."));
  }
  const consent = CONSENT.test(home);
  if (coleta && !aceito["lgpd:cookie"]) rel.nota(g, "lgpd:cookie", t("Avisa antes de rastrear", "Warns before tracking"), !rastreia || consent ? "ok" : "avisa", !rastreia ? t("não se aplica: não vi rastreador com cookie na home", "does not apply: no cookie tracker on the home page") : quais(home).join(", "), C.cookie(t));
  if (rastreia) rastreio({ grupo: g, paginas: [[new URL(base).pathname, home]], aceito }, rel);
  if (!barrou) leis({ html: tudo, loja, br: brasil(home) }, cfg, rel);
}
