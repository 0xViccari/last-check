// Como o projeto chega no navegador: pasta arrastada, zip ou link do GitHub. Tudo é lido no aparelho da pessoa; nada é enviado.
// O zip pode ser de um estranho: tem teto de arquivos e de tamanho, e nada do que vem nele é executado.
import { BINARIO, eEnv, TRAVA } from "../lib/base.mjs";
import { daPasta, pronta } from "../lib/memoria.mjs";

const MAX_ARQUIVOS = 20_000, MAX_TOTAL = 80_000_000, teto = (f) => (TRAVA.test(f) ? 40_000_000 : 3_000_000);
/** Erro que a página sabe explicar. */
export class Recusa extends Error { constructor(motivo) { super(motivo); this.motivo = motivo; } }

const interessa = (f) => daPasta(f) || pronta(f);
/** Vale a pena abrir? .env nunca é aberto, imagem só interessa pelo tamanho. */
const le = (f, tamanho) => !eEnv(f) && !BINARIO.test(f) && tamanho <= teto(f);

/** Quando tudo está dentro de uma pasta só (o zip do GitHub vem assim), ela não faz parte do caminho. */
export function semPastaDeCima(nomes) {
  const p = nomes[0]?.split("/")[0];
  return p && nomes.every((n) => n.startsWith(`${p}/`)) ? p : "";
}

/** O código primeiro; do site já pronto (dist, build), só o começo. Ele não faz projeto nenhum ser recusado por tamanho. */
const emOrdem = (l) => [...l.filter((e) => daPasta(e.caminho)), ...l.filter((e) => !daPasta(e.caminho)).sort((x, y) => (x.caminho < y.caminho ? -1 : 1)).slice(0, 600)];
/** Lista de { caminho, tamanho, abre() → texto } vira o que o ProjetoMemoria recebe. */
async function junta(entradas, passo) {
  const textos = {}, tamanhos = {};
  let total = 0, n = 0;
  for (const e of entradas) {
    if (!le(e.caminho, e.tamanho) || (!daPasta(e.caminho) && total + e.tamanho > MAX_TOTAL)) { tamanhos[e.caminho] = e.tamanho; continue; }
    if ((total += e.tamanho) > MAX_TOTAL) throw new Recusa("grande");
    textos[e.caminho] = await e.abre();
    if (++n % 50 === 0) passo?.(n, entradas.length);
  }
  return { textos, tamanhos };
}

/** `arquivos`: [{ caminho, arquivo: File }] já com a pasta de cima. */
export async function daPastaSolta(arquivos, passo) {
  const cima = semPastaDeCima(arquivos.map((a) => a.caminho)), corta = cima ? cima.length + 1 : 0;
  const entradas = emOrdem(arquivos.map((a) => ({ caminho: a.caminho.slice(corta), tamanho: a.arquivo.size, abre: () => a.arquivo.text() })).filter((e) => e.caminho && interessa(e.caminho)));
  if (!entradas.length) throw new Recusa("vazio");
  if (entradas.length > MAX_ARQUIVOS) throw new Recusa("grande");
  return { nome: cima || "projeto", veioDoGit: false, total: entradas.length, ...(await junta(entradas, passo)) };
}

async function abreDeflate(bytes, max) {
  const leitor = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), partes = [];
  for (let n = 0; ;) {
    const { done, value } = await leitor.read();
    if (done) break;
    if ((n += value.length) > max) { await leitor.cancel(); throw new Recusa("grande"); } // o zip mentiu sobre o tamanho
    partes.push(value);
  }
  return new Blob(partes).text();
}

