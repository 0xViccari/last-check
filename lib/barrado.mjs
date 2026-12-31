import { etiquetasDeScript } from "./etiquetas.mjs";

/** O endereço combina com uma fonte da política? Fonte sem protocolo vale para o da página e para https. */
function combina(fonte, u, casa) {
  if (fonte === "*") return /^https?:$/.test(u.protocol);
  if (fonte === "'self'") return u.origin === casa.origin;
  if (/^[a-z][a-z0-9+.-]*:$/i.test(fonte)) return u.protocol === fonte.toLowerCase() || (fonte.toLowerCase() === "http:" && u.protocol === "https:");
  const m = /^(?:([a-z][a-z0-9+.-]*):\/\/)?(\*|(?:\*\.)?[^/:*]+)(?::(\d+|\*))?(\/.*)?$/i.exec(fonte);
  if (!m) return false;
  const [, protocolo, host, porta, caminho] = m, h = host.toLowerCase();
  if (protocolo ? u.protocol !== `${protocolo.toLowerCase()}:` && !(protocolo.toLowerCase() === "http" && u.protocol === "https:") : u.protocol !== casa.protocol && u.protocol !== "https:") return false;
  if (h !== "*" && (h.startsWith("*.") ? !u.hostname.endsWith(h.slice(1)) : u.hostname !== h)) return false;
  if (porta ? porta !== "*" && porta !== (u.port || (u.protocol === "https:" ? "443" : "80")) : u.port) return false;
  return !caminho || caminho === "/" || (caminho.endsWith("/") ? u.pathname.startsWith(caminho) : u.pathname === caminho);
}

/** Scripts de fora que a página pede e a política dela mesma não deixa rodar. Na dúvida, não acusa. */
export function barrados(html, csp, base) {
  const casa = new URL(base), listas = csp.split(",").map((p) => {
    const partes = Object.fromEntries(p.split(";").map((d) => d.trim().split(/\s+/)).filter(([n]) => n).map(([n, ...f]) => [n.toLowerCase(), f]).reverse());
    return partes["script-src-elem"] ?? partes["script-src"] ?? partes["default-src"];
  }).filter(Boolean);
  if (!listas.length || listas.some((l) => l.includes("'strict-dynamic'"))) return [];
  const achou = new Set();
  for (const tag of etiquetasDeScript(html)) {
    const src = /\ssrc\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1], tipo = /\stype\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1] ?? "";
    if (!src || (tipo && !/^(?:module|(?:text|application)\/(?:javascript|ecmascript))$/i.test(tipo.trim()))) continue;
    let u; try { u = new URL(src.replaceAll("&amp;", "&"), casa); } catch { continue; }
    if (u.origin === casa.origin || !/^https?:$/.test(u.protocol)) continue;
    const passe = /\snonce\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1], marca = /\sintegrity\s*=/i.test(tag);
    const passa = (l) => l.some((f) => combina(f, u, casa)) || (passe && l.includes(`'nonce-${passe}'`)) || (marca && l.some((f) => /^'sha(?:256|384|512)-/.test(f)));
    if (!listas.every(passa)) achou.add(u.host);
  }
  return [...achou];
}
