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
/** `&lt;script src="..."` é um artigo mostrando o código, não a página carregando; `{ "https://velho": "https://novo" }` é a troca já feita. No YAML do MkDocs e do Jekyll o endereço vem sem aspas. */
export function tomados(s, yaml = false) {
  const vale = (m) => {
    const antes = s.slice(Math.max(0, m.index - 300), m.index), fim = m.index + m[0].length;
    return (yaml ? /["'\s]$/ : /["'`(=]$/).test(antes) && !/(?:&lt;|\\u003c)(?:script|link)\b[^<>\n]*$/i.test(antes) && !(/[{,\n]\s*["'`]$/.test(antes) && /^[^"'`\n]{0,200}["'`]\s*:/.test(s.slice(fim, fim + 220)));
  };
  return [...new Set([...s.matchAll(PUXA)].slice(0, 50).filter(vale).map((m) => DONO.exec(m[0])[1].toLowerCase()))];
}
const YAML = /(^|\/)(?:mkdocs|_config)\.ya?ml$/, PAGINA = /\.(?:html?|[mc]?[jt]sx?|vue|svelte|astro|php|twig|ejs|erb|hbs|njk|liquid|jinja2?|pug|s?css|sass|less)$/;
/** A pasta `docs/` vai ao ar no GitHub Pages: aqui, só teste fica de fora. */
const SO_TESTE = /(^|\/)(?:tests?|testes?|spec|e2e|__tests__|__mocks__|fixtures?|testdata)\/|\.(?:test|spec)\.\w+$/;

// ---- Pacote compactado que grava fora da pasta ----
/** O nome que vem dentro do pacote, por biblioteca. JSZip, yauzl, tar e node-stream-zip já recusam `../`: ficam de fora. */
const NOME_NO_ZIP = [[/["']adm-zip["']/, String.raw`\.entryName\b`], [/["'](?:unzipper|unzip-stream)["']/, String.raw`\b(?:entry|file|item|e|f)\.path\b`], [/["']tar-stream["']/, String.raw`\b(?:header|h)\.name\b`]];
const FFLATE = /\bfor\s*\(\s*(?:const|let)\s*\[\s*(\w{1,40})\s*,[^\]]{0,60}\]\s*of\s+Object\.entries\(/g;
const GRAVA_JS = /\b(?:createWriteStream|writeFile(?:Sync)?|outputFile(?:Sync)?|Bun\.write)\s*\(/g;
/** Perguntar se o caminho ficou dentro da pasta. `startsWith("__MACOSX")` compara com um texto e não pergunta isso. */
const DENTRO_JS = /\.startsWith\s*\(\s*(?!["'`])|\bpath\.relative\s*\(|\bbasename\s*\(|\bisAbsolute\s*\(|(?:includes|indexOf|split|startsWith)\s*\(\s*["'`]\.\.|\\\.\\\.|\.replace\s*\(\s*\/[^/\n]{0,30}\.\.|sanitiz|path-?inside|randomUUID|nanoid|split\s*\(\s*(?:["'`]\/["'`]|\/[^)\n]{1,12})\s*\)\s*\.(?:pop|at)\b|\.(?:has|includes)\s*\(\s*\w+\.(?:entryName|path|name)\s*\)/i;
/** Uma função com nome de quem confere: `safeJoin(`, `cleanPath(`, `isPathInside(`, `validateEntryName(`. O que ela faz por dentro está em outro arquivo, então a regra cala. */
const CONFERE = /(?:safe_?(?:join|path|name|file|member|extract|entry|unzip|dest)|secure_?(?:join|path|name)|clean_?(?:path|name|file|entry)|sanit(?!\w{0,20}(?:html|sql|input|text|xss))|within|inside|valid\w{0,20}(?:path|name|entry|member|nome|caminho))\w{0,30}\s*\(/i;
const RECEBE_JS = /\breq(?:uest)?\.(?:files?|body|formData|pipe|arrayBuffer)\b|\bformData\s*\(|["'](?:multer|busboy|formidable)["']/;
const RECEBE_PY = /\brequest\.(?:files|FILES|data|stream|body)\b|\bUploadFile\b|\bfile_uploader\s*\(/;
/** `Path("up").resolve()` só arruma a pasta, e `secure_filename(file.filename)` só limpa o nome do pacote: nenhum dos dois olha o nome que vem dentro. */
const DENTRO_PY = /\brelative_to\s*\(|is_relative_to|commonpath|commonprefix|["']\.\.|\.startswith\s*\(\s*(?!["'])|\bmembers\s*=(?!\s*\[)|is_within|is_safe|\.name\s*=(?!=)/;
const LIMPA_PY = /\bbasename\s*\(|\bsecure_filename\s*\(|\)\.name\b/, NOME_DO_PACOTE = /\b(?:secure_filename|(?:os\.path\.)?basename|Path)\s*\(\s*(?!\w*info)(\w*(?:file|upload|arquivo)\w*)\.filename\b[^()\n]{0,40}\)(?:\.name\b)?/g;

/** Os argumentos de uma chamada. Vírgula dentro de parênteses ou de texto não separa. */
function partes(c) {
  const r = [""]; let fundo = 0, aspa = "";
  for (let i = c.indexOf("(") + 1; i < Math.min(c.length, 4000); i++) {
    const x = c[i];
    if (aspa) { if (x === "\\") { r[r.length - 1] += x + (c[++i] ?? ""); continue; } if (x === aspa) aspa = ""; }
    else if (x === '"' || x === "'" || x === "`") aspa = x;
    else if ("([{".includes(x)) fundo++;
    else if (")]}".includes(x)) { if (!fundo--) break; }
    else if (x === "," && !fundo) { r.push(""); continue; }
    r[r.length - 1] += x;
  }
  return r;
}
/** O nome chega inteiro até aqui? `path.join(pasta, nome)` repassa; `md5(nome)` devolve outra coisa. */
function repassa(x, nome, deixa) {
  let e = x.slice(0, 600);
  for (let i = 0; i < 20; i++) {
    const era = e;
    e = e.replace(/(?<![\w$])([$\w.>:-]{0,80})\s*\(([^()]*)(?:\)|$)/, (m, f, args) => (!f || deixa.test(f) ? ` ${args} ` : nome.test(f) ? ` ${f} ` : " "));
    if (e === era) break;
  }
  return nome.test(e);
}
const JUNTA_JS = /(?:^|\.)(?:join|resolve|normalize|decodeURI(?:Component)?|String)$/, JUNTA_PHP = /^(?:str_replace|[lr]?trim|sprintf|(?:raw)?urldecode|utf8_(?:en|de)code|mb_convert_encoding|iconv|strto(?:lower|upper))$/;
function zipJs(s, f) {
  if (!RECEBE_JS.test(s) && !NO_SERVIDOR(s, f)) return false;
  const nomes = NOME_NO_ZIP.filter(([lib]) => lib.test(s)).map(([, n]) => n);
  if (/["']fflate["']/.test(s)) for (const [, n] of [...s.matchAll(FFLATE)].slice(0, 10)) nomes.push(`\\b${n}\\b`);
  if (!nomes.length || DENTRO_JS.test(s) || CONFERE.test(s)) return false;
  const nome = new RegExp(nomes.join("|"));
  // `const destino = path.join(pasta, entry.path)` uma linha antes também conta.
  const levam = [...s.matchAll(/\b(?:const|let|var)\s+(\w{1,40})\s*(?::[^=\n]{1,40})?=\s*([^\n]{1,240})/g)].slice(0, 400).filter((m) => repassa(m[2], nome, JUNTA_JS)).map((m) => m[1]).slice(0, 10);
  const leva = new RegExp([...nomes, ...levam.map((n) => `\\b${foge(n)}\\b`)].join("|"));
  return chamadas(s, GRAVA_JS).some((c) => repassa(partes(c)[0], leva, JUNTA_JS));
}
const tarAbertos = (s) => new Set([...s.matchAll(/\btarfile\.open\s*\([^\n]{0,200}?\)\s*as\s+(\w{1,40})\s*:|\b(\w{1,40})\s*=\s*tarfile\.open\s*\(/g)].slice(0, 20).map((m) => m[1] ?? m[2]));
/** `zipfile.extractall` já limpa o caminho. O `tarfile` só passou a recusar sozinho no Python 3.14. */
function tarPy(s) {
  if (/\bextraction_filter\b/.test(s) || CONFERE.test(s)) return false;
  return [...tarAbertos(s)].some((n) => { const re = new RegExp(`\\b${n}\\.(?:extractall|extract)\\s*\\(`, "g"), c = chamadas(s, re); return [...s.matchAll(re)].slice(0, 50).some((m, i) => !/\bfilter\s*=/.test(c[i]) && !DENTRO_PY.test(s.slice(Math.max(0, m.index - 1200), m.index) + c[i])); });
}
/** Os nomes que vêm de dentro do pacote: a volta do `for`, o `.filename` de cada item e a variável que só guarda um deles. */
function nomesPy(s) {
  const nomes = new Set(), itens = new Set(), tar = tarAbertos(s), SO_NOME = /^(?:namelist|getnames)$/, ITEM = /^(?:infolist|getmembers)$/;
  const listas = new Map([...s.matchAll(/\b(\w{1,40})\s*=\s*[\w.]{1,60}\.(namelist|getnames|infolist|getmembers)\s*\(/g)].slice(0, 20).map((m) => [m[1], m[2]]));
  for (const m of [...s.matchAll(/\bfor\s+(?:\w{1,40}\s*,\s*)?(\w{1,40})\s+in\s+(?:\w{1,40}\s*\(\s*)?([\w.]{1,80})/g)].slice(0, 200)) {
    const de = listas.get(m[2]) ?? m[2].split(".").at(-1);
    if (SO_NOME.test(de)) nomes.add(m[1]); else if (ITEM.test(de) || tar.has(m[2])) itens.add(m[1]);
  }
  for (const m of [...s.matchAll(/\b(\w{1,40})[ \t]*=[ \t]*(\w{1,40})(\.(?:filename|name))?[ \t]*$/gm)].slice(0, 200)) if (m[3] ? itens.has(m[2]) : nomes.has(m[2])) nomes.add(m[1]);
  return [...[...nomes].map((n) => `\\b${n}`), ...[...itens].map((n) => `\\b${n}\\.(?:filename|name)`)];
}
function zipPy(s, novo) {
  if (!RECEBE_PY.test(s)) return false;
  if (!novo && tarPy(s)) return true;
  const nomes = nomesPy(s);
  if (!nomes.length || DENTRO_PY.test(s) || CONFERE.test(s) || LIMPA_PY.test(s.replace(NOME_DO_PACOTE, (m, v) => (nomes.some((n) => n.startsWith(`\\b${v}\\.`)) ? m : "")))) return false;
  const nome = `(?:${nomes.join("|")})\\b`;
  const junta = `(?:os\\.path\\.join\\s*\\([^()\\n]{1,120}?,\\s*${nome}\\s*\\)|(?:Path\\s*\\([^()\\n]{1,80}\\)|[\\w.]{1,40})\\s*\\/\\s*${nome}|f["'][^"'\\n]{0,80}\\{${nome}\\}["']|(?:[\\w.]{1,40}|["'][^"'\\n]{0,80}["'])(?:\\s*\\+\\s*["'][^"'\\n]{0,10}["'])?\\s*\\+\\s*${nome})`;
  const levam = [...s.matchAll(new RegExp(`\\b(\\w{1,40})[ \\t]*=[ \\t]*${junta}[ \\t]*$`, "gm"))].slice(0, 10).map((m) => m[1]), alvo = `(?:${[junta, ...levam].join("|")})`;
  return new RegExp(`\\bopen\\s*\\(\\s*${alvo}\\s*,\\s*["']wb|(?:\\(\\s*${junta}\\s*\\)${levam.length ? `|\\b(?:${levam.join("|")})` : ""})\\.(?:write_bytes\\s*\\(|open\\s*\\(\\s*["']wb)`).test(s);
}
function zipPhp(s) {
  const m = /\$(\w{1,40})\s*=\s*(?:\$[\w>-]{1,60}->getNameIndex\s*\(|zip_entry_name\s*\()/.exec(s);
  if (!m || /basename|realpath|pathinfo|["']\.\.|str_contains|in_array|normaliz\w{0,30}\s*\(/i.test(s) || CONFERE.test(s)) return false;
  const leva = [m[1], ...[...s.matchAll(/\$(\w{1,40})\s*=\s*([^;\n]{1,200});/g)].slice(0, 200).filter((x) => x[1] !== m[1] && !/[=!<>]=/.test(x[2]) && repassa(x[2], new RegExp(`\\$${m[1]}\\b`), JUNTA_PHP)).map((x) => x[1]).slice(0, 10)], nome = new RegExp(`\\$(?:${leva.join("|")})\\b`);
  // O nome no que é escrito não importa: só no lugar onde é escrito. Em `copy()` esse é o segundo.
  return chamadas(s, /(?<![\w>$:])(?:file_put_contents|fopen|copy)\s*\(/g).some((c) => { const p = partes(c); return (!c.startsWith("fopen") || /[waxc+$]/.test(p[1] ?? "")) && repassa(p[c.startsWith("copy") ? 1 : 0] ?? "", nome, JUNTA_PHP); });
}
const zipGo = (s) => /"archive\/(?:zip|tar)"/.test(s) && /\bhttp\.Request\b|\bFormFile\s*\(|\bgin\.Context\b|\becho\.Context\b|\bfiber\.Ctx\b/.test(s) && /\bfilepath\.Join\([^)\n]{1,120}\.Name\b/.test(s)
  && /\bos\.(?:OpenFile|Create|WriteFile)\s*\(/.test(s) && !/HasPrefix\s*\(|IsLocal\s*\(|SecureJoin|filepath\.Rel\s*\(|filepath\.Base\s*\(\s*\w+\.Name\b|"\.\."|\bos\.OpenRoot\b/.test(s) && !CONFERE.test(s);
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
const seguro = (c, tipo) => (tipo === "py" ? /^yaml\.load/.test(c) && !/(?:\bLoader\s*=|,)\s*(?:yaml\.)?C?(?:Unsafe)?Loader\s*(?:[,)]|$)/.test(c) : tipo === "php" && /allowed_classes/.test(c));
/** Conteúdo assinado ou cifrado por você: quem mandou não consegue trocar. */
const ASSINADO = /hmac|hash_equals|compare_digest|\bsigner\b|unsign\s*\(|verif(?:y|ier|ica)|decrypt|itsdangerous|fernet|\bjwt\b/i;
const PALAVRA = /^(?:base64|b64decode|urlsafe_b64decode|await|bytes|str|io|BytesIO|zlib|decompress|gzip|request|req|pickle|yaml|Loader|json|loads|get|read|Buffer|from|toString|base64_decode|urldecode|Base64|decode64|strict_decode64)$/;
/** Função que devolve o mesmo conteúdo em outro formato. De qualquer outra, o que volta é do sistema: `User.find(params[:id])` usa o pedido para procurar. */
const REPASSA = /(?:^|[.>:])(?:\w*(?:decode|decompress|unescape|unquote|uncompress|inflate|unhexlify|slashes)\w*|bytes|bytearray|memoryview|str|BytesIO|StringIO|fromhex|atob|hex2bin|trim|String)$|\bBuffer\.from$|\bjson\.loads?$|\bJSON\.parse$/i;
const PONTO = String.raw`(?:\.|->|::|&\.)`, CHAMA = new RegExp(String.raw`(?<![\w$])((?:await\s+)?[$\w]{1,60}(?:${PONTO}\w{1,60}|\[\]){0,12}|${PONTO}\w{1,60})?\s*\(([^()]*)(?:\)|$)`);
/** O resto da linha; se ela abriu um parêntese, vai até ele fechar. */
function ateFechar(s, i) {
  let n = 0, j = i;
  for (; j < Math.min(s.length, i + 800); j++) { if ("([{".includes(s[j])) n++; else if (")]}".includes(s[j])) n--; else if (s[j] === "\n" && n <= 0) return s.slice(i, j); }
  return n ? s.slice(i, i + 300).split("\n")[0] : s.slice(i, j);
}
/** Segue o valor para trás, no máximo três passos, sem sair da função. */
function veioDeFora(cru, antes, fora, passo = 0) {
  let e = cru.slice(0, 2000).replace(/(["'])php:\/\/input\1/g, " __fora__ ").replace(/"[^"\n]*"|'[^'\n]*'/g, '""');
  // `MODELOS[v]`: quem mandou escolhe qual, mas o que vem é de `MODELOS`. O que está entre colchetes não conta.
  for (let i = 0, era; i < 10 && era !== e; i++) { era = e; e = e.replace(/\[[^[\]]*\]/g, "\u0002"); }
  e = e.replaceAll("\u0002", "[]");
  for (let i = 0, era; i < 40 && era !== e; i++) {
    era = e;
    e = e.replace(CHAMA, (m, nome, args) => {
      if (!nome) return ` ${args} `;
      if (fora.test(`${nome}()`)) return " __fora__ ";
      if (REPASSA.test(nome) || (nome === "file_get_contents" && /\$_FILES|__fora__/.test(args))) return ` ${args} `;
      return ` ${nome.replace(new RegExp(`(?:^|${PONTO})\\w{1,60}$`), "")} `;
    });
  }
  if (e.includes("__fora__") || fora.test(e)) return true;
  if (passo >= 3) return false;
  const nomes = e.replace(/""/g, "").replace(new RegExp(`${PONTO}\\w+`, "g"), "").match(/\$?\b[A-Za-z_]\w{0,40}\b/g) ?? [];
  return [...new Set(nomes)].filter((n) => !PALAVRA.test(n)).slice(0, 6).some((n) => {
    const de = [...antes.matchAll(new RegExp(`(?:^|[;{\\n])[ \\t]*(?:(?:const|let|var)[ \\t]+)?(?:${foge(n)}[ \\t]*(?::[^=\\n]{1,40})?|\\{[^{}\\n]{0,120}\\b${foge(n)}\\b[^{}\\n]{0,120}\\}[ \\t]*)=(?!=)[ \\t]*`, "g"))].at(-1);
    return !!de && veioDeFora(ateFechar(antes, de.index + de[0].length), antes.slice(0, de.index), fora, passo + 1);
  });
}
export function objetoDeFora(cru, f) {
  const tipo = f.endsWith(".py") ? "py" : f.endsWith(".php") ? "php" : f.endsWith(".rb") ? "rb" : /\.[mc]?[jt]sx?$/.test(f) ? "js" : "";
  if (!tipo || (tipo === "js" && !/["']node-serialize["']/.test(cru))) return [];
  let [abre, fora] = ABRE[tipo];
  // FastAPI: o arquivo enviado tem o nome que a pessoa deu ao parâmetro.
  const envios = tipo === "py" ? [...cru.matchAll(/\b(\w{1,40})\s*:\s*(?:Optional\[\s*)?(?:Annotated\[\s*)?(?:fastapi\.)?UploadFile\b/g)].slice(0, 10).map((m) => m[1]) : [];
  if (envios.length) fora = new RegExp(`${fora.source}|\\b(?:${envios.join("|")})\\.(?:read\\s*\\(|file\\b)`);
  if (!cru.match(abre) || !fora.test(cru)) return [];
  const s = semComentario(cru, f), r = [], lugares = [...s.matchAll(abre)].slice(0, 50), textos = chamadas(s, abre);
  for (let i = 0; i < lugares.length; i++) {
    const c = textos[i], em = lugares[i].index;
    if (!c || seguro(c, tipo)) continue;
    let antes = s.slice(Math.max(0, em - 3000), em);
    const comeca = [...antes.matchAll(/^[ \t]*(?:async\s+def|def|(?:(?:public|private|protected|static)\s+){0,3}function)\b/gm)].at(-1);
    if (comeca) antes = antes.slice(comeca.index);
    if (ASSINADO.test(antes) || ASSINADO.test(c) || (tipo === "php" && /allowed_classes/.test(antes)) || !veioDeFora(c.slice(c.indexOf("(") + 1), antes, fora)) continue;
    r.push({ linha: s.slice(0, em).split("\n").length, certo: true });
  }
  return r;
}

// ---- O .env dentro da imagem Docker ----
const DOCKERFILE = /(^|\/)(?:[\w.-]+\.)?Dockerfile(?:\.(?!dockerignore)[\w-]+)?$/;
/** Junta pastas como o Docker: a que começa com `/` manda, a outra continua de onde estava. */
const noDocker = (a, b) => { const r = []; for (const p of `${/^[/$]/.test(b) ? "" : a}/${b}`.split("/")) { if (p === "..") r.pop(); else if (p && p !== ".") r.push(p); } return `/${r.join("/")}`; };
/**
 * Em que pastas da imagem final caiu o projeto inteiro. A final é a última etapa, mais as que ela continua com `FROM etapa`.
 * O que outra etapa copiou só conta se `COPY --from=etapa` trouxer aquela pasta: levar `/app/dist` deixa o `.env` para trás.
 */
function ondeCai(s) {
  const etapas = s.replace(/\\[ \t]*\r?\n/g, " ").split(/^(?=[ \t]*FROM[ \t])/mi).filter((x) => /^[ \t]*FROM[ \t]/i.test(x)).slice(0, 40).map((x) => {
    const m = /^[ \t]*FROM[ \t]+(?:--\S+[ \t]+)*(\S+)(?:[ \t]+AS[ \t]+(\S+))?/i.exec(x);
    return { de: m?.[1]?.toLowerCase(), nome: m?.[2]?.toLowerCase(), x };
  }), pronto = new Map();
  const corrente = (i) => { let r = ""; while (i >= 0) { r = `${etapas[i].x}\n${r}`; const de = etapas[i].de; i = etapas.slice(0, i).findLastIndex((e) => e.nome && e.nome === de); } return r; };
  const pastas = (i, final = false) => {
    if (pronto.has(i)) return pronto.get(i);
    let aqui = "/", r = [];
    for (const l of corrente(i).split("\n").slice(0, 3000)) {
      const vai = /^[ \t]*WORKDIR[ \t]+["']?([^\s"']+)/i.exec(l), palavras = () => l.replace(/[[\]",]/g, " ").trim().split(/\s+/).slice(1).filter((x) => !x.startsWith("--"));
      if (vai) aqui = noDocker(aqui, vai[1]);
      // Apagar na etapa final não adianta: a camada de baixo ainda guarda o arquivo.
      else if (!final && /^[ \t]*RUN\b.*\brm\b[^&|;]*\.env(?:\*|(?![\w.*-]))/i.test(l)) r = [];
      else if (COPIA_TUDO.test(l)) r.push(noDocker(aqui, palavras().at(-1)));
      else {
        const de = /^[ \t]*COPY[ \t].*?--from=(\S+)/i.exec(l)?.[1].toLowerCase(); if (!de) continue;
        const j = /^\d+$/.test(de) ? Number(de) : etapas.findIndex((e) => e.nome === de); if (j < 0 || j >= i) continue;
        const nomes = palavras(), destino = noDocker(aqui, nomes.at(-1) ?? "."), tem = pastas(j);
        for (const cru of nomes.slice(0, -1)) { const src = noDocker("/", cru.replace(/\/\*$/, "")); r.push(...tem.filter((p) => src === "/" || p === src || p.startsWith(`${src}/`)).map((p) => noDocker(destino, p.slice(src === "/" ? 1 : src.length + 1) || "."))); }
      }
    }
    r = [...new Set(r)].slice(0, 20); pronto.set(i, r); return r;
  };
  return etapas.length ? pastas(etapas.length - 1, true) : [];
}
/** `crie um arquivo .env`, `cp .env.example .env`. Citar o nome do arquivo não basta. */
const CRIA_ENV = /\b(?:cri[ea]r?|copi[ea]r?|renomei?[ea]r?|create|make|add|copy|rename|cp|mv|touch)\b[^\n]{0,80}(?<![\w/])\.env(?![\w.-])/i;
const COPIA_TUDO = /^[ \t]*(?:COPY|ADD)[ \t]+(?:--(?!from\b|exclude=\S*env)[\w-]+(?:=\S+)?[ \t]+)*(?:\.\/?[ \t]+\S|\[[ \t]*"\.\/?"[ \t]*,)/mi;
export function dockerLevaEnv(proj) {
  const existe = (f) => proj.arquivos.includes(f) || proj.texto(f) != null;
  return proj.arquivos.filter((f) => DOCKERFILE.test(f) && !DE_TESTE.test(f) && !/(^|\/)\.devcontainer\//.test(f)).slice(0, 40).filter((f) => {
    const s = proj.le(f); if (!s || !ondeCai(semComentario(s, f)).length) return false;
    // De qual pasta a imagem é montada não está escrito aqui: pode ser a dela ou a raiz.
    const pasta = f.includes("/") ? f.slice(0, f.lastIndexOf("/") + 1) : "", raizes = [...new Set([pasta, ""])];
    // Só acusa quando há sinal de que a pasta tem mesmo um .env: ele está lá, o projeto traz o exemplo ou o README manda criar.
    if (!raizes.some((p) => proj.tamanho(`${p}.env`) > 0 || proj.arquivos.some((x) => x.startsWith(p) && /^readme\.md$/i.test(x.slice(p.length)) && CRIA_ENV.test(proj.le(x))) || proj.arquivos.some((x) => x.startsWith(p) && /^\.env\.(?:example|exemplo|sample|template|dist)$/.test(x.slice(p.length))))) return false;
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
    const lido = semComentario(semComentario(semAula(s, f), "x.html"), f), d = tomados(/\.html?$/.test(f) ? soCodigo(lido) : lido, y);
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
/** Esvazia o miolo de cada `<script>`: o que está lá dentro é texto, não etiqueta. Sem expressão regular: página que não fecha não prende a leitura. */
export function semMiolo(s) {
  let r = "", i = 0; const b = s.toLowerCase();
  for (let a; (a = b.indexOf("<script", i)) >= 0;) {
    const abre = b.indexOf(">", a); if (abre < 0) break;
    const fim = b.indexOf("</script", abre); if (fim < 0) break;
    r += s.slice(i, abre + 1);
    i = fim;
  }
  return r + s.slice(i);
}
/** O que a página carrega e executa: as etiquetas e o miolo de script e estilo. O texto que ela mostra, como o exemplo de um artigo, não conta. */
export function soCodigo(s) {
  const r = [], b = s.toLowerCase();
  for (let i = 0; (i = b.indexOf("<", i)) >= 0;) {
    const m = /^<(script|style|link)\b/.exec(b.slice(i, i + 8)); if (!m) { i++; continue; }
    const abre = b.indexOf(">", i); if (abre < 0) break;
    const etiqueta = s.slice(i, Math.min(abre + 1, i + 3000)); r.push(etiqueta); i = abre + 1;
    if (m[1] === "link") continue;
    const fim = b.indexOf(`</${m[1]}`, i); if (fim < 0) break;
    if (!/\btype\s*=\s*["']?application\/(?:\w+\+)?json/i.test(etiqueta)) r.push(s.slice(i, fim));
    i = fim + 1;
  }
  return r.join("\n");
}
/** De que domínios a página puxa script e estilo, menos os do próprio dono: domínio → endereço. */
export function deOndePuxa(home, base, { dominioDe, mesmoDono }) {
  const r = new Map(), eu = new URL(base).hostname, tudo = semComentario(home, "x.html"), s = semMiolo(tudo);
  // `const s = document.createElement("script"); s.src = "https://..."`, o jeito que quase todo serviço manda colar.
  const criados = [...soCodigo(tudo).matchAll(/\bcreateElement\s*\(\s*["']script["']\s*\)[^<]{0,400}?\.src\s*=\s*["'`]((?:https?:)?\/\/[\w.-]{3,200}\/)/gi)].slice(0, 50);
  for (const m of [...criados, ...s.matchAll(/<(?:script\b[^<>]{0,600}?\ssrc|link\b(?=[^<>]{0,600}\brel\s*=\s*["']?[^"'<>]{0,60}\bstylesheet\b)[^<>]{0,600}?\shref)\s*=\s*["']((?:https?:)?\/\/[^"'\s<>]{3,300})/gi)].slice(0, 200)) {
    let h; try { h = new URL(m[1].replace(/&amp;/g, "&"), base).hostname.toLowerCase(); } catch { continue; }
    if (h.includes(".") && !/^[\d.]+$|:|\.(?:invalid|test|example|localhost|local|internal)$/.test(h) && !mesmoDono(h, eu)) r.set(dominioDe(h), h);
  }
  return r;
}
export async function scriptsNoAr({ base, home, local, scripts, dns, confirma = publico, donos }, cfg, rel, g) {
  const aceito = cfg.aceitos ?? {}, achados = tomados([soCodigo(semComentario(home, "x.html")), ...scripts].join("\n")).filter((d) => !aceito[`script-tomado:${d}`]);
  if (achados.length) rel.nota(g, "script-tomado", t("Nenhum script vem de endereço que foi tomado", "No script comes from a hijacked address"), "trava", achados.join(", "), t(...CONSERTO_TOMADO)).em(achados);
  if (local) return;
  const puxa = [...deOndePuxa(home, base, donos)].slice(0, 15), respostas = await Promise.all(puxa.map(async ([dom, h]) => (await naoExiste(dom, dns, confirma) ? h : "")));
  const sumiram = respostas.filter((h) => h && !achados.includes(h) && !aceito[`script-sem-dono:${h}`]);
  if (sumiram.length) rel.nota(g, "script-sem-dono", t("Todo script vem de um endereço que existe", "Every script comes from an address that exists"), "trava", sumiram.join(", "), t("Apague essa linha da página, ou troque pelo endereço atual do serviço.", "Delete that line from the page, or switch to the service's current address.")).em(sumiram);
}