export async function doZip(arquivo, passo) {
  const v = new DataView(await arquivo.arrayBuffer()), bytes = new Uint8Array(v.buffer), nomeDe = new TextDecoder();
  // O índice do zip fica no fim, atrás de um comentário de até 64 KB.
  let fim = v.byteLength - 22;
  for (const limite = Math.max(0, fim - 65_535); fim >= limite && v.getUint32(fim, true) !== 0x06054b50; fim--);
  if (fim < 0 || v.byteLength < 22 || v.getUint32(fim, true) !== 0x06054b50) throw new Recusa("nao-e-zip");
  const quantos = v.getUint16(fim + 10, true), comentario = nomeDe.decode(bytes.subarray(fim + 22, fim + 22 + v.getUint16(fim + 20, true)));
  let p = v.getUint32(fim + 16, true);
  if (quantos > MAX_ARQUIVOS || quantos === 0xffff || p === 0xffffffff) throw new Recusa("grande");
  const lista = [];
  for (let i = 0; i < quantos; i++) {
    if (p + 46 > v.byteLength || v.getUint32(p, true) !== 0x02014b50) throw new Recusa("nao-e-zip");
    const n = v.getUint16(p + 28, true), extra = v.getUint16(p + 30, true), nota = v.getUint16(p + 32, true);
    const nome = nomeDe.decode(bytes.subarray(p + 46, p + 46 + n)).replaceAll("\\", "/");
    if (!nome.endsWith("/") && !nome.startsWith("/") && !nome.split("/").includes("..") && !nome.startsWith("__MACOSX/")) lista.push({ nome, senha: v.getUint16(p + 8, true) & 1, metodo: v.getUint16(p + 10, true), preso: v.getUint32(p + 20, true), tamanho: v.getUint32(p + 24, true), onde: v.getUint32(p + 42, true) });
    p += 46 + n + extra + nota;
  }
  if (lista.some((x) => x.senha)) throw new Recusa("senha");
  const cima = semPastaDeCima(lista.map((x) => x.nome)), corta = cima ? cima.length + 1 : 0;
  const entradas = emOrdem(lista.map((x) => ({
    caminho: x.nome.slice(corta), tamanho: x.tamanho,
    abre() {
      if (x.onde + 30 > v.byteLength || v.getUint32(x.onde, true) !== 0x04034b50) throw new Recusa("nao-e-zip");
      const ini = x.onde + 30 + v.getUint16(x.onde + 26, true) + v.getUint16(x.onde + 28, true), dado = bytes.subarray(ini, ini + x.preso);
      // O teto da soma usa o tamanho que o zip declara: abrir mais do que o declarado seria passar por fora dele.
      if (x.metodo === 0) { if (dado.length > x.tamanho) throw new Recusa("grande"); return nomeDe.decode(dado); }
      if (x.metodo !== 8) throw new Recusa("nao-e-zip");
      return abreDeflate(dado, Math.min(x.tamanho, teto(x.nome)));
    },
  })).filter((e) => e.caminho && interessa(e.caminho)));
  if (!entradas.length) throw new Recusa("vazio");
  // O zip que o GitHub gera leva o commit no comentário: ali tudo foi publicado. Zip feito à mão é só uma pasta.
  const veioDoGit = /^[0-9a-f]{40}$/.test(comentario);
  return { nome: (cima || arquivo.name?.replace(/\.zip$/i, "") || "projeto").replace(veioDoGit ? /-(?:main|master|[0-9a-f]{40})$/ : /$^/, ""), veioDoGit, total: entradas.length, ...(await junta(entradas, passo)) };
}

