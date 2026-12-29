// O que chega de um estranho e o que sai junto sem querer: script de endereço tomado, pacote compactado, objeto pronto para rodar e o .env dentro da imagem Docker.
// Mesma lei de lib/acesso.mjs: só acusa o que está escrito no arquivo, e cada um tem o par certo em testes/estranho.test.mjs.
import { chamadas, foge, NO_SERVIDOR } from "./acesso.mjs";
import { DE_TESTE, semAula, semComentario, t } from "./base.mjs";
import { ignorados } from "./memoria.mjs";

const SRV = () => t("Servidor", "Server"), MAX = 2_000_000;

// ---- Script de um endereço que mudou de dono ----
/** Redes de entrega que passaram para um grupo punido pelos EUA em 2025 e trocaram o código que entregavam, mais os nomes novos dele. Fonte: rdi.berkeley.edu/blog/polyfill (junho de 2026). */
const TOMADOS = String.raw`polyfill\.(?:io|com)|bootcss\.com|bootcdn\.net|staticfile\.(?:org|net)|unionadjs\.com|cdn1\.ai|bolecnd\.com|yunray\.ai`;
/** Só o arquivo que a página carrega. Link para o site deles, lista de bloqueio e texto que cita o nome não carregam nada. */
const PUXA = new RegExp(String.raw`(?:https?:)?\/\/(?:[\w-]{1,60}\.){0,3}(?:${TOMADOS})\/[^\s"'\x60<>()]{0,300}?\.(?:m?js|css)\b`, "gi");
const DONO = /^(?:https?:)?\/\/([^/]+)/i;
/** `&lt;script src="..."` é um artigo mostrando o código, não a página carregando. No YAML do MkDocs e do Jekyll o endereço vem sem aspas. */
export function tomados(s, yaml = false) {
  const vale = (m) => (yaml ? /["'\s]/ : /["'`(=]/).test(s[m.index - 1] ?? "") && !/&lt;(?:script|link)\b[^<>\n]*$/i.test(s.slice(Math.max(0, m.index - 300), m.index));
  return [...new Set([...s.matchAll(PUXA)].slice(0, 50).filter(vale).map((m) => DONO.exec(m[0])[1].toLowerCase()))];
}
const YAML = /(^|\/)(?:mkdocs|_config)\.ya?ml$/, PAGINA = /\.(?:html?|[mc]?[jt]sx?|vue|svelte|astro|php|twig|ejs|erb|hbs|njk|liquid|jinja2?|pug|css)$/;
/** A pasta `docs/` vai ao ar no GitHub Pages: aqui, só teste fica de fora. */
const SO_TESTE = /(^|\/)(?:tests?|testes?|spec|e2e|__tests__|__mocks__|fixtures?|testdata)\/|\.(?:test|spec)\.\w+$/;

// ---- Pacote compactado que grava fora da pasta ----
/** O nome que vem dentro do pacote, por biblioteca. JSZip, yauzl, tar e node-stream-zip já recusam `../`: ficam de fora. */
const NOME_NO_ZIP = [[/["']adm-zip["']/, String.raw`\.entryName\b`], [/["'](?:unzipper|unzip-stream)["']/, String.raw`\b(?:entry|file|item|e|f)\.path\b`], [/["']tar-stream["']/, String.raw`\b(?:header|h)\.name\b`]];
const FFLATE = /\bfor\s*\(\s*(?:const|let)\s*\[\s*(\w{1,40})\s*,[^\]]{0,60}\]\s*of\s+Object\.entries\(/g;
const GRAVA_JS = /\b(?:createWriteStream|writeFile(?:Sync)?|outputFile(?:Sync)?|Bun\.write)\s*\(/g;
/** Perguntar se o caminho ficou dentro da pasta. `startsWith("__MACOSX")` compara com um texto e não pergunta isso. */
const DENTRO_JS = /\.startsWith\s*\(\s*(?!["'`])|\bpath\.relative\s*\(|\bbasename\s*\(|\bisAbsolute\s*\(|(?:includes|indexOf|split|startsWith)\s*\(\s*["'`]\.\.|\\\.\\\.|\.replace\s*\(\s*\/[^/\n]{0,30}\.\.|sanitiz|path-?inside|randomUUID|nanoid/i;
const RECEBE_JS = /\breq(?:uest)?\.(?:files?|body|formData|pipe|arrayBuffer)\b|\bformData\s*\(|["'](?:multer|busboy|formidable)["']/;
const RECEBE_PY = /\brequest\.(?:files|FILES|data|stream|body)\b|\bUploadFile\b|\bfile_uploader\s*\(/;
const DENTRO_PY = /is_relative_to|commonpath|commonprefix|realpath|abspath|\.resolve\s*\(|basename|secure_filename|["']\.\.|\.startswith\s*\(\s*(?!["'])|\bmembers\s*=|is_within|is_safe/;

function zipJs(s, f) {
  if (!RECEBE_JS.test(s) && !NO_SERVIDOR(s, f)) return false;
  const nomes = NOME_NO_ZIP.filter(([lib]) => lib.test(s)).map(([, n]) => n);
  if (/["']fflate["']/.test(s)) for (const [, n] of [...s.matchAll(FFLATE)].slice(0, 10)) nomes.push(`\\b${n}\\b`);
  if (!nomes.length || DENTRO_JS.test(s)) return false;
  const nome = new RegExp(nomes.join("|"));
  // `const destino = path.join(pasta, entry.path)` uma linha antes também conta.
  const levam = [...s.matchAll(/\b(?:const|let|var)\s+(\w{1,40})\s*(?::[^=\n]{1,40})?=\s*([^\n]{1,240})/g)].slice(0, 400).filter((m) => nome.test(m[2])).map((m) => m[1]).slice(0, 10);
  const leva = new RegExp([...nomes, ...levam.map((n) => `\\b${foge(n)}\\b`)].join("|"));
  return chamadas(s, GRAVA_JS).some((c) => leva.test(c.slice(c.indexOf("(") + 1).split(/,(?![^(]*\))/)[0]));
}
/** `zipfile.extractall` já limpa o caminho. O `tarfile` só passou a recusar sozinho no Python 3.14. */
function tarPy(s) {
  if (/\bextraction_filter\b/.test(s)) return false;
  const abertos = new Set([...s.matchAll(/\btarfile\.open\s*\([^\n]{0,200}?\)\s*as\s+(\w{1,40})\s*:|\b(\w{1,40})\s*=\s*tarfile\.open\s*\(/g)].slice(0, 20).map((m) => m[1] ?? m[2]));
  return [...abertos].some((n) => { const re = new RegExp(`\\b${n}\\.(?:extractall|extract)\\s*\\(`, "g"), c = chamadas(s, re); return [...s.matchAll(re)].slice(0, 50).some((m, i) => !/\bfilter\s*=/.test(c[i]) && !DENTRO_PY.test(s.slice(Math.max(0, m.index - 1200), m.index) + c[i])); });
}
function zipPy(s, novo) {
  if (!RECEBE_PY.test(s)) return false;
  if (!novo && tarPy(s)) return true;
  return !DENTRO_PY.test(s) && /\.(?:namelist|infolist|getnames|getmembers)\s*\(/.test(s)
    && /\bopen\s*\(\s*(?:os\.path\.join\s*\([^()\n]{1,120}?,\s*|[\w.]{1,40}\s*\/\s*)(?:name|nome|member|membro|n|(?:info|i|m|member|membro|entry|item|zi|zip_info)\.(?:filename|name))\s*\)?\s*,\s*["']wb/.test(s);
}
function zipPhp(s) {
  const m = /\$(\w{1,40})\s*=\s*(?:\$[\w>-]{1,60}->getNameIndex\s*\(|zip_entry_name\s*\()/.exec(s);
  return !!m && !/basename|realpath|pathinfo|["']\.\.|str_contains/.test(s) && chamadas(s, /(?<![\w>$:])(?:file_put_contents|fopen|copy)\s*\(/g).some((c) => new RegExp(`\\$${m[1]}\\b`).test(c));
}
const zipGo = (s) => /"archive\/(?:zip|tar)"/.test(s) && /\bhttp\.Request\b|\bFormFile\s*\(|\bgin\.Context\b|\becho\.Context\b|\bfiber\.Ctx\b/.test(s) && /\bfilepath\.Join\([^)\n]{1,120}\.Name\b/.test(s)
  && /\bos\.(?:OpenFile|Create|WriteFile)\s*\(/.test(s) && !/HasPrefix\s*\(|IsLocal\s*\(|SecureJoin|filepath\.(?:Rel|Base)\s*\(|"\.\."|\bos\.OpenRoot\b/.test(s);
/** O nome de cada arquivo do pacote é escolhido por quem mandou: `../../servidor.js` sai da pasta e troca o que encontrar. */
export const pacoteFora = (s, f, { py314 = false } = {}) => (/\.[mc]?[jt]sx?$/.test(f) ? zipJs(s, f) : f.endsWith(".py") ? zipPy(s, py314) : f.endsWith(".php") ? zipPhp(s) : f.endsWith(".go") ? zipGo(s) : false);

// ---- Objeto pronto que roda ao ser aberto ----
const ABRE = {
  py: [/\b(?:c?[pP]ickle|dill|cloudpickle|jsonpickle)\.(?:loads?|decode)\s*\(|\bjoblib\.load\s*\(|\byaml\.(?:load|load_all|unsafe_load)\s*\(/g, /\brequest\.(?:args|form|values|json|GET|POST|FILES|files|data|body|cookies|COOKIES|headers|stream|get_data|get_json|META)\b|\bawait\s+\w*(?:file|arquivo|upload)\w*\.read\s*\(/],
  php: [/(?<![\w>$:\\])unserialize\s*\(/g, /\$_(?:GET|POST|REQUEST|COOKIE|FILES)\b|php:\/\/input|\$request->(?:input|get|post|query|cookie|getContent)\b/],
  rb: [/\bMarshal\.(?:load|restore)\s*\(/g, /\b(?:params|cookies)\s*\[|\brequest\.(?:body|raw_post)\b/],
  js: [/\bunserialize\s*\(/g, /\breq(?:uest)?\.(?:body|query|params|cookies|headers|files?)\b|\bcookies\s*\(\s*\)|\bsearchParams\.get\s*\(/],
};
/** O carregador comum do PyYAML e o do pickle criam objeto e chamam função; os `Safe` só leem texto, e o `allowed_classes` do PHP escolhe o que entra. */
const seguro = (c, tipo) => (tipo === "py" ? /^yaml\.load/.test(c) && !/\bLoader\s*=\s*(?:yaml\.)?(?:Unsafe)?Loader\b/.test(c) : tipo === "php" && /allowed_classes/.test(c));
/** Conteúdo assinado ou cifrado por você: quem mandou não consegue trocar. */
const ASSINADO = /hmac|hash_equals|compare_digest|\bsigner\b|unsign\s*\(|verif(?:y|ier|ica)|decrypt|itsdangerous|fernet/i;
const PALAVRA = /^(?:base64|b64decode|urlsafe_b64decode|await|bytes|str|io|BytesIO|zlib|decompress|gzip|request|req|pickle|yaml|Loader|json|loads|get|read|Buffer|from|toString|base64_decode|urldecode|Base64|decode64|strict_decode64)$/;
/** Segue a variável para trás, no máximo três passos, sem sair da função. */
function veioDeFora(expr, antes, fora, passo = 0) {
  if (fora.test(expr)) return true;
  if (passo >= 3) return false;
  const nomes = expr.replace(/"[^"\n]*"|'[^'\n]*'/g, "").match(/\$?\b[A-Za-z_]\w{0,40}\b/g) ?? [];
  return [...new Set(nomes)].filter((n) => !PALAVRA.test(n)).slice(0, 6).some((n) => {
    const de = [...antes.matchAll(new RegExp(`(?:^|[;{\\n])[ \\t]*(?:(?:const|let|var)[ \\t]+)?${foge(n)}[ \\t]*(?::[^=\\n]{1,40})?=(?!=)[ \\t]*([^\\n]{1,300})`, "g"))].at(-1);
    return !!de && veioDeFora(de[1], antes.slice(0, de.index), fora, passo + 1);
  });
}
export function objetoDeFora(cru, f) {
  const tipo = f.endsWith(".py") ? "py" : f.endsWith(".php") ? "php" : f.endsWith(".rb") ? "rb" : /\.[mc]?[jt]sx?$/.test(f) ? "js" : "";
  if (!tipo || (tipo === "js" && !/["']node-serialize["']/.test(cru))) return [];
  const [abre, fora] = ABRE[tipo];
  if (!cru.match(abre) || !fora.test(cru)) return [];
  const s = semComentario(cru, f), r = [], lugares = [...s.matchAll(abre)].slice(0, 50), textos = chamadas(s, abre);
  for (let i = 0; i < lugares.length; i++) {
    const c = textos[i], em = lugares[i].index;
    if (!c || seguro(c, tipo)) continue;
    let antes = s.slice(Math.max(0, em - 3000), em);
    const comeca = [...antes.matchAll(/^[ \t]*(?:async\s+def|def|(?:(?:public|private|protected|static)\s+){0,3}function)\b/gm)].at(-1);
    if (comeca) antes = antes.slice(comeca.index);
    if (ASSINADO.test(antes) || ASSINADO.test(c) || !veioDeFora(c.slice(c.indexOf("(") + 1), antes, fora)) continue;
    r.push({ linha: s.slice(0, em).split("\n").length, certo: true });
  }
  return r;
}

// ---- O .env dentro da imagem Docker ----
const DOCKERFILE = /(^|\/)(?:[\w.-]+\.)?Dockerfile(?:\.(?!dockerignore)[\w-]+)?$/;
/** A imagem que sai é a última etapa, mais as que ela continua com `FROM etapa`. */
function ultimaEtapa(s) {
  const etapas = s.split(/^(?=[ \t]*FROM[ \t])/mi).filter((x) => /^[ \t]*FROM[ \t]/i.test(x)).slice(0, 40).map((x) => {
    const m = /^[ \t]*FROM[ \t]+(?:--\S+[ \t]+)*(\S+)(?:[ \t]+AS[ \t]+(\S+))?/i.exec(x);
    return { de: m?.[1]?.toLowerCase(), nome: m?.[2]?.toLowerCase(), x };
  });
  let i = etapas.length - 1, r = "";
  while (i >= 0) { r = etapas[i].x + r; const de = etapas[i].de; i = etapas.slice(0, i).findLastIndex((e) => e.nome && e.nome === de); }
  return r;
}
const COPIA_TUDO = /^[ \t]*(?:COPY|ADD)[ \t]+(?:--(?!from\b)[\w-]+(?:=\S+)?[ \t]+)*(?:\.\/?[ \t]+\S|\[[ \t]*"\.\/?"[ \t]*,)/mi;
export function dockerLevaEnv(proj) {
  const existe = (f) => proj.arquivos.includes(f) || proj.texto(f) != null;
  return proj.arquivos.filter((f) => DOCKERFILE.test(f) && !DE_TESTE.test(f) && !/(^|\/)\.devcontainer\//.test(f)).slice(0, 40).filter((f) => {
    const s = proj.le(f); if (!s || !COPIA_TUDO.test(ultimaEtapa(semComentario(s, f)))) return false;
    // De qual pasta a imagem é montada não está escrito aqui: pode ser a dela ou a raiz.
    const pasta = f.includes("/") ? f.slice(0, f.lastIndexOf("/") + 1) : "", raizes = [...new Set([pasta, ""])];
    // Só acusa quando há sinal de que a pasta tem mesmo um .env: ele está lá, ou o projeto manda copiar o exemplo.
    if (!raizes.some((p) => proj.tamanho(`${p}.env`) > 0 || proj.arquivos.some((x) => x.startsWith(p) && /^\.env\.(?:example|exemplo|sample|template|dist)$/.test(x.slice(p.length))))) return false;
    // Lista que existe e não deu para ler não prova nada.
    return ![`${f}.dockerignore`, ...raizes.map((p) => `${p}.dockerignore`)].some((d) => existe(d) && (proj.texto(d) == null || ignorados(proj.texto(d))(".env")));
  });
}

export function estranho(proj, cfg, rel) {
  const aceito = cfg.aceitos ?? {}, limpo = (f) => { const s = proj.le(f); return s && s.length <= MAX ? semComentario(semAula(s, f), f) : ""; };
  const nota = (grupo, id, nivel, maus, item, conserto) => {
    const l = maus.filter((x) => !aceito[`${id}:${x.onde}`]);
    if (l.length) rel.nota(grupo, id, t(...item), nivel, `${l.slice(0, 5).map((x) => x.texto ?? x.onde).join(", ")}${l.length > 5 ? "…" : ""}`, t(...conserto)).em(l);
  };
  const paginas = proj.arquivos.filter((f) => (PAGINA.test(f) || YAML.test(f)) && !SO_TESTE.test(f)).flatMap((f) => {
    const s = proj.le(f), y = YAML.test(f); if (!s || s.length > MAX || !tomados(s, y).length) return [];
    const d = tomados(semComentario(semComentario(semAula(s, f), "x.html"), f), y);
    return d.length ? [{ onde: f, texto: `${d.join(", ")} ${t("em", "in")} ${f}` }] : [];
  });
  nota(t("Código de fora", "Outside code"), "script-tomado", "trava", paginas, ["Nenhum script vem de endereço que foi tomado", "No script comes from a hijacked address"], CONSERTO_TOMADO);
  const vale = proj.arquivos.filter((f) => /\.(?:[mc]?[jt]sx?|py|php|go)$/.test(f) && !DE_TESTE.test(f) && !/\.min\.js$/.test(f));
  const py314 = [".python-version", "pyproject.toml", "runtime.txt"].some((f) => /(?:^|>=\s*|python-)3\.(?:1[4-9]|[2-9]\d)/m.test(proj.texto(f) ?? ""));
  nota(SRV(), "pacote-fora", "avisa", vale.filter((f) => pacoteFora(limpo(f), f, { py314 })).map((onde) => ({ onde })), ["O zip do visitante só grava dentro da pasta", "A visitor's zip only writes inside the folder"],
    ["Antes de gravar, monte o caminho com `path.resolve(pasta, nome)` e recuse o que não começar com `pasta + path.sep`. No Python: `tar.extractall(pasta, filter=\"data\")`.", "Before writing, build the path with `path.resolve(folder, name)` and refuse anything not starting with `folder + path.sep`. In Python: `tar.extractall(folder, filter=\"data\")`."]);
  nota(SRV(), "docker-env", "avisa", dockerLevaEnv(proj).map((onde) => ({ onde })), ["O arquivo de senhas fica fora da imagem Docker", "The secrets file stays out of the Docker image"],
    ["O `COPY . .` leva o `.env` junto. Crie um `.dockerignore` com `.env*`, `.git` e `node_modules`. Se a imagem já foi publicada, troque as chaves.", "`COPY . .` takes `.env` along. Create a `.dockerignore` with `.env*`, `.git` and `node_modules`. If the image is already published, rotate the keys."]);
}
const CONSERTO_TOMADO = ["Apague essa linha. O `polyfill` quase nenhum site precisa mais. Se for outra biblioteca, use a mesma versão do `cdn.jsdelivr.net`, com `integrity`, ou guarde o arquivo no seu site.", "Delete that line. Almost no site needs `polyfill` anymore. For another library, use the same version from `cdn.jsdelivr.net`, with `integrity`, or keep the file on your own site."];

// ---- No site no ar ----
/** Só afirma com duas respostas iguais: o DNS deste computador e um público. Quem bloqueia anúncio no DNS também responde "não existe". */
async function naoExiste(dom, dns, confirma) {
  try { await dns.resolveNs(dom); return false; } catch (e) { return e?.code === "ENOTFOUND" && confirma(dom); }
}
async function publico(dom) {
  try {
    const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(dom)}&type=NS`, { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(8000) });
    return r.ok && (await r.json()).Status === 3;
  } catch { return false; }
}
/** De que domínios a página puxa script e estilo, menos os do próprio dono: domínio → endereço. */
export function deOndePuxa(home, base, { dominioDe, mesmoDono }) {
  const r = new Map(), eu = new URL(base).hostname, s = semComentario(home, "x.html");
  for (const m of [...s.matchAll(/<(?:script\b[^<>]{0,600}?\ssrc|link\b(?=[^<>]{0,600}\bstylesheet\b)[^<>]{0,600}?\shref)\s*=\s*["']((?:https?:)?\/\/[^"'\s<>]{3,300})/gi)].slice(0, 200)) {
    let h; try { h = new URL(m[1].replace(/&amp;/g, "&"), base).hostname.toLowerCase(); } catch { continue; }
    if (h.includes(".") && !/^[\d.]+$|:/.test(h) && !mesmoDono(h, eu)) r.set(dominioDe(h), h);
  }
  return r;
}
export async function scriptsNoAr({ base, home, local, scripts, dns, confirma = publico, donos }, cfg, rel, g) {
  const aceito = cfg.aceitos ?? {}, achados = tomados([semComentario(home, "x.html"), ...scripts].join("\n")).filter((d) => !aceito[`script-tomado:${d}`]);
  if (achados.length) rel.nota(g, "script-tomado", t("Nenhum script vem de endereço que foi tomado", "No script comes from a hijacked address"), "trava", achados.join(", "), t(...CONSERTO_TOMADO)).em(achados);
  if (local) return;
  const puxa = [...deOndePuxa(home, base, donos)].slice(0, 15), respostas = await Promise.all(puxa.map(async ([dom, h]) => (await naoExiste(dom, dns, confirma) ? h : "")));
  const sumiram = respostas.filter((h) => h && !achados.includes(h) && !aceito[`script-sem-dono:${h}`]);
  if (sumiram.length) rel.nota(g, "script-sem-dono", t("Todo script vem de um endereço que existe", "Every script comes from an address that exists"), "trava", sumiram.join(", "), t("Apague essa linha da página, ou troque pelo endereço atual do serviço.", "Delete that line from the page, or switch to the service's current address.")).em(sumiram);
}
