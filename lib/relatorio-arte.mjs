import { LETRA } from "./letra.mjs";

/** Traço de 24 x 24. A ordem importa: o primeiro nome que casar com o grupo ganha. */
const DESENHOS = [
  [/achável|discover/i, "M10.5 3a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15ZM16 16l5 5"],
  [/segredo|secret/i, "M15.5 3a5.5 5.5 0 1 1-4.6 8.5L4 18.4V21h3v-2h2v-2h2l1.6-1.6M16.6 7.4v.1"],
  [/banco|database/i, "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3ZM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"],
  [/inje|código$|^code$/i, "M3 4h18v16H3zM7 9l3 3-3 3M12.5 15H17"],
  [/conta|pagamento|account/i, "M3 5h18v14H3zM3 10h18M7 15h4"],
  [/depend|instala|install/i, "M12 2.5 21 7v10l-9 4.5L3 17V7zM3 7l9 4.5L21 7M12 11.5v10"],
  [/actions/i, "M6 3v12M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM18 9c0 5-6 4-9.6 7.2"],
  [/instru|instruction|\bIA\b|\bAI\b/, "M5 8h14v11H5zM12 8V4M12 4h.1M9 12.5v2M15 12.5v2M2.5 12v4M21.5 12v4"],
  [/servidor|server/i, "M3 4h18v7H3zM3 13h18v7H3zM7 7.5h.1M7 16.5h.1M11 7.5h6M11 16.5h6"],
  [/aparência|appearance|celular|mobile/i, "M7 2.5h10v19H7zM10.5 18.5h3"],
  [/acessib|accessib/i, "M12 3.2a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2ZM4 9l8 1.5L20 9M12 10.5V15M12 15l-3.5 6M12 15l3.5 6"],
  [/velocidade|speed/i, "M13 2 4 13.5h7L10 22l10-12h-7z"],
  [/legal|lgpd/i, "M12 3v18M7 21h10M4 7h16M4 7l-2.5 7h6zM20 7l-3.5 7h6z"],
  [/regras|rules/i, "M9 5h12M9 12h12M9 19h12M3 5l1.2 1.2L6.5 4M3 12l1.2 1.2L6.5 11M3 19l1.2 1.2L6.5 18"],
  [/domínio|domain/i, "M3 5h18v14H3zM3 6l9 7 9-7"],
  [/extens|desktop|computador/i, "M3 4h18v16H3zM3 9h18M6.5 6.5h.1M9.5 6.5h.1"],
  [/entradas|ways/i, "M13 3h7v18h-7M3 12h11M10 8l4 4-4 4"],
  [/fundo|deep/i, "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z"],
  [/^site|fora|https?/i, "M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19ZM2.5 12h19M12 2.5c5 5.5 5 13.5 0 19M12 2.5c-5 5.5-5 13.5 0 19"],
];
const ESCUDO = "M12 2.5 20 6v6c0 5-3.4 8.2-8 9.5C7.4 20.2 4 17 4 12V6zM8.5 12l2.5 2.5 4.5-5";
const traco = (d, classe = "tr") => `<svg class="${classe}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const desenho = (grupo) => DESENHOS.find(([re]) => re.test(grupo))?.[1] ?? ESCUDO;
export const icone = (grupo) => traco(desenho(grupo));
const FANTASMA = "M4 21v-9a8 8 0 0 1 16 0v9l-3-2-2.5 2-2.5-2-2.5 2L7 19z", OLHOS = "M9.5 11.5v.6M14.5 11.5v.6";
/** A falha encenada: o estranho entra pelo buraco e leva o que é seu. Marcou como arrumada, a parede desce e ele bate nela. */
export const cena = (grupo) => `<svg class="cena" viewBox="0 0 260 176" aria-hidden="true"><path class="chao" d="M0 158h260"/><path class="buraco" d="M132 158V66h24v92"/><path class="casa" d="M174 78h74v80h-74z"/><path class="bem" d="${desenho(grupo)}" transform="translate(187 94) scale(2)"/><g class="muro"><path d="M132 64h24v22h-24zM132 88h24v22h-24zM132 112h24v22h-24zM132 136h24v22h-24z"/></g><g class="estranho"><g transform="translate(6 92) scale(2.9)"><path class="corpo-e" d="${FANTASMA}"/><path class="olho" d="${OLHOS}"/></g><path class="leva" d="${desenho(grupo)}" transform="translate(52 84) scale(1.5)"/></g></svg>`;
export const SINAL = {
  trava: traco("M12 3 2.5 20.5h19zM12 10v4.5M12 17.6v.1"), avisa: traco("M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19ZM12 7v6M12 16.6v.1"),
  antiga: traco("M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19ZM12 6.5V12l3.5 2"), ok: traco("M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19ZM7.6 12.4l3 3 5.8-6.4"),
  estranho: traco("M4 21v-9a8 8 0 0 1 16 0v9l-3-2-2.5 2-2.5-2-2.5 2L7 19zM9.5 11.5v.6M14.5 11.5v.6"), conserto: traco("M14.5 6.5a4.5 4.5 0 0 1 6-3l-3 3 .5 2 2 .5 3-3a4.5 4.5 0 0 1-6 5.5L8 20.5a2.5 2.5 0 0 1-4-4l9.5-9"),
  site: traco("M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19ZM2.5 12h19M12 2.5c5 5.5 5 13.5 0 19M12 2.5c-5 5.5-5 13.5 0 19"),
  github: '<svg class="ch" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .2a8 8 0 0 0-2.5 15.6c.4.1.5-.2.5-.4v-1.4c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.2 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.2-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.5 7.5 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.2 0 3.1-1.9 3.7-3.7 3.9.3.3.6.8.6 1.5v2.2c0 .2.1.5.5.4A8 8 0 0 0 8 .2Z"/></svg>',
};
export const MARCA = '<svg class="lg" viewBox="0 0 34 34" aria-hidden="true"><path class="lf" d="M0 0h34v34H0z"/><path class="lt" d="M9 11l6 5.5L9 22M17.5 23.5H25"/></svg>';

/** O que trava é um fantasma: some quando se conserta. Pixel de 2,5, desenho nosso. */
const fantasma = (x, y) => `M${x + 12.5} ${y + 7.5}h15v2.5h2.5v2.5h2.5v20h-5v-2.5h-5v2.5h-5v-2.5h-5v2.5h-5v-20h2.5v-2.5h2.5zM${x + 12.5} ${y + 15}v5h2.5v-5zM${x + 25} ${y + 15}v5h2.5v-5z`;
/** Cada conferência é um quadradinho, na ordem em que foi feita. A falha leva para o cartão dela. */
export function mapa(itens, rotulo, esc, numero) {
  const n = itens.length, col = n <= 40 ? 8 : n <= 96 ? 12 : 18, L = 40, P = 46, lin = Math.ceil(n / col);
  const q = itens.map((i, k) => {
    const x = (k % col) * P, y = Math.floor(k / col) * P, s = i.nivel === "ok" ? `M${x + 13} ${y + 20.5}l5 5 9.5-10.5` : i.nivel === "antiga" ? `M${x + 13} ${y + 20}h14` : i.nivel === "trava" ? fantasma(x, y) : `M${x + 20} ${y + 11.5}v11M${x + 20} ${y + 28.3}v.2`;
    const f = numero(i), d = `<g class="q ${i.nivel}${f ? ` k k${f}` : ""}"><title>${esc(`${i.grupo}: ${i.item}`)}</title><path class="qf" d="M${x} ${y}h${L}v${L}h-${L}z"/><path class="qs" d="${s}"/>${f ? `<path class="qv" d="M${x + 13} ${y + 20.5}l5 5 9.5-10.5"/>` : ""}</g>`;
    return f ? `<a href="#f${f}">${d}</a>` : d;
  }).join("");
  const base = itens.map((_, k) => `M${(k % col) * P} ${Math.floor(k / col) * P}h${L}v${L}h-${L}z`).join("");
  return `<svg class="mapa-base" viewBox="0 0 ${col * P - 6} ${Math.max(1, lin) * P - 6}" aria-hidden="true"><path d="${base}"/></svg><i class="feixe"></i><svg class="mapa${itens.every((i) => i.nivel === "ok") ? " limpo" : ""}" viewBox="0 0 ${col * P - 6} ${Math.max(1, lin) * P - 6}" role="img" aria-label="${esc(rotulo)}">${q}</svg>`;
}
/** A borda entre duas faixas, feita dos mesmos quadradinhos. O nome do projeto escolhe o desenho: cada relatório tem a sua. */
export function borda(nome, classe) {
  let s = 7; for (const c of `${nome}${classe}`) s = (s * 31 + c.codePointAt(0)) >>> 0;
  const sorte = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32), C = 120, U = 12, H = 5;
  let a = "", b = "", h = 2;
  for (let i = 0; i < C; i++) {
    if (sorte() < .62) h = Math.min(H - 1, Math.max(1, h + (sorte() < .5 ? -1 : 1)));
    a += `M${i * U} ${(H - h) * U}h${U}v${h * U}h-${U}z`;
    if (sorte() < .34) b += `M${i * U} ${(H - h - 1) * U}h${U}v${U}h-${U}z`;
  }
  return `<svg class="borda ${classe}" viewBox="0 0 ${C * U} ${H * U}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path class="bm" d="${b}"/><path class="bc" d="${a}"/></svg>`;
}
/** https://www.viccari.com.br/last-check. Relatório impresso também precisa de porta de entrada. */
export const QR = '<svg class="qr" viewBox="-2 -2 33 33" role="img" aria-label="QR: viccari.com.br/last-check"><path class="qb" d="M-2-2h33v33H-2z"/><path d="M0 0h7v1h-7zM10 0h1v1h-1zM12 0h2v1h-2zM16 0h5v1h-5zM22 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM9 1h3v1h-3zM13 1h1v1h-1zM15 1h2v1h-2zM20 1h1v1h-1zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h1v1h-1zM10 2h1v1h-1zM14 2h1v1h-1zM19 2h2v1h-2zM22 2h1v1h-1zM24 2h3v1h-3zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h2v1h-2zM11 3h2v1h-2zM15 3h1v1h-1zM17 3h3v1h-3zM22 3h1v1h-1zM24 3h3v1h-3zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h2v1h-2zM13 4h1v1h-1zM16 4h5v1h-5zM22 4h1v1h-1zM24 4h3v1h-3zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h10v1h-10zM20 5h1v1h-1zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h7v1h-7zM8 7h2v1h-2zM11 7h3v1h-3zM15 7h2v1h-2zM18 7h2v1h-2zM0 8h1v1h-1zM2 8h5v1h-5zM9 8h4v1h-4zM14 8h2v1h-2zM17 8h1v1h-1zM22 8h5v1h-5zM0 9h3v1h-3zM4 9h1v1h-1zM10 9h1v1h-1zM12 9h1v1h-1zM16 9h1v1h-1zM18 9h3v1h-3zM22 9h3v1h-3zM28 9h1v1h-1zM3 10h1v1h-1zM6 10h3v1h-3zM10 10h2v1h-2zM15 10h1v1h-1zM17 10h2v1h-2zM0 11h3v1h-3zM4 11h1v1h-1zM7 11h1v1h-1zM9 11h1v1h-1zM14 11h2v1h-2zM18 11h6v1h-6zM25 11h1v1h-1zM27 11h1v1h-1zM0 12h1v1h-1zM3 12h5v1h-5zM10 12h1v1h-1zM17 12h1v1h-1zM19 12h1v1h-1zM25 12h2v1h-2zM1 13h2v1h-2zM8 13h1v1h-1zM10 13h1v1h-1zM12 13h3v1h-3zM16 13h1v1h-1zM19 13h1v1h-1zM21 13h2v1h-2zM24 13h1v1h-1zM28 13h1v1h-1zM0 14h2v1h-2zM4 14h1v1h-1zM6 14h1v1h-1zM8 14h2v1h-2zM13 14h6v1h-6zM20 14h4v1h-4zM25 14h2v1h-2zM1 15h1v1h-1zM7 15h7v1h-7zM18 15h1v1h-1zM23 15h2v1h-2zM27 15h1v1h-1zM1 16h2v1h-2zM5 16h2v1h-2zM8 16h2v1h-2zM11 16h2v1h-2zM14 16h2v1h-2zM17 16h3v1h-3zM23 16h1v1h-1zM25 16h2v1h-2zM0 17h1v1h-1zM2 17h3v1h-3zM8 17h3v1h-3zM16 17h9v1h-9zM26 17h1v1h-1zM28 17h1v1h-1zM0 18h1v1h-1zM2 18h5v1h-5zM8 18h2v1h-2zM11 18h2v1h-2zM15 18h3v1h-3zM21 18h1v1h-1zM23 18h1v1h-1zM26 18h1v1h-1zM0 19h1v1h-1zM3 19h1v1h-1zM5 19h1v1h-1zM7 19h1v1h-1zM9 19h1v1h-1zM14 19h3v1h-3zM19 19h1v1h-1zM22 19h3v1h-3zM27 19h1v1h-1zM0 20h3v1h-3zM5 20h2v1h-2zM8 20h1v1h-1zM10 20h3v1h-3zM17 20h1v1h-1zM20 20h5v1h-5zM26 20h3v1h-3zM8 21h3v1h-3zM13 21h2v1h-2zM17 21h4v1h-4zM24 21h5v1h-5zM0 22h7v1h-7zM9 22h1v1h-1zM11 22h5v1h-5zM19 22h2v1h-2zM22 22h1v1h-1zM24 22h3v1h-3zM0 23h1v1h-1zM6 23h1v1h-1zM8 23h2v1h-2zM13 23h1v1h-1zM15 23h2v1h-2zM18 23h3v1h-3zM24 23h1v1h-1zM0 24h1v1h-1zM2 24h3v1h-3zM6 24h1v1h-1zM8 24h3v1h-3zM14 24h4v1h-4zM20 24h5v1h-5zM26 24h1v1h-1zM0 25h1v1h-1zM2 25h3v1h-3zM6 25h1v1h-1zM8 25h1v1h-1zM10 25h2v1h-2zM13 25h1v1h-1zM16 25h1v1h-1zM18 25h2v1h-2zM23 25h1v1h-1zM25 25h4v1h-4zM0 26h1v1h-1zM2 26h3v1h-3zM6 26h1v1h-1zM8 26h1v1h-1zM10 26h1v1h-1zM13 26h4v1h-4zM18 26h1v1h-1zM21 26h7v1h-7zM0 27h1v1h-1zM6 27h1v1h-1zM20 27h2v1h-2zM23 27h1v1h-1zM25 27h1v1h-1zM27 27h1v1h-1zM0 28h7v1h-7zM8 28h1v1h-1zM10 28h1v1h-1zM13 28h5v1h-5zM19 28h1v1h-1zM22 28h5v1h-5z"/></svg>';

