import { DE_TESTE, semAula, t } from "./base.mjs";
import { comentarioComoHtml, consultaMontada, paginaMontada } from "./comuns.mjs";
import { arquivoDeFora, comandoComApelido, ordemSolta, saidaCrua, textoComQuebra } from "./de-perto.mjs";
import { recadoComoHtml } from "./esquecidos.mjs";
import { objetoDeFora } from "./estranho.mjs";
import { paginaPhp, pedacoCru } from "./quinta.mjs";

const CODIGO = /\.(m?[jt]sx?|cjs|py|rb|php|go)$/;
/** Linguagens de programa que as regras de injeção não conhecem. */
const NAO_LE = { java: "Java", kt: "Kotlin", cs: "C#", swift: "Swift", dart: "Dart", rs: "Rust", scala: "Scala", ex: "Elixir", exs: "Elixir", c: "C", cpp: "C++", cc: "C++", lua: "Lua", pl: "Perl", clj: "Clojure" };
const MAX_LINHA = 2000;
const POR_ARQUIVO = 100;

const FORA = /\b(req|request)\.(query|body|params|headers|cookies|rawBody)\b|\b(req|request)\.(json|formData)\(\)|\b(ctx|c)\.(query|params|request)\b|\bevent\.(body|queryStringParameters|pathParameters|headers)\b|\$_(GET|POST|REQUEST|COOKIE|SERVER)\b|\brequest\.(args|form|values|json|GET|POST)\b|\bparams\.get\(|\b(?:\w+\.)?searchParams\.get\(|\bflask\.request\b|\br\.(URL\.Query|FormValue|PostFormValue)\b/;
const COMENTARIO = /^\s*(\/\/|#|\*|<!--|--\s)/;
const concatena = (l) => /[`'"]\s*\+\s*\w|\w\s*\+\s*[`'"]|\$\{/.test(l);
const interpola = (l) => /[fF](["'])(?:(?!\1).){0,1000}\{[^}]+\}|#\{[^}]+\}/.test(l) || /\$\{/.test(l);

/** O primeiro argumento de cada chamada da linha: é ele que diz o caminho ou o endereço. O corpo que vai junto não é o destino. */
function destino(l, chamada) {
  return [...l.matchAll(new RegExp(chamada.source, "g"))].map((m) => primeiro(l, m)).join("\n");
}
function primeiro(l, m) {
  let i = m.index + m[0].length, nivel = 0, aspas = "";
  const ini = i;
  for (; i < l.length; i++) {
    const c = l[i];
    if (aspas) { if (c === "\\") i++; else if (c === aspas) aspas = ""; continue; }
    if (c === '"' || c === "'" || c === "`") aspas = c;
    else if ("([{".includes(c)) nivel++;
    else if (")]}".includes(c)) { if (!nivel--) break; }
    else if (c === "," && !nivel) break;
  }
  const arg = l.slice(ini, i);
  return /^\s*new\s+Request\s*\(/.test(arg) ? destino(arg, /new\s+Request\s*\(/) : arg;
}
const ARQUIVO = /\bfs\.(?:promises\.)?(?:readFile|readFileSync|createReadStream|writeFile|writeFileSync|unlink|rm|rmSync|sendFile)\s*\(|(?<![.\w])open\s*\(|\.(?:sendFile|download)\s*\(|\bFile\.read\s*\(|\bfile_get_contents\s*\(/;
const BUSCA = /\b(?:fetch|nodeFetch|axios(?:\.\w+)?|needle(?:\.\w+)?|superagent(?:\.\w+)?|got|request|https?\.get|http\.request|urllib\.request\.urlopen|requests\.(?:get|post))\s*\(/;

/** `https://api.servico.com/x?y=${dado}`: o servidor já está escolhido, quem manda o dado não muda o destino. */
const DONO_FIXO = /^\s*[fF]?(?:new\s+URL\s*\(\s*)?["'`]https?:\/\/[\w-]+(?:\.[\w-]+)+(?::\d+)?[/?#]/;

const SQL = /(?:\.|->)(?:query|execute|exec|raw|unsafe|prepare)\s*\(/;
const COMANDO = /(?:(?<![.\w$>])|\b(?:child_process|cp)\.)(?:exec|execSync|execFile|execFileSync|shell_exec|passthru)\s*\(/;

/** Servidor MCP: o argumento da ferramenta vem de uma IA, que lê texto de estranho. Não tem cara de req.body, mas é dado de fora. */
const MCP = /@modelcontextprotocol\/sdk|\bCallToolRequestSchema\b|\bfrom\s+(?:mcp\.server|fastmcp)\b|\bFastMCP\s*\(/;
const comandoMontado = (l) => { const d = destino(l, COMANDO); return /\$\{|["'`]\s*\+\s*\w|\w\s*\+\s*["'`]/.test(d); };

/** `const id = req.query.id` ou `const { id } = req.body`: os nomes que passam a carregar dado de fora. Conversão e conferência na mesma linha limpam. */
const LIMPA = /\b(?:Number|parseInt|parseFloat|Boolean|BigInt|int|float|intval|encodeURIComponent|basename|escape\w*|sanitiz\w*|DOMPurify)\s*[(.]|\.(?:parse|safeParse|validate|parseAsync)\s*\(|valid|schema|={2,3}|(?<!\?)\?\s*["'\d]/i;
/** `cond ? "" : req.query.q`: quem decide é a condição, e o dado de fora passa inteiro. Devolve a linha só com a parte que passa. */
function semCondicao(l) {
  const m = /^(\s*(?:const|let|var)\s+\w+\s*(?::[^=]{1,40})?=\s*)[^?]{1,200}\?(?![?.])\s*(.{1,300})$/.exec(l);
  const passa = m && m[2].split(/\s:\s/).find((x) => FORA.exec(x)?.index === 0);
  return passa ? m[1] + passa : l;
}
function carregam(l) {
  l = semCondicao(l);
  if (!FORA.test(l) || LIMPA.test(l)) return [];
  const solto = /^\s*(?:const|let|var)\s+(\w+)\s*(?::[^=]{1,40})?=\s*(?:await\s+)?(.{1,300})$/.exec(l) ?? /^\s*\$?(\w+)\s*:?=\s*(.{1,300})$/.exec(l);
  if (solto && FORA.exec(solto[2].replace(/^(?:req|request)\.(?=nextUrl\.)/, "").replace(/^new\s+URL\([^()]{1,60}\)\.(?=searchParams)/, ""))?.index <= 2) return [solto[1]];
  const chaves = /^\s*(?:const|let|var)\s*\{([^{}]{1,300})\}\s*=\s*(?:await\s+)?(.{1,200})$/.exec(l);
  return chaves && FORA.exec(chaves[2])?.index === 0 ? chaves[1].split(",").map((x) => x.split("=")[0].split(":").pop().trim()).filter((x) => /^\w+$/.test(x)) : [];
}
/** Função inteira numa linha só: separa comando por comando e lembra de que linha cada um veio. Linha comum volta como estava. */
const DIVIDE = /(?<=[;{}])\s+(?=(?:const|let|var|await|return|if|for|try)\b)/;
const comandos = (l, n) => (l.length > MAX_LINHA || !/[;{}]\s+(?:const|let|var)\b/.test(l) ? [{ l, n }] : l.split(DIVIDE).map((x) => ({ l: x, n })));
const VALE_POR = 15;
/** `if (!url) return ...` só pergunta se veio alguma coisa; o que veio continua valendo. */
const soExiste = (l, n) => new RegExp(`^\\s*if\\s*\\(\\s*!\\s*${n}\\s*\\)`).test(l);
/** Troca o nome da variável pela origem dela, para a linha valer como se o dado estivesse escrito ali. */
function comOrigem(l, vivos) {
  let r = l;
  for (const [nome, v] of vivos) r = r.replace(new RegExp(`(?<![.\\w$"'])\\$?${nome}\\b(?!\\s*:(?!:))`, "g"), v.de);
  return r;
}

/** Texto marcado (sql`...${x}...`) manda o valor separado: é a forma certa, não a errada. */
const MARCADO = /^\s*(?:[\w$]+\.)*(?:sql|query|join)\w*(?:<[^`]{0,80}>)?`/i;
/** O dado de fora está dentro do texto da consulta ou do comando, sem nada no caminho: não há o que discutir, é erro. */
function escritoNoTexto(l, chamada) {
  const d = chamada ? destino(l, chamada) : l;
  if (MARCADO.test(d)) return false;
  const partes = [...[...d.matchAll(/\$\{([^{}]{1,200})\}/g)].map((m) => m[1]), ...(/["'`]\s*\+|\+\s*["'`]/.test(d) ? d.split("+") : [])];
  return partes.some((x) => FORA.exec(x.trim())?.index === 0 && !LIMPA.test(x) && !/\.replace\(/.test(x));
}
/** Para onde a pessoa é mandada: o segundo argumento quando o primeiro é o número da resposta. */
const DESVIO = /(?<!\.)\bredirect\s*\(|\b(?:res|reply|response|NextResponse|Response|c|ctx)\.redirect\s*\(/;
const paraOnde = (l) => destino(l.replace(/(redirect\s*\(\s*)\d{3}\s*,\s*/g, "$1"), DESVIO).split("\n").map((d) => d.trim().replace(/^new\s+URL\(\s*/, ""));
/** Variáveis do arquivo que descendem do pedido, para o comando do sistema. Conferir com ^...$ ou com uma lista tira o nome daqui. */
function descendem(linhas, texto) {
  const r = new Set();
  for (const l of linhas) {
    if (l.length > MAX_LINHA || COMENTARIO.test(l) || LIMPA.test(l)) continue;
    const m = /^\s*(?:const|let|var)\s+(\w{1,40})\s*(?::[^=]{1,40})?=\s*(.{1,300})$/.exec(l);
    if (m) m[2] = m[2].replace(/\w\[[^\]]{0,80}\]/g, "x");
    if (m && (FORA.test(m[2]) || [...r].some((n) => new RegExp(`(?<![.\\w$"'])${n}\\b`).test(m[2]))) && r.size < 40) r.add(m[1]);
  }
  for (const n of r) if (new RegExp(`\\$/\\w*\\.test\\(\\s*${n}\\b|(?:includes|has)\\(\\s*${n}\\b|\\[\\s*${n}\\s*\\]`).test(texto)) r.delete(n);
  return r;
}
const comandoDeHerdeiro = (l, herda) => comandoMontado(l) && [...destino(l, COMANDO).matchAll(/\$\{\s*(\w+)|\+\s*(\w+)|(\w+)\s*\+/g)].some((m) => herda.has(m[1] ?? m[2] ?? m[3]));

/** Cada regra: um ponto perigoso. Só vira aviso se a linha também tem dado de fora (ou o próprio padrão já garante). */
const REGRAS = [
  { id: "sql", pt: "Consulta ao banco montada juntando texto", en: "A database query built by joining text",
    conserto: t => t("Use consulta com parâmetro (? ou $1) e um teste que manda aspas e vírgula e recebe não.", "Use a parameterized query (? or $1) and a test that sends quotes and commas and gets refused."),
    certo: (l) => escritoNoTexto(l, SQL),
    hit: (l) => FORA.test(destino(l, SQL)) && !MARCADO.test(destino(l, SQL)) && (concatena(l) || interpola(l) || /["']\s*\.\s*\$/.test(l)) },
  { id: "nosql", pt: "Consulta do Mongo montada juntando texto ($where)", en: "A Mongo query built by joining text ($where)",
    conserto: t => t("Troque o `$where` por operadores (`{ dono: id, valor: { $gt: Number(x) } }`): ele roda o texto como código dentro do banco.", "Replace `$where` with operators (`{ owner: id, value: { $gt: Number(x) } }`): it runs the text as code inside the database."),
    certo: (l) => escritoNoTexto(l),
    exige: false, hit: (l) => { const m = /\$where["']?\s*:\s*(.{1,400})/.exec(l); return !!m && ([...m[1].matchAll(/\$\{([^{}]{1,200})\}/g)].some((x) => !/^\s*(?:Number|parse\w*)\b/.test(x[1])) || /["']\s*\+\s*(?!\s*(?:Number|parse\w*)\b)\w/.test(m[1])); } },
  { id: "comando", pt: "Comando do sistema montado com texto de fora", en: "A system command built from outside text",
    conserto: t => t("Passe os argumentos em lista (sem shell) e um teste que manda ; e | e recebe não.", "Pass arguments as a list (no shell) and a test that sends ; and | and gets refused."),
    certo: (l) => escritoNoTexto(l, COMANDO),
    hit: (l) => FORA.test(destino(l, COMANDO)) || /\bspawn(?:Sync)?\s*\(.*shell\s*:\s*true/.test(l) || /\bos\.system\s*\(/.test(l) || /subprocess\.[A-Za-z_]+\(.*shell\s*=\s*True/.test(l) },
  { id: "codigo", pt: "Texto de fora virando código (eval)", en: "Outside text turned into code (eval)",
    conserto: t => t("Nunca rode texto do usuário. Troque por uma lista de opções conhecidas.", "Never run user text. Replace it with a list of known choices."),
    certo: (l) => FORA.exec(destino(l, /(?<![.\w$])eval\s*\(/).trim())?.index === 0,
    exige: false, hit: (l) => !(/\beval\s*\(\s*compile\s*\(\s*ast\./.test(l) && /["']__builtins__["']\s*:\s*(?:\{\s*\}|None)/.test(l) && !FORA.test(l)) && (/(?:(?<![.\w$]|\b(?:def|function)\s+)|\b(?:window|globalThis|self)\.)eval\s*\(\s*(?!\)|\w+\??\s*:\s*(?:string|unknown|any|Buffer)\b)/.test(l) || /new\s+Function\s*\(/.test(l) || /\bsetTimeout\s*\(\s*["'`]/.test(l)) },
  { id: "objeto", pt: "Objeto pronto vindo de fora, que roda código ao ser aberto", en: "A ready-made object from outside that runs code when opened",
    conserto: t => t("Receba os dados em JSON. Se o objeto é seu e vai e volta pelo navegador, assine antes de mandar e confira a assinatura antes de abrir.", "Take the data as JSON. If the object is yours and travels through the browser, sign it before sending and check the signature before opening."),
    hit: () => false },
  { id: "arquivo", pt: "Caminho de arquivo vindo de fora", en: "A file path coming from outside",
    conserto: t => t("Confira que o caminho fica dentro da pasta (path.resolve + startsWith) e teste com ../../.", "Check the path stays inside the folder (path.resolve + startsWith) and test it with ../../."),
    hit: (l, f) => FORA.test(destino(/\.[mc]?[jt]sx?$/.test(f) ? l.replace(/(?<![.\w])open\s*\(/g, "abre(") : l, ARQUIVO)) && !/basename|\bresolve\b|\broot\s*:/.test(l) },
  { id: "endereco", pt: "Endereço de busca vindo de fora (SSRF)", en: "A fetch address coming from outside (SSRF)",
    conserto: t => t("Aceite só uma lista de destinos conhecidos; nunca o endereço que o usuário manda.", "Allow only a known list of destinations; never the address the user sends."),
    hit: (l) => destino(l, BUSCA).split("\n").some((d) => FORA.test(d) && !DONO_FIXO.test(d)) },
  { id: "desvio", pt: "O visitante escolhe para onde o seu site manda a pessoa", en: "Visitors choose where your site sends people",
    conserto: t => t("Aceite só caminho do seu site (começa com uma `/` e não com `//`) ou um endereço de uma lista.", "Allow only paths on your own site (one leading `/`, not `//`) or an address from a list."),
    hit: (l) => paraOnde(l).some((d) => FORA.exec(d)?.index === 0 && !/\bheaders?\b/.test(d) && !LIMPA.test(d)) },
  { id: "html", pt: "Texto de fora escrito como HTML (XSS)", en: "Outside text written as HTML (XSS)",
    conserto: t => t("Escreva como texto (textContent), não como HTML; se precisa de HTML, limpe antes e teste com <script>.", "Write it as text (textContent), not HTML; if you must, sanitize first and test it with <script>."),
    hit: (l) => /\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\(|dangerouslySetInnerHTML|\.insertAdjacentHTML\s*\(/.test(l) },
];

/**
 * `if (!nomeOk(req.params.nome)) return`, com nomeOk = /^[a-z0-9-]+\.md$/: dali em diante aquele nome não sai da pasta.
 * Só vale expressão fechada nas duas pontas, sem ponto, barra nem "tudo menos" que deixe passar "../".
 */
const FECHADA = String.raw`\/\^((?:[^\/\\\n]|\\.){1,200})\$\/[iu]{0,2}`;
const naoSobe = (e) => !/\[\^|\\[SWDs]|\\\/|\\\\|\|/.test(e) && !/\[[^\]]*\.[^\]]*\]/.test(e) && !/(?<!\\)\./.test(e.replace(/\[[^\]]*\]/g, ""));
function conferidoAntes(texto) {
  const nomes = [...texto.matchAll(new RegExp(String.raw`\b(\w{1,60})\s*=\s*\(?\w{1,30}\)?\s*=>\s*${FECHADA}\.test\(`, "g"))].filter((m) => naoSobe(m[2])).map((m) => m[1]);
  const guarda = new RegExp(String.raw`\bif\s*\(\s*!\s*(?:(\w{1,60})|${FECHADA}\.test)\s*\(\s*((?:req|request|ctx|c)\.[\w.]{1,80})\s*\)\s*\)\s*(?:\{\s*)?(?:return|throw)\b`);
  return (l) => { const m = guarda.exec(l); return m && (m[1] ? nomes.includes(m[1]) : naoSobe(m[2])) ? m[3] : ""; };
}
const ROTA_NOVA = /\b(?:app|router|server|fastify|api)\.(?:get|post|put|patch|delete|all|use)\s*\(|^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\b/;

/** FastAPI e Flask entregam o dado de fora como parâmetro da função, sem `request` à vista. */
export function parametroDaRota(s, f) {
  if (!f.endsWith(".py")) return [];
  const r = [];
  for (const m of [...s.matchAll(/^@\w+\.(?:route|get|post|put|patch|delete)\([^\n]*\)\s*\r?\n(?:@[^\n]*\r?\n)*(?:async\s+)?def\s+\w+\s*\(([^]{0,1500}?)\)\s*(?:->[^:\n]{1,80})?:[ \t]*\r?\n/gm)].slice(0, 300)) {
    const de = m.index + m[0].length, fim = s.slice(de).search(/^\S/m), c = s.slice(de, fim < 0 ? undefined : de + fim);
    const nomes = m[1].split(/,(?![^[(]*[\])])/).map((x) => /^\s*(\w+)\s*(?::\s*([^=]+))?(?:=\s*(.*))?$/s.exec(x)).filter((x) => x && x[1] !== "self" && !/^\s*(?:int|float|bool|UUID|uuid|date|datetime|Literal|Request|Response|Session|AsyncSession|BackgroundTasks|UploadFile|Enum)\b/.test(x[2] ?? "") && !/Depends|Security|pattern\s*=|regex\s*=/.test(`${x[2] ?? ""}${x[3] ?? ""}`)).map((x) => x[1]);
    for (const n of nomes) {
      if (new RegExp(`\\b(?:shlex\\.quote|quote|re\\.(?:full)?match|int|escape|basename|secure_filename)\\([^\\n]*\\b${n}\\b|\\b${n}\\b(?:\\.\\w+\\([^)]*\\))?\\s+(?:not\\s+)?in\\b|\\b${n}\\.is(?:alnum|digit|alpha)`).test(c)) continue;
      const dentro = `(?:[fF]["'][^\\n]*\\{\\s*${n}\\b|["'][^\\n]*["']\\s*(?:\\+|%)\\s*\\(?${n}\\b|["'][^\\n]*["']\\.format\\([^\\n]*\\b${n}\\b)`;
      for (const [id, re] of [["comando", `\\b(?:os\\.(?:system|popen)|subprocess\\.\\w+)\\(\\s*${dentro}`], ["sql", `\\.(?:execute|executemany|raw|text|query)\\(\\s*(?:text\\(\\s*)?${dentro}`], ["url", `\\b(?:requests|httpx|client)\\.(?:get|post)\\(\\s*${n}\\b|\\burlopen\\(\\s*${n}\\b`]]) {
        const a = new RegExp(re).exec(c); if (a && !(id === "comando" && a[0].includes("subprocess") && !/shell\s*=\s*True/.test(c.slice(a.index, a.index + 600)))) r.push({ id, linha: s.slice(0, de + a.index).split("\n").length, certo: true });
      }
    }
  }
  return r;
}

export function injecoes(proj, cfg, rel) {
  const g = t("Injeção", "Injection");
  const aceitos = cfg.aceitos ?? {};
  let achou = 0;
  for (const f of proj.arquivos) {
    const tela = /\.(?:vue|svelte|html?|twig|jinja2?|ejs)$/.test(f);
    if ((!CODIGO.test(f) && !tela) || DE_TESTE.test(f)) continue;
    const cru = proj.le(f);
    if (!cru || cru.length > 2_000_000) continue;
    const texto = semAula(cru, f);
    const partes = tela ? [] : texto.split(/\r?\n/).flatMap((l, n) => comandos(l, n + 1)), linhas = partes.map((x) => x.l), mcp = MCP.test(texto), vivos = new Map(), herda = COMANDO.test(texto) && FORA.test(texto) ? descendem(linhas, texto) : new Set();
    const abertos = /\(\s*\{([^{}]{1,120})\}\s*:\s*(?:\w+\.)?Request\b/.exec(texto)?.[1].split(",").map((x) => x.trim()).filter((x) => /^(?:query|body|params)$/.test(x)) ?? [];
    let junta = "";
    let noArquivo = 0;
    const confere = ARQUIVO.test(texto) ? conferidoAntes(texto) : () => ""; let limpos = [];
    const ditas = new Map();
    for (let i = 0; i < linhas.length && noArquivo < POR_ARQUIVO; i++) {
      let l = linhas[i];
      if (l.length > MAX_LINHA || COMENTARIO.test(l)) continue;
      l = l.replace(/\s\/\/\s.*$/, "");
      if (abertos.length) l = l.replace(new RegExp(`(?<![.\\w$"'/])(${abertos.join("|")})\\.(?=\\w)`, "g"), "req.$1.");
      if (junta) { junta += ` ${l.trim()}`; if (junta.length > 400 || /[;(]\s*$/.test(junta) && !/\}\s*=/.test(junta)) junta = ""; else if (/\}\s*=/.test(l)) { l = junta; junta = ""; } }
      else if (/^\s*(?:const|let|var)\s*\{\s*$/.test(l)) junta = l;
      for (const [n, { ate }] of vivos) if (i > ate || (new RegExp(`\\b${n}\\b`).test(l) && !soExiste(l, n) && (/^\s*(?:\}?\s*else\s+)?if\b|\bassert|\bthrow\b/.test(l) || LIMPA.test(l) || (new RegExp(`^\\s*\\$?${n}\\s*=[^=]`).test(l) && !new RegExp(`=.*\\b${n}\\.(?:substring|substr|slice|trim|toLowerCase|toUpperCase)\\(`).test(l))))) vivos.delete(n);
      const novos = carregam(l);
      if (vivos.size) l = comOrigem(l, vivos);
      for (const n of novos) vivos.set(n, { ate: i + VALE_POR, de: /\bheaders?\b/.test(linhas[i]) ? "req.headers.x" : "req.query.x" });
      const escrita = linhas[i], temFora = FORA.test(l);
      if (ROTA_NOVA.test(l)) limpos = [];
      const limpo = confere(l); if (limpo) limpos.push(limpo);
      const paraArquivo = limpos.reduce((x, n) => x.split(n).join("conferido"), l);
      for (const r of REGRAS) {
        if (((r.exige === false || temFora) && r.hit(r.id === "arquivo" ? paraArquivo : l, f)) || (r.id === "comando" && (mcp ? comandoMontado(l) : comandoDeHerdeiro(l, herda)))) {
          const linha = partes[i].n, onde = `${f}:${linha}`;
          if (ditas.has(linha)) break;
          if (aceitos[`inj:${onde}`] || aceitos[`inj:${f}`]) break;
          rel.nota(g, `inj:${onde}`, t(r.pt, r.en), r.certo?.(escrita) ? "trava" : "avisa", onde, r.conserto(t), false, `inj:${r.id}`).em([onde]);
          noArquivo++; achou++; ditas.set(linha, rel.itens.at(-1));
          break;
        }
      }
    }
    const daRota = parametroDaRota(texto, f), nesta = (id) => daRota.filter((x) => x.id === id);
    for (const [qual, lista] of [...[["comando", [...nesta("comando"), ...comandoComApelido(texto, f)]], ["arquivo", arquivoDeFora(texto, f)], ["endereco", nesta("url")]].filter(([, l]) => l.length), ["objeto", objetoDeFora(texto, f)], ["sql", [...nesta("sql"), ...ordemSolta(texto, f), ...consultaMontada(texto, f), ...pedacoCru(texto, f)]], ["html", [...paginaMontada(texto, f), ...comentarioComoHtml(texto, f), ...recadoComoHtml(texto, f), ...paginaPhp(texto, f), ...saidaCrua(texto, f), ...textoComQuebra(texto, f)]]]) {
      const r = REGRAS.find((x) => x.id === qual);
      for (const { linha, certo, na } of lista) {
        const onde = `${f}:${linha}`;
        if (noArquivo >= POR_ARQUIVO || ditas.has(linha) || aceitos[`inj:${onde}`] || aceitos[`inj:${f}`]) continue;
        const lugar = { onde, regra: `inj:${r.id}`, ...(na && na !== linha ? { na } : {}), ...(certo ? { certo } : {}) }, vizinho = [...ditas].find(([d]) => Math.abs(d - linha) <= 6)?.[1];
        if (vizinho) { if (!vizinho.lugares.some((x) => x.onde === onde)) vizinho.lugares.push({ ...lugar, perto: true }); continue; }
        rel.nota(g, `inj:${onde}`, t(r.pt, r.en), certo ? "trava" : "avisa", onde, r.conserto(t), false, `inj:${r.id}`).em([lugar]);
        noArquivo++; achou++; ditas.set(linha, rel.itens.at(-1));
      }
    }
  }
  const linguas = proj.arquivos.some((f) => CODIGO.test(f) && !DE_TESTE.test(f)) ? [] : [...new Set(proj.arquivos.filter((f) => !DE_TESTE.test(f)).map((f) => NAO_LE[/\.(\w+)$/.exec(f)?.[1]]).filter(Boolean))];
  if (!achou && linguas.length) return rel.nota(g, "injecao", t("Nenhum dado de fora cai direto num ponto perigoso", "No outside data reaches a dangerous spot directly"), "avisa", t(`não conferi: não sei ler ${linguas.join(", ")}`, `not checked: I cannot read ${linguas.join(", ")}`), t("Chaves e pacotes foram conferidos. Para o código, use também uma ferramenta dessa linguagem, ou rode --a-fundo com a sua IA.", "Keys and packages were checked. For the code, also use a tool for that language, or run --deep with your AI."), true);
  if (!achou) rel.nota(g, "injecao", t("Nenhum dado de fora cai direto num ponto perigoso", "No outside data reaches a dangerous spot directly"), "ok");
}
