// Folha de entrega: a página que quem fez manda para quem vai usar. Linguagem de cliente, campos para preencher e nenhuma promessa.
// Um arquivo só, sem rede e sem script: os campos são do próprio navegador, e "Salvar como PDF" leva o que foi escrito.
import { limpo, t } from "./base.mjs";
import { acao } from "./relatorio-html.mjs";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const CERTO = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.4 3.3L13 4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** O porquê de cada ponto aberto. Sem risco escrito, serve a ordem de conserto, desde que não traga código nem caminho de arquivo. */
const porque = (i) => i.risco || (i.conserto && !/[`/\\{}<>]/.test(acao(i)) && acao(i) !== i.item ? `${acao(i)}.` : "");

/** O que impede a folha de sair. A falha guardada na linha de base continua aberta: para o cliente ela vale igual. */
export const impede = (itens) => itens.filter((i) => i.nivel === "trava" || i.era === "trava");

/** O que passa para o nome do cliente. Cada linha é uma dor conhecida de quem recebeu um site e ficou preso a quem fez. */
const SEU = ({ pagamento, ia } = {}) => [
  [t("Domínio", "Domain"), t("O endereço está registrado no seu nome, não no de quem fez.", "The address is registered in your name, not in the maker's."), t("Onde está e quando vence", "Where, and when it expires")],
  [t("Hospedagem", "Hosting"), t("A conta do lugar onde o sistema roda é sua.", "The account where the system runs is yours."), t("Serviço e custo por mês", "Service and monthly cost")],
  [t("Código", "Code"), t("Você tem acesso à versão que está no ar.", "You have access to the version that is live."), t("Onde está guardado", "Where it is kept")],
  [t("Dados e cópia", "Data and backup"), t("Existe cópia automática, e alguém já testou trazer de volta.", "There is an automatic backup, and someone has tested restoring it."), t("Quando roda e quem restaura", "When, and who restores it")],
  [t("Contas pagas", "Paid accounts"), `${pagamento && ia ? t("Pagamento e IA estão", "Payments and AI are") : pagamento ? t("O pagamento está", "Payments are") : ia ? t("A IA está", "AI is") : t("Os serviços pagos estão", "Paid services are")} ${t("no seu nome e no seu cartão, com limite de gasto.", "in your name and on your card, with a spending limit.")}`, t("Quais são e o limite", "Which ones, and the limit")],
  [t("Senhas", "Passwords"), t("Você recebeu os acessos por um caminho seguro e trocou as senhas. Nunca escreva uma senha nesta folha.", "You received access through a safe channel and changed the passwords. Never write a password on this sheet."), t("Por onde foi entregue", "How it was delivered")],
  [t("Quem chamar", "Who to call"), t("Você sabe quem procurar se parar de funcionar.", "You know who to reach if it stops working."), t("Nome, contato e prazo", "Name, contact, response time")],
  [t("Depois da entrega", "After handover"), t("Está combinado o que é ajuste incluído e o que é pedido novo.", "It is agreed what counts as an included fix and what is a new request."), t("Ajustes incluídos até", "Fixes included until")],
];

export function folhaDeEntrega({ nome, itens, cliente = "", por = "", aceitos = [], quando = new Date(), noAr = [], tem = {} }) {
  if (impede(itens).length) throw new Error("folha com trava"); // quem chama já recusou; aqui é a segunda tranca
  const en = t(false, true), dia = new Intl.DateTimeFormat(en ? "en" : "pt-BR", { dateStyle: "long" }).format(quando);
  const abertos = itens.filter((i) => i.nivel === "avisa" || i.nivel === "antiga"), certos = itens.filter((i) => i.nivel === "ok");
  const grupos = [...new Set(certos.map((i) => i.grupo))].map((g) => [g, certos.filter((i) => i.grupo === g)]);
  const campo = (rotulo, valor = "", id = "") => `<input type="text"${id ? ` id="${id}"` : ""} aria-label="${esc(rotulo)}" placeholder="${esc(rotulo)}" value="${esc(limpo(valor))}" autocomplete="off">`;
  const n = (q, um, varios) => `${q} ${q === 1 ? um : varios}`;
  return `<!DOCTYPE html>
<html lang="${en ? "en" : "pt-BR"}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(limpo(nome))}: ${t("folha de entrega", "handover sheet")}</title>
<style>
  :root { --ink:#0d0d12; --paper:#f4f3ee; --ok:#1f7a4d; --avisa:#8a5600; --linha:#0d0d1226; }
  * { box-sizing:border-box; margin:0; } body { font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif; color:var(--ink); background:#e7e6e0; padding:24px 14px; }
  main { max-width:760px; margin:auto; background:var(--paper); border:2px solid var(--ink); }
  header, section, footer { padding:26px; } section { border-top:2px solid var(--ink); }
  .marca { font:600 13px/1.3 ui-monospace,monospace; }
  h1 { font-size:clamp(28px,7vw,44px); line-height:1.05; margin:10px 0 18px; overflow-wrap:anywhere; } h2 { font-size:21px; line-height:1.2; margin-bottom:4px; }
  .sub { font-size:15px; margin-bottom:14px; }
  .quem { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:14px; } .quem span { display:block; font-size:13px; }
  .vereda { margin-top:20px; padding:14px 16px; background:var(--ink); color:#fff; font-weight:700; font-size:18px; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  input[type=text] { width:100%; min-height:44px; font:inherit; color:inherit; background:#fff; border:0; border-bottom:2px solid var(--ink); border-radius:0; padding:8px 10px; }
  input::placeholder { color:#5c5c66; } :focus-visible { outline:3px solid #2f62d8; outline-offset:2px; }
  .linha { display:grid; grid-template-columns:30px 1fr; gap:4px 12px; padding:14px 0; border-top:1px solid var(--linha); break-inside:avoid; } .linha input[type=text] { grid-column:2; }
  .linha input[type=checkbox] { width:26px; height:26px; margin:0; accent-color:var(--ok); } .linha label { cursor:pointer; } .linha b { display:block; }
  details { border-top:1px solid var(--linha); } summary { cursor:pointer; min-height:44px; padding:10px 0; font-weight:600; display:flex; gap:12px; align-items:center; list-style:none; } summary::-webkit-details-marker { display:none; }
  summary svg { width:22px; height:22px; flex:none; color:var(--ok); } summary span { margin-left:auto; font-weight:400; font-size:14px; white-space:nowrap; } summary span::after { content:" +"; } details[open] summary span::after { content:" −"; }
  details li, .notas li { font-size:15px; margin:0 0 6px; } details ul { padding:0 0 12px 52px; } .notas { padding-left:20px; }
  .aberto { padding:14px 0; border-top:1px solid var(--linha); break-inside:avoid; } .aberto b { color:var(--avisa); } .aberto p { font-size:15px; margin:2px 0 8px; }
  .assina { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:34px 24px; padding-top:44px; } .assina p { border-top:2px solid var(--ink); padding-top:6px; font-size:14px; }
  footer { border-top:2px solid var(--ink); font-size:13px; }
  @media print { body { background:#fff; padding:0; } main { border:0; max-width:none; } .tela { display:none; } input::placeholder { color:transparent; } summary span::after { content:none !important; } }
</style></head>
<body><main>
  <header>
    <p class="marca">${t("Folha de entrega", "Handover sheet")}</p>
    <h1>${esc(limpo(nome))}</h1>
    <div class="quem">
      <label><span>${t("Para", "For")}</span>${campo(t("Nome do cliente", "Client name"), cliente)}</label>
      <label><span>${t("Feito por", "Made by")}</span>${campo(t("Quem está entregando", "Who is handing it over"), por)}</label>
    </div>
    <p class="vereda">${esc(t(`Conferido em ${dia}. Nada que impeça de publicar.`, `Checked on ${dia}. Nothing that blocks publishing.`))}</p>
    <p class="sub tela" style="margin:14px 0 0">${t("Preencha os campos e use Imprimir, Salvar como PDF. O que você escrever não fica guardado nesta página.", "Fill in the fields and use Print, Save as PDF. What you type is not saved in this page.")}</p>
  </header>
  <section>
    <h2>${t("O que é seu", "What is yours")}</h2>
    <p class="sub">${t("Marque só o que já está resolvido. O que ficar em branco é o que ainda falta combinar.", "Tick only what is already settled. Whatever stays blank still has to be agreed.")}</p>
    ${SEU(tem).map(([titulo, frase, dica], k) => `<div class="linha"><input type="checkbox" id="s${k}"><label for="s${k}"><b>${esc(titulo)}</b>${esc(frase)}</label>${campo(dica)}</div>`).join("\n    ")}
  </section>
  ${abertos.length ? `<section>
    <h2>${t("Ainda em aberto", "Still open")}</h2>
    <p class="sub">${esc(t(`${n(abertos.length, "ponto que não impede", "pontos que não impedem")} de publicar, mas que você precisa saber.`, `${n(abertos.length, "point that does not block", "points that do not block")} publishing, but that you should know about.`))}</p>
    ${abertos.map((i) => `<div class="aberto"><b>${esc(i.item)}</b>${porque(i) ? `<p>${esc(porque(i))}</p>` : ""}${campo(t("Quem resolve e até quando", "Who fixes it and by when"))}</div>`).join("\n    ")}
  </section>` : ""}
  <section>
    <h2>${t("O que foi conferido", "What was checked")}</h2>
    <p class="sub">${esc(noAr.length ? t(`O código e o site no ar: ${noAr.join(", ")}.`, `The code and the live site: ${noAr.join(", ")}.`) : t("Só o código. O site no ar não entrou nesta conferência.", "The code only. The live site was not part of this check."))}</p>
    ${grupos.map(([g, l]) => `<details><summary>${CERTO}${esc(g)}<span>${esc(n(l.length, t("item certo", "item fine"), t("itens certos", "items fine")))}</span></summary><ul>${l.map((i) => `<li>${esc(i.item)}</li>`).join("")}</ul></details>`).join("\n    ")}
  </section>
  ${aceitos.length ? `<section>
    <h2>${t("Avisos que quem fez decidiu aceitar", "Warnings the maker chose to accept")}</h2>
    <p class="sub">${t("Não aparecem como falha. O motivo é de quem fez, com as palavras dele.", "They do not show as findings. The reason is the maker's, in their own words.")}</p>
    <ul class="notas">${aceitos.map((m) => `<li>${esc(limpo(m))}</li>`).join("")}</ul>
  </section>` : ""}
  <section>
    <h2>${t("O que esta folha não diz", "What this sheet does not say")}</h2>
    <p>${t("Ela mostra o que foi olhado neste dia. Não garante que nunca vai haver falha: o sistema muda e brechas novas aparecem. Peça uma conferência nova a cada mudança grande.", "It shows what was looked at on this day. It does not guarantee there will never be a flaw: the system changes and new holes appear. Ask for a new check after every big change.")}</p>
    <div class="assina"><p>${t("Quem entrega, e a data", "Handed over by, and date")}</p><p>${t("Quem recebe, e a data", "Received by, and date")}</p></div>
  </section>
  <footer>${t("Conferência feita com", "Checked with")} <strong>0xViccari Last Check</strong>, ${t("programa aberto e gratuito", "free and open source")}: github.com/0xViccari/last-check</footer>
</main></body></html>
`;
}
