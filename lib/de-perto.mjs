import { chamadas, foge } from "./acesso.mjs";
import { nomesDeFora } from "./comuns.mjs";
import { linhaDe } from "./trechos.mjs";

/** O que só se vê seguindo o dado de uma linha para outra: o nome sai do endereço aqui e cai no arquivo, na consulta ou na tela ali embaixo. */
const FOGE = /htmlspecialchars|htmlentities|esc_html|esc_attr|strip_tags|intval|\(int\)|number_format|\bdate\s*\(|\b(?:e|h|esc|escape|escapar|limpa|html|clean|purify)\s*\(/i;

/** `readfile($pasta . $_GET['arquivo'])`, mesmo quando o caminho é montado algumas linhas antes. */
export function arquivoDeFora(s, f) {
  if (!f.endsWith(".php") || !/\$_(?:GET|REQUEST|POST)\b/.test(s)) return [];
  const LE = "(?:readfile|file_get_contents|fopen|include|include_once|require|require_once|unlink|copy|rename|highlight_file|show_source)", r = [];
  const cuida = (n) => new RegExp(`(?:basename|realpath|in_array|preg_match|array_key_exists|isset\\s*\\(\\s*\\$\\w+\\s*\\[|ctype_\\w+|str_contains|strpos|pathinfo|intval)\\s*\\(?[^;\\n]{0,120}\\$${foge(n)}\\b`).test(s);
  for (const m of [...s.matchAll(/\$(\w{1,40})\s*=\s*([^;\n]{0,300}\$_(?:GET|REQUEST|POST)\s*\[[^\]\n]{1,60}\][^;\n]{0,200});/g)].slice(0, 100)) {
    if (/basename|realpath|intval|\(int\)|preg_replace|in_array|filter_var|hash|md5|\?\s*["']/i.test(m[2]) || cuida(m[1])) continue;
    const de = s.slice(m.index + m[0].length, m.index + m[0].length + 6000), a = new RegExp(`(?<![\\w>$])${LE}\\b\\s*\\(?[^;\\n]{0,160}\\$${foge(m[1])}\\b(?!\\s*\\[)`).exec(de);
    if (a) r.push({ linha: linhaDe(s, m.index + m[0].length + a.index), certo: true });
  }
  return r;
}

/** `ORDER BY $ordem` recebido como parâmetro: o `prepare` protege o valor, nunca o nome da coluna. */
export function ordemSolta(s, f) {
  if (!f.endsWith(".php") || !/ORDER\s+BY\s+[^"'\n]{0,80}[{$]/i.test(s)) return [];
  return [...s.matchAll(/"[^"]{0,2000}\bORDER\s+BY\s+[^"$]{0,80}\{?\$(\w{1,40})\b(?!\s*(?:->|\[))/gi)].slice(0, 50).filter((m) => {
    const n = foge(m[1]), antes = s.slice(0, m.index), i = Math.max(antes.lastIndexOf("function "), 0), dentro = antes.slice(i);
    if (!new RegExp(`function\\s+\\w*\\s*\\([^)]{0,400}\\$${n}\\b|\\$${n}\\s*=\\s*[^;\\n]{0,80}\\$_(?:GET|REQUEST|POST)`).test(dentro)) return false;
    return !new RegExp(`(?:in_array|preg_match|match|array_key_exists|isset|assert|switch)\\s*\\([^;]{0,200}\\$${n}\\b|\\$${n}\\s*={2,3}|\\$${n}\\s*=\\s*(?:(?!\\$_)[^;\\n]){0,120}(?:\\?|\\[|match|::|in_array)|\\$${n}\\s*=\\s*[^;\\n]{0,120}\\?\\s*(?!\\?)[^;?\\n]{1,60}:|(?:int|bool|[A-Z]\\w+)\\s+\\$${n}\\b`).test(dentro);
  }).map((m) => ({ linha: linhaDe(s, m.index + m[0].length), certo: false }));
}

const DE_GENTE = "nome|name|email|mensagem|message|comentario|comment|observac\\w*|queixa|descricao_cliente|assunto|subject|recado|bio|telefone|phone|motivo|endereco|address";
/** O texto que a pessoa escreveu no formulário sai cru na página, numa casa que sabe proteger e aqui esqueceu. */
export function saidaCrua(s, f) {
  if (!f.endsWith(".php") || f.endsWith(".blade.php") || !/<\?=|\becho\b/.test(s) || !/htmlspecialchars|htmlentities|\be\s*\(\s*\$|\bh\s*\(\s*\$/.test(s)) return [];
  return [...s.matchAll(/(?:<\?=|<\?php\s+echo)\s*([^?;]{1,200}?)\s*;?\s*\?>/g)].slice(0, 400)
    .filter((m) => new RegExp(`^(?:(?:nl2br|trim|ucfirst|ucwords|strtoupper|strtolower|mb_\\w+|stripslashes)\\s*\\(\\s*)*\\$\\w+(?:\\[\\s*["'](?:${DE_GENTE})["']\\s*\\]|->(?:${DE_GENTE})\\b(?!\\s*\\())[^$]*$`, "i").test(m[1]) && !FOGE.test(m[1]) && !/\?|===?/.test(m[1]))
    .map((m) => ({ linha: linhaDe(s, m.index), certo: false }));
}

const QUEBRA = /\s{0,40}\.replace(?:All)?\(\s*(?:\/\(?(?:\\r\??)?\\n\)?\+?\/g?|["'`](?:\\r)?\\n["'`])\s*,\s*["'`]<br\s*\/?>["'`]\s*\)/;
/** Trocar a quebra de linha por `<br>` diz que aquilo era texto comum: o resto do que a pessoa escreveu vira HTML junto. */
export function textoComQuebra(s, f) {
  if (!/\.(?:[jt]sx|vue|svelte|[mc]?js|ts)$/.test(f) || !QUEBRA.test(s) || /DOMPurify|sanitiz|escapeHtml|\bescapa\w*\(|\bxss\b|&lt;/i.test(s)) return [];
  return [...s.matchAll(/__html\s*:\s*([^{}\n]{1,160})|\bv-html="([^"\n]{1,160})"|\{@html\s+([^{}\n]{1,160})\}|\.innerHTML\s*\+?=\s*([^;\n]{1,160})/g)].slice(0, 100)
    .filter((m) => { const v = m.slice(1).find(Boolean); return QUEBRA.test(v) && /^[\w$.?![\]]+$/.test(v.replace(QUEBRA, "").trim()); })
    .map((m) => ({ linha: linhaDe(s, m.index), certo: false }));
}

/** `const roda = promisify(exec)`: o comando muda de nome, e o texto do visitante continua dentro dele. */
export function comandoComApelido(s, f) {
  if (!/\.[mc]?[jt]s$/.test(f)) return [];
  const apelidos = [...s.matchAll(/\b(?:const|let|var)\s+(\w{1,40})\s*=\s*(?:\w+\.)?promisify\s*\(\s*(?:\w+\.)?exec\s*\)/g)].map((m) => m[1]); if (!apelidos.length) return [];
  const { todos } = nomesDeFora(s, f), DE_FORA = `(?:req|request|ctx|c)\\.(?:query|body|params)\\b|searchParams\\.get${todos.length ? `|(?<![\\w.$])(?:${todos.map(foge).join("|")})(?![\\w$])` : ""}`;
  return [...s.matchAll(new RegExp(`(?<![\\w.$])(?:${apelidos.join("|")})\\s*\\(\\s*(?:\`[^\`]{0,600}\\$\\{\\s*(?:${DE_FORA})|["'][^"'\\n]{0,400}["']\\s*\\+\\s*(?:${DE_FORA}))`, "g"))].slice(0, 20).map((m) => ({ linha: linhaDe(s, m.index), certo: true }));
}

/** CORS que devolve a origem de quem pediu por uma função que diz sim para todos. */
export const corsQueAceita = (s) => /credentials\s*:\s*true/.test(s) && chamadas(s, /\b(?:cors|register)\s*\(/g).some((c) => /\bcors\b/i.test(c) && /\bcredentials\s*:\s*true\b/.test(c)
  && (/\borigin\s*:\s*(?:async\s*)?\(?\s*(\w+)\s*,\s*(\w+)\s*\)?\s*=>\s*\{?\s*(?:return\s+)?\2\s*\(\s*null\s*,\s*(?:true|\1\b\s*(?:(?:\?\?|\|\|)\s*(?:false|true|["'][^"']*["'])\s*)?)\)/.test(c) || /\borigin\s*:\s*\(?\s*(\w+)\s*\)?\s*=>\s*(?:\1|true)\s*[,}]/.test(c)));

const FICHA = /["'](?:cpf|telefone|celular|phone|email|queixa|endereco|address|senha|password)["']/i;
/** O formulário inteiro escrito no registro: o arquivo cresce com CPF e telefone de todo mundo. */
export function pessoaNoRegistro(s, f) {
  if (!f.endsWith(".php") || !/\$_(?:POST|REQUEST)\b/.test(s)) return 0;
  const direto = /(?:->(?:info|debug|notice|warning|error|critical|log)|\berror_log|\bfile_put_contents)\s*\([^;]{0,300}\$_(?:POST|REQUEST)\b(?!\s*\[)/.exec(s); if (direto) return linhaDe(s, direto.index);
  for (const m of [...s.matchAll(/->(?:info|debug|notice|warning|error|critical)\s*\([^;\n]{0,200},\s*\$(\w{1,40})\s*\)|\berror_log\s*\(\s*(?:json_encode|print_r|var_export)\s*\(\s*\$(\w{1,40})\b/g)].slice(0, 50)) {
    const n = foge(m[1] ?? m[2]); if (new RegExp(`\\$${n}\\s*\\[[^\\]\\n]{1,40}\\]\\s*=\\s*[^;\\n]{0,120}\\$_(?:POST|REQUEST)|\\$${n}\\s*=\\s*\\$_(?:POST|REQUEST)\\s*;|\\$${n}\\s*=\\s*(?:array_map|filter_input_array)\\s*\\(`).test(s) && FICHA.test(s)) return linhaDe(s, m.index);
  }
  return 0;
}

/** Página montada em PHP ou componente que proíbe ampliar com os dedos. */
export function zoomTravado(s, f) {
  if (/(^|\/)(?:src\/)?app\/.*(?:layout|page)\.[jt]sx?$/.test(f)) { const m = /\bviewport\b[^=\n]{0,40}=\s*\{[^{}]{0,300}\b(?:userScalable\s*:\s*(?:false|["']no["'])|maximumScale\s*:\s*1(?:\.0)?\s*[,}\n])/.exec(s); return m ? linhaDe(s, m.index) : 0; }
  if (!/\.(?:php|erb|ejs|hbs|twig|jinja2?|astro|svelte|vue|[jt]sx|njk|liquid)$/i.test(f)) return 0;
  const m = /<meta\b[^<>]{0,100}\bname=["']viewport["'][^<>]{0,200}(?:user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*1(?:\.0)?\b(?!\.?\d))/i.exec(s); return m ? linhaDe(s, m.index) : 0;
}

/** Botão com altura travada abaixo de 24 px no CSS: aparece também nas telas que só abrem com login. */
export function botaoBaixo(s, f) {
  if (!/\.(?:css|scss|less)$/i.test(f)) return null;
  for (const m of [...s.matchAll(/([^{}]{1,300})\{([^{}]{0,2000})\}/g)].slice(0, 5000)) {
    if (!/(?:^|[\s,>+~])(?:button|\.(?:btn|botao|button)[\w-]*)\s*$/i.test(m[1].split(",").at(-1)) || /switch|toggle|check|radio|badge|icon|close|fechar|dot|slider|handle|resize/i.test(m[1])) continue;
    const h = /(?:^|[;\s])height\s*:\s*(\d{1,2}(?:\.\d+)?)px/i.exec(m[2]); if (h && +h[1] >= 8 && +h[1] < 24 && !/min-height|position\s*:\s*absolute/i.test(m[2])) return [linhaDe(s, m.index + m[1].length), `${h[1]}px`];
  }
  return null;
}

/** A página está no mapa do site e, ao mesmo tempo, pede para não aparecer na busca. */
export function noMapaEEscondida(proj, paginas) {
  const mapa = proj.arquivos.filter((f) => /(^|\/)sitemap[\w-]*\.xml$/i.test(f)).map((f) => proj.texto(f) ?? "").join("\n"); if (!mapa) return [];
  const nu = (p) => p.replace(/\.html?$/i, "").replace(/(^|\/)index$/i, "$1").replace(/^\/+|\/+$/g, ""), locs = [...mapa.matchAll(/<loc>\s*https?:\/\/[^/<\s]+([^<\s]*)\s*<\/loc>/gi)].slice(0, 20_000).map((m) => nu(m[1].split(/[?#]/)[0]));
  const tem = new Set(locs), r = [];
  for (const [f, s] of paginas) {
    const m = /<meta\b[^<>]{0,80}\bname=["'](?:robots|googlebot)["'][^<>]{0,120}\bnoindex\b/i.exec(s.replace(/<!--[^]*?-->/g, (x) => " ".repeat(x.length))); if (!m) continue;
    const partes = nu(f).split("/"); if (partes.some((_, i) => tem.has(partes.slice(i).join("/")) && partes.slice(i).join("/")) || (nu(f) === "" && tem.has(""))) r.push(`${f}:${linhaDe(s, m.index)}`);
  }
  return r;
}

const VERBO = "tirar|retirar|remover|apagar|desligar|esconder|voltar ao normal|remove|delete|take down|turn off|expires?|sai do ar|vale at[eé]|v[aá]lido at[eé]";
/** O comentário que marcou a própria data de saída, e a data já passou. Sem o ano escrito, só conta o que venceu nos últimos quatro meses. */
export function prazoVencido(s, f, hoje = new Date()) {
  if (!/\.(?:html?|[mc]?[jt]sx?|vue|svelte|astro|php|css|scss|py|rb|liquid)$/i.test(f)) return null;
  const re = new RegExp(`(?:<!--|/\\*|//|#)[^\\n]{0,200}?\\b(?<!antes de |before )(?:${VERBO})\\b[^\\n.;()]{0,40}?\\b(?:(?:em|dia|at[eé]|depois de|ap[oó]s|on|after|by|until)\\s+)?(?:(20\\d\\d)-(\\d\\d)-(\\d\\d)|(\\d{1,2})/(\\d{1,2})(?:/(20\\d\\d|\\d\\d))?)(?![\\d/])`, "gi");
  for (const m of [...s.matchAll(re)].slice(0, 200)) {
    const semAno = !m[1] && !m[6], ano = +(m[1] ?? (m[6] ? m[6].padStart(4, "20") : hoje.getFullYear())), mes = +(m[2] ?? m[5]), dia = +(m[3] ?? m[4]); if (!(mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31)) continue;
    const conta = (a) => (hoje - new Date(a, mes - 1, dia + 1)) / 86_400_000, passou = semAno && conta(ano) < 0 ? conta(ano - 1) : conta(ano); if (passou > 0 && passou < (semAno ? 120 : 3650) && !/https?:$/.test(s.slice(Math.max(0, m.index - 6), m.index))) return [linhaDe(s, m.index), m[0].replace(/^(?:<!--|\/\*|\/\/|#)\s*/, "").slice(-70)];
  }
  return null;
}

const PAPEL = "Barbeir[oa]|Profissional|Atendente|M[eé]dic[oa]|Doutora?|Professora?|Cliente|Produto|Servi[cç]o|Item|Plano|Membro|Pessoa|Fulan[oa]|Funcion[aá]ri[oa]|Im[oó]vel|Quarto|Depoimento|Team Member|Member|Customer|Product|Service|Employee|Barber|Doctor";
/** "Barbeiro 1, Barbeiro 2": a IA deixou o lugar marcado, e a pessoa publica sem trocar. */
export function dadoDeExemplo(s, f) {
  if (/(?:^|\/)(?:readme|leia-?me|changelog|contributing|docs?|exemplos?|examples?|seeds?|demo|stories)(?:[/._-]|$)|\.(?:stories|sql|test|spec)\b|(?:^|[/._-])(?:seed|exemplo|example|sample|mock|fixture)s?[/._-]/i.test(f)) return null;
  if (/\.(?:[mc]?[jt]sx?|json|ya?ml|html?|vue|svelte|astro|php)$/i.test(f)) for (const m of s.matchAll(new RegExp(`(?:\\b(?:nome|name|titulo|title)["']?\\s*(?::|=>)\\s*["'\`]|<(?:h[2-5]|strong|b|p|span|td|li)\\b[^<>]{0,200}>\\s*)(${PAPEL}) 1\\s*(?=["'\`<])`, "gi"))) if (new RegExp(`${m[1]} 2\\s*["'\`<]`, "i").test(s.slice(m.index, m.index + 20_000))) return [linhaDe(s, m.index), `${m[1]} 1, ${m[1]} 2`];
  if (!/\.(?:md|txt|json|ya?ml|[mc]?[jt]s|php|toml)$/i.test(f)) return null;
  const vagos = [...s.matchAll(/(?<![\w|-])(?:PREENCHER|PREENCHA|A PREENCHER|FILL_ME|FILL ME IN|TO BE FILLED)(?![\w|-])/g)]; return vagos.length >= 3 ? [linhaDe(s, vagos[0].index), `${vagos[0][0]} ×${vagos.length}`] : null;
}
