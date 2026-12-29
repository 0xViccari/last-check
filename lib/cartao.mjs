// O que a pessoa pode mostrar: um cartão de imagem para postar e um selo para o README ou o rodapé do site.
// Só sai quando nada trava, e nunca leva nome de projeto nem lista de falha: cartão no feed não pode virar mapa para quem ataca.
import { t } from "./base.mjs";
import { LETRA } from "./letra.mjs";
import { golpe } from "./relatorio-html.mjs";

export const SITE = "www.viccari.com.br/last-check", REPO = "github.com/0xViccari/last-check";
const LARGO = 1080, ALTO = 1350, LIMA = "#84ff2b", INK = "#0a0a0c", OURO = "#ffce54";
/** Mostrar o que ainda trava seria avisar o mundo do buraco. Projeto que ataca a IA de quem abre também não ganha selo. */
export const podeMostrar = (itens) => itens.some((i) => i.nivel === "ok") && !itens.some((i) => i.nivel === "trava" || i.era === "trava") && !golpe(itens);

/** 1080 x 1350, o tamanho do feed. Letra dentro do arquivo: nada é buscado. */
export function cartao({ itens, quando = new Date() }) {
  const certos = itens.filter((i) => i.nivel === "ok").length, abertos = itens.length - certos, n = itens.length;
  // A grade ocupa sempre a mesma área: poucos pontos dão quadrado grande, muitos dão quadrado pequeno.
  const W = 936, H = 372, V = .16;
  let lado = 0, col = 1;
  for (let c = 1; c <= n; c++) { const l = Math.min(W / (c - V), H / (Math.ceil(n / c) - V), 104); if (l > lado) { lado = l; col = c; } }
  // Primeiro os certos: a ordem real diria qual conferência está aberta.
  const q = Array.from({ length: n }, (_, k) => { const x = 72 + (k % col) * lado, y = 640 + Math.floor(k / col) * lado, s = lado * (1 - V), certo = k < certos;
    return `<path fill="${certo ? LIMA : OURO}" d="M${x.toFixed(1)} ${y.toFixed(1)}h${s.toFixed(1)}v${s.toFixed(1)}h-${s.toFixed(1)}z"/><path fill="none" stroke="${INK}" stroke-width="${(s * .11).toFixed(1)}" d="${certo ? `M${(x + s * .27).toFixed(1)} ${(y + s * .52).toFixed(1)}l${(s * .17).toFixed(1)} ${(s * .17).toFixed(1)} ${(s * .3).toFixed(1)}-${(s * .34).toFixed(1)}` : `M${(x + s / 2).toFixed(1)} ${(y + s * .24).toFixed(1)}v${(s * .3).toFixed(1)}m0 ${(s * .12).toFixed(1)}v${(s * .11).toFixed(1)}`}"/>`; }).join("");
  const data = new Intl.DateTimeFormat(t("pt-BR", "en"), { dateStyle: "long" }).format(quando);
  const grade = `${Array.from({ length: 27 }, (_, i) => `M${(i + 1) * 40} 0v${ALTO}`).join("")}${Array.from({ length: 33 }, (_, i) => `M0 ${(i + 1) * 40}h${LARGO}`).join("")}`;
  const [l1, l2, l3] = t(["Conferi", "antes de", "publicar."], ["Checked", "before I", "shipped."]);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGO}" height="${ALTO}" viewBox="0 0 ${LARGO} ${ALTO}" role="img" aria-label="${t(`Conferido com 0xViccari Last Check em ${data}: ${certos} pontos certos, nada trava.`, `Checked with 0xViccari Last Check on ${data}: ${certos} points fine, nothing blocking.`)}"><style>@font-face{font-family:LC;font-weight:800;src:url(data:font/woff2;base64,${LETRA}) format("woff2")}text{font-family:LC,"Arial Black",sans-serif;font-weight:800}.s{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-weight:600}</style>
<path fill="${INK}" d="M0 0h${LARGO}v${ALTO}H0z"/><path fill="none" stroke="#fff" stroke-opacity=".045" stroke-width="2" d="${grade}"/>
<text x="66" y="218" font-size="176" letter-spacing="-8.5" fill="#fff">${l1}</text><text x="66" y="376" font-size="176" letter-spacing="-8.5" fill="#fff">${l2}</text><text x="66" y="534" font-size="176" letter-spacing="-8.5" fill="${LIMA}">${l3}</text>
${q}
<text x="70" y="1098" font-size="46" letter-spacing="-1.4" fill="#fff">${certos === 1 ? t("1 ponto certo. Nada trava.", "1 point fine. Nothing blocking.") : t(`${certos} pontos certos. Nada trava.`, `${certos} points fine. Nothing blocking.`)}</text>
<text class="s" x="72" y="1142" font-size="27" fill="#a5a5b0">${data}. ${t("Diz o que foi conferido, não que está seguro.", "It says what was checked, not that it is secure.")}</text>
<path fill="${LIMA}" d="M0 1192h${LARGO}v158H0z"/><path fill="${INK}" d="M72 1229h84v84H72z"/><path fill="none" stroke="${LIMA}" stroke-width="8.4" d="M94 1256l15 14-15 14M115 1287h19"/>
<text x="182" y="1267" font-size="44" letter-spacing="-1.4" fill="${INK}">0xViccari Last Check</text><text class="s" x="183" y="1308" font-size="30" fill="${INK}">${t("viccari.com.br/last-check", REPO)}</text><text class="s" x="1008" y="1284" font-size="30" text-anchor="end" fill="${INK}">${t("Teste o seu, grátis", "Test yours, free")}</text>
</svg>`;
}

const frase = () => t("Conferido com 0xViccari Last Check", "Checked with 0xViccari Last Check");
/** Para o README: a imagem mora no repositório da ferramenta, e o GitHub entrega sem contar quem viu. */
export const seloReadme = () => `[![${frase()}](https://raw.githubusercontent.com/0xViccari/last-check/main/docs/selos/${t("conferido", "checked")}.svg)](https://${t(SITE, REPO)})`;
/** Para o rodapé de um site: desenho dentro do próprio código. Sem style, sem script e sem imagem de fora, então passa pela trava do site e não avisa ninguém da visita. */
export function seloSite(quando = new Date()) {
  const data = new Intl.DateTimeFormat(t("pt-BR", "en"), { dateStyle: "short" }).format(quando), b = t(`Conferido em ${data}`, `Checked on ${data}`);
  return `<a href="https://${t(SITE, REPO)}" rel="noopener" aria-label="${frase()}, ${data}"><svg xmlns="http://www.w3.org/2000/svg" width="204" height="44" viewBox="0 0 204 44" aria-hidden="true"><path fill="${INK}" d="M0 0h204v44H0z"/><path fill="${LIMA}" d="M7 7h30v30H7z"/><path fill="none" stroke="${INK}" stroke-width="3" d="M15 16.700l5.300 4.900-5.300 4.800M22.500 27.700H29"/><g font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif"><text x="47" y="19" font-size="13" font-weight="700" fill="#fff">0xViccari Last Check</text><text x="47" y="34" font-size="11" fill="#c9c9d2">${b}</text></g></svg></a>`;
}
/** O texto que acompanha o cartão. */
export const legenda = () => t(`Conferi o meu projeto antes de publicar, com o 0xViccari Last Check. É grátis, aberto e roda no seu aparelho: https://${SITE}`, `I checked my project before shipping, with 0xViccari Last Check. Free, open source, and it runs on your machine: https://${REPO}`);
