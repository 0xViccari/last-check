// Regras de lei que dependem do que o site faz: vende, cobra todo mês, indica por comissão, sorteia, atende paciente.
// Cada uma exige dois sinais (o que o site faz + o que falta), para não acusar quem só escreve sobre o assunto.
// Não é parecer jurídico. Só entra o que está em vigor e pode ser visto na página; o resto está em docs/perguntas-ao-dono.md.
import { t } from "./base.mjs";
import { semOculto } from "./pagina.mjs";

const GRUPO = () => t("Legal (identificação e LGPD)", "Legal (identity & privacy)");
const limpo = (s) => semOculto(s, ["script", "style", "template"]).replace(/<[^<>]*>/g, " ").replace(/&nbsp;|\s+/g, " ");

/** CNPJ de verdade: confere os dois dígitos. Vale o formato novo, com letras, que a Receita emite desde julho de 2026. "00.000.000/0000-00" de exemplo não passa. */
export function cnpjValido(s) {
  const c = s.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1+$/.test(c)) return false;
  const digito = (n) => { let soma = 0, peso = 2; for (let i = n - 1; i >= 0; i--) { soma += (c.charCodeAt(i) - 48) * peso; peso = peso === 9 ? 2 : peso + 1; } const r = soma % 11; return r < 2 ? 0 : 11 - r; };
  return digito(12) === Number(c[12]) && digito(13) === Number(c[13]);
}
export const temCnpj = (s) => (s.match(/\b[0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}\/[0-9A-Z]{4}-\d{2}\b/gi) ?? []).some(cnpjValido) || [...s.matchAll(/\bCNPJ\b[^\w]{0,12}([0-9A-Z]{12}\d{2})\b/gi)].some((m) => cnpjValido(m[1]));
/** No código o número pode vir de uma variável: `{empresa.cnpj}` conta; o campo "Digite seu CNPJ" não. */
export const cnpjDeVariavel = (s) => /\{\{?\s*[\w.$?]{0,60}cnpj\w*\s*\}|\$\{[^{}\n]{0,60}cnpj\w*\s*\}/i.test(s) && !/\{\s*(?:errors?|form|values?|erro)\.[\w.]*cnpj/i.test(s);
export const temEndereco = (s) => /\bCEP\b[:\s]*\d{2}\.?\d{3}-?\d{3}|\b\d{5}-\d{3}\b|\b(?:Rua|Av\.|Avenida|Alameda|Travessa|Praça|Rodovia|Estrada)\s+(?:d[aeo]s?\s+)?[A-ZÀ-Ú0-9][^<>\n]{3,60},\s*(?:n[ºo°.]*\s*)?\d+/.test(s);

const VOLTA = /arrependimento|\b(?:7|sete)\s*(?:\(sete\)\s*)?dias|trocas?\s+e\s+devolu|devolu[cç](?:ão|ao|oes|ões)|reembolso|desist[eê]ncia|refund|garantia\s+de\s+\d+\s*dias/i;
const MENSAL = /R\$\s*\d[\d.,]*\s*(?:\/|por|ao)\s*(?:m[eê]s|ano)\b|\bplano\s+(?:mensal|anual)\b/i, ASSINA = /\bassin(?:ar|e)\b|come[cç]ar\s+agora|teste\s+gr[aá]tis/i;
const CANCELA = /cancel(?:e|ar|amento|a)\b|billingPortal|billing_portal|cancel_at_period_end|subscriptions?\.(?:cancel|del)/i;
const COMISSAO = /href=["']https?:\/\/(?:amzn\.to\/|(?:www\.)?amazon\.com(?:\.br)?\/[^"']*[?&](?:amp;)?tag=|(?:www\.)?mercadolivre\.com(?:\.br)?\/sec\/|meli\.la\/|shope\.ee\/|s\.shopee\.com\.br\/|go\.hotmart\.com\/|(?:www\.)?awin1\.com\/)/i;
const AVISA_COMISSAO = /afiliad|affiliate|comiss(?:ão|ao|ões|oes)|#?\bpubli(?:cidade)?\b|patrocinad|parceria\s+paga|rel=["'][^"']*\bsponsored/i;
const SORTEIO = /participe\s+do\s+sorteio|concorra\s+a\s|compre\s+e\s+concorra|n[uú]meros?\s+da\s+sorte|rifa\s+(?:online|digital)|comprar?\s+(?:cotas?|bilhetes?)/i;
const AUTORIZA = /certificado\s+de\s+autoriza[cç][aã]o|autoriza[cç][aã]o\s+(?:SPA|SRE|SECAP|SEAE|CAIXA|n[º°o.])|\b(?:SPA|SRE|SECAP|SEAE)\/M[FE]\b/i;
const MEDICO = /\b(?:cardiologista|dermatologista|psiquiatra|pediatra|ortopedista|ginecologista|oftalmologista|endocrinologista|neurologista|urologista|cirurgi[aã]o\s+pl[aá]stico)\b/i, AGENDA = /agend(?:e|ar)\s+(?:sua\s+|uma\s+)?(?:consulta|avalia[cç][aã]o)|marque\s+sua\s+consulta/i;

/** Oferta parcelada sem o preço cheio por perto. */
export function parcelaSemTotal(txt) {
  for (const m of txt.matchAll(/\b(?:[2-9]|1\d|2[0-4])\s*x\s*(?:de\s*)?R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)/gi)) {
    const perto = txt.slice(Math.max(0, m.index - 250), m.index) + " " + txt.slice(m.index + m[0].length, m.index + m[0].length + 250), n = (x) => Number(x.replace(/\./g, "").replace(",", "."));
    if (/[àa]\s*vista|\btotal\b/i.test(perto)) continue;
    if (![...perto.matchAll(/(\d{1,2}\s*x\s*(?:de\s*)?)?R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)/gi)].some((o) => !o[1] && n(o[2]) > n(m[1]))) return m[0].trim();
  }
  return "";
}

/** Oferta mensal com o convite ao lado: preço numa página e "assinar" em outra não é oferta. */
const vendeMensal = (txt) => [...txt.matchAll(new RegExp(MENSAL.source, "gi"))].slice(0, 200).some((m) => ASSINA.test(txt.slice(Math.max(0, m.index - 400), m.index + 400)));

/** `html` é o que se viu das páginas; `codigo` é o resto do projeto (vazio no ar). `br` = site para o Brasil. */
export function leis({ html, codigo = "", loja, br = true }, cfg, rel) {
  const aceito = cfg.aceitos ?? {}, txt = limpo(html), tudo = `${html}\n${codigo}`;
  const nota = (id, item, falta, detalhe, conserto) => aceito[id] || rel.nota(GRUPO(), id, t(...item), falta ? "avisa" : "ok", falta ? detalhe : "", t(...conserto));
  if (!br) return;
  if (loja) nota("lei:arrependimento", ["Diz como desistir da compra em 7 dias", "Says how to cancel a purchase within 7 days"], !VOLTA.test(tudo), t("não achei", "not found"), ["Explique no site como pedir o cancelamento e o dinheiro de volta (CDC, art. 49; Decreto 7.962/2013, art. 5º). Vale para venda a consumidor.", "Explain on the site how to cancel and get the money back (Brazilian consumer code, art. 49). Applies to sales to consumers."]);
  if (vendeMensal(txt)) nota("lei:cancelar", ["Quem assina sabe como cancelar", "Subscribers know how to cancel"], !CANCELA.test(tudo), t("cobra todo mês e não fala em cancelar", "charges monthly and never mentions cancelling"), ["Diga na página de planos como cancelar, pelo mesmo caminho da assinatura.", "Say on the pricing page how to cancel, through the same path used to subscribe."]);
  const parcela = parcelaSemTotal(txt);
  if (parcela) nota("lei:avista", ["Parcela aparece junto do preço à vista", "Installments come with the full price"], true, parcela, ["Mostre o preço à vista ao lado da parcela, em letra legível (Lei 10.962/2004, art. 2º, III).", "Show the full price next to the installment (Brazilian Law 10.962/2004)."]);
  if (COMISSAO.test(html)) nota("lei:comissao", ["Avisa que ganha comissão pelo link", "Discloses affiliate links"], !AVISA_COMISSAO.test(html), t("há link de afiliado sem aviso", "affiliate link with no notice"), ["Escreva perto do link que você recebe comissão (CDC, art. 36: propaganda tem de ser reconhecida na hora).", "State near the link that you earn a commission (Brazilian consumer code, art. 36)."]);
  if (SORTEIO.test(txt) && /<form\b|<button\b|<input\b/i.test(html)) nota("lei:sorteio", ["O sorteio mostra a autorização", "The raffle shows its authorization"], !AUTORIZA.test(txt), t("sorteio sem número de autorização", "raffle with no authorization number"), ["Sorteio para promover venda precisa de autorização do Ministério da Fazenda antes de começar (Lei 5.768/1971). Mostre o número.", "Promotional raffles in Brazil need prior government authorization (Law 5.768/1971). Show the number."]);
  if (MEDICO.test(txt) && AGENDA.test(txt)) nota("lei:medico", ["O site do médico mostra o CRM", "The doctor's site shows the license number"], !/\bCRM\b[^\n]{0,20}\d{3,}/i.test(txt), t("não achei o CRM", "no license number found"), ["Mostre nome, a palavra MÉDICO, o CRM e, se anunciar especialidade, o RQE (Resolução CFM 2.336/2023, art. 4º).", "Show name, license number (CRM) and specialty registration (RQE) (CFM Resolution 2.336/2023)."]);
}
