import { t } from "./base.mjs";

/** O que dá para apontar numa foto parada. O pulo da tela e o rastreador ficam só no texto. */
export const MARCAVEIS = ["tela-rola", "tela-corta", "tela-encavala", "tela-coberto", "tela-nome", "tela-contraste", "tela-letra", "tela-parte", "tela-toque", "tela-torta"];
const PAPEIS = new Set(["button", "link", "textbox", "searchbox", "combobox", "listbox", "checkbox", "radio", "switch", "slider", "spinbutton", "menuitem", "tab"]);

/** Quem não tem nome na árvore de acessibilidade do próprio Chrome: a mesma que o leitor de tela e o agente de IA recebem. */
export async function semNome(m) {
  const { nodes } = await m("Accessibility.getFullAXTree", {}, 25_000);
  const mudos = nodes.filter((n) => !n.ignored && n.backendDOMNodeId && PAPEIS.has(n.role?.value) && !String(n.name?.value ?? "").trim()).slice(0, 60), quais = [];
  for (const n of mudos) {
    const { object } = await m("DOM.resolveNode", { backendNodeId: n.backendDOMNodeId });
    const r = await m("Runtime.callFunctionOn", { objectId: object.objectId, returnByValue: true, functionDeclaration: `function () {
      const e = this; if (!e || e.nodeType !== 1 || e.getRootNode() !== document) return null;
      const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 2 || r.height < 2 || s.visibility === "hidden") return null;
      const g = window.__lastCheck; ((g.alvos ??= {})["tela-nome"] ??= []).push(e);
      const para = e.getAttribute("href"), campo = e.getAttribute("name") || e.type;
      return g.nome(e) + (para ? " → " + para.slice(0, 60) : e.matches("input,select,textarea") && campo ? " (" + String(campo).slice(0, 40) + ")" : "");
    }` });
    if (r.result?.value) quais.push(r.result.value);
  }
  return { semNome: [...new Set(quais)].slice(0, 5), nSemNome: quais.length };
}

/** Desenha na própria página: contorno numerado em cada elemento e, no que sobra para o lado, a linha onde a tela acaba. Devolve o pedaço a fotografar. */
function contorna(id, vw, fim) {
  const es = (window.__lastCheck.alvos?.[id] ?? []).filter((e) => e.isConnected).slice(0, 5), topo = document.documentElement;
  const rs = es.map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; }).filter((r) => r.w > 0 && r.h > 0);
  if (!rs.length) return null;
  const a = rs[0], rola = id === "tela-rola", alto = Math.max(topo.scrollHeight, document.body.scrollHeight), y = Math.max(0, Math.min(a.y - 130, alto - 300));
  const width = rola ? Math.round(Math.min(Math.max(vw + 40, a.x + a.w + 24), vw * 1.5)) : vw, height = Math.round(Math.min(alto - y, Math.max(vw < 600 ? 460 : 420, Math.min(a.h + 200, 700))));
  const casa = document.createElement("div"), S = (n, o, texto) => { const e = document.createElementNS("http://www.w3.org/2000/svg", n); for (const k in o) e.setAttribute(k, o[k]); if (texto) e.textContent = texto; return e; };
  casa.id = "last-check-marca"; for (const [k, v] of Object.entries({ all: "initial", position: "absolute", left: "0", top: `${y}px`, width: "0", height: "0", overflow: "visible", "z-index": "2147483647", "pointer-events": "none" })) casa.style.setProperty(k, v, "important");
  const svg = S("svg", { width, height, viewBox: `0 0 ${width} ${height}` }); svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;max-width:none"; casa.attachShadow({ mode: "open" }).append(svg);
  if (rola) {
    svg.append(S("rect", { x: vw, y: 0, width: width - vw, height, fill: "#e11d48", "fill-opacity": .14 }), S("path", { d: `M${vw} 0V${height}`, stroke: "#e11d48", "stroke-width": 3, "stroke-dasharray": "9 7" }));
    const l = fim.length * 7.4 + 18; svg.append(S("rect", { x: vw - l - 6, y: 8, width: l, height: 26, rx: 13, fill: "#e11d48" }), S("text", { x: vw - l / 2 - 6, y: 25.5, "text-anchor": "middle", fill: "#fff", "font-family": "system-ui,sans-serif", "font-size": 13, "font-weight": 700 }, fim));
  }
  rs.forEach((r, i) => {
    const x = Math.max(3, r.x - 4), yy = r.y - y - 4, w = Math.min(r.x + r.w + 4, width - 3) - x, h = r.h + 8; if (yy > height || yy + h < 0 || w <= 0) return;
    const caixa = { x, y: yy, width: w, height: h, rx: 6, fill: "none" }, bx = Math.min(Math.max(x, 13), width - 13), by = Math.max(yy, 13);
    svg.append(S("rect", { ...caixa, stroke: "#fff", "stroke-width": 7 }), S("rect", { ...caixa, stroke: "#e11d48", "stroke-width": 3.5 }));
    if (rs.length > 1) svg.append(S("circle", { cx: bx, cy: by, r: 11, fill: "#e11d48", stroke: "#fff", "stroke-width": 2 }), S("text", { x: bx, y: by + 4.5, "text-anchor": "middle", fill: "#fff", "font-family": "system-ui,sans-serif", "font-size": 13, "font-weight": 700 }, String(i + 1)));
  });
  topo.append(casa);
  return { x: 0, y, width, height, scale: Math.min(1, 1000 / width) };
}

const TEM = { "tela-rola": (x) => x.sobra > 0, "tela-corta": (x) => x.nCortados > 0, "tela-encavala": (x) => x.encavalados.length > 0, "tela-coberto": (x) => x.cobertos.length > 0, "tela-nome": (x) => x.nSemNome > 0, "tela-contraste": (x) => x.apagados.length > 0, "tela-letra": (x) => x.miudos.length > 0, "tela-parte": (x) => x.partidas.length > 0, "tela-toque": (x) => x.nPequenos > 0, "tela-torta": (x) => x.tortas.length > 0 };
/** Uma foto por defeito, só da primeira tela em que ele aparece. Foto que não sai não derruba a medida. */
export async function marca(m, diz, tela, faltam) {
  const saida = {};
  for (const id of MARCAVEIS) {
    if (!faltam.has(id) || !TEM[id](tela)) continue;
    try {
      const clip = await diz(`(${contorna})(${JSON.stringify(id)}, document.documentElement.clientWidth, ${JSON.stringify(t("a tela acaba aqui", "the screen ends here"))})`);
      if (clip) saida[id] = (await m("Page.captureScreenshot", { format: "jpeg", quality: 72, clip, captureBeyondViewport: true })).data;
    } catch { } finally { await diz("document.getElementById('last-check-marca')?.remove()").catch(() => {}); }
  }
  return saida;
}
