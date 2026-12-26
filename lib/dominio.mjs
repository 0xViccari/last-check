// O que o domínio diz de si: quem pode mandar e-mail em seu nome e se algum subdomínio ficou apontando para o nada.
// Só consulta DNS público e abre o que a própria home já liga. Não procura subdomínio por adivinhação.
import dnsNode from "node:dns/promises";
import { t } from "./base.mjs";

const GRUPO = () => t("Domínio e e-mail", "Domain & email");
/** Sufixos com duas partes: em "loja.com.br" o domínio é ele inteiro, não "com.br". */
const DUPLO = /\.(?:com|net|org|gov|edu|app|blog|eco|ia|dev|art|adv|med|ind|srv|tur|log|tec|wiki|co|ac|ltd|me)\.(?:br|uk|au|nz|jp|za|mx|ar|pt|in)$/i;
export function dominioDe(host) {
  const p = host.split(".");
  return p.length < 2 ? host : p.slice(DUPLO.test(`.${host}`) && p.length > 2 ? -3 : -2).join(".");
}
/** Domínio de hospedagem: o e-mail dali não é seu. */
const EMPRESTADO = /(?:^|\.)(?:vercel\.app|netlify\.app|pages\.dev|workers\.dev|github\.io|web\.app|firebaseapp\.com|onrender\.com|fly\.dev|railway\.app|herokuapp\.com|lovable\.app|replit\.app|bolt\.host|framer\.website|webflow\.io|myshopify\.com|wixsite\.com|blogspot\.com|wordpress\.com)$/i;
/** O que cada serviço responde quando ninguém é dono daquele nome. Só acusa com as duas provas: aponta para lá e a página diz isto. */
const ORFAOS = [[/\.github\.io$/i, /There isn't a GitHub Pages site here/i], [/\.herokuapp\.com$|\.herokudns\.com$/i, /No such app/i], [/\.s3[.\w-]*\.amazonaws\.com$/i, /NoSuchBucket/], [/\.surge\.sh$/i, /project not found/i], [/\.ghost\.io$/i, /The thing you were looking for is no longer here/i], [/\.azurewebsites\.net$/i, /404 Web Site not found/i]];

/** Resposta vazia do DNS é resposta. Erro de rede não é: nesse caso não se afirma nada. */
async function txt(dns, nome) {
  try { return (await dns.resolveTxt(nome)).map((x) => x.join("")); } catch (e) { return ["ENODATA", "ENOTFOUND"].includes(e?.code) ? [] : null; }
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
