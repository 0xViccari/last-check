// Relatório num arquivo só: abre no navegador e vira PDF em "Salvar como PDF" (inclusive no celular).
// Sem rede, sem fonte de fora, sem script: só HTML e estilo. Nunca mostra chave (o relatório já vem sem valor de segredo).
import { t } from "./base.mjs";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ICONE = {
  trava: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1 15 14H1Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 6v4M8 12v.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  avisa: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 4.6v4M8 11v.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  ok: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m5 8 2 2 4-4.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

export function relatorioHtml({ nome, itens, trava, avisa, ok, quando = new Date(), noAr = false }) {
  const en = t(false, true);
  const L = en
    ? { tit: "Security check", feito: "0xViccari Security Test", trava: "Blocking", avisa: "Warnings", ok: "Fine", nota: "Passing means these things were checked, not that you are secure.", data: "Run on", nenhum: "Nothing to show." }
    : { tit: "Conferência de segurança", feito: "0xViccari Security Test", trava: "Trava", avisa: "Avisa", ok: "Certo", nota: "Passar diz o que foi conferido, não que está seguro.", data: "Rodado em", nenhum: "Nada a mostrar." };
  const vereda = noAr
    ? (trava ? t("Tem o que resolver.", "Needs fixing.") : avisa ? t("Quase lá.", "Almost there.") : t("Está em ordem.", "All good."))
    : (trava ? t("Ainda não.", "Not yet.") : avisa ? t("Vai, com ressalvas.", "Go, with care.") : t("Vai pro ar.", "Ship it."));
  const grupos = [...new Set(itens.map((i) => i.grupo))];
  const fmt = new Intl.DateTimeFormat(en ? "en" : "pt-BR", { dateStyle: "long", timeStyle: "short" });
  const bloco = (g) => `<section class="g"><h2>${esc(g)}</h2>${itens.filter((i) => i.grupo === g).map((i) => `
      <div class="i ${i.nivel}"><span class="ic">${ICONE[i.nivel]}</span><div><p class="it">${esc(i.item)}${i.detalhe ? ` <span class="de">${esc(i.detalhe)}</span>` : ""}</p>${i.conserto ? `<p class="co">${esc(i.conserto)}</p>` : ""}</div></div>`).join("")}</section>`;
  return `<!DOCTYPE html>
<html lang="${en ? "en" : "pt-BR"}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(nome)} — ${L.tit}</title>
<style>
  :root { --ink:#0d0d12; --paper:#f4f3ee; --trava:#c7362b; --avisa:#b8750a; --ok:#1f7a4d; }
  * { box-sizing:border-box; margin:0; } body { font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif; color:var(--ink); background:#e7e6e0; padding:24px 14px; }
  main { max-width:760px; margin:auto; background:var(--paper); border:2px solid var(--ink); }
  header { padding:26px 26px 22px; border-bottom:2px solid var(--ink); }
  .marca { font:600 13px/1 ui-monospace,monospace; letter-spacing:.04em; opacity:.7; }
  h1 { font-size:clamp(26px,6vw,40px); line-height:1.05; margin:10px 0 4px; }
  .data { font-size:14px; opacity:.7; }
  .vereda { margin-top:18px; padding:12px 16px; border:2px solid var(--ink); background:var(--ink); color:#fff; font-weight:700; font-size:18px; }
  .contas { display:flex; gap:10px; margin-top:16px; flex-wrap:wrap; }
  .c { flex:1 1 120px; border:2px solid var(--ink); padding:12px 14px; } .c b { display:block; font-size:30px; line-height:1; } .c span { font-size:13px; }
  .c.trava { color:var(--trava); } .c.avisa { color:var(--avisa); } .c.ok { color:var(--ok); }
  .g { padding:8px 26px 2px; } .g h2 { font-size:19px; margin:20px 0 6px; padding-bottom:6px; border-bottom:1px solid #0003; }
  .i { display:flex; gap:12px; padding:12px 0; border-bottom:1px solid #0002; break-inside:avoid; }
  .ic { flex:none; width:22px; height:22px; } .ic svg { width:22px; height:22px; display:block; }
  .i.trava .ic { color:var(--trava); } .i.avisa .ic { color:var(--avisa); } .i.ok .ic { color:var(--ok); }
  .it { font-weight:600; } .de { font-weight:400; font-family:ui-monospace,monospace; font-size:13px; opacity:.75; }
  .co { font-size:14px; opacity:.85; margin-top:3px; }
  footer { padding:18px 26px 24px; font-size:13px; opacity:.75; border-top:2px solid var(--ink); }
  @media print { body { background:#fff; padding:0; } main { border:0; max-width:none; } .vereda { -webkit-print-color-adjust:exact; print-color-adjust:exact; } }
</style></head>
<body><main>
  <header>
    <p class="marca">${esc(L.feito)}</p>
    <h1>${esc(nome)}</h1>
    <p class="data">${esc(L.data)} ${esc(fmt.format(quando))}</p>
    <p class="vereda">${esc(vereda)}</p>
    <div class="contas">
      <div class="c trava"><b>${trava}</b><span>${esc(L.trava)}</span></div>
      <div class="c avisa"><b>${avisa}</b><span>${esc(L.avisa)}</span></div>
      <div class="c ok"><b>${ok}</b><span>${esc(L.ok)}</span></div>
    </div>
  </header>
  ${grupos.length ? grupos.map(bloco).join("") : `<section class="g"><p style="padding:20px 0">${esc(L.nenhum)}</p></section>`}
  <footer>${esc(L.nota)} — <strong>${esc(L.feito)}</strong> · github.com/0xViccari/security-test</footer>
</main></body></html>
`;
}