/** Marcar "já arrumei" muda o cartão, o quadradinho e o veredito, só com estilo. Uma lista de seletores troca as cores e a cena; o resto herda. */
export const MARCAVEIS = 60;
const ARRUMADO = Array.from({ length: MARCAVEIS }, (_, i) => `:root:has(#m${i + 1}:checked) .k${i + 1}`).join(",");
const TODOS = ":root:has(.m):not(:has(.m:not(:checked)))", SO_UM = ":root:has(.m:checked):has(.m:not(:checked)):not(:has(.m:not(:checked)~.m:not(:checked)))";

/** O único script do relatório: copia o pedido para a IA. O resto se mexe só com estilo. A soma vai na trava do arquivo, então nenhum outro script roda ali, nem um que viesse no nome de um arquivo do projeto conferido. Mudou o texto, muda a soma: o teste cobra. */
export const COPIA = `(()=>{const d=document,p=d.querySelector(".pedido pre"),bs=[...d.querySelectorAll(".copiar")];if(!p)return;let v;const diz=(s)=>bs.forEach((b)=>{b.classList.toggle("foi",s);b.lastElementChild.textContent=b.dataset[s?"foi":"vai"]});const marca=()=>{const r=d.createRange(),s=getSelection();r.selectNodeContents(p);s.removeAllRanges();s.addRange(r)};bs.forEach((b)=>{b.hidden=false;if(b.tagName==="A")b.setAttribute("role","button");b.addEventListener("click",async(e)=>{e.preventDefault();let ok=false;try{await navigator.clipboard.writeText(p.textContent);ok=true}catch{marca();try{ok=d.execCommand("copy")}catch{}}if(!ok){d.getElementById("ia").scrollIntoView();marca();return}diz(true);clearTimeout(v);v=setTimeout(diz,2600,false)})});diz(false)})()`;
export const SOMA_COPIA = "sha256-hKB2Jz9a+8IZhjHR7XKprJ4WPsXn0Zl9JOk3jknXvK8=";

