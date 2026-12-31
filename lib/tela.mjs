import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { mesmoSite, t } from "./base.mjs";
import { MARCAVEIS, marca, semNome } from "./marca.mjs";
import { navegador } from "./papel.mjs";
import { rastreadoresPedidos } from "./rastreio.mjs";

export const LARGURAS = [[360, 800, true], [412, 915, true], [768, 1024, true], [1024, 768, false], [1366, 768, false], [1920, 1080, false]];
/** As outras páginas são medidas no celular estreito, no tablet e no notebook. */
const NAS_OUTRAS = [LARGURAS[0], LARGURAS[2], LARGURAS[4]];
const OUTRAS = 6;
/** Com --paginas, no máximo isto: cada uma abre três vezes. */
export const TETO_PAGINAS = 300;
/** Quanto a letra demora a mais para chegar, como em internet lenta. No computador de quem programa ela chega na hora, e o pulo não aparece. */
export const LETRA_TARDE = 700;
/** E quanto demora o que a página busca depois de abrir (preço, lista, álbum). Vem depois da letra, para um pulo não esconder o outro. */
export const DADO_TARDE = 1500;
/** Uma letra de cada vez: quando duas chegam juntas, a troca de uma compensa a da outra e o pulo some da medida. */
const ENTRE_LETRAS = 150;

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/** Conversa com o navegador por um cano, sem abrir porta no computador. */
export async function abre(qual = navegador(), { ligar = spawn, acordar = 60_000 } = {}) {
  if (!qual) return null;
  const canto = fs.mkdtempSync(path.join(os.tmpdir(), "last-check-tela-"));
  const p = ligar(qual, ["--headless=new", "--remote-debugging-pipe", `--user-data-dir=${canto}`, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-sync", "--disable-background-networking", "--mute-audio", "--hide-scrollbars", "about:blank"], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
  const [vai, vem] = [p.stdio[3], p.stdio[4]], pedidos = new Map(), ouvintes = new Set();
  let n = 0, resto = [], morto = false;
  const acabou = () => { morto = true; for (const [, { nao }] of pedidos) nao(new Error("navegador fechou")); pedidos.clear(); };
  p.on("error", acabou); p.on("exit", acabou); vai.on("error", acabou); vem.on("error", acabou);
  vem.on("data", (b) => {
    for (let i; (i = b.indexOf(0)) >= 0; b = b.subarray(i + 1)) {
      const m = JSON.parse(Buffer.concat([...resto, b.subarray(0, i)]).toString("utf8")); resto = [];
      if (m.id && pedidos.has(m.id)) { const { sim, nao } = pedidos.get(m.id); pedidos.delete(m.id); m.error ? nao(new Error(m.error.message)) : sim(m.result); } else for (const f of ouvintes) f(m);
    }
    if (b.length) resto.push(b);
  });
  const manda = (method, params = {}, sessionId, prazo = 20_000) => new Promise((sim, nao) => {
    if (morto) return nao(new Error("navegador fechou"));
    const id = ++n, relogio = setTimeout(() => { pedidos.delete(id); nao(new Error(`${method}: demorou demais`)); }, prazo);
    pedidos.set(id, { sim: (r) => { clearTimeout(relogio); sim(r); }, nao: (e) => { clearTimeout(relogio); nao(e); } });
    vai.write(`${JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })}\0`);
  });
  const fecha = async () => {
    if (!morto) { manda("Browser.close", {}, undefined, 3000).catch(() => {}); for (let i = 0; i < 30 && !morto; i++) await espera(100); if (!morto) p.kill(); await espera(150); }
    try { fs.rmSync(canto, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { }
  };
  /** Em máquina cheia o navegador leva até um minuto para acordar: o prazo de cada pedido só vale depois disso. */
  try { await manda("Browser.getVersion", {}, undefined, acordar); } catch (e) { await fecha(); throw e; }
  return { manda, ouve: (f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, fecha };
}

/** Roda antes da página: guarda cada pulo de tela e o maior desenho da abertura. */
function vigia() {
  const nome = (e) => { if (!e || e.nodeType !== 1) e = e?.parentElement; if (!e) return ""; const c = typeof e.className === "string" ? e.className.trim().split(/\s+/)[0] : ""; return e.tagName.toLowerCase() + (e.id ? `#${e.id}` : c ? `.${c}` : ""); };
  const g = (window.__lastCheck = { pulos: [], maior: null, nome });
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) g.pulos.push({ t: e.startTime, v: e.value, de: (e.sources || []).slice(0, 3).map((s) => nome(s.node)).filter(Boolean) }); }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { const e = l.getEntries().at(-1), i = e.element; g.maior = { ms: Math.round(e.startTime), nome: nome(i), foto: !!(i && i.tagName === "IMG"), preguica: i?.getAttribute?.("loading") === "lazy", url: (e.url || "").slice(0, 200) }; }).observe({ type: "largest-contentful-paint", buffered: true });
  } catch { }
}

/** Roda na página pronta: o que sobra, o que corta, o que se encavala, o que o dedo não acerta, a foto espremida. */
function mede(celular) {
  const nome = window.__lastCheck.nome, vw = document.documentElement.clientWidth, est = (e) => getComputedStyle(e);
  const diz = (e) => { const x = (e.innerText || e.getAttribute("aria-label") || e.alt || "").trim().replace(/\s+/g, " ").slice(0, 40); return nome(e) + (x ? ` "${x}"` : ""); };
  const ve = (e) => { const r = e.getBoundingClientRect(), s = est(e); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05 && (!e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true })); };
  const preso = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(est(p).overflowX)) return true; return false; };
  const tudo = [...document.body.querySelectorAll("*")].slice(0, 6000), sobra = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - vw;
  const cortaRaiz = [document.documentElement, document.body].some((e) => /hidden|clip/.test(est(e).overflowX));
  const fora = [];
  if (sobra > 1) for (const e of tudo) { const r = e.getBoundingClientRect(); if (r.right + scrollX > vw + 1 && r.width > 1 && !preso(e) && ve(e)) { while (fora.length && fora.at(-1).contains(e)) fora.pop(); fora.push(e); } if (fora.length > 40) break; }
  const cortados = [];
  for (const e of tudo) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim().length > 1) || !ve(e)) continue;
    const s = est(e), r = e.getBoundingClientRect();
    if (/hidden|clip/.test(s.overflowX) && s.textOverflow !== "ellipsis" && (s.webkitLineClamp === "none" || !s.webkitLineClamp) && e.scrollWidth > e.clientWidth + 3 && r.width > 24 && r.height > 8 && s.clipPath === "none" && !e.getAnimations({ subtree: true }).length) cortados.push(e);
  }
  const pequenos = [];
  if (celular) {
    const alvos = tudo.filter((e) => e.matches("a[href],button,select,textarea,input:not([type=hidden]),[role=button],summary") && !e.disabled && ve(e)).slice(0, 800).map((e) => ({ e, r: e.getBoundingClientRect() }));
    const noTexto = (e) => est(e).display === "inline" && [...(e.parentElement?.childNodes ?? [])].some((n) => n !== e && n.nodeType === 3 && n.data.trim().length > 1);
    const meio = (r) => [r.left + r.width / 2, r.top + r.height / 2];
    for (const { e, r } of alvos) {
      if (Math.min(r.width, r.height) >= 24 || noTexto(e) || (e.labels?.length && [...e.labels].some((l) => l.getBoundingClientRect().height >= 24))) continue;
      const [x, y] = meio(r);
      if (alvos.some((o) => { if (o.e === e || o.e.contains(e) || e.contains(o.e)) return false; const [a, b] = meio(o.r), pequeno = Math.min(o.r.width, o.r.height) < 24; return pequeno ? Math.hypot(a - x, b - y) < 24 : Math.hypot(Math.max(o.r.left - x, 0, x - o.r.right), Math.max(o.r.top - y, 0, y - o.r.bottom)) < 12; })) pequenos.push({ e, r });
    }
  }
  /** Dois links ou botões com o texto de um escrito por cima do texto do outro, sem fundo no meio. */
  const clicaveis = tudo.filter((e) => e.matches("a[href],button,summary,[role=button]") && ve(e)).slice(0, 400), vaza = (e) => { for (let p = e; p && p !== document.body; p = p.parentElement) if (/fixed|sticky/.test(est(p).position)) return true; return false; };
  const linhas = (e) => { const f = [], anda = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (anda.nextNode() && f.length < 12) { const n = anda.currentNode; if (!n.data.trim() || !ve(n.parentElement)) continue; const d = document.createRange(); d.selectNodeContents(n); for (const r of d.getClientRects()) if (r.width > 3 && r.height > 6) f.push(r); } return f; };
  const tapa = (e) => { const s = est(e), cor = /rgba?\(([^)]+)\)/.exec(s.backgroundColor)?.[1].split(/[\s,/]+/).filter(Boolean); return s.backgroundImage !== "none" || (cor && (cor.length < 4 || +cor[3] > 0.9)) || /^(IMG|VIDEO|CANVAS)$/.test(e.tagName); };
  const caixas = clicaveis.map((e) => ({ e, l: linhas(e), f: vaza(e) })).filter((c) => c.l.length), encavalados = [], emCima = [];
  for (let i = 0; i < caixas.length && encavalados.length < 5; i++) for (let j = i + 1; j < caixas.length; j++) {
    const a = caixas[i], b = caixas[j];
    if (a.f !== b.f || a.e.contains(b.e) || b.e.contains(a.e)) continue;
    let ponto = null;
    for (const x of a.l) for (const y of b.l) { const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top); if (w > 4 && h > Math.min(x.height, y.height) * 0.45) ponto ??= [Math.max(x.left, y.left) + w / 2, Math.max(x.top, y.top) + h / 2]; }
    if (!ponto) continue;
    const antes = scrollY; if (!a.f) scrollTo({ top: antes + ponto[1] - innerHeight / 2, behavior: "instant" });
    const pilha = document.elementsFromPoint(ponto[0], a.f ? ponto[1] : ponto[1] - (scrollY - antes)), ia = pilha.findIndex((e) => a.e.contains(e)), ib = pilha.findIndex((e) => b.e.contains(e));
    scrollTo({ top: antes, behavior: "instant" });
    if (ia < 0 || ib < 0) continue;
    const [cima, baixo] = ia < ib ? [ia, ib] : [ib, ia];
    if (!pilha.slice(cima, baixo).some(tapa)) { encavalados.push(`${diz(a.e)} × ${diz(b.e)}`); emCima.push(a.e, b.e); break; }
  }
  /** Palavra, preço, hora ou código que a caixa apertada partiu no meio. Endereço e palavra com hífen podem quebrar. */
  const partidas = [], partidos = [];
  for (const e of tudo) {
    if (partidas.length >= 5) break;
    const s = est(e);
    if (!(/anywhere|break-word/.test(s.overflowWrap) || /break-all|break-word/.test(s.wordBreak) || s.lineBreak === "anywhere") || s.hyphens === "auto" || e.closest("pre,textarea,svg") || !ve(e)) continue;
    for (const n of e.childNodes) {
      if (n.nodeType !== 3 || n.data.length > 4000) continue;
      const achou = [...n.data.matchAll(/\S+/g)].some((w) => {
        if (!/^[\p{Script=Latin}\d:.,;!?%$€()+]{3,24}$/u.test(w[0]) || /\.\p{L}/u.test(w[0])) return false;
        const d = document.createRange(), letra = (i) => { d.setStart(n, w.index + i); d.setEnd(n, w.index + i + 1); return d.getBoundingClientRect(); };
        const a = letra(0), z = letra(w[0].length - 1);
        if (!a.height || !z.height || z.top < a.bottom - 2) return false;
        let i = 1; while (i < w[0].length - 1 && letra(i).top < a.bottom - 2) i++;
        if (i === 1 && getComputedStyle(e, "::first-letter").float !== "none") return false;
        partidas.push(`${nome(e)} "${w[0].slice(0, i)} | ${w[0].slice(i)}"`); partidos.push(e); return true;
      });
      if (achou) break;
    }
  }
  /** Botão, link ou campo que ninguém consegue tocar: em cinco pontos dele, quem recebe o toque é outro. Janela aberta, foto seguinte do álbum e parte rolada para fora não contam. */
  const cobertos = [], porBaixo = [], antesDeRolar = scrollY, area = innerWidth * innerHeight;
  const sumiu = (e, x, y) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = est(p); if (s.overflowX === "visible" && s.overflowY === "visible") continue; const r = p.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) return true; } return x < 0 || y < 0 || x >= innerWidth || y >= innerHeight; };
  const irmaos = (a, b) => { let x = a; while (x.parentElement && !x.parentElement.contains(b)) x = x.parentElement; let y = b; while (y.parentElement && y.parentElement !== x.parentElement) y = y.parentElement; return x.tagName === y.tagName && ([...x.classList].some((c) => y.classList.contains(c)) || (est(x).position === "absolute" && est(y).position === "absolute")); };
  for (const e of tudo.filter((x) => x.matches("a[href],button,summary,[role=button],select,textarea,input:not([type=hidden])") && !x.disabled && est(x).pointerEvents !== "none" && ve(x)).slice(0, 300)) {
    if (cobertos.length >= 5) break;
    if (!vaza(e)) { const r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: "instant" }); }
    const r = [...e.getClientRects()].find((x) => x.width > 1 && x.height > 1); if (!r) continue;
    const pontos = [[0.5, 0.5], [0.2, 0.25], [0.8, 0.25], [0.2, 0.75], [0.8, 0.75]].map(([a, b]) => [r.left + r.width * a, r.top + r.height * b]);
    if (pontos.some(([x, y]) => sumiu(e, x, y))) continue;
    const quem = pontos.map(([x, y]) => document.elementFromPoint(x, y));
    if (quem.some((q) => !q || q.contains(e) || e.contains(q) || [...(e.labels ?? [])].some((l) => l.contains(q)))) continue;
    const q = quem[0], c = q.getBoundingClientRect(), link = q.closest("a[href]");
    if (c.width * c.height > area * 0.6 || q.closest("dialog,[role=dialog],[role=alertdialog],[aria-modal=true]") || (link && link.href === e.href) || irmaos(e, q) || (e.matches("input,select,textarea") && e.parentElement.contains(q))) continue;
    cobertos.push(`${diz(e)} ← ${diz(q)}`); porBaixo.push(e);
  }
  scrollTo({ top: antesDeRolar, behavior: "instant" });
  const tortas = [...document.images].filter((i) => { if (!i.naturalWidth || !i.naturalHeight || !ve(i) || est(i).objectFit !== "fill") return false; const s = est(i), px = (n) => parseFloat(s[n]) || 0, w = i.clientWidth - px("paddingLeft") - px("paddingRight"), h = i.clientHeight - px("paddingTop") - px("paddingBottom"); return w > 24 && h > 24 && Math.abs(w / h / (i.naturalWidth / i.naturalHeight) - 1) > 0.05; });
  /** Contraste pela conta da WCAG, com a cor que a tela mostra. Texto sobre foto, degradê ou coisa meio transparente não se afirma. */
  const lona = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), cores = new Map();
  const rgba = (c) => { if (!cores.has(c)) { lona.clearRect(0, 0, 1, 1); lona.fillStyle = "#000"; lona.fillStyle = c; lona.fillRect(0, 0, 1, 1); const d = lona.getImageData(0, 0, 1, 1).data; cores.set(c, [d[0], d[1], d[2], d[3] / 255]); } return cores.get(c); };
  const cobre = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])), luz = (c) => { const [x, y, z] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * x + 0.7152 * y + 0.0722 * z; };
  const fundoDe = (e) => { const pilha = []; let dono = null; for (let p = e; p; p = p.parentElement) { const s = est(p); if (s.backgroundImage !== "none" || +s.opacity < 1 || s.mixBlendMode !== "normal" || s.filter !== "none" || s.backdropFilter !== "none" && s.backdropFilter) return null; const c = rgba(s.backgroundColor); if (c[3] > 0) pilha.push(c); if (c[3] === 1) { dono = p; break; } } if (!dono && /dark/.test(est(document.documentElement).colorScheme)) return null; let r = dono ? pilha.pop().slice(0, 3) : [255, 255, 255]; while (pilha.length) r = cobre(pilha.pop(), r); return { cor: r, dono }; };
  const apagados = [], notas = [], miudos = [], tamanhos = [];
  for (const e of tudo) {
    if (apagados.length >= 5 && miudos.length >= 5) break;
    const txt = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join(""), ficha = e.closest("label"); if (ficha && (ficha.control?.disabled || ficha.querySelector("input:disabled,select:disabled"))) continue; if (txt.length < 3 || !/[\p{L}\d]{2}/u.test(txt) || !ve(e) || e.closest("svg,[aria-hidden=true],[disabled],[aria-disabled=true],[inert],del,s") || e.getAnimations().length) continue;
    const s = est(e), px = parseFloat(s.fontSize), r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 5 || s.clipPath !== "none" || r.right < 0 || r.bottom + scrollY < 0) continue;
    if (px < 10 && miudos.length < 5) { miudos.push(e); tamanhos.push(`${diz(e)} ${Math.round(px * 10) / 10} px`); }
    if (apagados.length >= 5 || s.webkitTextFillColor !== s.color || s.textShadow !== "none" || /line-through/.test(s.textDecorationLine)) continue;
    const f = fundoDe(e); if (!f) continue;
    const c = cobre(rgba(s.color), f.cor), [a, b] = [luz(c), luz(f.cor)].sort((x, y) => y - x), razao = (a + 0.05) / (b + 0.05), grande = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    if (razao >= (grande ? 3 : 4.5) - 0.05 || razao < 1.05) continue;
    const antes = scrollY; if (!vaza(e)) scrollTo({ top: antes + r.top + r.height / 2 - innerHeight / 2, behavior: "instant" });
    const n = e.getBoundingClientRect(), pilha = document.elementsFromPoint(n.left + Math.min(n.width / 2, 40), n.top + n.height / 2), i = pilha.indexOf(e), entre = i < 0 ? null : pilha.slice(i + 1, f.dono ? Math.max(i + 1, pilha.indexOf(f.dono)) : undefined);
    scrollTo({ top: antes, behavior: "instant" });
    if (!entre || entre.some((x) => !x.contains(e) && (/^(IMG|VIDEO|CANVAS|PICTURE|IFRAME)$/.test(x.tagName) || x.closest("svg") || est(x).backgroundImage !== "none" || rgba(est(x).backgroundColor)[3] > 0))) continue;
    apagados.push(e); notas.push(`${diz(e)} ${razao.toFixed(1)}:1`);
  }
  window.__lastCheck.alvos = { "tela-rola": fora, "tela-corta": cortados, "tela-toque": pequenos.map((x) => x.e), "tela-encavala": emCima, "tela-parte": partidos, "tela-torta": tortas, "tela-coberto": porBaixo, "tela-contraste": apagados, "tela-letra": miudos };
  return {
    sobra: sobra > 1 && !cortaRaiz ? sobra : 0, fora: fora.slice(0, 3).map(diz),
    cortados: cortados.slice(0, 5).map(diz), nCortados: cortados.length,
    pequenos: pequenos.slice(0, 5).map(({ e, r }) => `${diz(e)} ${Math.round(r.width)}×${Math.round(r.height)}`), nPequenos: pequenos.length,
    encavalados, partidas, cobertos, apagados: notas, miudos: tamanhos,
    tortas: tortas.slice(0, 5).map((i) => `${nome(i)} ${(i.currentSrc || i.src).split("/").pop().split("?")[0].slice(0, 40)}`),
    vazia: (document.body.innerText || "").trim().length < 5 && !document.images.length,
    links: [...document.querySelectorAll("a[href]")].map((a) => a.href).slice(0, 400),
  };
}

