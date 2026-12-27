// Injeção: dado que vem de fora caindo direto num ponto perigoso. Scanner não prova que dá para explorar,
// então aponta a linha e pede um teste. Para quase não errar, só acusa quando a origem de fora e o ponto perigoso estão na
// mesma linha, ou quando o dado passa por UMA variável logo acima e ninguém mexe nela no caminho. Exemplo e teste não entram (DE_TESTE).
import { DE_TESTE, t } from "./base.mjs";

const CODIGO = /\.(m?[jt]sx?|cjs|py|rb|php|go)$/;
const MAX_LINHA = 2000; // linha gigante (minificado, dado colado) não vale a pena e trava regex
const POR_ARQUIVO = 12;

// Dado que o usuário manda: corpo, endereço, cabeçalho, cookie. Argumento de linha de comando não entra: quem roda o script é o dono.
const FORA = /\b(req|request)\.(query|body|params|headers|cookies|rawBody)\b|\b(req|request)\.(json|formData)\(\)|\b(ctx|c)\.(query|params|request)\b|\bevent\.(body|queryStringParameters|pathParameters|headers)\b|\$_(GET|POST|REQUEST|COOKIE|SERVER)\b|\brequest\.(args|form|values|json|GET|POST)\b|\bparams\.get\(|\b(?:\w+\.)?searchParams\.get\(|\bflask\.request\b|\br\.(URL\.Query|FormValue|PostFormValue)\b/;
const COMENTARIO = /^\s*(\/\/|#|\*|<!--|--\s)/;
const concatena = (l) => /[`'"]\s*\+\s*\w|\w\s*\+\s*[`'"]|\$\{/.test(l); // junta texto com variável, por + ou por ${…}
// f-string do Python/Ruby com variável dentro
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
const BUSCA = /\b(?:fetch|axios(?:\.\w+)?|got|request|https?\.get|http\.request|urllib\.request\.urlopen|requests\.(?:get|post))\s*\(/;

/** `https://api.servico.com/x?y=${dado}`: o servidor já está escolhido, quem manda o dado não muda o destino. */
const DONO_FIXO = /^\s*[fF]?(?:new\s+URL\s*\(\s*)?["'`]https?:\/\/[\w-]+(?:\.[\w-]+)+(?::\d+)?[/?#]/;

const SQL = /(?:\.|->)(?:query|execute|exec|raw|unsafe|prepare)\s*\(/;
const COMANDO = /(?:(?<![.\w$>])|\b(?:child_process|cp)\.)(?:exec|execSync|execFile|execFileSync|shell_exec|passthru)\s*\(/;

/** Servidor MCP: o argumento da ferramenta vem de uma IA, que lê texto de estranho. Não tem cara de req.body, mas é dado de fora. */
const MCP = /@modelcontextprotocol\/sdk|\bCallToolRequestSchema\b|\bfrom\s+(?:mcp\.server|fastmcp)\b|\bFastMCP\s*\(/;
const comandoMontado = (l) => { const d = destino(l, COMANDO); return /\$\{|["'`]\s*\+\s*\w|\w\s*\+\s*["'`]/.test(d); };

/** `const id = req.query.id` ou `const { id } = req.body`: os nomes que passam a carregar dado de fora. Conversão e conferência na mesma linha limpam. */
const LIMPA = /\b(?:Number|parseInt|parseFloat|Boolean|BigInt|int|float|intval|encodeURIComponent|basename|escape\w*|sanitiz\w*|DOMPurify)\s*[(.]|\.(?:parse|safeParse|validate|parseAsync)\s*\(|valid|schema|={2,3}|\?\s*["'\d]/i;
function carregam(l) {
  if (!FORA.test(l) || LIMPA.test(l)) return [];
  const solto = /^\s*(?:const|let|var)\s+(\w+)\s*(?::[^=]{1,40})?=\s*(?:await\s+)?(.{1,300})$/.exec(l) ?? /^\s*\$?(\w+)\s*:?=\s*(.{1,300})$/.exec(l);
  if (solto && FORA.exec(solto[2])?.index <= 2) return [solto[1]];
  const chaves = /^\s*(?:const|let|var)\s*\{([^{}]{1,300})\}\s*=\s*(?:await\s+)?(.{1,200})$/.exec(l);
  return chaves && FORA.exec(chaves[2])?.index === 0 ? chaves[1].split(",").map((x) => x.split("=")[0].split(":").pop().trim()).filter((x) => /^\w+$/.test(x)) : [];
}
const VALE_POR = 15;
/** Troca o nome da variável pela origem dela, para a linha valer como se o dado estivesse escrito ali. */
function comOrigem(l, vivos) {
  let r = l;
  for (const nome of vivos.keys()) r = r.replace(new RegExp(`(?<![.\\w$"'])\\$?${nome}\\b(?!\\s*:(?!:))`, "g"), "req.query.x");
  return r;
}

/** Cada regra: um ponto perigoso. Só vira aviso se a linha também tem dado de fora (ou o próprio padrão já garante). */
const REGRAS = [
  { id: "sql", pt: "Consulta ao banco montada juntando texto", en: "A database query built by joining text",
    conserto: t => t("Use consulta com parâmetro (? ou $1) e um teste que manda aspas e vírgula e recebe não.", "Use a parameterized query (? or $1) and a test that sends quotes and commas and gets refused."),
    hit: (l) => FORA.test(destino(l, SQL)) && (concatena(l) || interpola(l) || /["']\s*\.\s*\$/.test(l)) },
  { id: "comando", pt: "Comando do sistema montado com texto de fora", en: "A system command built from outside text",
    conserto: t => t("Passe os argumentos em lista (sem shell) e um teste que manda ; e | e recebe não.", "Pass arguments as a list (no shell) and a test that sends ; and | and gets refused."),
    hit: (l) => FORA.test(destino(l, COMANDO)) || /\bspawn(?:Sync)?\s*\(.*shell\s*:\s*true/.test(l) || /\bos\.system\s*\(/.test(l) || /subprocess\.[A-Za-z_]+\(.*shell\s*=\s*True/.test(l) },
  { id: "codigo", pt: "Texto de fora virando código (eval)", en: "Outside text turned into code (eval)",
    conserto: t => t("Nunca rode texto do usuário. Troque por uma lista de opções conhecidas.", "Never run user text. Replace it with a list of known choices."),
    exige: false, hit: (l) => /(?:(?<![.\w$]|\b(?:def|function)\s+)|\b(?:window|globalThis|self)\.)eval\s*\(\s*(?!\))/.test(l) || /new\s+Function\s*\(/.test(l) || /\bsetTimeout\s*\(\s*["'`]/.test(l) },
  { id: "arquivo", pt: "Caminho de arquivo vindo de fora", en: "A file path coming from outside",
    conserto: t => t("Confira que o caminho fica dentro da pasta (path.resolve + startsWith) e teste com ../../.", "Check the path stays inside the folder (path.resolve + startsWith) and test it with ../../."),
    hit: (l) => FORA.test(destino(l, ARQUIVO)) && !/basename|\bresolve\b|\broot\s*:/.test(l) },
  { id: "endereco", pt: "Endereço de busca vindo de fora (SSRF)", en: "A fetch address coming from outside (SSRF)",
    conserto: t => t("Aceite só uma lista de destinos conhecidos; nunca o endereço que o usuário manda.", "Allow only a known list of destinations; never the address the user sends."),
    hit: (l) => destino(l, BUSCA).split("\n").some((d) => FORA.test(d) && !DONO_FIXO.test(d)) },
  { id: "html", pt: "Texto de fora escrito como HTML (XSS)", en: "Outside text written as HTML (XSS)",
    conserto: t => t("Escreva como texto (textContent), não como HTML; se precisa de HTML, limpe antes e teste com <script>.", "Write it as text (textContent), not HTML; if you must, sanitize first and test it with <script>."),
    hit: (l) => /\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\(|dangerouslySetInnerHTML|\.insertAdjacentHTML\s*\(/.test(l) },
];

export function injecoes(proj, cfg, rel) {
  const g = t("Injeção", "Injection");
  const aceitos = cfg.aceitos ?? {};
  let achou = 0;
  for (const f of proj.arquivos) {
    if (!CODIGO.test(f) || DE_TESTE.test(f)) continue;
    const texto = proj.le(f);
    if (!texto || texto.length > 2_000_000) continue;
    const linhas = texto.split("\n"), mcp = MCP.test(texto), vivos = new Map();
    let noArquivo = 0;
    for (let i = 0; i < linhas.length && noArquivo < POR_ARQUIVO; i++) {
      let l = linhas[i];
      if (l.length > MAX_LINHA || COMENTARIO.test(l)) continue;
      for (const [n, ate] of vivos) if (i > ate || (new RegExp(`\\b${n}\\b`).test(l) && (/^\s*(?:\}?\s*else\s+)?if\b|\bassert|\bthrow\b/.test(l) || LIMPA.test(l) || new RegExp(`^\\s*\\$?${n}\\s*=[^=]`).test(l)))) vivos.delete(n);
      const novos = carregam(l);
      if (vivos.size) l = comOrigem(l, vivos);
      for (const n of novos) vivos.set(n, i + VALE_POR);
      const temFora = FORA.test(l);
      for (const r of REGRAS) {
        if (((r.exige === false || temFora) && r.hit(l)) || (mcp && r.id === "comando" && comandoMontado(l))) {
          const onde = `${f}:${i + 1}`;
          if (aceitos[`inj:${onde}`] || aceitos[`inj:${f}`]) break;
          rel.nota(g, `inj:${onde}`, t(r.pt, r.en), "avisa", onde, r.conserto(t), false, `inj:${r.id}`);
          noArquivo++; achou++;
          break; // uma linha, um aviso
        }
      }
    }
  }
  if (!achou) rel.nota(g, "injecao", t("Nenhum dado de fora cai direto num ponto perigoso", "No outside data reaches a dangerous spot directly"), "ok");
}
