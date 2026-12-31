import { limpo, mesmoSite, t } from "./base.mjs";
import { dominioDe, EMPRESTADO } from "./donos.mjs";

/** O par do endereço: com www se veio sem, e o contrário. Subdomínio (app.loja.com) e hospedagem emprestada não têm par. */
export function gemeoDe(host) {
  const nu = host.replace(/^www\./, "");
  return !nu.includes(".") || /^[\d.]+$|:/.test(nu) || EMPRESTADO.test(nu) || dominioDe(nu) !== nu ? null : nu === host ? `www.${nu}` : nu;
}

/** Quem é o dono digita sempre do mesmo jeito, então nunca vê o outro quebrado. */
export async function gemeoNoAr({ base, local, pega, abre }, cfg, rel) {
  const u = new URL(base), outro = u.port ? null : gemeoDe(u.hostname), g = `Site ${u.host}`;
  if (local || !outro) return;
  if (!cfg.aceitos?.["outro-endereco"]) {
    let r = await abre(pega, `https://${outro}/`);
    if (!r.s) r = await abre(pega, `https://${outro}/`); // uma queda de rede não vira acusação
    const nota = (ruim) => rel.nota(g, "outro-endereco", t("Com www e sem www, chega no mesmo site", "With or without www, people reach the same site"), ruim ? "avisa" : "ok", ruim ?? "",
      t(`Na hospedagem, cadastre também ${outro} e mande esse nome para ${u.host}. Só criar o registro no DNS não basta.`, `At your host, also add ${outro} and redirect that name to ${u.host}. The DNS record alone is not enough.`));
    if (r.fora) nota(t(`${outro} leva para outro endereço: ${limpo(r.fora)}`, `${outro} leads to another address: ${limpo(r.fora)}`));
    else if (!r.s) nota(t(`${outro} não abre`, `${outro} does not open`));
    else if (r.s === 404 || r.s >= 500) nota(t(`${outro} responde ${r.s}`, `${outro} answers ${r.s}`));
    else if (r.s === 200 && !r.barrado && new URL(r.em).hostname === outro && !oficial(r.t, u)) nota(t(`${outro} abre uma cópia, e o Google pode ver dois sites`, `${outro} serves a copy, and Google may see two sites`));
    else if (r.s < 400) nota();
  }
  if (u.protocol !== "https:" || cfg.aceitos?.["http-aberto"]) return;
  const h = await abre(pega, `http://${u.host}/`);
  if (h.s === 200 && !h.barrado) rel.nota(g, "http-aberto", t("Quem digita sem https cai no https", "Plain http leads to https"), h.em.startsWith("https:") ? "ok" : "avisa", h.em.startsWith("https:") ? "" : t(`http://${u.host} abre sem cadeado e fica assim`, `http://${u.host} opens without a padlock and stays there`),
    t("Na hospedagem, ligue a opção que manda http para https em todo endereço.", "At your host, turn on the option that redirects http to https everywhere."));
}
/** A cópia que aponta para o endereço certo já resolve para o Google. */
const oficial = (html, u) => { const c = /<link\b[^>]*\brel=["']?canonical\b[^>]*>/i.exec(html)?.[0], para = /\bhref=["']([^"']+)/i.exec(c ?? "")?.[1]; try { return mesmoSite(para, u.href) && new URL(para).hostname === u.hostname; } catch { return false; } };
