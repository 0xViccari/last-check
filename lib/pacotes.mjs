// Pacote que a IA inventou: está na lista do projeto e não existe na loja. A instalação quebra, e quem registrar o nome primeiro
// roda o que quiser no computador de quem instalar. Vai para a loja só o nome, e só do que ainda não está no arquivo de trava.
import { DE_TESTE, t } from "./base.mjs";

const TETO = 150;
const LOJA_NPM = "https://registry.npmjs.org", LOJA_PY = "https://pypi.org";
const TRAVA_NPM = /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|deno\.lock)$/;
/** Molde de gerador: o nome só fica pronto depois de preenchido. */
const MOLDE = /(^|\/)(templates?|cookiecutter|boilerplates?)\/|\{\{/i;
const pasta = (f) => f.slice(0, f.lastIndexOf("/") + 1);
/** Só o que a loja pública responde por versão. `file:`, `workspace:`, `github:`, endereço, apelido e catálogo ficam de fora. */
const DA_LOJA = /^(?:[\^~<>=v\s]*\d[\w.*+\s<>=|^~-]*|\*|x|latest|next)?$/i;

/** Quem usa loja própria tem pacote que a pública não conhece: não dá para afirmar nada. */
function lojaPropria(proj, amb) {
  const diz = (f, re) => [proj.texto(f), ...proj.arquivos.filter((x) => x.endsWith(`/${f}`)).map((x) => proj.le(x))].some((s) => s && re.test(s));
  const outra = (x) => !!x && !/^https?:\/\/registry\.(?:npmjs\.org|yarnpkg\.com)\/?$/.test(x);
  return {
    npm: outra(amb.npm_config_registry) || outra(amb.NPM_CONFIG_REGISTRY) || diz(".npmrc", /^\s*registry\s*=\s*(?!["']?https?:\/\/registry\.npmjs\.org)/m) || diz(".yarnrc.yml", /^\s*npmRegistryServer\s*:/m) || diz(".yarnrc", /^\s*registry\s/m) || diz("bunfig.toml", /^\s*registry\s*=/m),
    py: !!(amb.PIP_INDEX_URL || amb.PIP_EXTRA_INDEX_URL || amb.UV_INDEX_URL || amb.UV_DEFAULT_INDEX) || diz("pip.conf", /index-url/),
  };
}

/** [{ loja, n, f }]: nomes que ninguém instalou ainda neste projeto, até onde os arquivos mostram. */
export function semTrava(proj, amb = {}) {
  const saida = new Map(), propria = lojaPropria(proj, amb), vale = proj.arquivos.filter((f) => !DE_TESTE.test(f) && !MOLDE.test(f));
  const poe = (loja, n, f) => saida.has(`${loja} ${n}`) || saida.set(`${loja} ${n}`, { loja, n, f });
  if (!propria.npm) {
    const mapas = vale.filter((f) => /(^|\/)package\.json$/.test(f)), daqui = new Set(proj.arquivos.filter((f) => /(^|\/)package\.json$/.test(f)).map((f) => proj.json(f)?.name).filter(Boolean)), travas = proj.arquivos.filter((f) => TRAVA_NPM.test(f));
    for (const f of mapas) {
      const j = proj.json(f), cobre = travas.filter((x) => f.startsWith(pasta(x)));
      if (!j || cobre.some((x) => x.endsWith(".lockb"))) continue; // o do Bun antigo não é texto: não dá para saber o que tem dentro
      const texto = cobre.map((x) => proj.le(x));
      if (cobre.length && !texto.some(Boolean)) continue; // a trava existe e não foi lida
      for (const [n, v] of Object.entries({ ...j.dependencies, ...j.devDependencies, ...j.optionalDependencies }).slice(0, 2000)) {
        // Nome com @dono pode ser particular, e a loja responde "não existe" para quem é de fora.
        if (typeof v !== "string" || !/^[a-z0-9][\w.-]{0,200}$/i.test(n) || daqui.has(n) || !DA_LOJA.test(v.trim())) continue;
        if (texto.some((s) => s.includes(`"${n}"`) || s.includes(`${n}@`) || s.includes(`/${n}"`) || s.includes(`${n}:`))) continue;
        poe("npm", n, f);
      }
    }
  }
  if (!propria.py) for (const f of vale.filter((x) => /(^|\/)requirements[\w.-]*\.txt$/.test(x))) {
    const s = proj.le(f);
    if (/^\s*(?:--(?:index-url|extra-index-url|find-links)|-[if]\s)/m.test(s)) continue;
    for (const l of s.split(/\r?\n/)) {
      const m = l.length < 500 && /^\s*([A-Za-z0-9][\w.-]{0,200}?)\s*(?:\[[^\]]*\])?\s*(?:[=<>!~]=?[^@]*|;.*|#.*)?$/.exec(l);
      // `pkg-resources==0.0.0` é um defeito antigo do pip do Ubuntu, não invenção.
      if (m && !/:\/\/|^\s*[-.]/.test(l) && !/^pkg[-_]resources$/i.test(m[1])) poe("PyPI", m[1].toLowerCase().replace(/[-_.]+/g, "-"), f);
    }
  }
  return [...saida.values()];
}

/** true existe, false não existe (duas respostas diferentes dizem 404), null não deu para saber. */
async function existe({ loja, n }, busca) {
  const olha = async (u, method) => { const r = await busca(u, { method, redirect: "follow", signal: AbortSignal.timeout(15_000) }); await r.body?.cancel?.(); return r.status; };
  const x = encodeURIComponent(n), portas = loja === "npm" ? [`${LOJA_NPM}/${x}`, `${LOJA_NPM}/-/package/${x}/dist-tags`] : [`${LOJA_PY}/pypi/${x}/json`, `${LOJA_PY}/simple/${x}/`];
  try {
    const a = await olha(portas[0], "HEAD");
    if (a === 200) return true;
    return a === 404 && (await olha(portas[1], "GET")) === 404 ? false : null;
  } catch { return null; }
}

export async function pacotes(proj, cfg, rel, { semRede = false, busca = fetch, ambiente = globalThis.process?.env ?? {} } = {}) {
  const aceito = cfg.aceitos ?? {}, todos = semTrava(proj, ambiente).filter((x) => !aceito[`pacote:${x.n}`]);
  if (!todos.length) return;
  const diz = (nivel, detalhe, conserto, duvida, item = t("Todo pacote da lista existe", "Every package on the list exists")) => rel.nota(t("Dependências", "Dependencies"), "pacote-inventado", item, nivel, detalhe, conserto, duvida);
  if (semRede) return diz("avisa", t("rodando sem rede", "running offline"), t("Rode de novo com internet.", "Run again online."), true, t("Ainda não conferi se todo pacote existe", "Not checked yet: whether every package exists"));
  const lista = todos.slice(0, TETO), fila = [...lista], falta = []; let mudos = 0, vivos = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { for (let p; (p = fila.shift());) {
    const e = mudos >= 8 && !vivos ? null : await existe(p, busca); // oito sem resposta e nenhuma com: a loja está fora, não insiste
    if (e === null) mudos++; else { vivos++; if (!e) falta.push(p); }
  } }));
  falta.sort((a, b) => (a.n < b.n ? -1 : 1));
  if (falta.length) return diz("trava", `${falta.slice(0, 8).map((p) => `${p.n} (${p.loja}, ${p.f})`).join(", ")}${falta.length > 8 ? "…" : ""}`, t("A IA às vezes inventa nome de pacote. Ache o certo na loja (npmjs.com ou pypi.org) ou tire da lista. Se é um pacote da sua empresa, anote em `aceitos`.", "AI sometimes invents package names. Find the right one in the registry (npmjs.com or pypi.org) or drop it. If it is your company's own package, record it in `aceitos`.")).em(falta.map((p) => ({ onde: p.f, chave: p.n, texto: `${p.n} (${p.loja})` })));
  if (mudos || todos.length > TETO) return diz("avisa", mudos ? t(`não conferi ${mudos} de ${todos.length}: a loja de pacotes não respondeu`, `${mudos} of ${todos.length} not checked: the registry did not answer`) : t(`conferi ${TETO} de ${todos.length}`, `checked ${TETO} of ${todos.length}`), t("Rode de novo daqui a pouco, ou grave o arquivo de trava no git: o que está nele já foi instalado.", "Run again in a moment, or commit the lockfile: whatever is in it has been installed already."), true);
  diz("ok");
}