/** A nota de pulo do Chrome: o pior trecho de até 5 segundos, sem pausa maior que 1. */
export function pulo(pulos) {
  let maior = 0, soma = 0, comeco = 0, antes = -Infinity, de = [], pior = [];
  for (const p of pulos) {
    if (p.t - antes > 1000 || p.t - comeco > 5000) { soma = 0; comeco = p.t; de = []; }
    soma += p.v; antes = p.t; de.push(...p.de);
    if (soma > maior) { maior = soma; pior = [...new Set(de)]; }
  }
  return { valor: Math.round(maior * 1000) / 1000, de: pior.slice(0, 3) };
}

/** Abre um endereço numa largura e devolve o que mediu. */
async function umaTela(nav, url, [w, h, celular], foto, faltam) {
  const { targetId } = await nav.manda("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await nav.manda("Target.attachToTarget", { targetId, flatten: true });
  const m = (metodo, p, prazo) => nav.manda(metodo, p, sessionId, prazo), pedidos = [];
  let abriu = false, status = 0, tocou = false, letras = 0, buscou = false;
  const larga = nav.ouve((e) => {
    if (e.sessionId !== sessionId) return;
    if (e.method === "Fetch.requestPaused") {
      const letra = e.params.resourceType === "Font"; if (!letra) buscou = true;
      setTimeout(() => m("Fetch.continueRequest", { requestId: e.params.requestId }).catch(() => {}), tocou ? 0 : letra ? LETRA_TARDE + ENTRE_LETRAS * Math.min(letras++, 4) : DADO_TARDE);
    }
    if (e.method === "Page.loadEventFired") abriu = true;
    if (e.method === "Page.javascriptDialogOpening") m("Page.handleJavaScriptDialog", { accept: false }).catch(() => {});
    if (e.method === "Network.requestWillBeSent" && !tocou && pedidos.length < 3000) pedidos.push(e.params.request.url);
    if (e.method === "Network.responseReceived" && e.params.type === "Document" && !status) status = e.params.response.status;
  });
  try {
    await Promise.all([m("Page.enable"), m("Network.enable"), m("Runtime.enable"), m("Network.setCacheDisabled", { cacheDisabled: true }), m("Fetch.enable", { patterns: [{ urlPattern: "*", resourceType: "Font" }, { urlPattern: "*", resourceType: "XHR" }, { urlPattern: "*", resourceType: "Fetch" }] })]);
    await m("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: celular });
    await m("Emulation.setTouchEmulationEnabled", { enabled: celular });
    await m("Page.addScriptToEvaluateOnNewDocument", { source: `(${vigia})()` });
    const ida = await m("Page.navigate", { url }, 30_000);
    if (ida.errorText) return { erro: ida.errorText };
    for (let i = 0; i < 120 && !abriu; i++) await espera(150);
    await espera(1800); if (buscou) await espera(DADO_TARDE);
    const diz = async (expression) => { const r = await m("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, 25_000); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split("\n")[0] ?? "erro na página"); return r.result.value; };
    const cookies = (await m("Network.getCookies")).cookies.map((c) => c.name);
    const maior = await diz("window.__lastCheck.maior");
    tocou = true;
    await diz("(async () => { const passo = innerHeight * 0.8; for (let y = 0, i = 0; y < document.documentElement.scrollHeight && i < 40; y += passo, i++) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } scrollTo(0, 0); await new Promise((r) => setTimeout(r, 300)); })()");
    const tela = await diz(`(${mede})(${celular})`), pulos = await diz("window.__lastCheck.pulos");
    if (foto) fs.writeFileSync(foto, Buffer.from((await m("Page.captureScreenshot", { format: "png" })).data, "base64"));
    const mudos = await semNome(m).catch(() => null);
    if (mudos) Object.assign(tela, mudos);
    const marcadas = faltam ? await marca(m, diz, tela, faltam) : {};
    return { ...tela, marcadas, status, largura: w, altura: h, maior, pulo: pulo(pulos), rastreadores: rastreadoresPedidos(pedidos, cookies) };
  } catch (e) { return { erro: e.message }; } finally { larga(); await nav.manda("Target.closeTarget", { targetId }).catch(() => {}); }
}

/** Página que muda alguma coisa só de abrir fica de fora. */
const NAO_ABRE = /\/(?:sair|logout|sign-?out|delete|remove|excluir|cancel|unsubscribe|descadastr)|[?&](?:add|remove|action)=|\.(?:pdf|zip|apk|exe|dmg|xml|json|txt|csv|png|jpe?g|webp|avif|gif|svg|mp[34]|webm)$/i;
export const outrasPaginas = (links, base, max = OUTRAS) => {
  const vistas = new Set([new URL(base).pathname.replace(/\/$/, "")]), quais = [];
  for (const l of links) { let u; try { u = new URL(l); } catch { continue; } const p = u.pathname.replace(/\/index\.html?$/, "/").replace(/\/$/, ""); if (!mesmoSite(l, base) || vistas.has(p) || NAO_ABRE.test(u.pathname + u.search)) continue; vistas.add(p); quais.push(u.origin + u.pathname); if (quais.length >= max) break; }
  return quais;
};

/** Onde a pessoa compra, reserva ou manda os dados vem primeiro: é ali que uma tela quebrada custa caro. */
const TAREFA = /checkout|carrinho|cart|pagamento|payment|agend|reserv|booking|contato|contact|cadastr|signup|register|orcamento|quote|pedido|order|matricul|inscri/i;
export const tarefaPrimeiro = (urls) => [...urls.filter((u) => TAREFA.test(new URL(u).pathname)), ...urls.filter((u) => !TAREFA.test(new URL(u).pathname))];

/** Uma de cada pasta por vez: 20 páginas passam por todo tipo de página, e não por 20 da mesma lista. */
export const deCadaPasta = (urls) => {
  const pastas = new Map();
  for (const u of urls) { const k = new URL(u).pathname.split("/").slice(1, -1).join("/"); pastas.has(k) ? pastas.get(k).push(u) : pastas.set(k, [u]); }
  const filas = [...pastas.values()], saida = [];
  for (let i = 0; filas.some((f) => i < f.length); i++) for (const f of filas) if (i < f.length) saida.push(f[i]);
  return saida;
};

const leTexto = async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(15_000) }); return r.ok && mesmoSite(r.url, url) ? (await r.text()).slice(0, 5_000_000) : ""; };
/** Os endereços do sitemap.xml: o da própria pasta, se o site mora numa, senão os que o robots.txt declara, senão o da raiz. Site aberto no próprio computador lê o mapa com o endereço de lá. */
export async function doMapa(base, { le = leTexto } = {}) {
  const casa = new URL(base), aqui = /^(localhost|127\.|\[::1\])/.test(casa.hostname), paraCa = (l) => { try { const u = new URL(l.trim().replaceAll("&amp;", "&")); return aqui ? casa.origin + u.pathname + u.search : u.href; } catch { return ""; } };
  const locs = (x) => [...x.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/gi)].map((m) => paraCa(m[1])).filter((l) => l && mesmoSite(l, base));
  const pega = (u) => le(u).catch(() => "");
  const abreMapa = async (u) => {
    const x = await pega(u); if (!/<sitemapindex/i.test(x)) return locs(x);
    const partes = []; for (const y of locs(x).slice(0, 20)) partes.push(...locs(await pega(y)));
    return partes;
  };
  for (let p = casa.pathname.replace(/\/$/, ""); p; p = p.slice(0, p.lastIndexOf("/"))) { const daPasta = await abreMapa(`${casa.origin}${p}/sitemap.xml`); if (daPasta.length) return daPasta; }
  const ditos = [...(await pega(casa.origin + "/robots.txt")).matchAll(/^[ \t]*sitemap:\s*(\S+)/gim)].map((m) => paraCa(m[1])).filter((l) => l && mesmoSite(l, base)), todas = [];
  for (const u of [...new Set(ditos)].slice(0, 20)) todas.push(...await abreMapa(u));
  return todas.length ? todas : abreMapa(casa.origin + "/sitemap.xml");
}

