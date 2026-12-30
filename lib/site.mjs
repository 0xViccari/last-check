// O que está no ar, visto de fora. Só GET em páginas que um navegador abriria: nunca ataca, nunca envia formulário.
import dnsNode from "node:dns/promises";
import { achavelNoAr } from "./achavel.mjs";
import { aparenciaNoAr } from "./aparencia.mjs";
import { comAspas, limpo, mesmoSite, t } from "./base.mjs";
import { certificadoNoAr, leCertificado, porqueRecusou } from "./certificado.mjs";
import { privacidadeNoAr } from "./privacidade.mjs";
import { dominio } from "./dominio.mjs";
import { dominioDe, mesmoDono } from "./donos.mjs";
import { scriptsNoAr } from "./estranho.mjs";
import { escondida, paginaNoAr } from "./pagina.mjs";
import { pessoasNoAr } from "./pessoas.mjs";
import { nomeDe, segredosEm } from "./segredos.mjs";

const LIMITE = 5_000_000;
/** O que as conferências leem de uma resposta, venha ela daqui ou do servidor que abre a página pelo navegador. */
export function daResposta(s, h, t) {
  const barrado = s === 429 || /challenge|deny/i.test(`${h.get("x-vercel-mitigated")} ${h.get("cf-mitigated")}`);
  // "deny" é regra da hospedagem para aquele endereço: ninguém abre. "challenge" e 429 são sobre quem pede, e não provam nada.
  return { s, barrado, negado: barrado && s === 403 && /deny/i.test(`${h.get("x-vercel-mitigated")}`), h, t };
}
async function busca(u, h = {}) {
  try {
    const antes = performance.now(), r = await fetch(u, { redirect: "manual", headers: { "user-agent": "0xviccari-security-test/1 (+https://github.com/0xViccari/last-check)", ...h }, signal: AbortSignal.timeout(15_000) }), ms = Math.round(performance.now() - antes);
    const texto = /text|json|javascript|xml/.test(r.headers.get("content-type") ?? "") && Number(r.headers.get("content-length") ?? 0) < LIMITE;
    return { ...daResposta(r.status, r.headers, texto ? (await r.text()).slice(0, LIMITE) : (await r.body?.cancel(), "")), ms };
  } catch { return { s: 0, h: new Headers(), t: "" }; }
}
/** A imagem inteira, para medir. Só até 5 MB. */
busca.bytes = async (u) => { try { const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(15_000) }); return r.status === 200 && Number(r.headers.get("content-length") ?? 0) < LIMITE ? new Uint8Array(await r.arrayBuffer()) : null; } catch { return null; } };
/** Conta as respostas que vieram da proteção contra robô, e não do site: elas não provam nada. Cada conferência tem a sua conta. */
function contador(abrir = busca) {
  const c = { barradas: 0 }, pega = async (u, h) => { const r = await abrir(u, h); if (r.barrado) c.barradas++; return /^\s*(?:<!--[^>]{0,500}-->\s*)?<(?:!doctype html|html|head)\b/i.test(r.t) ? { ...r, t: comAspas(r.t) } : r; };
  // Quem abre as páginas por outro caminho pode querer saber antes o que vem a seguir, para pedir tudo de uma vez.
  pega.junto = abrir.junto; pega.jaAberto = abrir.jaAberto; pega.bytes = abrir.bytes;
  return Object.assign(c, { pega });
}
/** Segue só o que muda de endereço sem mudar de página (www, http, barra no fim). Ir para a tela de entrar é resposta, não caminho. */
async function abre(pega, u, h) {
  let r = await pega(u, h), em = u;
  for (let i = 0; i < 4 && r.s >= 300 && r.s < 400; i++) {
    let para;
    try { para = new URL(r.h.get("location") ?? "/", em); } catch { break; }
    if (!mesmoSite(para, em)) return { ...r, em, fora: para.host };
    if (para.pathname.replace(/\/$/, "") !== new URL(em).pathname.replace(/\/$/, "")) return { ...r, em, para: para.pathname };
    em = para.href; r = await pega(em, h);
  }
  return { ...r, em };
}

/**
 * `dns`, `certificado` e `confirma` mudam nos testes, que não usam a internet, e na página, que não alcança o site sozinha.
 * `estranho`: quem pede não provou que o site é dele. Aí só se olha o que qualquer visitante recebe, e nenhum endereço interno é tentado.
 */
