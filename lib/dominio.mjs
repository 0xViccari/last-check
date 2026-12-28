// O que o domínio diz de si: quem pode mandar e-mail em seu nome e se algum subdomínio ficou apontando para o nada.
// Só consulta DNS público e abre o que a própria home já liga. Não procura subdomínio por adivinhação.
import dnsNode from "node:dns/promises";
import { t } from "./base.mjs";
import { dominioDe, EMPRESTADO } from "./donos.mjs";

export { dominioDe };
const GRUPO = () => t("Domínio e e-mail", "Domain & email");
/** O que cada serviço responde quando ninguém é dono daquele nome. Só acusa com as duas provas: aponta para lá e a página diz isto. */
const ORFAOS = [[/\.github\.io$/i, /There isn't a GitHub Pages site here/i], [/\.herokuapp\.com$|\.herokudns\.com$/i, /No such app/i], [/\.s3[.\w-]*\.amazonaws\.com$/i, /NoSuchBucket/], [/\.surge\.sh$/i, /project not found/i], [/\.ghost\.io$/i, /The thing you were looking for is no longer here/i], [/\.azurewebsites\.net$/i, /404 Web Site not found/i]];

/** Resposta vazia do DNS é resposta. Erro de rede não é: nesse caso não se afirma nada. */
async function txt(dns, nome) {
  try { return (await dns.resolveTxt(nome)).map((x) => x.join("")); } catch (e) { return ["ENODATA", "ENOTFOUND"].includes(e?.code) ? [] : null; }
}

/**
 * Quantas consultas o SPF pede a quem recebe o e-mail. Passou de 10, a norma (RFC 7208, 4.6.4) manda tratar como erro. Conta também o que
 * cada `include` traz dentro. `certo` é falso quando uma parte não respondeu: aí o número é o mínimo.
 */
export async function contaSpf(dns, spf, nivel = 0, c = { n: 0, certo: true }) {
  const todos = spf.trim().split(/\s+/).slice(1), fim = todos.findIndex((x) => /^[+?~-]?all$/i.test(x)), termos = fim < 0 ? todos : todos.slice(0, fim); // depois do "all" nada vale
  for (const x of termos) {
    const alvo = /^(?:[+?~-]?include:|redirect=)(\S+)/i.exec(x)?.[1];
    if (!alvo && !/^[+?~-]?(?:a|mx|ptr|exists)(?:[:/]|$)/i.test(x)) continue;
    c.n++;
    if (!alvo) continue;
    if (alvo.includes("%") || nivel >= 10 || c.n > 40) { c.certo = false; continue; }
    const dentro = (await txt(dns, alvo))?.filter((y) => /^v=spf1\b/i.test(y));
    if (dentro?.length === 1) await contaSpf(dns, dentro[0], nivel + 1, c); else c.certo = false;
  }
  return c;
}

export async function dominio({ base, home, local, pega, dns = dnsNode }, cfg, rel) {
  const host = new URL(base).hostname, aceito = cfg.aceitos ?? {};
  if (local || /^[\d.]+$|:/.test(host) || EMPRESTADO.test(host)) return;
  const dom = dominioDe(host), [raiz, dm] = await Promise.all([txt(dns, dom), txt(dns, `_dmarc.${dom}`)]);
  if (raiz && dm && !aceito["email-falso"]) {
    const spf = raiz.filter((x) => /^v=spf1\b/i.test(x)), dmarc = dm.find((x) => /^v=DMARC1\b/i.test(x)) ?? "", falta = [];
    if (!spf.length) falta.push(t("falta o SPF", "no SPF")); else if (spf.length > 1) falta.push(t("dois SPF: os dois deixam de valer", "two SPF records: both stop working")); else if (/[\s+]\+?all\b/i.test(spf[0]) && !/[-~?]all\b/i.test(spf[0])) falta.push(t("o SPF aceita qualquer um", "SPF accepts anyone"));
    if (!dmarc) falta.push(t("falta o DMARC", "no DMARC")); else if (/\bp\s*=\s*none\b/i.test(dmarc)) falta.push(t("o DMARC só observa (p=none)", "DMARC only watches (p=none)"));
    rel.nota(GRUPO(), "email-falso", t(`Ninguém manda e-mail se passando por ${dom}`, `Nobody can send email as ${dom}`), falta.length ? "avisa" : "ok", falta.join("; "), t("No DNS: um TXT de SPF terminado em `~all` ou `-all` e um TXT em `_dmarc` com `v=DMARC1; p=quarantine`. Comece em `p=none` por alguns dias se você já envia e-mail.", "In DNS: an SPF TXT ending in `~all` or `-all`, and a TXT at `_dmarc` with `v=DMARC1; p=quarantine`. Start with `p=none` for a few days if you already send email."));
  }
  const unico = raiz?.filter((x) => /^v=spf1\b/i.test(x)) ?? [];
  if (unico.length === 1 && !aceito["spf-longo"]) {
    const { n, certo } = await contaSpf(dns, unico[0]); // o mínimo já passar de 10 basta para acusar; para dizer que está certo, tem de ter visto tudo
    if (n > 10 || certo) rel.nota(GRUPO(), "spf-longo", t("O SPF cabe no limite de 10 consultas", "SPF fits the 10-lookup limit"), n > 10 ? "avisa" : "ok", n > 10 ? t(`pede ${n}`, `it needs ${n}`) : "", t("Tire do SPF os serviços que você não usa mais (cada `include` conta, e o que vem dentro dele também).", "Remove the services you no longer use from SPF (each `include` counts, and so does what is inside it)."));
  }
  const irmaos = new Set([host]);
  for (const m of home.matchAll(/(?:href|src)=["']https?:\/\/([a-z0-9.-]+)/gi)) { const h = m[1].toLowerCase(); if (h !== dom && h.endsWith(`.${dom}`)) irmaos.add(h); }
  const orfaos = [];
  for (const h of [...irmaos].slice(0, 10)) {
    let para; try { para = (await dns.resolveCname(h))[0]; } catch { continue; }
    const s = ORFAOS.find(([re]) => re.test(para)); if (!s) continue;
    const r = await pega(`https://${h}/`), r2 = r.s ? r : await pega(`http://${h}/`);
    if (r2.s === 404 && s[1].test(r2.t)) orfaos.push(`${h} → ${para}`);
  }
  if (orfaos.length && !aceito.orfao) rel.nota(GRUPO(), "orfao", t("Nenhum subdomínio abandonado", "No abandoned subdomain"), "trava", orfaos.join(", "), t("Apague esse registro no DNS: qualquer pessoa pode criar esse nome no serviço e publicar como se fosse você.", "Delete that DNS record: anyone can claim the name at the provider and publish as you."));
}