const GRUPO = () => t("Tela (medida no Chrome)", "Screen (measured in Chrome)");

/** Das medidas para o relatório. Largura que não deu para medir nunca vira certo. */
/** Um defeito por página, até três: "e em mais 4" escondia justo a tela de reserva. */
const resumo = (com, onde, conta) => {
  const porPagina = [...new Map([...com].reverse().map((x) => [x.pagina, x])).values()].reverse(), falas = new Set(), mostra = [];
  for (const x of porPagina) { const c = conta(x); if (!falas.has(c) && mostra.length < 3) { falas.add(c); mostra.push(`${onde(x)}: ${c}`); } }
  const resto = com.length - mostra.length; return mostra.join(" | ") + (resto > 0 ? t(` (e em mais ${resto})`, ` (and ${resto} more)`) : "");
};

export function julga(medidas, cfg, rel) {
  const aceito = cfg.aceitos ?? {}, g = GRUPO(), boas = medidas.filter((x) => !x.erro && !x.vazia && x.status < 400), ruins = medidas.filter((x) => !boas.includes(x));
  const onde = (x) => `${x.pagina} · ${x.largura} px`;
  if (ruins.length) rel.nota(g, "tela-aberta", t("Todas as telas abriram para medir", "Every screen opened to be measured"), "avisa", t(`não conferi ${ruins.length} de ${medidas.length}: ${onde(ruins[0])} (${ruins[0].erro ?? (ruins[0].vazia ? "chegou vazia" : `respondeu ${ruins[0].status}`)})`, `${ruins.length} of ${medidas.length} not checked: ${onde(ruins[0])} (${ruins[0].erro ?? (ruins[0].vazia ? "arrived empty" : `answered ${ruins[0].status}`)})`), t("Abra o endereço no navegador e rode de novo.", "Open the address in a browser and run again."), true);
  if (!boas.length) return;
  const regra = (id, item, achou, conta, conserto) => {
    if (aceito[id]) return;
    const com = boas.filter(achou);
    rel.nota(g, id, item, com.length ? "avisa" : "ok", com.length ? resumo(com, onde, conta) : "", conserto).em(com.map((x) => ({ onde: onde(x), texto: conta(x) })));
    const vista = com.find((x) => x.marcadas?.[id]); if (vista) rel.itens.at(-1).foto = { onde: onde(vista), jpeg: vista.marcadas[id] };
  };
  regra("tela-rola", t("Nada sobra para o lado", "Nothing spills sideways"), (x) => x.sobra > 0, (x) => t(`sobram ${x.sobra} px`, `${x.sobra} px too wide`) + (x.fora.length ? `, ${x.fora.join(", ")}` : ""), t("Dê `max-width: 100%` ou `min-width: 0` ao elemento apontado. Não esconda com `overflow-x: hidden` na página: o conteúdo some.", "Give the element `max-width: 100%` or `min-width: 0`. Do not hide it with `overflow-x: hidden` on the page: the content disappears."));
  regra("tela-corta", t("Nenhum texto cortado", "No text is cut off"), (x) => x.nCortados > 0, (x) => x.cortados.join(", "), t("Deixe o texto quebrar a linha, ou use `text-overflow: ellipsis` se o corte é de propósito.", "Let the text wrap, or use `text-overflow: ellipsis` if the cut is on purpose."));
  regra("tela-toque", t("Botões e links cabem no dedo", "Buttons and links fit a finger"), (x) => x.nPequenos > 0, (x) => x.pequenos.join(", "), t("Deixe cada alvo com 24 px ou mais, ou afaste um do outro. No celular, 44 px é confortável.", "Make each target 24 px or more, or space them out. On phones, 44 px is comfortable."));
  regra("tela-encavala", t("Nenhum link ou botão em cima do outro", "No link or button on top of another"), (x) => x.encavalados?.length > 0, (x) => x.encavalados.join(", "), t("O menu não cabe nessa largura: troque pelo botão de menu antes (por exemplo, abaixo de 1024 px) ou deixe a linha quebrar.", "The menu does not fit at this width: switch to the menu button earlier (say, below 1024 px) or let the row wrap."));
  regra("tela-coberto", t("Nada tampa um botão, link ou campo", "Nothing covers a button, link or field"), (x) => x.cobertos?.length > 0, (x) => x.cobertos.join(", "), t("Depois da seta está quem recebe o toque no lugar dele. Tire um de cima do outro ou suba o botão com `z-index`. Se o de cima é só enfeite: `pointer-events: none`.", "After the arrow is what gets the tap instead. Move one away or raise the button with `z-index`. If the one on top is decoration: `pointer-events: none`."));
  if (boas.some((x) => x.semNome)) regra("tela-nome", t("Todo botão, link e campo diz o que é", "Every button, link and field says what it is"), (x) => x.nSemNome > 0, (x) => x.semNome.join(", ") + (x.nSemNome > x.semNome.length ? ` +${x.nSemNome - x.semNome.length}` : ""), t("Botão ou link só com desenho: `aria-label` com o que ele faz. Campo: um `<label>` ligado a ele. Foto que é link: o destino no `alt`.", "Icon-only button or link: `aria-label` saying what it does. Field: a `<label>` tied to it. Image link: the destination in `alt`."));
  regra("tela-contraste", t("Todo texto tem contraste para ler", "All text has enough contrast to read"), (x) => x.apagados?.length > 0, (x) => x.apagados.join(", "), t("Escureça a letra ou clareie o fundo até 4,5:1 (3:1 em título grande).", "Darken the text or lighten the background to at least 4.5:1 (3:1 for large headings)."));
  regra("tela-letra", t("Nenhuma letra menor que 10 px na tela", "No text smaller than 10 px on screen"), (x) => x.miudos?.length > 0, (x) => x.miudos.join(", "), t("Use 14 px ou mais no texto e 12 px no mínimo em legenda.", "Use 14 px or more for text and at least 12 px for captions."));
  regra("tela-parte", t("Nenhuma palavra partida no meio", "No word is split in the middle"), (x) => x.partidas?.length > 0, (x) => x.partidas.join(", "), t("Preço, hora e código: `white-space: nowrap` e `flex: none`. Se não couber ao lado, deixe o vizinho descer com `flex-wrap: wrap`. Título: diminua a letra nessa largura.", "Prices, times and codes: `white-space: nowrap` and `flex: none`. If it does not fit, let its neighbour drop with `flex-wrap: wrap`. Headings: use a smaller font at this width."));
  regra("tela-torta", t("Nenhuma foto espremida", "No image is squashed"), (x) => x.tortas.length > 0, (x) => x.tortas.join(", "), t("Use `object-fit: cover` ou `contain`, ou `height: auto` com `width` e `height` certos.", "Use `object-fit: cover` or `contain`, or `height: auto` with the right `width` and `height`."));
  regra("tela-pula", t("A tela não pula ao carregar", "The page does not jump while loading"), (x) => x.pulo.valor > 0.1, (x) => `CLS ${x.pulo.valor}${x.pulo.de.length ? `, ${x.pulo.de.join(", ")}` : ""}`, t("Medido como primeira visita em internet lenta: a letra chega 0,7 s depois, e o que a página busca, 1,5 s. Reserve o lugar do que chega depois: `width` e `height` na foto, `aspect-ratio` no vídeo, altura mínima no aviso, e uma letra provisória com `size-adjust` na medida da definitiva.", "Measured with the font arriving 0.7 s late, as on a slow connection. Reserve room for what arrives later: `width` and `height` on images, `aspect-ratio` on video, a minimum height on notices, and a fallback font with `size-adjust` matching the final one."));
  regra("tela-principal", t("A foto principal não espera", "The main image does not wait"), (x) => x.maior?.foto && x.maior.preguica, (x) => `${x.maior.nome} com loading="lazy", ${x.maior.ms} ms`, t("Tire o `loading=\"lazy\"` da foto que aparece primeiro e ponha `fetchpriority=\"high\"`.", "Remove `loading=\"lazy\"` from the first image people see and add `fetchpriority=\"high\"`."));
  const segue = [...new Set(boas.flatMap((x) => x.rastreadores))];
  if (!aceito["tela-rastreio"]) rel.nota(g, "tela-rastreio", t("Nenhum rastreador antes do sim", "No tracker before consent"), segue.length ? "avisa" : "ok", segue.length ? `${segue.join(", ")}: ${onde(boas.find((x) => x.rastreadores.length))}` : t("não se aplica: ninguém foi avisado da visita até o primeiro toque", "does not apply: nobody was told about the visit before the first touch"), t("Só carregue o rastreador depois que a pessoa aceitar.", "Load the tracker only after the person accepts."));
}

