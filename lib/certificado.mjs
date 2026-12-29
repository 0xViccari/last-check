// O certificado do site: se o navegador aceita e quando vence. Só no terminal: página nenhuma consegue ver isto de outro site.
// Abre a conexão, lê o que o servidor apresenta e desliga. Não pede nada ao site.
import tls from "node:tls";
import { t } from "./base.mjs";

const DIA = 86_400_000;
/** O que o Node responde quando o certificado é o problema. Queda de rede não está aqui: dela não se afirma nada. */
const RECUSAS = {
  CERT_HAS_EXPIRED: ["o certificado venceu", "the certificate has expired"],
  CERT_NOT_YET_VALID: ["o certificado ainda não vale", "the certificate is not valid yet"],
  ERR_TLS_CERT_ALTNAME_INVALID: ["o certificado é de outro endereço", "the certificate belongs to another address"],
  DEPTH_ZERO_SELF_SIGNED_CERT: ["o certificado foi feito em casa, e o navegador não aceita", "the certificate is self-signed, and browsers reject it"],
  RECUSADO: ["o certificado foi recusado", "the certificate was rejected"], // quando só se sabe que não foi aceito
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: ["o servidor não manda o certificado inteiro", "the server does not send the full certificate chain"],
};

/** { inicio, fim } em milissegundos, { erro } quando o certificado foi recusado, ou null quando não deu para perguntar. */
export function leCertificado(host, porta, espera = 10_000) {
  return new Promise((ok) => {
    let s; const acaba = (x) => { s?.destroy(); ok(x); };
    try {
      s = tls.connect({ host, port: Number(porta) || 443, servername: host, timeout: espera }, () => {
        const c = s.getPeerCertificate(), inicio = Date.parse(c?.valid_from), fim = Date.parse(c?.valid_to);
        acaba(inicio && fim ? { inicio, fim } : null);
      });
    } catch { return ok(null); }
    s.on("timeout", () => acaba(null)); s.on("error", (e) => acaba(RECUSAS[e?.code] ? { erro: e.code } : null));
  });
}
/** [o que houve, o que fazer], ou null. Falta de um pedaço o Chrome costuma completar sozinho; celular antigo e programa, não. */
export function porqueRecusou(c) {
  if (!c?.erro) return null;
  return [t(...RECUSAS[c.erro]), c.erro === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" ? t("Parte dos celulares e dos programas recusa o site. Instale o certificado com a cadeia completa (no Let's Encrypt, o `fullchain.pem`).", "Some phones and programs reject the site. Install the certificate with its full chain (on Let's Encrypt, `fullchain.pem`).") : t("Quem entra vê um aviso de perigo no lugar do site. Renove ou reinstale o certificado na hospedagem.", "Visitors see a danger warning instead of the site. Renew or reinstall the certificate at your host.")];
}

/**
 * Dias que faltam, quando já devia ter renovado; senão, null. Quem renova sozinho troca com um terço da validade pela frente.
 * Por isso a régua é a validade dele: há certificado de um ano, de 90 dias e de 6 dias, e "faltam 5 dias" só é problema nos dois primeiros.
 */
export function atrasado({ inicio, fim }, agora = Date.now()) {
  const resta = fim - agora;
  return resta < Math.min(10 * DIA, (fim - inicio) / 9) ? Math.max(0, Math.floor(resta / DIA)) : null;
}

export async function certificadoNoAr({ base, local, ler = leCertificado }, cfg, rel) {
  const u = new URL(base);
  if (local || u.protocol !== "https:" || cfg.aceitos?.certificado) return;
  const c = await ler(u.hostname, u.port);
  if (!c?.fim) return;
  const dias = atrasado(c), dia = new Date(c.fim).toISOString().slice(0, 10), data = t(dia.split("-").reverse().join("/"), dia);
  rel.nota(`Site ${u.host}`, "certificado", t(`O certificado está em dia (vence em ${data})`, `The certificate is up to date (expires ${data})`), dias === null ? "ok" : "avisa",
    dias === null ? "" : t(`vence em ${data}: ${dias < 1 ? "menos de um dia" : dias === 1 ? "falta 1 dia" : `faltam ${dias} dias`}`, `expires ${data}: ${dias < 1 ? "less than a day" : dias === 1 ? "1 day" : `${dias} days`} left`),
    t("Se a renovação era automática, ela parou. Veja o domínio no painel da hospedagem, ou rode `certbot renew` no servidor, e confira a data depois.", "If renewal was automatic, it stopped. Check the domain in your host's dashboard, or run `certbot renew` on the server, then check the date again."));
}
