// O site no ar, visto da página. O navegador não deixa uma página ler o site de outra pessoa: quem abre é o servidor da página (a "janela"),
// que só aceita endereço público, não guarda nada e devolve a resposta crua. A conferência é a mesma do terminal e roda neste aparelho.
//
// Pedido:   POST { "abrir": [{ "u": "https://…", "o": true }] }   até 20 endereços por vez; `o` pede com uma origem estranha, para ver o CORS
// Resposta: para cada endereço, [4 bytes: tamanho][JSON: { s, h: [[nome, valor]], ms }][4 bytes: tamanho][corpo]. Imagem vem sem corpo.
//           `ms` é o tempo até o site começar a responder. Sem ele, a conferência de velocidade não aparece.
import { daResposta } from "../lib/site.mjs";
import { Recusa } from "./entrada.mjs";

const LOTE = 20, FORA_DO_AR = new Set([0, 520, 521, 522, 523, 524, 530]);

/** Aceita do jeito que a pessoa copia: com ou sem https, com página no fim. Fica a entrada do site. */
export function enderecoDoSite(s) {
  const cru = String(s ?? "").trim();
  if (!cru || cru.length > 300 || /\s/.test(cru)) return null;
  let u; try { u = new URL(/^https?:\/\//i.test(cru) ? cru : `https://${cru}`); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || !/^(?:[\w-]+\.)+(?:xn--[a-z0-9-]+|[a-z]{2,24})$/i.test(u.hostname)) return null;
  return new URL("/", u);
}

/** Abre os pacotes da resposta. Tamanho torto é resposta cortada: não se confere pela metade. */
export function desembrulha(buf) {
  const v = new DataView(buf), saida = [], letras = new TextDecoder();
  let p = 0;
  const pega = () => {
    if (p + 4 > v.byteLength) throw new Recusa("rede-site");
    const n = v.getUint32(p); p += 4;
    if (p + n > v.byteLength) throw new Recusa("rede-site");
    const x = new Uint8Array(buf, p, n); p += n;
    return x;
  };
  while (p < v.byteLength) {
    const { s, h, ms } = JSON.parse(letras.decode(pega())), corpo = pega(), cab = new Headers();
    for (const [k, x] of h) try { cab.append(k, x); } catch { /* cabeçalho torto do site */ }
    let texto; const nome = /charset=["']?([\w-]+)/i.exec(cab.get("content-type") ?? "")?.[1];
    try { texto = new TextDecoder(nome || "utf-8").decode(corpo); } catch { texto = letras.decode(corpo); }
    saida.push({ ...daResposta(s, cab, texto), ms });
  }
  return saida;
}

export function janela(porta, { busca = (...a) => fetch(...a), passo = () => {} } = {}) {
  const guardado = new Map(), eu = { recusado: false, abertos: 0 };
  async function pede(lista) {
    let r;
    try { r = await busca(porta, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ abrir: lista }) }); } catch { throw new Recusa("rede-site"); }
    if (r.status === 429) throw new Recusa("limite-site");
    if (!r.ok) throw new Recusa(r.status === 422 ? "endereco" : "rede-site");
    const veio = desembrulha(await r.arrayBuffer());
    if (veio.length !== lista.length) throw new Recusa("rede-site");
    eu.abertos += veio.filter((x) => x.s).length; passo(eu.abertos);
    return veio;
  }
  /** Guarda cada resposta pelo endereço: a conferência pede o mesmo arquivo mais de uma vez. */
  const guarda = (chaves, lista) => {
    const p = pede(lista);
    chaves.forEach((k, i) => { const um = p.then((x) => x[i]); um.catch(() => {}); guardado.set(k, um); });
    p.catch(() => {});
    return p;
  };
  eu.abrir = (u, h = {}) => {
    const o = !!h.origin, chave = `${o ? "o " : ""}${u}`;
    if (!guardado.has(chave)) guarda([chave], [{ u, ...(o ? { o } : {}) }]);
    return guardado.get(chave);
  };
  /** O servidor desfaz a compressão antes de entregar: o que chega aqui não diz se o site comprime. */
  eu.abrir.jaAberto = true;
  /** O que a conferência vai pedir logo depois, tudo numa viagem. */
  eu.abrir.junto = async (us) => {
    const novos = [...new Set(us)].filter((u) => !guardado.has(u));
    for (let i = 0; i < novos.length; i += LOTE) { const l = novos.slice(i, i + LOTE); await guarda(l, l.map((u) => ({ u }))); }
  };
  /** O site está de pé? 525 e 526 são o certificado recusado: isso é achado, não site fora do ar. */
  eu.responde = async (u) => {
    const r = await eu.abrir(u, { origin: "https://outro-site.invalid" });
    if (r.s === 525 || r.s === 526) { eu.recusado = true; r.s = 0; return false; }
    return !FORA_DO_AR.has(r.s);
  };
  return eu;
}

/** O DNS público da Cloudflare, com a mesma forma do `node:dns`. */
export function dnsPublico(busca = (...a) => fetch(...a)) {
  const erro = (code) => Object.assign(new Error(code), { code });
  async function pergunta(nome, tipo, n) {
    let j;
    try {
      const r = await busca(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(nome)}&type=${tipo}`, { headers: { accept: "application/dns-json" }, credentials: "omit" });
      j = r.ok ? await r.json() : { Status: 2 };
    } catch { j = { Status: 2 }; }
    if (j.Status === 3) throw erro("ENOTFOUND");
    if (j.Status) throw erro("ESERVFAIL");
    const a = (j.Answer ?? []).filter((x) => x.type === n).map((x) => String(x.data));
    if (!a.length) throw erro("ENODATA");
    return a;
  }
  const semPonto = (x) => x.replace(/\.$/, "");
  return {
    // Texto comprido vem partido em pedaços entre aspas.
    resolveTxt: async (n) => (await pergunta(n, "TXT", 16)).map((x) => { const p = [...x.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\(.)/g, "$1")); return p.length ? p : [x]; }),
    resolveCname: async (n) => (await pergunta(n, "CNAME", 5)).map(semPonto),
    resolveNs: async (n) => (await pergunta(n, "NS", 2)).map(semPonto),
  };
}