export const ESTILO = `
@font-face{font-family:LC;font-weight:800;src:url(data:font/woff2;base64,${LETRA}) format("woff2")}
:root{--ink:#0a0a0c;--papel:#f4f3ee;--lima:#84ff2b;--coral:#ff6f61;--ouro:#ffce54;--trava:#c02b20;--avisa:#8a5a00;--ok:#14713f;--cinza:#55555f;--sai:cubic-bezier(.2,.8,.2,1);interpolate-size:allow-keywords}
*{box-sizing:border-box;margin:0}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth;scroll-padding-top:84px}
body{font:17px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:var(--papel);-webkit-print-color-adjust:exact;print-color-adjust:exact;counter-reset:falta trava avisa}
.cabeca,main,footer{overflow-x:clip}
.w{max-width:1120px;margin:auto;padding:0 clamp(20px,5vw,56px)}
h1,h2,h3,.num,.nome-lc,.falta{font-family:LC,"Arial Black",system-ui,sans-serif;font-weight:800;letter-spacing:-.035em;line-height:.98;text-wrap:balance}
h2{font-size:clamp(34px,5.4vw,58px)}
a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}
:focus-visible{outline:3px solid var(--lima);outline-offset:3px}
svg{display:block}.tr{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;width:24px;height:24px;flex:none}.ch{fill:currentColor;width:20px;height:20px;flex:none}
code,.de,.cmd,pre,.proj,.data{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.escuro{color:#fff;background-color:var(--ink);background-image:linear-gradient(#ffffff0b 1px,transparent 1px),linear-gradient(90deg,#ffffff0b 1px,transparent 1px);background-size:24px 24px}
.k{--c:var(--coral);--muro:-170px;--anda:rouba 4.6s infinite both;--fica:some 4.6s infinite both;--pega:pega 4.6s infinite both;--erro:1;--certo:0;--a:inline;--d:none}.avisa.k{--c:var(--ouro)}
${ARRUMADO}{--c:var(--lima);--muro:0px;--anda:bate 2.4s 1 both;--fica:none;--pega:none;--erro:0;--certo:1;--a:none;--d:inline;--t:var(--ok)}
.barra{position:sticky;top:0;z-index:9;background:var(--ink);color:#fff;border-bottom:1px solid #ffffff24}.barra .w{display:flex;align-items:center;gap:18px;min-height:64px}
.barra .falta{font-size:22px;white-space:nowrap;letter-spacing:-.02em}.ms{position:relative;display:flex;gap:6px;flex:1;min-width:0}.um{flex:0 1 46px;min-width:3px;height:44px}.um b{display:grid;place-items:center;height:100%;overflow:hidden;color:var(--ink);background:var(--coral);font:800 20px/1 LC,system-ui,sans-serif;transition:background .25s,transform .25s var(--sai)}.um.a b{background:var(--ouro)}.um:hover{text-decoration:none}.um:hover b{transform:translateY(-3px)}
.m{position:absolute;width:1px;height:44px;opacity:0;margin:0;pointer-events:none;counter-increment:falta trava}.m.a{counter-increment:falta avisa}.m:checked{counter-increment:none}.m:checked+.um b{background:var(--lima)}.m:focus-visible+.um b{outline:3px solid #fff;outline-offset:2px}.muitas{gap:2px}.muitas b{font-size:0}
.pausa{position:relative;display:none;width:44px;height:44px;place-items:center;cursor:pointer;flex:none}.pausa input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:pointer}.pausa .tr{width:20px;height:20px}.pausa .toca,.pausa input:checked~.para{display:none}.pausa input:checked~.toca{display:block}.pausa input:focus-visible~.tr{outline:3px solid var(--lima);outline-offset:4px}
.cabeca{position:relative;--tx:#fff;--sub:#a5a5b0;--luz:var(--lima);--luzt:var(--ink)}.cabeca::before{content:"";position:absolute;inset:0;background:var(--lima);clip-path:inset(100% 0 0 0);transition:clip-path .9s steps(14)}.cabeca>*{position:relative}
.topo .marca{position:relative}.topo .marca::after{content:"";position:absolute;inset:-9px 0}.topo{display:flex;align-items:center;justify-content:space-between;gap:10px 28px;flex-wrap:wrap;padding-top:22px;color:var(--tx)}
.marca{display:flex;align-items:center;gap:12px;font-size:19px}.marca .nome-lc{letter-spacing:-.02em}.lg{width:38px;height:38px}.lf{fill:var(--luz,var(--lima))}.lt{fill:none;stroke:var(--luzt,var(--ink));stroke-width:3.4}
.onde{display:flex;gap:2px 24px;flex-wrap:wrap;font-size:15px;font-weight:600}.onde a{display:flex;align-items:center;gap:8px;min-height:44px}.onde .tr,.onde .ch{width:19px;height:19px;color:var(--luz,var(--lima))}
.capa{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:40px clamp(28px,5vw,72px);align-items:center;padding-top:clamp(32px,5vw,64px);padding-bottom:clamp(40px,6vw,72px);color:var(--tx)}
.selo{display:inline-block;background:var(--luz);color:var(--luzt);font-weight:700;font-size:14px;padding:6px 12px;margin-bottom:22px}
.proj{font-size:17px;color:var(--sub);overflow-wrap:anywhere}
h1{font-size:clamp(60px,11.5vw,132px);letter-spacing:-.05em;line-height:.88;margin:12px 0 22px;color:var(--vc,var(--coral))}h1.longo{font-size:clamp(42px,6.4vw,76px);line-height:.95}.v-avisa{--vc:var(--ouro)}.v-ok{--vc:var(--lima)}
.vn,.v1,.vf,.fim{display:none}.vn::after{content:" " counter(falta) "."}
.contas{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:14px 30px}.contas li{display:flex;align-items:center;gap:10px;font-weight:600}.contas b{font:800 34px/1 LC,system-ui,sans-serif;letter-spacing:-.03em}.contas i{width:16px;height:16px;flex:none}
.contas .trava i{background:var(--coral)}.contas .avisa i{background:var(--ouro)}.contas .antiga i{background:#8d8d99}.contas .ok i{background:var(--lima)}
.data{font-size:14px;color:var(--sub);margin-top:24px}.que{font-size:15px;color:var(--sub);margin-top:10px;max-width:46ch;text-wrap:pretty}
.varre{position:relative}.mapa,.mapa-base{width:100%;height:auto;overflow:visible}.mapa-base{position:absolute;inset:0 0 auto}.mapa-base path{fill:#22222a}.mapa{position:relative}.feixe{position:absolute;z-index:2;top:-14px;bottom:26px;left:0;width:6px;background:var(--lima);box-shadow:0 0 34px 10px #84ff2b80;opacity:0}
.q{transform-box:fill-box;transform-origin:center;transition:transform .2s var(--sai)}.q:hover{transform:scale(1.14)}.q .qf{fill:var(--qf,#1b3310);transition:fill .3s}.q .qs,.q .qv{fill:none;stroke:var(--qs,#5fae2c);stroke-width:3.4;stroke-linecap:square}.q.trava.k .qs{fill:var(--ink);stroke:none}.q.k .qf{fill:var(--qf,var(--c))}.q.antiga .qf{fill:#8d8d99}.q.k .qs,.q.antiga .qs{stroke:var(--ink);stroke-width:5}.q.k .qs{opacity:var(--erro)}.q.k .qv{stroke:var(--qs,var(--ink));stroke-width:4;opacity:var(--certo)}.limpo .qf{fill:var(--lima)}.limpo .qs{stroke:var(--ink);stroke-width:4}
.leg{font-size:14px;color:var(--sub);margin-top:14px}
.borda{width:100%;height:60px;margin-bottom:-1px}.borda.papel .bc{fill:var(--papel)}.borda.papel .bm{fill:#8a8a86}.sobre-lima .borda.papel .bm{fill:#c4ee9e}.borda.lima .bc{fill:var(--lima)}.borda.lima .bm{fill:#c4ee9e}.borda.ink .bc{fill:var(--ink)}.borda.ink .bm{fill:#a9a9a5}
:root:has(.m:checked) :is(.v0,.v1,.vf){display:none}:root:has(.m:checked) .vn{display:inline}
${SO_UM} .vn{display:none}${SO_UM} .v1{display:inline}
${TODOS} :is(.vn,.v1,.contas,.levar){display:none}${TODOS} .vf{display:inline}${TODOS} .fim{display:block}
${TODOS} .cabeca{--tx:var(--ink);--sub:#1f3d0d;--luz:var(--ink);--luzt:var(--lima);--qf:var(--ink);--qs:var(--lima)}${TODOS} .cabeca::before{clip-path:inset(0)}${TODOS} h1{--vc:var(--ink)}${TODOS} .cabeca .bm{fill:#c4ee9e}
:root:has(.m:checked) .contas :is(.trava,.avisa) b{font-size:0}:root:has(.m:checked) .contas .trava b::after{content:counter(trava);font-size:34px}:root:has(.m:checked) .contas .avisa b::after{content:counter(avisa);font-size:34px}
.fim p{max-width:28em;font-weight:600}.fim .cmd{margin:14px 0 0;border-color:var(--ink);color:var(--lima);background:var(--ink)}
.sobre-lima{background:var(--lima)}.sobre-papel{background:var(--papel)}
section{padding:clamp(48px,7vw,84px) 0}section .sub{margin-top:12px;color:var(--cinza);font-size:18px;max-width:34em}
.f{display:grid;grid-template-columns:minmax(0,290px) minmax(0,1fr);margin-top:34px;background:#fff;border:2px solid var(--ink);box-shadow:9px 9px 0 var(--ink);break-inside:avoid}
.lado{position:relative;display:flex;align-items:flex-end;min-height:230px;border-right:2px solid var(--ink);overflow:hidden;background-color:var(--c);background-image:radial-gradient(#0a0a0c2e 1.6px,transparent 1.8px);background-size:12px 12px;transition:background-color .35s}.lado .num{position:absolute;left:18px;top:20px;font-size:112px;line-height:.8}
.cena{width:100%;height:auto;margin-bottom:22px}.cena path{fill:none;stroke:var(--ink);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.cena .chao,.cena .casa{stroke-width:3}.cena .casa{fill:#fff}.cena .buraco{stroke-width:2.5;stroke-dasharray:5 6;opacity:var(--erro)}.muro{transform:translateY(var(--muro));transition:transform .4s cubic-bezier(.6,0,.9,.4)}.cena .muro path{fill:var(--ink);stroke:none}.cena .corpo-e{fill:#fff;stroke-width:1.1}.cena .olho{stroke-width:2.2}.cena .leva{opacity:0;stroke-width:2.6}
.corpo{padding:26px 30px 28px}.tipo{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700}.tipo .tr{width:19px;height:19px}.f.trava .tipo,.r.trava>.tr{color:var(--t,var(--trava))}.f.avisa .tipo,.r.avisa>.tr{color:var(--t,var(--avisa))}
h3{font-size:clamp(24px,3vw,32px);line-height:1.06;letter-spacing:-.028em;margin:10px 0 12px}
.de{display:inline-block;font-size:14px;background:var(--ink);color:#fff;padding:4px 10px;overflow-wrap:anywhere}
.vista{margin:18px 0 0;max-width:420px}.vista img{display:block;max-width:100%;max-height:560px;width:auto;height:auto;border:2px solid var(--ink)}.vista figcaption{margin-top:6px;font-size:14px;color:var(--cinza)}
.par{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 28px;margin-top:20px}.par>div{border-top:2px solid var(--ink);padding-top:12px}.par h4{display:flex;align-items:center;gap:8px;font-size:15px;margin-bottom:4px}.par .tr{width:20px;height:20px}.so-um{grid-template-columns:minmax(0,1fr)}
.feito{display:inline-flex;align-items:center;gap:12px;min-height:48px;margin-top:22px;padding:8px 18px 8px 12px;border:2px solid var(--ink);background:#fff;font-weight:700;cursor:pointer;box-shadow:4px 4px 0 var(--ink);transition:transform .12s,box-shadow .12s;user-select:none;-webkit-user-select:none}.feito:hover{background:var(--lima)}.feito:active{transform:translate(4px,4px);box-shadow:0 0 0 var(--ink)}.feito .tr{width:26px;height:26px;padding:3px;border:2px solid var(--ink);stroke-width:3.4;background:var(--c)}.feito .tr path{opacity:var(--certo)}.feito .an{display:var(--a)}.feito .de-novo{display:var(--d)}
code{font-size:.9em;background:#0a0a0c12;padding:1px 5px;overflow-wrap:anywhere}
.resto{margin-top:clamp(48px,6vw,72px)}.resto h2{font-size:clamp(28px,4vw,42px)}
.r{display:grid;grid-template-columns:24px minmax(0,1fr);gap:14px;padding:20px 0;border-top:2px solid #0a0a0c1f;break-inside:avoid}.r:first-of-type{margin-top:22px}.r .it{font-weight:700}.r .de{background:#0a0a0c14;color:inherit;margin-top:4px}.r .ri,.r .co{font-size:16px;margin-top:4px}.r .co{color:var(--cinza)}.r .gr{font-size:14px;color:var(--cinza)}.r.antiga>.tr{color:var(--cinza)}.r .feito{margin-top:14px;min-height:44px;font-size:15px}
summary{cursor:pointer;list-style:none;min-height:44px}summary::-webkit-details-marker{display:none}
.velhas{margin-top:26px;border:2px solid var(--ink);background:#fff;padding:14px 20px}.velhas summary{display:flex;align-items:center;gap:12px;font-weight:700}
.pedido{margin-top:26px;background:var(--ink);color:#fff;box-shadow:9px 9px 0 #0a0a0c40}.pt{position:sticky;top:64px;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px;padding:8px 9px 8px clamp(18px,3vw,26px);background:var(--ink);border-bottom:1px solid #ffffff26}.pt p{display:flex;align-items:center;gap:7px;font-size:14px;font-weight:600}.pt p::before{content:"";width:9px;height:9px;margin-right:4px;background:var(--lima)}.copiar{display:inline-flex;align-items:center;gap:9px;min-height:46px;padding:8px 17px 8px 13px;border:0;border-radius:0;background:var(--lima);color:var(--ink);font:inherit;font-size:16px;font-weight:700;line-height:1.2;cursor:pointer;transition:background .15s}.copiar:hover{background:#fff;text-decoration:none}.copiar[hidden],.copiar .tr+.tr,.copiar.foi .tr:first-child{display:none}.copiar.foi .tr+.tr{display:block}.copiar .tr{width:21px;height:21px}.pt .copiar:focus-visible{outline-color:#fff}.levar{min-height:54px;min-width:min(100%,322px);margin-top:26px;font-size:17px}
pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14.5px;line-height:1.65;background:var(--ink);color:#e9e9ee;padding:clamp(18px,3vw,26px);user-select:all;-webkit-user-select:all}.sobre-lima .sub{color:var(--ink)}
.caixas{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px;margin-top:30px;align-items:start}
.cx{background:#fff;border:2px solid var(--ink);break-inside:avoid;transition:box-shadow .2s,transform .2s var(--sai)}.cx:hover,.cx[open]{box-shadow:6px 6px 0 var(--ink);transform:translate(-3px,-3px)}.cx summary{display:grid;grid-template-columns:52px minmax(0,1fr) auto;align-items:center;gap:14px;padding-right:16px;font-weight:700;line-height:1.25}.cx .cap{display:grid;place-items:center;height:60px;background:var(--ink);color:var(--lima);transition:background .2s,color .2s}.cx summary .n{font:800 24px/1 LC,system-ui,sans-serif}.cx ul{list-style:none;padding:4px 16px 14px;border-top:2px solid var(--ink)}.cx li{display:flex;gap:10px;padding:9px 0;border-top:1px solid #0a0a0c1f;font-size:15.5px;line-height:1.4}.cx li:first-child{border-top:0}.cx li .tr{width:20px;height:20px;color:var(--ok);margin-top:1px}.cx:hover .cap,.cx[open] .cap{background:var(--lima);color:var(--ink)}.cx small{display:block;color:var(--cinza);font-size:14px}
footer .w{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:36px 60px;align-items:end;padding-top:clamp(52px,7vw,84px);padding-bottom:clamp(40px,5vw,60px)}
footer .nome-lc{font-size:clamp(54px,10vw,118px);letter-spacing:-.05em;line-height:.88}footer .nome-lc span{color:var(--lima)}
.nota{color:#c9c9d2;margin-top:20px;max-width:32em}.nota+.nota{margin-top:6px}.cmd{display:inline-block;margin:26px 0 14px;border:2px solid var(--lima);color:var(--lima);padding:12px 18px;font-size:16px;overflow-wrap:anywhere}
.porta{text-align:center;font-weight:700;font-size:15px}.qr{width:168px;height:168px;margin-bottom:10px}.qr path{fill:var(--ink)}.qr .qb{fill:#fff}
@media(max-width:760px){html{scroll-padding-top:76px}.capa{grid-template-columns:minmax(0,1fr)}.barra .w{gap:12px}.barra .falta{font-size:19px}.f{grid-template-columns:minmax(0,1fr);box-shadow:6px 6px 0 var(--ink)}.lado{min-height:0;border-right:0;border-bottom:2px solid var(--ink)}.lado .num{font-size:50px}.cena{margin:0 0 14px}.corpo{padding:20px 18px 24px}.par{grid-template-columns:minmax(0,1fr)}.f .feito{width:100%}.borda{height:44px}footer .w{grid-template-columns:minmax(0,1fr)}.porta{text-align:left}
.topo{padding-top:10px;gap:0 14px}.topo .lg{width:28px;height:28px}.topo .onde{gap:0 14px;font-size:13px}.topo .onde a{gap:6px}.topo .onde .tr{width:16px;height:16px}
.capa{gap:0;padding-top:14px;padding-bottom:26px}.capa>div:first-child{display:contents}.capa>div:first-child>*{justify-self:start}.selo{font-size:12px;padding:4px 9px;margin-bottom:12px}.proj{font-size:15px}h1{margin:8px 0 14px;font-size:clamp(56px,18.5vw,120px)}h1.longo{font-size:clamp(38px,11vw,76px)}
.contas{gap:8px 14px;font-size:14px;margin-bottom:16px}.levar{width:100%;min-height:50px;margin:0 0 18px;font-size:16px}.contas li{gap:6px}.contas b{font-size:24px}.contas i{width:12px;height:12px}.varre{order:1;width:100%}.leg{margin-top:10px;font-size:13px}.fim{order:2}.data{order:3;margin-top:12px;font-size:13px}.que{order:3;margin-top:8px}:root:has(.m:checked) .contas :is(.trava,.avisa) b::after{font-size:24px}}
@media(max-width:380px){.capa{padding-top:8px}.selo{margin-bottom:8px}h1{margin:4px 0 10px}.contas{gap:6px 10px;font-size:12.5px;margin-bottom:16px}.contas b{font-size:21px}.contas li{gap:5px}}
@supports not selector(:has(a)){.barra,.feito{display:none}}
@media screen and (prefers-reduced-motion:no-preference){
.pausa{display:grid}:root:has(#pausa:checked) *,:root:has(#pausa:checked) ::before{animation-play-state:paused!important}
.mapa{animation:abre 1.25s .15s linear both}.feixe{animation:passa 1.25s .15s linear both}h1{animation:carimbo .5s 1.3s both}.contas,.levar,.data,.leg{animation:chega .4s 1.6s both}.q.k .qf{animation:acende .5s 1.5s 3 both}.vn,.v1,.vf,.fim{animation:troca .4s var(--sai)}h1 span{display:inline-block}h1 :is(.vn,.v1,.vf){display:none}
:root:has(.m:checked) h1 .v0{display:none}:root:has(.m:checked) h1 .vn{display:inline-block}${SO_UM} h1 .vn{display:none}${SO_UM} h1 .v1{display:inline-block}${TODOS} h1 :is(.vn,.v1){display:none}${TODOS} h1 .vf{display:inline-block}
.estranho{animation:var(--anda)}.bem{animation:var(--fica)}.cena .leva{animation:var(--pega)}
details::details-content{block-size:0;overflow:clip;transition:block-size .35s var(--sai),content-visibility .35s allow-discrete}details[open]::details-content{block-size:auto}
@supports(animation-timeline:view()){.f,.cx,footer .nome-lc{animation:sobe linear both;animation-timeline:view();animation-range:entry 0% entry 60%}footer .nome-lc{animation-name:enche;animation-range:entry 0% cover 45%;transform-origin:0 100%}.borda path{animation:cresce linear both;animation-timeline:view();animation-range:entry 0% entry 120%}.cabeca .borda path{animation:none}}
@keyframes abre{from{clip-path:inset(-20px 100% -20px -20px)}to{clip-path:inset(-20px -20px -20px -20px)}}
@keyframes passa{0%{left:0;opacity:1}92%{opacity:1}to{left:100%;opacity:0}}
@keyframes carimbo{0%{opacity:0;transform:scale(1.5) rotate(-3deg)}55%{opacity:1;transform:scale(.96) rotate(.6deg)}to{transform:none}}
@keyframes chega{from{opacity:0;transform:translateY(12px)}}
@keyframes acende{50%{fill:#fff}}
@keyframes troca{from{opacity:0;transform:translateY(.22em)}}
@keyframes sobe{from{transform:translateY(54px)}}
@keyframes enche{from{transform:scale(.72)}}
@keyframes cresce{from{transform:translateY(100%)}}
@keyframes rouba{0%,8%{transform:none}20%{transform:translate(52px,-7px)}32%{transform:translate(104px,0)}38%,46%{transform:translate(118px,0)}60%{transform:translate(52px,-7px)}76%,99%{transform:translate(-110px,0)}to{transform:translate(-110px,0)}}
@keyframes some{0%,41%{opacity:1}44%,96%{opacity:.12}to{opacity:1}}
@keyframes pega{0%,41%{opacity:0}44%,99%{opacity:1}to{opacity:0}}
@keyframes bate{0%,14%{transform:translate(0,0)}32%{transform:translate(58px,0)}37%{transform:translate(28px,-14px) rotate(-7deg)}46%{transform:translate(20px,0)}66%{transform:translate(20px,0)}to{transform:translate(-110px,0)}}
}
.papel{display:none}
@page{size:A4;margin:22mm 0 18mm;@top-left{content:"0xViccari Last Check";font:800 9.5pt LC,system-ui,sans-serif;letter-spacing:-.01em;color:#0a0a0c;padding-left:16mm}@top-right{content:"viccari.com.br/last-check";font:600 8pt system-ui,sans-serif;color:#55555f;padding-right:16mm}@bottom-right{content:counter(page) " / " counter(pages);font:600 8pt system-ui,sans-serif;color:#0a0a0c;padding-right:16mm}}
@page:first{margin:0;@top-left{content:none}@top-right{content:none}@bottom-right{content:none}}
@media print{body{font-size:12.5px;line-height:1.5;background:#fff}body>:not(.papel){display:none!important}.papel{display:block;color:var(--ink)}.papel :is(h2,h3,h4,p,dl,dd,ul,table){margin:0;padding:0}.papel ul{list-style:none}
.papel h2{font:800 34px/1.05 LC,system-ui,sans-serif;letter-spacing:-.03em}.papel h3{font:800 17px/1.2 LC,system-ui,sans-serif;letter-spacing:-.015em}.papel dt{font-size:10.5px;font-weight:600;color:var(--cinza)}.papel :is(h2,h3,h4){break-after:avoid}
.p-capa{display:flex;flex-direction:column;height:297mm;overflow:hidden;break-after:page;padding:16mm 16mm 18mm;color:#fff;background-color:var(--ink);background-image:linear-gradient(#ffffff0b 1px,transparent 1px),linear-gradient(90deg,#ffffff0b 1px,transparent 1px);background-size:24px 24px}
.p-topo{display:flex;align-items:center;gap:11px}.p-topo .lg{width:30px;height:30px}.p-topo b{font:800 15px/1 LC,system-ui,sans-serif;letter-spacing:-.01em}.p-topo span{margin-left:auto;font-size:12px;color:#b9b9c4}
.p-tit{margin-top:34mm}.papel .p-ex{display:inline-block;margin-bottom:18px;padding:5px 11px;background:var(--lima);color:var(--ink);font-size:11.5px;font-weight:700}.papel .p-capa h2{max-width:9ch;font-size:92px;line-height:.93;letter-spacing:-.045em}.papel .p-proj{margin-top:22px;font:500 30px/1.2 ui-monospace,Consolas,monospace;color:var(--lima);overflow-wrap:anywhere}
.papel .p-frase{margin-top:15mm;padding:15px 20px;background:var(--coral);color:var(--ink);font:800 25px/1.15 LC,system-ui,sans-serif;letter-spacing:-.02em}.papel .p-frase.avisa{background:var(--ouro)}.papel .p-frase.ok{background:var(--lima)}
.p-baixo{display:grid;grid-template-columns:minmax(0,1fr) 84mm;gap:14mm;align-items:end;margin-top:auto}.p-baixo dl>div{padding:9px 0;border-top:1px solid #ffffff33}.p-baixo dl>div:has(dd:empty){display:none}.papel .p-baixo dt{color:#b9b9c4}.p-baixo dd{font-size:14px;font-weight:600;overflow-wrap:anywhere}.p-mapa .mapa{position:static;display:block;width:100%;height:auto;max-height:78mm}
.p-resumo,.p-folha{padding:0 16mm}.p-resumo{break-after:page}.p-folha+.p-folha{margin-top:30px}.papel .p-texto{margin-top:14px;max-width:62ch;font-size:16px;line-height:1.5}
.papel .p-contas{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0 30px}.p-contas li{padding:13px 16px 12px;border-top:6px solid var(--coral);background:#f5f5f2;font-weight:600}.p-contas .avisa{border-color:var(--ouro)}.p-contas .ok{border-color:var(--lima)}.p-contas b{display:block;font:800 40px/1 LC,system-ui,sans-serif;letter-spacing:-.03em}
.papel table{width:100%;margin:10px 0 28px;border-collapse:collapse;border-bottom:1px solid #0a0a0c26}.papel tr{break-inside:avoid}.papel :is(th,td){padding:6.5px 0;border-top:1px solid #0a0a0c26;text-align:left;vertical-align:middle;font-weight:400}.papel th{width:41%;font-weight:600}.papel th .tr{display:inline-block;width:16px;height:16px;margin-right:9px;vertical-align:-3px}.papel td:last-child{width:25%;text-align:right}
.p-q i{display:inline-block;width:8px;height:8px;margin-right:3px;background:#8fd05a}.p-q .trava{background:var(--coral)}.p-q .avisa{background:var(--ouro)}.p-q .antiga{background:#b5b5ae}
.papel .p-dois{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:10px}.papel .p-nota{margin-top:12px;font-weight:600}
.p-p{display:grid;grid-template-columns:40px minmax(0,1fr);gap:0 18px;margin-top:20px;padding-top:15px;border-top:2px solid var(--ink);break-inside:avoid}.p-n{display:grid;place-items:center;width:40px;height:40px;background:var(--coral);font:800 20px/1 LC,system-ui,sans-serif}.avisa>.p-n{background:var(--ouro)}.antiga>.p-n{background:#dcdcd6}.p-c{font-size:11px;color:var(--cinza)}.p-c b{margin-right:9px;color:var(--trava)}.avisa .p-c b{color:var(--avisa)}.antiga .p-c b{color:var(--cinza)}.papel .p-p h3{margin-top:2px}
.papel .vista{margin:10px 0 0;break-inside:avoid}.papel .vista img{max-height:300px;border:1px solid var(--ink)}.papel .vista figcaption{font-size:10.5px}
.papel .p-o{margin-top:5px;font:500 11px/1.45 ui-monospace,Consolas,monospace;overflow-wrap:anywhere}.papel .p-p dl{display:grid;grid-template-columns:1fr 1.25fr;gap:22px;margin-top:11px}.p-p dl>div:only-child{grid-column:1/-1}.p-p code{padding:0 3px;background:#eeeeea;font:500 .92em ui-monospace,Consolas,monospace;overflow-wrap:anywhere}.papel .p-w{margin-top:9px;font-size:11px;font-weight:600}
.papel .p-ia .p-texto{font-size:13px}.p-ia{break-before:page}.papel .p-ia pre{margin:14px 0 0;padding:14px 16px;max-height:none;overflow:visible;color:var(--ink);border:0;border-left:6px solid var(--lima);background:#f5f5f2;font:500 10.5px/1.5 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
.p-certos{columns:3;column-gap:20px;margin-top:16px}.p-certos>div{margin-bottom:15px;break-inside:avoid}.papel .p-certos h4{display:flex;align-items:center;gap:7px;padding-bottom:5px;border-bottom:1.5px solid var(--ink);font-size:11.5px;line-height:1.2}.p-certos .tr{width:15px;height:15px;flex:none}.p-certos li{padding:4px 0;border-bottom:1px solid #0a0a0c1a;font-size:10.5px;line-height:1.35}.p-certos small{display:block;font-size:9.5px;color:var(--cinza);overflow-wrap:anywhere}
.p-sobre{display:flex;justify-content:space-between;align-items:flex-end;gap:14mm;margin-top:30px;padding-top:14px;border-top:2px solid var(--ink);break-inside:avoid}.p-sobre>div{flex:1}.papel .p-sobre p{max-width:52ch;margin-top:6px}.p-sobre .qr{width:76px;height:76px}}
`;
