import { DE_TESTE, t } from "./base.mjs";

const junta = (l) => [...new Map(l.map((x) => [`${x.n}@${x.v}`, x])).values()];
/** TOML e afins: um bloco por pacote. */
const blocos = (s, ab) => s.split(ab).slice(1);
const campo = (b, c) => new RegExp(`^${c}\\s*=\\s*"([^"]+)"`, "m").exec(b)?.[1];

/** O YAML do pnpm é regular: chave, dois pontos, recuo. Isso basta para ler sem biblioteca. */
function yamlSimples(s) {
  const raiz = {}, pilha = [[-1, raiz]];
  for (const l of s.split("\n")) {
    const m = /^(\s*)(?:'([^']+)'|"([^"]+)"|([^\s'"#-][^:]*(?::(?!\s|$)[^:]*)*)):(?:\s+(.*))?$/.exec(l.replace(/\r$/, ""));
    if (!m) continue;
    const recuo = m[1].length, chave = m[2] ?? m[3] ?? m[4];
    while (pilha.at(-1)[0] >= recuo) pilha.pop();
    const pai = pilha.at(-1)[1];
    if (m[5]) pai[chave] = m[5].replace(/^['"]|['"]$/g, "");
    else pilha.push([recuo, (pai[chave] = {})]);
  }
  return raiz;
}
/** Só o que vai ao ar: parte das dependências de produção e segue o que cada uma puxa. */
function pnpm(s) {
  const y = yamlSimples(s), fotos = y.snapshots ?? y.packages ?? {}, vistos = new Set(), fila = [];
  const chave = (n, v) => (/^@?[^@(]+@/.test(v) && !v.startsWith("link:") ? v : `${n}@${v}`);
  const entra = (deps) => { for (const [n, d] of Object.entries(deps ?? {})) { const v = typeof d === "string" ? d : d.version; if (v && !/^(link|file|workspace):/.test(v)) fila.push(chave(n, v)); } };
  for (const i of Object.values(y.importers ?? { ".": y })) { entra(i.dependencies); entra(i.optionalDependencies); }
  for (let k; (k = fila.pop());) {
    const real = fotos[k] ? k : fotos[`/${k}`] ? `/${k}` : null;
    if (vistos.has(k)) continue;
    vistos.add(k);
    if (real && typeof fotos[real] === "object") { entra(fotos[real].dependencies); entra(fotos[real].optionalDependencies); }
  }
  return [...vistos].map((k) => /^\/?(@?[^@]+)@([^(]+)/.exec(k)).filter(Boolean).map((m) => ({ n: m[1], v: m[2] }));
}
function npm(s) {
  const j = JSON.parse(s), saida = [];
  if (j.packages) { for (const [p, d] of Object.entries(j.packages)) if (p.includes("node_modules/") && d.version && !d.dev && !d.devOptional && !d.link) saida.push({ n: d.name ?? p.slice(p.lastIndexOf("node_modules/") + 13), v: d.version }); }
  else (function anda(o) { for (const [n, d] of Object.entries(o ?? {})) if (!d.dev) { saida.push({ n, v: d.version }); anda(d.dependencies); } })(j.dependencies);
  return saida;
}
const yarn = (s) => [...s.matchAll(/^"?(@?[^@\s"]+)@[^\n]*:\n\s+version:?\s+"?([^"\s]+)"?/gm)].map((m) => ({ n: m[1], v: m[2] })).filter((x) => !/^0\.0\.0-use/.test(x.v));

/** O do Bun é um JSON com vírgula sobrando: uma linha por pacote basta. */
const bun = (s) => [...s.matchAll(/^\s+"[^"\n]+":\s*\["((?:@[^/"\n]+\/)?[^@"\n]+)@(\d[^"\n]*)"/gm)].map((m) => ({ n: m[1], v: m[2] }));
const deno = (s) => Object.keys(JSON.parse(s).npm ?? {}).map((k) => /^(@?[^@]+)@([^_]+)/.exec(k)).filter(Boolean).map((m) => ({ n: m[1], v: m[2] }));

/** arquivo → [ecossistema na OSV, leitor, sabe separar o que é só de desenvolvimento?] */
export const LEITORES = [
  [/(^|\/)package-lock\.json$|(^|\/)npm-shrinkwrap\.json$/, "npm", npm, true],
  [/(^|\/)pnpm-lock\.yaml$/, "npm", pnpm, true],
  [/(^|\/)yarn\.lock$/, "npm", yarn, false],
  [/(^|\/)bun\.lock$/, "npm", bun, false],
  [/(^|\/)deno\.lock$/, "npm", deno, false],
  [/(^|\/)composer\.lock$/, "Packagist", (s) => (JSON.parse(s).packages ?? []).map((p) => ({ n: p.name, v: String(p.version).replace(/^v/, "") })), true],
  [/(^|\/)requirements(-prod|\.prod)?\.txt$/, "PyPI", (s) => [...s.matchAll(/^([A-Za-z0-9][\w.-]*)(?:\[[^\]]*\])?\s*==\s*([\w.!+-]+)/gm)].map((m) => ({ n: m[1], v: m[2] })), true],
  [/(^|\/)(poetry|uv|pdm)\.lock$/, "PyPI", (s) => blocos(s, "[[package]]").filter((b) => !/^(?:category = "dev"|groups = \[(?![^\]]*"(?:main|default)")[^\]]*\]|source = \{ (?:virtual|editable))/m.test(b)).map((b) => ({ n: campo(b, "name"), v: campo(b, "version") })), false],
  [/(^|\/)Pipfile\.lock$/, "PyPI", (s) => Object.entries(JSON.parse(s).default ?? {}).filter(([, d]) => d.version).map(([n, d]) => ({ n, v: d.version.replace(/^==/, "") })), true],
  [/(^|\/)go\.mod$/, "Go", (s) => [...s.matchAll(/^[ \t]*(?:require\s+)?([\w.-]+\.[a-z]+\/[^\s]+)\s+v(\d[^\s]*)/gm)].map((m) => ({ n: m[1], v: m[2].replace("+incompatible", "") })), true],
  [/(^|\/)Gemfile\.lock$/, "RubyGems", (s) => [...s.matchAll(/^ {4}([\w.-]+) \(([\d][\w.]*)\)/gm)].map((m) => ({ n: m[1], v: m[2] })), false],
  [/(^|\/)Cargo\.lock$/, "crates.io", (s) => blocos(s, "[[package]]").filter((b) => /source = "registry/.test(b)).map((b) => ({ n: campo(b, "name"), v: campo(b, "version") })), false],
  [/(^|\/)pubspec\.lock$/, "Pub", (s) => [...s.matchAll(/^ {2}([\w]+):\r?\n(?: {4,}[^\n]*\n)*? {4}source: hosted\r?\n {4}version: "([^"]+)"/gm)].map((m) => ({ n: m[1], v: m[2] })), false],
  [/(^|\/)packages\.lock\.json$/, "NuGet", (s) => Object.values(JSON.parse(s).dependencies ?? {}).flatMap((f) => Object.entries(f).filter(([, d]) => d.resolved).map(([n, d]) => ({ n, v: d.resolved }))), true],
  [/(^|\/)gradle\.lockfile$/, "Maven", (s) => [...s.matchAll(/^([\w.-]+:[\w.-]+):([^=\s]+)=(?!test)/gm)].map((m) => ({ n: m[1], v: m[2] })), true],
];
/** Lista de pacotes sem o arquivo que fixa as versões: cada instalação pode trazer outra coisa. */
const SEM_TRAVA = [["package.json", /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|deno\.lock)$/], ["composer.json", /composer\.lock$/], ["Gemfile", /Gemfile\.lock$/], ["Cargo.toml", /Cargo\.lock$/], ["pubspec.yaml", /pubspec\.lock$/]];

/** Biblioteca publicada não grava trava: quem decide as versões é quem instala. O que só biblioteca tem: files, exports, tipos (não o "main", que o npm init põe em tudo). */
const eBiblioteca = (mapa, f, proj) => {
  if (mapa === "Gemfile") return proj.arquivos.some((x) => x.endsWith(".gemspec") && x.slice(0, x.lastIndexOf("/") + 1) === f.slice(0, f.lastIndexOf("/") + 1));
  const j = mapa.endsWith(".json") ? proj.json(f) : null;
  return mapa === "composer.json" ? j?.type === "library" : !!j && !j.private && !!j.version && !!(j.files || j.exports || j.types || j.typings || j.publishConfig);
};
const EXATA = /^=?v?\d+\.\d+\.\d+(?:-[\w.]+)?$/;
const partes = (v) => v.split(/[.+-]/).map((x) => (/^\d+$/.test(x) ? Number(x) : -1));
export const maior = (a, b) => { const x = partes(a), y = partes(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d > 0; } return false; };
/** A menor versão que corrige, de preferência sem trocar de versão principal. */
export function corrigida(vulns, n, v) {
  const alvos = vulns.map((d) => {
    const f = (d.affected ?? []).filter((a) => a.package?.name?.toLowerCase() === n.toLowerCase()).flatMap((a) => a.ranges ?? []).flatMap((r) => r.events ?? []).map((e) => e.fixed).filter((x) => x && /^\d/.test(x) && maior(x, v)).sort((a, b) => (maior(a, b) ? 1 : -1));
    return f[0] ?? null;
  });
  return alvos.includes(null) ? null : alvos.reduce((a, b) => (maior(a, b) ? a : b));
}

async function osv(rota, corpo, busca) {
  const r = await busca(`https://api.osv.dev/v1/${rota}`, { ...(corpo ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) } : {}), signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`osv ${r.status}`);
  return r.json();
}
/** Falhas de cada pacote. Devolve [{ n, v, eco, vulns: [detalhe] }]. */
export async function consulta(pacotes, busca = fetch) {
  const lotes = Array.from({ length: Math.ceil(pacotes.length / 900) }, (_, i) => pacotes.slice(i * 900, (i + 1) * 900));
  const achados = (await Promise.all(lotes.map(async (parte) => {
    const { results } = await osv("querybatch", { queries: parte.map((p) => ({ package: { name: p.n, ecosystem: p.eco }, version: p.v })) }, busca);
    return results.flatMap((r, k) => (r.vulns?.length ? [{ ...parte[k], ids: r.vulns.map((x) => x.id) }] : []));
  }))).flat();
  const ids = [...new Set(achados.flatMap((a) => a.ids))], detalhe = new Map();
  await Promise.all(Array.from({ length: 30 }, async () => { for (let id; (id = ids.pop());) try { detalhe.set(id, await osv(`vulns/${encodeURIComponent(id)}`, null, busca)); } catch { detalhe.set(id, { id, falhou: true }); } }));
  return achados.map((a) => ({ ...a, vulns: a.ids.map((id) => detalhe.get(id)).filter((d) => d && !d.withdrawn) })).filter((a) => a.vulns.length);
}
/** As ações do GitHub: a base não compara `v4` com `4.1.0`, então vem tudo e quem compara é a automacao.mjs. */
export async function consultaAcoes(nomes, busca = fetch) {
  const saida = new Map(), fila = [...nomes];
  await Promise.all(Array.from({ length: Math.min(8, fila.length) }, async () => { for (let n; (n = fila.pop());) saida.set(n, ((await osv("query", { package: { name: n, ecosystem: "GitHub Actions" } }, busca)).vulns ?? []).filter((d) => !d.withdrawn)); }));
  return saida;
}
/** 3 crítica ou pacote malicioso, 2 alta, 1 o resto. */
export const peso = (d) => (d.id?.startsWith("MAL-") ? 3 : { CRITICAL: 3, HIGH: 2 }[String(d.database_specific?.severity).toUpperCase()] ?? 1);

export async function dependencias(proj, cfg, rel, { semRede = false, busca = fetch } = {}) {
  const g = t("Dependências", "Dependencies"), aceitas = cfg.dependenciasAceitas ?? {}, aceito = cfg.aceitos ?? {};
  const travas = proj.arquivos.filter((f) => !DE_TESTE.test(f)).flatMap((f) => { const l = LEITORES.find(([re]) => re.test(f)); return l ? [[f, l]] : []; });
  const soltas = [];
  for (const [mapa, trava] of SEM_TRAVA) for (const f of proj.arquivos.filter((x) => (x === mapa || x.endsWith(`/${mapa}`)) && !DE_TESTE.test(x))) {
    const txt = proj.le(f), usa = mapa === "package.json" ? Object.keys(proj.json(f)?.dependencies ?? {}).length : mapa === "composer.json" ? Object.keys(proj.json(f)?.require ?? {}).some((x) => x.includes("/")) : txt.length > 0;
    const cobre = proj.arquivos.some((x) => trava.test(x) && f.startsWith(x.slice(0, x.lastIndexOf("/") + 1)));
    if (usa && !cobre && !aceito[`sem-trava:${f}`] && !eBiblioteca(mapa, f, proj) && !(mapa === "Cargo.toml" && !/\[\[?bin|src\/main/.test(txt) && !proj.tem(/(^|\/)src\/main\.rs$/))) soltas.push(f);
  }
  if (soltas.length) rel.nota(g, soltas.length > 1 ? "sem-trava" : `sem-trava:${soltas[0]}`, t("Versões fixas", "Pinned versions"), "avisa", `${soltas.length > 1 ? `${soltas.slice(0, 5).join(", ")}${soltas.length > 5 ? ` +${soltas.length - 5}` : ""}: ` : ""}${t("sem arquivo de trava, cada instalação pode baixar outra versão", "without a lockfile every install may fetch something else")}`, t("Grave no git o arquivo de trava que o seu gerenciador cria.", "Commit the lockfile your package manager creates.")).em(soltas);
  /** Sem trava, a versão escrita exata ("15.2.2", sem ^ nem ~) é a que instala: dá para conferir. */
  for (const f of proj.arquivos.filter((x) => /(^|\/)package\.json$/.test(x) && soltas.includes(x))) if (Object.values(proj.json(f)?.dependencies ?? {}).some((v) => EXATA.test(v))) travas.push([f, [null, "npm", (s) => Object.entries(JSON.parse(s).dependencies ?? {}).filter(([, v]) => EXATA.test(v)).map(([n, v]) => ({ n, v: v.replace(/^=?v?/, "") })), true]]);
  if (!travas.length) return;
  if (semRede) return rel.nota(g, "dependencias", t("Pacotes ainda não conferidos", "Packages not checked yet"), "avisa", t("rodando sem rede", "running offline"), t("Rode de novo com internet.", "Run again online."), true);
  for (const [f, [, eco, le, separa]] of travas) {
    const item = t(`Nenhum pacote com falha grave (${f})`, `No package with a serious hole (${f})`);
    let lista;
    try { lista = junta(le(proj.le(f))).filter((x) => x.n && x.v).map((x) => ({ ...x, eco })); } catch { lista = null; }
    if (!lista) { rel.nota(g, `dep:${f}`, item, "avisa", t("não consegui ler este arquivo", "could not read this file"), "", true); continue; }
    if (!lista.length) continue;
    try {
      const todos = await consulta(lista, busca), deixados = [...new Set(todos.filter((a) => aceitas[a.n]).map((a) => a.n))];
      const maus = todos.filter((a) => !aceitas[a.n]).map((a) => ({ ...a, p: Math.max(...a.vulns.map(peso)), para: corrigida(a.vulns, a.n, a.v) })).sort((a, b) => b.p - a.p);
      const graves = maus.filter((a) => a.p >= 2);
      const mostra = (graves.length ? graves : maus).slice(0, 6).map((a) => `${a.n} ${a.v}${a.para ? ` → ${a.para}` : ` (${t("sem correção", "no fix yet")})`}`).join(", ");
      rel.nota(g, `dep:${f}`, deixados.length ? t(`Nenhum pacote com falha grave, fora o que você aceitou: ${deixados.slice(0, 6).join(", ")}${deixados.length > 6 ? "…" : ""} (${f})`, `No package with a serious hole, apart from what you accepted: ${deixados.slice(0, 6).join(", ")}${deixados.length > 6 ? "…" : ""} (${f})`) : item, graves.length ? (separa ? "trava" : "avisa") : maus.length ? "avisa" : "ok",
        maus.length ? `${mostra}${maus.length > 6 ? "…" : ""} · ${t(`graves: ${graves.length}, menores: ${maus.length - graves.length}, pacotes vistos: ${lista.length}`, `serious: ${graves.length}, minor: ${maus.length - graves.length}, packages checked: ${lista.length}`)}${separa ? "" : t(" (inclui os de desenvolvimento)", " (dev packages included)")}` : "",
        t("Atualize para a versão depois da seta e rode os testes.", "Upgrade to the version after the arrow and run your tests."))
        .em((graves.length ? graves : maus).flatMap((a) => a.vulns.filter((d) => !graves.length || peso(d) >= 2).map((d) => ({ onde: f, chave: `${a.n} ${d.id}`, texto: `${a.n} ${a.v}${a.para ? ` → ${a.para}` : ""}` }))));
      if (maus.some((a) => a.vulns.some((d) => d.falhou))) rel.itens.at(-1).incompleto = true;
    } catch { rel.nota(g, `dep:${f}`, item, "avisa", t("a base osv.dev não respondeu", "osv.dev did not answer"), t("Rode de novo daqui a pouco.", "Try again in a moment."), true); }
  }
}