/** Abre a home nas seis larguras e as outras páginas em duas: quatro, ou quantas `paginas` pedir. `fotos`: pasta para guardar o que foi visto. `marcar`: uma foto de cada defeito, com ele contornado. */
export async function tela(base, cfg, rel, { nav, fotos, marcar = !!fotos, ligar = abre, paginas = 0, conta } = {}) {
  let meu, mudo = false;
  try { nav ??= meu = await ligar(); } catch { mudo = true; }
  if (!nav) return rel.nota(GRUPO(), "tela-aberta", t("Todas as telas abriram para medir", "Every screen opened to be measured"), "avisa", mudo ? t("não conferi: o navegador não respondeu", "not checked: the browser did not answer") : t("não conferi: não achei Chrome, Edge ou Brave neste computador", "not checked: no Chrome, Edge or Brave on this computer"), t("Instale um deles, ou diga onde está em CHROME_PATH.", "Install one of them, or set CHROME_PATH."), true);
  if (fotos) fs.mkdirSync(fotos, { recursive: true });
  try {
    const faltam = marcar ? new Set(MARCAVEIS.filter((id) => !cfg.aceitos?.[id])) : null;
    const medidas = [], ve = async (url, l) => { const pagina = new URL(url).pathname, arq = fotos && path.join(fotos, `${pagina.replace(/[^\w-]+/g, "_").replace(/^_|_$/g, "") || "home"}-${l[0]}`), m = await umaTela(nav, url, l, arq && `${arq}.png`, faltam); for (const [id, jpeg] of Object.entries(m.marcadas ?? {})) { faltam.delete(id); if (arq) fs.writeFileSync(`${arq}-${id}.jpg`, Buffer.from(jpeg, "base64")); } medidas.push({ pagina, largura: l[0], rastreadores: [], ...m }); return m; };
    for (const l of LARGURAS) await ve(base, l);
    const links = medidas.find((x) => x.links)?.links ?? [], outras = paginas ? deCadaPasta(outrasPaginas([...await doMapa(base), ...links], base, Infinity)).slice(0, Math.min(paginas, TETO_PAGINAS) - 1) : tarefaPrimeiro(outrasPaginas(links, base, 40)).slice(0, OUTRAS);
    for (const [i, u] of outras.entries()) { conta?.(i + 2, outras.length + 1, new URL(u).pathname); for (const l of NAS_OUTRAS) await ve(u, l); }
    if (!paginas) for (const u of outrasPaginas(medidas.flatMap((x) => x.links ?? []), base, 80).filter((x) => TAREFA.test(new URL(x).pathname) && !outras.includes(x)).slice(0, 2)) for (const l of NAS_OUTRAS) await ve(u, l);
    julga(medidas, cfg, rel);
    return medidas;
  } finally { await meu?.fecha(); }
}