const MAX_LINK = 600, MAX_LINK_BYTES = 15_000_000;
/** Aceita o link do jeito que a pessoa copia: com ou sem https, com /tree/ramo, com .git, ou só dono/projeto. */
export function linkDoGitHub(s) {
  const m = /^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)?([\w-]{1,39})\/([\w.-]{1,100}?)(?:\.git)?(?:\/(?:tree|blob)\/([\w.-]{1,100}))?(?:[/?#].*)?$/i.exec(String(s).trim());
  return m && !/^\.+$/.test(m[2]) ? { dono: m[1], projeto: m[2], ramo: m[3] ?? "HEAD" } : null;
}
/** Num projeto grande não dá para ler tudo pelo link: o que decide vem antes. */
const ORDEM = [TRAVA, /(^|\/)(?:package|composer|manifest|vercel|firebase|tauri\.conf|database\.rules)\.json$|\.(?:rules|toml|gitignore|dockerignore)$|Dockerfile|compose[\w.-]*\.ya?ml$|^\.github\/workflows\/|(^|\/)(?:SKILL|CLAUDE|AGENTS?|GEMINI)\.md$|(^|\/)\.(?:cursorrules|windsurfrules|clinerules)$|(^|\/)\.(?:claude|cursor|vscode|windsurf|codex|gemini|agents)\//, /\.sql$|(^|\/)(?:api|server|functions|routes|actions|middleware|webhooks?|lib|supabase|skills)(?:\/|\.)/, /\.html?$|^readme\.md$|robots|sitemap|llms\.txt|priva|termo|terms|layout|footer/i, /\.(?:[mc]?[jt]sx?|vue|svelte|astro|py|php|rb|go|dart|java|kt|cs|swift)$/];
const vez = (f) => { if (!daPasta(f)) return ORDEM.length + 1; const i = ORDEM.findIndex((re) => re.test(f)); return i < 0 ? ORDEM.length : i; };

export async function doGitHub(link, passo, busca = fetch) {
  const r = linkDoGitHub(link);
  if (!r) throw new Recusa("link");
  let a;
  try { a = await busca(`https://api.github.com/repos/${r.dono}/${r.projeto}/git/trees/${encodeURIComponent(r.ramo)}?recursive=1`, { headers: { accept: "application/vnd.github+json" }, credentials: "omit", cache: "no-cache" }); } catch { throw new Recusa("rede"); }
  if (a.status === 404) throw new Recusa("privado");
  if (a.status === 409) throw new Recusa("vazio");
  if (a.status === 403 || a.status === 429) throw new Recusa("limite");
  if (!a.ok) throw new Recusa("rede");
  const { tree = [], truncated = false, sha } = await a.json();
  // Pelo nome do ramo, o GitHub entrega cópia guardada por 5 minutos: quem conserta e testa de novo via o defeito velho. Pela versão exata, não.
  const versao = /^[0-9a-f]{40}$/.test(sha) ? sha : r.ramo;
  const todos = tree.filter((x) => x.type === "blob" && x.mode !== "120000" && interessa(x.path)).map((x) => ({ caminho: x.path, tamanho: x.size ?? 0 }));
  if (!todos.length) throw new Recusa("vazio");
  const tamanhos = Object.fromEntries(todos.slice(0, MAX_ARQUIVOS).map((x) => [x.caminho, x.tamanho])), textos = {};
  let soma = 0;
  const quer = todos.filter((x) => le(x.caminho, x.tamanho) && x.tamanho).sort((x, y) => vez(x.caminho) - vez(y.caminho) || x.tamanho - y.tamanho), abre = [];
  for (const x of quer) { if (abre.length >= MAX_LINK) break; if (soma + x.tamanho > MAX_LINK_BYTES) continue; soma += x.tamanho; abre.push(x); }
  const fila = [...abre]; let n = 0, falhas = 0;
  await Promise.all(Array.from({ length: 10 }, async () => {
    for (let x; (x = fila.shift());) {
      try { const q = await busca(`https://raw.githubusercontent.com/${r.dono}/${r.projeto}/${encodeURIComponent(versao)}/${x.caminho.split("/").map(encodeURIComponent).join("/")}`, { credentials: "omit" }); if (q.ok) { textos[x.caminho] = await q.text(); delete tamanhos[x.caminho]; } else falhas++; } catch { falhas++; }
      if (++n % 10 === 0) passo?.(n, abre.length);
    }
  }));
  if (falhas > abre.length / 2) throw new Recusa("rede");
  return { nome: `${r.dono}/${r.projeto}`, veioDoGit: true, deFora: true, total: todos.length, faltou: quer.filter((x) => daPasta(x.caminho)).length - abre.filter((x) => daPasta(x.caminho)).length + falhas, cortado: truncated, textos, tamanhos };
}
