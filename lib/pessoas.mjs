// Dado pessoal que qualquer um recebe. A página chama um endereço do próprio site para montar a tela; se ele responde a quem não entrou
// com CPF, e-mail de cliente ou senha guardada, um estranho lê o mesmo sem abrir a página. Só GET, só o que a página já pede, e o valor nunca aparece.
import { t } from "./base.mjs";

const SAIR = /(?:logout|sair|signout|sign-out|delete|apagar|remove|excluir|unsubscribe|cancel|reset|cdn-cgi)/i;
const DA_CASA = /^(?:contato|contact|sac|suporte|support|info|hello|ola|oi|vendas|sales|comercial|atendimento|no-?reply|privacidade|privacy|dpo|lgpd|imprensa|press|financeiro|billing|admin|equipe|team)@/i;

/** Os endereços que o código da página abre com um pedido simples. Com método, corpo ou pedaço variável, fica de fora: não dá para repetir sem inventar. */
export function chamados(textos, teto = 5) {
  const r = new Set();
  for (const s of textos) for (const m of s.matchAll(/\b(?:fetch|axios(?:\.get)?|getJSON|useSWR)\(\s*(["'`])(\/(?!\/)[\w./-]{1,120}(?:\?[\w=&.-]{1,80})?)\1\s*(\)|,[^)]{0,200})/g)) {
    if (SAIR.test(m[2]) || /\.(?:[mc]?js|css|html?|svg|png|jpe?g|webp|woff2?)(?:\?|$)/i.test(m[2])) continue;
    if (/\bmethod\b|\bbody\b/.test(m[3])) continue;
    r.add(m[2]); if (r.size >= teto) return [...r];
  }
  return [...r];
}
/** Os dois números do fim conferem? Onze algarismos quaisquer (telefone, protocolo) quase nunca passam. */
export function cpfValido(x) {
  const n = x.replace(/\D/g, ""); if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false;
  const d = (k) => { let s = 0; for (let i = 0; i < k; i++) s += Number(n[i]) * (k + 1 - i); return ((s * 10) % 11) % 10; };
  return d(9) === Number(n[9]) && d(10) === Number(n[10]);
}
/** Quantas pessoas a resposta entrega. Nunca devolve o dado, só a conta. */
export function pessoasEm(corpo, host = "") {
  let raiz; try { raiz = JSON.parse(corpo); } catch { return null; }
  if (!raiz || typeof raiz !== "object") return null;
  const cpfs = new Set(), emails = new Set(), senhas = new Set(), fila = [["", raiz]], casa = host.replace(/^www\./, "");
  for (let n = 0; fila.length && n < 50_000; n++) {
    const [k, v] = fila.pop();
    if (v && typeof v === "object") { for (const [a, b] of Object.entries(v)) fila.push([Array.isArray(v) ? k : a, b]); continue; }
    const s = typeof v === "string" ? v.trim() : typeof v === "number" && /cpf/i.test(k) ? String(v).padStart(11, "0") : "";
    if (!s || s.length > 200) continue;
    if ((/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(s) || /cpf|document/i.test(k)) && cpfValido(s)) cpfs.add(s.replace(/\D/g, ""));
    else if (/^[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{2,24}){1,3}$/.test(s) && !DA_CASA.test(s) && !(casa && s.toLowerCase().endsWith(`@${casa}`))) emails.add(s.toLowerCase());
    else if (/^\$(?:2[aby]|argon2(?:id?|d))\$/.test(s)) senhas.add(s);
  }
  return { cpfs: cpfs.size, emails: emails.size, senhas: senhas.size };
}

export async function pessoasNoAr({ base, pega, textos }, cfg, rel, g) {
  if (cfg.aceitos?.["dado-aberto"]) return;
  const origem = new URL(base), lista = chamados(textos); if (!lista.length) return;
  try { await pega.junto?.(lista.map((c) => origem.origin + c)); } catch { return; } // numa viagem só; recusado, não opina
  const achou = []; let lidos = 0, trava = false;
  for (const c of lista) {
    let r; try { r = await pega(origem.origin + c); } catch { return; } // a página recusou o endereço: não conferiu, não opina
    if (r.barrado) return;
    if (r.s !== 200 || !/json/i.test(r.h.get("content-type") ?? "")) continue;
    const p = pessoasEm(r.t, origem.hostname); if (!p) continue;
    lidos++;
    const ditos = [p.senhas && t(`${p.senhas} senha${p.senhas > 1 ? "s" : ""} de pessoa`, `${p.senhas} stored password${p.senhas > 1 ? "s" : ""}`), p.cpfs && `${p.cpfs} CPF`, p.emails > 2 && t(`${p.emails} e-mails de pessoas`, `${p.emails} people's e-mails`)].filter(Boolean);
    if (!ditos.length) continue;
    // Um CPF só pode ser o de quem vende, que a lei manda mostrar. Mais de um é lista de gente.
    if (p.senhas || p.cpfs > 1 || p.emails > 2) trava = true;
    achou.push(`${c.split("?")[0]}: ${ditos.join(", ")}`);
  }
  if (lidos) rel.nota(g, "dado-aberto", t(`Os endereços que a página chama não entregam dado de pessoas (abertos: ${lidos})`, `The addresses the page calls do not hand out personal data (opened: ${lidos})`), achou.length ? (trava ? "trava" : "avisa") : "ok", achou.join("; "),
    trava ? t("Confira no servidor quem está pedindo antes de responder, e devolva só os campos que a tela usa. Se já esteve aberto, trate como vazamento.", "Check who is asking on the server before answering, and return only the fields the screen uses. If it was open, treat it as a leak.")
      : t("Se é o CPF de quem vende, escreva na própria página, sem um endereço só para ele, e responda com `Cache-Control: private, no-store`. Se é de cliente, confira o login antes de responder.", "If it belongs to the seller, write it on the page itself instead of a separate address, and answer with `Cache-Control: private, no-store`. If it belongs to a customer, check the login first."));
}