export async function site(pedido, cfg, rel, { dns, certificado = leCertificado, confirma, abrir, estranho = false, teto = 60 } = {}) {
  const conta = contador(abrir), { pega } = conta;
  let casa = await abre(pega, pedido, { origin: "https://outro-site.invalid" });
  // Site que manda a entrada para outra página (/pt, /home): a conferência segue nela, uma vez.
  if (casa.para) casa = await abre(pega, new URL(casa.para, casa.em).href, { origin: "https://outro-site.invalid" });
  const base = new URL(casa.em).origin + (cfg.site ? new URL(pedido).pathname.replace(/\/$/, "") : ""), g = `Site ${new URL(casa.em).host}`;
  if (casa.fora) return rel.nota(g, "site", t("O site abre", "The site opens"), "avisa", t(`leva para outro endereço: ${limpo(casa.fora)}`, `leads to another address: ${limpo(casa.fora)}`), t("Se esse endereço também é seu, rode de novo com ele. A ferramenta não segue sozinha para um site que você não pediu.", "If that address is yours too, run again with it. The tool does not follow to a site you did not ask for."));
  // Certificado recusado chega aqui como silêncio. Dizer "não respondeu" manda a pessoa procurar no lugar errado.
  const recusa = !casa.s && casa.em.startsWith("https:") ? porqueRecusou(await certificado(new URL(casa.em).hostname, new URL(casa.em).port)) : null;
  if (recusa) return rel.nota(g, "site", t("O site abre", "The site opens"), "trava", ...recusa);
  if (!casa.s || casa.s >= 500) return rel.nota(g, "site", t("O site abre", "The site opens"), "trava", casa.s ? String(casa.s) : t("não respondeu", "no answer"), t("Confira o endereço e a hospedagem.", "Check the address and the host."));
  if (casa.s >= 400) return rel.nota(g, "site", t("O site abre", "The site opens"), "avisa", t(`respondeu ${casa.s}: pode ser proteção contra robô`, `answered ${casa.s}: maybe bot protection`), t("Rode de uma rede liberada, ou contra uma cópia local.", "Run from an allowed network, or against a local copy."));
  const local = /^(localhost|127\.|\[::1\])/.test(new URL(base).host), h = (n) => casa.h.get(n) ?? "", csp = h("content-security-policy");
  const nota = (id, item, bom, detalhe, conserto, ruim = "avisa") => (bom && conta.barradas && ["interno", "exposicao", "navegador", "publicas"].includes(id)) || rel.nota(g, id, item, bom ? "ok" : ruim, bom ? "" : detalhe, conserto);

  if (!local) {
    nota("https", t("Tudo por https", "Everything over https"), casa.em.startsWith("https:"), t("abre sem cadeado", "opens without a padlock"), t("Ligue o certificado na hospedagem e mande http para https.", "Turn on the certificate at your host and redirect http to https."), "trava");
    await certificadoNoAr({ base, local, ler: certificado }, cfg, rel);
    nota("hsts", t("O navegador nunca tenta sem https (HSTS)", "Browsers never try plain http (HSTS)"), Number(/max-age\s*=\s*"?(\d+)/i.exec(h("strict-transport-security"))?.[1] ?? 0) >= 15_552_000, h("strict-transport-security") ? t("vale por menos de seis meses", "lasts under six months") : t("falta o cabeçalho", "header missing"), "`Strict-Transport-Security: max-age=31536000`");
  }
  nota("nosniff", t("O navegador não adivinha tipo de arquivo", "Browsers do not guess file types"), /nosniff/i.test(h("x-content-type-options")), t("falta o cabeçalho", "header missing"), "`X-Content-Type-Options: nosniff`");
  nota("moldura", t("O site não abre dentro de outro", "The site cannot be framed by another"), /frame-ancestors/.test(csp) || h("x-frame-options"), t("outra página pode pôr a sua por baixo e roubar o clique", "another page can place yours underneath and steal clicks"), "`Content-Security-Policy: frame-ancestors 'self'`");
  nota("referencia", t("O site não conta de onde a pessoa veio", "The site does not leak where people came from"), h("referrer-policy"), t("falta o cabeçalho", "header missing"), "`Referrer-Policy: strict-origin-when-cross-origin`");
  const scripts = /script-src([^;]+)/.exec(csp)?.[1] ?? /default-src([^;]+)/.exec(csp)?.[1] ?? "", solto = /'unsafe-inline'/.test(scripts) && !/'nonce-|'sha256-|'strict-dynamic'/.test(scripts);
  nota("csp", t("Só roda script do próprio site (CSP)", "Only your own scripts run (CSP)"), scripts && !solto, !scripts ? t("sem política", "no policy") : t("a política existe, mas aceita script solto na página", "there is a policy, but it accepts inline scripts"), !scripts ? t("Comece com `Content-Security-Policy-Report-Only: default-src 'self'` e aperte aos poucos.", "Start with `Content-Security-Policy-Report-Only: default-src 'self'` and tighten it.")
    : t("Tire o `'unsafe-inline'` e autorize só os seus scripts: pela impressão (`'sha256-…'`) em página pronta, ou por `'nonce-…'` em página montada a cada visita. Botão com `onclick=\"…\"` vira `addEventListener`.", "Remove `'unsafe-inline'` and allow only your own scripts: by hash (`'sha256-…'`) on static pages, or by `'nonce-…'` on pages built per visit. Buttons with `onclick=\"…\"` become `addEventListener`."));
  nota("cors", t("Outro site não lê dados em nome do visitante (CORS)", "Other sites cannot read data as the visitor (CORS)"), !(h("access-control-allow-origin") === "https://outro-site.invalid" && /true/i.test(h("access-control-allow-credentials"))), t("aceita qualquer origem com o login da pessoa", "accepts any origin with credentials"), t("Responda só às origens da sua lista.", "Answer only to origins on your list."), "trava");
  const deEntrar = (casa.h.getSetCookie?.() ?? []).filter((c) => /sess|auth|token|jwt|\bsid/i.test(c.split("=")[0]) && !/csrf|xsrf/i.test(c.split("=")[0]) && !/;\s*max-age\s*=\s*0\b/i.test(c)), biscoitos = deEntrar.filter((c) => !(/;\s*httponly/i.test(c) && (local || /;\s*secure/i.test(c))));
  nota("cookie", t("O cookie de login é protegido", "The login cookie is protected"), !biscoitos.length, biscoitos.map((c) => c.split("=")[0]).join(", "), t("Ponha `HttpOnly; Secure; SameSite=Lax` no cookie.", "Set `HttpOnly; Secure; SameSite=Lax` on the cookie."), "trava");
  // Sem dizer nada, o Chrome trata como Lax; Safari e Firefox mandam o cookie junto. `None` é escolha de quem abre dentro de outro site.
  const soltos = deEntrar.filter((c) => !/;\s*samesite\s*=/i.test(c)).map((c) => c.split("=")[0]);
  if (soltos.length && !cfg.aceitos?.["cookie-de-fora"]) nota("cookie-de-fora", t("O cookie de login não vai junto em pedido de outro site", "The login cookie is not sent on requests from other sites"), false, soltos.join(", "), t("Acrescente `SameSite=Lax` ao cookie de login.", "Add `SameSite=Lax` to the login cookie."));

  const internos = [["/.env", /^[ \t]*[A-Z][A-Z0-9_]{2,}\s*=/m], ["/.env.production", /^[ \t]*[A-Z][A-Z0-9_]{2,}\s*=/m], ["/.env.local", /^[ \t]*[A-Z][A-Z0-9_]{2,}\s*=/m], ["/.git/config", /^\[core\]/m], ["/.git/HEAD", /^ref:\s|^[0-9a-f]{40}\s*$/m], ["/.env.bak", /^[ \t]*[A-Z][A-Z0-9_]{2,}\s*=/m], ["/.env.old", /^[ \t]*[A-Z][A-Z0-9_]{2,}\s*=/m], ["/docker-compose.yml", /^services:/m], ["/.dev.vars", /^[ \t]*[A-Z][A-Z0-9_]{2,}\s*=/m], ["/phpinfo.php", /phpinfo\(\)|PHP Version/], ["/wp-config.php.bak", /DB_PASSWORD/], ["/backup.sql", /CREATE TABLE|INSERT INTO/i], ["/dump.sql", /CREATE TABLE|INSERT INTO/i], ["/actuator/env", /"propertySources"|"activeProfiles"/], ["/appsettings.json", /"ConnectionStrings"|"(?:Password|ApiKey|Secret)"\s*:/i], ["/config.json", /"(?:password|secret|api[_-]?key|token)"\s*:\s*"[^"]{6,}/i]];
  // Um de cada vez: muitos pedidos juntos a arquivo interno parecem ataque, e a hospedagem barra quem está conferindo.
  const abertos = [];
  if (!estranho) for (const [p, re] of internos) {
    const r = await pega(new URL(base).origin + p);
    if (r.negado) { conta.barradas--; continue; }
    if (r.barrado) break;
    if (r.s === 200 && re.test(r.t) && (p.endsWith(".php") || !/<html/i.test(r.t))) abertos.push(p);
  }
  if (!estranho) nota("interno", t("Nenhum arquivo interno abre", "No internal file opens"), !abertos.length, abertos.join(", "), t("Tire o arquivo da pasta publicada e troque todas as chaves que estavam nele.", "Remove it from the published folder and rotate every key it held."), "trava");

  // Painel, medidor e perfilador abertos: mostram caminhos, versões e às vezes dado. Não é segredo, mas não deveria estar no ar.
  const expostos = [["/server-status", /Apache Server Status|Server uptime|Total Traffic/i], ["/metrics", /^# HELP |^# TYPE /m], ["/_profiler", /Symfony Profiler|sf-toolbar/i], ["/telescope/requests", /Laravel Telescope/i], ["/debug/vars", /"cmdline"|"memstats"/],
    // As anotações desta própria ferramenta: dizem onde está cada prova e qual falha foi aceita.
    ["/security-test.json", /^\s*\{[\s\S]*"(?:provas|proofs|aceitos|accepted|dependenciasAceitas|acceptedDependencies)"\s*:\s*\{/]];
  const paineis = [];
  if (!estranho) for (const [p, re] of expostos) {
    const r = await pega(new URL(base).origin + p);
    if (r.negado) { conta.barradas--; continue; }
    if (r.barrado) break;
    if (r.s === 200 && re.test(r.t)) paineis.push(p);
  }
  if (!estranho) nota("exposicao", t("Nenhum painel, medidor ou anotação interna à vista", "No internal panel, metrics or notes in view"), !paineis.length, paineis.join(", "), t("Feche o medidor, o perfilador e o painel de erro: mostram caminhos, versões e às vezes dado. Deixe só na rede interna. O `security-test.json` fica no projeto, fora da pasta publicada.", "Close the metrics, profiler and debug panels: they reveal paths, versions and sometimes data. Keep them internal. `security-test.json` belongs in the project, outside the published folder."));

  const paginas = await Promise.all((cfg.privadas ?? []).map(async (p) => [p, await abre(pega, base + p)]));
  for (const [p, r] of paginas) {
    if (r.barrado) continue; // quem respondeu foi a proteção, não a página
    const barrou = [401, 403, 404, 405].includes(r.s) || Boolean(r.para), entrar = r.s === 200 && new RegExp(cfg.telaDeEntrar ?? "type=[\"']password[\"']|name=[\"']senha[\"']|>\\s*(?:Entrar|Sign in|Log in)\\s*<", "i").test(r.t);
    const rota = p.split(/[?#]/)[0]; // o que vem depois pode ser uma chave
    nota(`privada:${rota}`, t(`${rota} fechado para quem não entrou`, `${rota} closed to anyone not signed in`), barrou || entrar, r.s ? String(r.s) : t("não respondeu", "no answer"), t("Confira o login no servidor, não só na tela.", "Check the session on the server, not just on the page."), r.s ? "trava" : "avisa");
  }
  const abertas = await Promise.all((cfg.publicas ?? []).map(async (p) => [p, await abre(pega, base + p)])), caidas = abertas.filter(([, r]) => !r.barrado && (!r.s || r.s >= 400)).map(([p, r]) => `${p} ${r.s}`);
  if (abertas.length) nota("publicas", t("As páginas públicas abrem", "Public pages open"), !caidas.length, caidas.join(", "), t("Conserte ou tire da lista.", "Fix them or drop them from the list."));

  // Só versão fixa: arquivo que muda sozinho (Stripe, Analytics) não aceita a conferência.
  const deFora = [...casa.t.matchAll(/<script\b[^<>]{0,1000}\ssrc=["'](https?:\/\/(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|code\.jquery\.com)\/[^"']{0,300}\d+\.\d+\.\d+[^"']{0,300})["'][^<>]{0,1000}>/gi)].filter((m) => !/\sintegrity=/i.test(m[0])).map((m) => m[1].split("/").slice(2, 6).join("/"));
  if (deFora.length) nota("terceiro", t("Biblioteca de fora é conferida ao carregar", "Outside libraries are verified on load"), false, deFora.slice(0, 3).join(", "), t("Ponha `integrity` e `crossorigin` na tag, ou guarde o arquivo no seu site: se o endereço de fora for invadido, o código roda na sua página.", "Add `integrity` and `crossorigin` to the tag, or host the file yourself: if that address is hacked, its code runs on your page."));

  const codigos = new Set(), textos = [casa.t, ...paginas.map(([, r]) => r.t), ...abertas.map(([, r]) => r.t)], vaza = new Set(textos.flatMap(segredosEm).map(nomeDe));
  for (const x of textos) for (const m of x.matchAll(/(?<=[\s"'])(?:src|href)=["']?([^"'\s>]{1,1000}?\.m?js(?:\?[^"'\s>]{0,500})?)(?=["'\s>])/g)) try { const u = new URL(m[1].replace(/&amp;/g, "&"), casa.em); if (/^https?:$/.test(u.protocol) && mesmoDono(u.hostname, new URL(base).hostname)) codigos.add(u.href); } catch { /* endereço torto na página */ }
  let mapas = 0;
  const lidos = [];
  const fila = [...codigos].slice(0, teto);
  await pega.junto?.([...fila, ...["/robots.txt", "/sitemap.xml", "/llms.txt"].map((x) => new URL(base).origin + x)]);
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let u; (u = fila.pop());) {
      const r = await pega(u);
      lidos.push([limpo(new URL(u).pathname), r]);
      for (const s of segredosEm(r.t)) vaza.add(`${nomeDe(s)} ${t("em", "in")} ${limpo(new URL(u).pathname)}`);
      const m = /sourceMappingURL=(?!data:)([^\s*]+)/.exec(r.t.slice(-600))?.[1];
      if (m) try { const alvo = new URL(m, u); if (alvo.origin === new URL(u).origin) { const x = await pega(alvo.href); if (x.s === 200 && /"sources"|"mappings"/.test(x.t.slice(0, 5000) + x.t.slice(-200))) mapas++; } } catch { /* endereço torto */ }
    }
  }));
  const abriram = lidos.filter(([, r]) => r.s === 200).length, quantos = abriram === codigos.size ? `${abriram}` : t(`${abriram} de ${codigos.size}`, `${abriram} of ${codigos.size}`);
  nota("navegador", t(`Nenhuma chave no código que o navegador baixa (arquivos lidos: ${quantos})`, `No key in the code browsers download (files read: ${quantos})`), !vaza.size, [...vaza].join("; "), t("Troque a chave agora e mova a chamada para o servidor.", "Rotate the key now and move the call to the server."), "trava");
  if (conta.barradas) nota("barrado", t("A conferência chegou até o fim", "The check ran to the end"), false, t(`a proteção contra robô barrou ${conta.barradas} pedidos: o que depende deles não foi conferido`, `bot protection blocked ${conta.barradas} requests: whatever depends on them was not checked`), t("Espere alguns minutos e rode de novo, ou rode contra uma cópia local.", "Wait a few minutes and run again, or run against a local copy."));
  if (mapas) nota("mapas", t("O código-fonte original não vai junto", "The original source is not shipped along"), false, t(`${mapas} mapas abertos`, `${mapas} source maps open`), t("Desligue os mapas em produção ou mande só para a sua ferramenta de erros.", "Disable source maps in production or upload them only to your error tracker."));

  await pessoasNoAr({ base, pega, textos: [casa.t, ...lidos.map(([, r]) => r.t)] }, cfg, rel, g);
  await scriptsNoAr({ base, home: casa.t, local, scripts: lidos.map(([, r]) => r.t), dns: dns ?? dnsNode, donos: { dominioDe, mesmoDono }, ...(confirma ? { confirma } : {}) }, cfg, rel, g);

  // Quem pede para ficar fora da busca recebe um aviso só, não uma lista do que falta para ser achado.
  if (!escondida(casa)) await achavelNoAr({ base, home: casa.t, pega, local }, rel);
  await aparenciaNoAr({ home: casa.t, local, base, pega }, rel);
  await paginaNoAr({ base, casa, pega, local, scripts: lidos }, cfg, rel);
  await privacidadeNoAr({ home: casa.t, base, local, pega }, cfg, rel);
  await dominio({ base, home: casa.t, local, pega, ...(dns ? { dns } : {}) }, cfg, rel);
}
