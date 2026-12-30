// Os erros mais comuns de sistema pequeno feito com IA, achados numa prova às cegas: 20 falhas que a ferramenta nunca tinha visto.
// Mesma lei de lib/acesso.mjs: só acusa o que está escrito no arquivo, e cada um tem o par certo em testes/prova-cega.test.mjs.
import { chamadas, corpo, foge, NO_SERVIDOR } from "./acesso.mjs";
import { daUrl } from "./golpes.mjs";
import { textosDaRota } from "./rotas-python.mjs";

const PEDIDO_JS = /\b(?:req|request)\.(?:query|body|params|cookies)\b|\bc\.req\.(?:query|param)\s*\(|\bsearchParams\.get\s*\(|\bgetQuery\s*\(/;
const PEDIDO_PY = /\brequest\.(?:GET|POST|args|form|values|json|query_params|cookies|data|get_json)\b/;
const PEDIDO_PHP = /\$_(?:GET|POST|REQUEST|COOKIE)\b|\$request->(?:input|query|get|post)\s*\(|\brequest\(\s*["']/;
const TROCA = /\b(?:Number|parseInt|parseFloat|Boolean|BigInt|int|float|intval|floatval|escape\w*|html\.escape|htmlspecialchars|htmlentities|sanitiz\w*|DOMPurify|bleach|quote\w*|encodeURIComponent|randomUUID|uuid\w*)\s*[(.]|\.(?:parse|safeParse|validate\w*|isdigit)\s*\(/i;
/** Nomes que carregam o que o visitante mandou e que ninguém conferiu nem converteu no arquivo. */
export function nomesDeFora(s, f) {
  const py = f.endsWith(".py"), php = f.endsWith(".php"), PEDIDO = py ? PEDIDO_PY : php ? PEDIDO_PHP : PEDIDO_JS, r = new Set(), diretos = new Set();
  if (py) for (const n of textosDaRota(s)) { r.add(n); diretos.add(n); }
  if (!r.size && !PEDIDO.test(s) && !corpo(s).campos.length) return { todos: [], diretos };
  if (!py && !php) for (const n of corpo(s).campos) { r.add(n); diretos.add(n); }
  const atrib = py ? /^[ \t]*(\w{1,40})[ \t]*(?::[ \t]*\w{1,20}[ \t]*)?=(?!=)[ \t]*([^\n]{1,300})$/gm : php ? /^[ \t]*\$(\w{1,40})[ \t]*=(?!=)[ \t]*([^\n]{1,300})$/gm : /\b(?:const|let|var)\s+(\w{1,40}|\{[^{}]{1,300}\})\s*(?::[^=\n]{1,40})?=(?!=)\s*([^\n]{1,300})/g;
  for (const [, alvo, valor] of s.matchAll(atrib)) {
    if (r.size > 60 || TROCA.test(valor)) continue;
    const v = valor.replace(/\w\[[^\]]{0,80}\]/g, (x) => (PEDIDO.test(valor) ? x : "x")), onde = PEDIDO.exec(v)?.index ?? -1;
    if (alvo[0] === "{") { if (onde === 0) for (const c of alvo.slice(1, -1).split(",")) { const n = c.split("=")[0].split(":").pop().trim(); if (/^\w+$/.test(n)) { r.add(n); diretos.add(n); } } continue; }
    if (onde >= 0 && onde <= 12) { r.add(alvo); diretos.add(alvo); }
    // `f"%{termo}%"` e `termo.trim()` continuam sendo o texto do visitante; o resultado de uma função qualquer, não.
    else if ([...r].some((n) => new RegExp(`^\\$?${n}(?:\\.(?:trim|strip|lower|toLowerCase|toString)\\(\\))?\\s*;?$|^[fF]?["'\`][^"'\`]{0,60}\\{\\$?${n}\\}`).test(v.trim()))) r.add(alvo);
  }
  // Conferido numa lista, por padrão ou por comparação de tipo: deixa de ser texto livre.
  const todos = [...r].filter((n) => !new RegExp(`(?:includes|has|test|in_array|fullmatch|match|isdigit|isNaN|isInteger)\\(\\s*(?:\\w+,\\s*)?\\$?${n}\\b|\\b${n}\\s+(?:not\\s+)?in\\s+|\\b${n}\\.(?:isdigit|isalnum|match|isalpha)\\(|\\b\\w+\\[\\s*\\$?${n}\\s*\\]|\\$?\\b${n}\\s*=\\s*(?:\\w+\\.)?(?:escape|sanitiz|htmlspecialchars|int|Number|parseInt|quote)`, "i").test(s));
  return { todos, diretos };
}

const VERBO = /\b(?:select\s[\s\S]{1,600}?\sfrom\s|insert\s+into\s|update\s+[\w".`]+\s+set\s|delete\s+from\s)/i;
const linhaDe = (s, i) => s.slice(0, i).split("\n").length;
/** Os textos montados do arquivo: crase no JS; f"..." (inclusive em pedaços seguidos) e aspas triplas no Python; aspas duplas no PHP. */
function textos(s, f) {
  if (f.endsWith(".py")) return [...s.matchAll(/(?:\b[rR]?[fF](?:"""[\s\S]{0,4000}?"""|'''[\s\S]{0,4000}?'''|"[^"\n]{0,600}"|'[^'\n]{0,600}')|(?<=["'][ \t]*\n?[ \t]*)"[^"\n]{0,600}")(?:\s*\n?\s*[rRfF]{0,2}(?:"[^"\n]{1,600}"|'[^'\n]{1,600}'))*/g)];
  if (f.endsWith(".php")) return [...s.matchAll(/"[^"]{1,3000}"/g)];
  return [...s.matchAll(/`[^`]{1,4000}`/g)].filter((m) => !/(?:\b(?:sql|query|join|html|css|gql)\w*|\.\w*sql\w*|\braw)(?:<[^`<>]{0,60}>)?\s*$/i.test(s.slice(Math.max(0, m.index - 80), m.index)));
}
const dentro = (n, f) => (f.endsWith(".php") ? `\\{?\\$${n}\\b(?!->)` : f.endsWith(".py") ? `\\{\\s*${n}\\s*(?:![rs])?\\}` : `\\$\\{\\s*${n}(?:\\s*(?:\\|\\||\\?\\?)\\s*["'][^"']{0,20}["'])?\\s*\\}`);

/** Consulta montada em mais de uma linha, ou guardada numa variável antes de rodar. Só trava com o texto do visitante entre aspas e sem nada no caminho. */
export function consultaMontada(s, f) {
  if (!/\.(?:py|php|[mc]?[jt]sx?)$/.test(f) || !/(?:\.|->|::)(?:query|execute|exec|raw|unsafe|prepare|\$queryRawUnsafe|\$executeRawUnsafe|select|statement|whereRaw|all|get|run)\s*\(|mysqli_query|\$queryRawUnsafe/.test(s)) return [];
  const { todos, diretos } = nomesDeFora(s, f), achados = [];
  // O pedido escrito dentro da própria consulta, sem passar por um nome: `where nome = '${req.query.nome}'` numa linha só dela.
  if (/\.[mc]?[jt]sx?$/.test(f)) for (const m of textos(s, f)) {
    if (!m[0].includes("\n") || !VERBO.test(m[0])) continue;
    const cru = [...m[0].matchAll(/(['"]%?)?\$\{([^{}]{1,200})\}/g)].filter((x) => /^\s*(?:(?:req|request)\.(?:query|body|params|cookies)\b|c\.req\.(?:query|param)\s*\(|searchParams\.get\s*\()/.test(x[2]) && !TROCA.test(x[2]) && !/[?=]/.test(x[2].replace(/\?\.|\?\?/g, "")));
    if (cru.length) achados.push({ linha: linhaDe(s, m.index + cru[0].index), certo: cru.some((x) => x[1]) });
  }
  if (!todos.length) return achados;
  for (const m of textos(s, f)) {
    if (!VERBO.test(m[0].replace(/["']\s*\n\s*[rf]{0,2}["']/gi, " "))) continue;
    const n = todos.find((x) => new RegExp(dentro(foge(x), f)).test(m[0]));
    if (n) achados.push({ linha: linhaDe(s, m.index), na: linhaDe(s, m.index + new RegExp(dentro(foge(n), f)).exec(m[0]).index), certo: diretos.has(n) && new RegExp(`['"]%?${dentro(foge(n), f)}%?['"]`).test(m[0].slice(1, -1)) });
  }
  // "SELECT ... '" + nome + "'" guardado numa variável: o texto em pedaços, somado com + ou com ponto.
  const soma = f.endsWith(".php") ? "\\.\\s*\\$" : "\\+\\s*";
  for (const m of s.matchAll(/(["'])((?:(?!\1)[^\n]){6,600})\1(?=\s*[.+]\s*[$\w])/g)) {
    if (!VERBO.test(`${m[2]} `)) continue;
    const resto = s.slice(m.index + m[0].length, m.index + m[0].length + 80), n = todos.find((x) => new RegExp(`^\\s*${soma}${foge(x)}\\b(?!${f.endsWith(".php") ? "->" : "\\s*[(.]"})`).test(resto));
    if (n) achados.push({ linha: linhaDe(s, m.index), certo: diretos.has(n) && /['"]%?$/.test(m[2]) });
  }
  return achados;
}

/** A página devolvida leva o texto do visitante no meio do HTML. */
export function paginaMontada(s, f) {
  const py = f.endsWith(".py");
  if (!/\.(?:py|[mc]?[jt]s)$/.test(f) || !(py ? /\bHttpResponse\s*\(|\bHTMLResponse\s*\(|@\w+\.route\s*\(/ : /\bres\.(?:send|end|write)\s*\(|text\/html|\bc\.html\s*\(/).test(s)) return [];
  const { todos } = nomesDeFora(s, f);
  return !todos.length ? [] : textos(s, f).filter((m) => /<(?:!doctype|html|body|h\d|p|div|span|b|title|li|a|strong|td|pre|script)\b[^<]{0,300}/i.test(m[0]) && todos.some((n) => new RegExp(dentro(foge(n), f)).test(m[0])))
    .filter((m) => {
      const antes = s.slice(Math.max(0, m.index - 120), m.index), guarda = (py ? /(\w+)\s*=\s*\(?\s*$/ : /\b(?:const|let|var)\s+(\w+)\s*=\s*$/).exec(antes)?.[1];
      const saida = py ? "(?:HttpResponse|HTMLResponse)\\s*\\(\\s*(?:content\\s*=\\s*)?|return\\s+" : "(?:\\bres|\\breply)\\.(?:status\\(\\d+\\)\\.)?(?:send|end|write)\\s*\\(\\s*|new\\s+Response\\s*\\(\\s*|\\bc\\.html\\s*\\(\\s*";
      return new RegExp(`(?:${saida})\\(?\\s*$`).test(antes) || (guarda && new RegExp(`(?:${saida})${guarda}\\b`).test(s));
    }).map((m) => ({ linha: linhaDe(s, m.index), certo: false }));
}

/** Comentário, avaliação ou mensagem de visitante mostrado como HTML. Texto do blog do próprio dono é outro caso. */
export function comentarioComoHtml(s, f) {
  if (!/\.(?:[jt]sx|vue|svelte|blade\.php|html?|twig|jinja2?|ejs)$/.test(f) || /sanitiz|DOMPurify|\bxss\b|escapeHtml|rehype|highlight|shiki|prism|katex|mermaid/i.test(s)) return [];
  const GENTE = /coment[aá]rio|comments?\b|(?<![a-z])reviews?\b|avalia[cç]|depoimento|testimonial|recado|guestbook/i;
  return [...s.matchAll(/dangerouslySetInnerHTML=\{\{\s*__html\s*:\s*([^{}\n]{1,120})\}\}|\bv-html="([^"\n]{1,120})"|\{@html\s+([^{}\n]{1,120})\}|\{!!\s*([^{}!\n]{1,120})!!\}|\{\{\s*([\w.]{1,100})\s*\|\s*(?:safe|raw)\s*\}\}|<%-\s*([\w.]{1,100})\s*%>/g)]
    .filter((m) => { const v = m.slice(1).find(Boolean).trim(); return /^[\w$.?[\]>-]+$/.test(v) && !/(?:html|safe|clean|limpo|seguro|rendered)$/i.test(v) && (GENTE.test(v) || GENTE.test(f.split("/").pop())); })
    .map((m) => ({ linha: linhaDe(s, m.index), certo: false }));
}

/** `decode` só abre o crachá; quem confere é `verify`. */
export const crachaLido = (s, f) => /\.[mc]?[jt]s$/.test(f) && /\b(?:jwt|jsonwebtoken|jose)\.decode\s*\(|\b(?:jwtDecode|jwt_decode|decodeJwt)\s*\(/.test(s)
  && !/verif|jwks|introspect|getUser|getClaims|createRemoteJWKSet/i.test(s) && /\bnext\s*\(\s*\)|NextResponse\.next/.test(s) && /\b40[13]\b/.test(s) && /headers|cookies/.test(s);

const DE_LOGIN = /^(?:(?:user|usuario|usu|membro|member|cliente|customer|aluno|student|account|conta|profile|perfil)(?:[_-]?id)?|uid|role|cargo|is[_-]?admin|admin|logged(?:[_-]?in)?|logado)$/i;
/** O número da pessoa solto no cookie, sem assinatura: basta trocar o número para virar outra. */
export function cookieSolto(s, f) {
  if (!/\.(?:[mc]?[jt]s|py|php)$/.test(f) || (/\.[mc]?[jt]s$/.test(f) && !NO_SERVIDOR(s, f) && !/\bapp\.(?:get|post|use)\s*\(/.test(s)) || /signed|verify|decrypt|unseal|hmac|jwt|unsign|iron-session|getUser|getSession|\bauth\s*\(/i.test(s)) return false;
  return [...s.matchAll(/(?<![\w$])\$?(\w{1,40})\s*=\s*[^;\n]{0,60}?(?:(?:cookies|cookieStore|cookieJar|jar)(?:\(\))?\)?\??\.get\(\s*["']([\w-]{2,40})["']\s*\)|\bcookies\.(\w{2,40})\b|\bcookies\[\s*["']([\w-]{2,40})["']\s*\]|request\.COOKIES\.get\(\s*["']([\w-]{2,40})["']|\$_COOKIE\[\s*["']([\w-]{2,40})["']\s*\])/g)]
    .some((m) => DE_LOGIN.test(m[2] ?? m[3] ?? m[4] ?? m[5] ?? m[6] ?? "") && new RegExp(`\\bwhere\\s*:\\s*\\{[^}]{0,200}\\b${m[1]}\\b|\\.eq\\([^()]{1,60},\\s*${m[1]}\\b|\\[[^\\]\\n]{0,80}\\b${m[1]}\\b[^\\]\\n]{0,80}\\]\\s*\\)|\\b${m[1]}\\b\\s*={2,3}\\s*["'](?:admin|true|1)["']|\\b(?:filter|get|filter_by)\\([^()\\n]{0,80}=\\s*${m[1]}\\b`).test(s));
}

const SENHA = "(?:[\\w$>.\\[\\]\"'-]{0,40}(?:password|passwd|senha)\\b)";
/** MD5 e SHA-1 foram feitos para ser rápidos: quem pega o banco testa bilhões de senhas por segundo. */
export const senhaRapida = (s) => !/pwned|hibp|bcrypt|argon2|scrypt|pbkdf2|digest\s+auth|wp_hash/i.test(s)
  && new RegExp(`\\bhashlib\\.(?:md5|sha1|sha256)\\(\\s*\\(?${SENHA}|\\bcreateHash\\(\\s*["'](?:md5|sha1|sha256)["']\\s*\\)\\s*\\.update\\(\\s*${SENHA}|(?<![\\w>:$])(?:md5|sha1)\\(\\s*\\$?${SENHA}|\\bhash\\(\\s*["'](?:md5|sha1|sha256)["']\\s*,\\s*\\$?${SENHA}`, "i").test(s);

/** O código de trocar a senha vai para a caixa de entrada do dono da conta, nunca na resposta a quem pediu. */
export function codigoNaResposta(s) {
  const ASSUNTO = /reset.{0,12}(?:password|senha)|(?:password|senha).{0,12}reset|forgot|esqueci|recupera|redefin/i;
  if (!ASSUNTO.test(s)) return false;
  // Arquivo comprido fala de várias coisas: o assunto tem de estar perto de onde o código nasce, não a quinhentas linhas dali.
  const nomes = [...s.matchAll(/\$?\b(\w*(?:token|codigo|code|otp|link)\w*)\s*=\s*[^;\n]{0,60}?(?:Str::random|random_bytes|random_int|bin2hex|randomBytes|randomUUID|randomInt|Math\.random|nanoid|secrets\.|uuid4|uuidv4|get_random_string)/gi)].filter((m) => s.length < 8000 || ASSUNTO.test(s.slice(Math.max(0, m.index - 3000), m.index + 3000))).map((m) => foge(m[1]));
  return nomes.some((n) => chamadas(s, /(?:\bres(?:\.status\(\d+\))?|\bResponse|\bNextResponse|\breply|\bc|(?<=response\(\)\s{0,20})-)(?:\.|>)json\s*\(|\bjsonify\s*\(|\bJsonResponse\s*\(/g).some((c) => new RegExp(`(?:[{,\\[]\\s*|=>\\s*|:\\s*)\\$?${n}\\s*[,}\\]\\n]`).test(c.replace(/NODE_ENV[^,}]{0,80}/g, "")))
    || new RegExp(`\\breturn\\s+\\{[^{}]{0,200}["']\\w+["']\\s*:\\s*${n}\\s*[,}]`).test(s));
}

const DINHEIRO = /^(?:preco|price|valor|total|amount|subtotal|desconto|discount|unit_?price|valor_?total|total_?price|total_?amount|preco_?unitario|total_?(?:em_?)?(?:centavos|cents)|(?:preco|price|amount|valor)_?(?:centavos|cents))$/i;
const PEDIDO_DE_COMPRA = "(?:pedidos?|orders?|compras?|purchases?|vendas?|sales?|checkouts?)";
/** O pedido é gravado com o preço que o navegador mandou. */
export function precoNoPedido(s, f) {
  if (!NO_SERVIDOR(s, f) || /admin|doac|donat|gorjeta|\btip\b|import|sync|webhook/i.test(f) || /isAdmin|requireAdmin|role\s*[!=]==?/i.test(s)) return false;
  const { campos, inteiro } = corpo(s), nomes = campos.filter((n) => DINHEIRO.test(n));
  for (const b of inteiro) for (const m of s.matchAll(new RegExp(`\\b${foge(b)}\\.(\\w+)\\b`, "g"))) if (DINHEIRO.test(m[1])) nomes.push(`${b}.${m[1]}`);
  if (!nomes.length) return false;
  const usa = (n) => new RegExp(`(?<![.\\w$])${foge(n).replace(/\./g, "\\.")}\\b(?!\\s*:)`), filhos = [...nomes];
  for (const [, n, v] of s.matchAll(/\b(?:const|let|var)\s+(\w+)\s*=\s*([^;\n]{1,200})/g)) if (nomes.some((x) => usa(x).test(v)) && !/await|find|select/i.test(v)) filhos.push(n);
  // Se o arquivo compara o que veio com o preço do banco, está conferido.
  if (nomes.some((n) => new RegExp(`[!=]==?\\s*(?:Number\\(\\s*)?${foge(n)}\\b|\\b${foge(n)}\\)?\\s*[!=]==?\\s*\\w+[.(]`).test(s))) return false;
  const alvos = [...chamadas(s, new RegExp(`\\b${PEDIDO_DE_COMPRA}\\.(?:create|insert|insertOne)\\s*\\(|\\.from\\(\\s*["']${PEDIDO_DE_COMPRA}["']\\s*\\)\\s*\\.insert\\s*\\(|\\binsert\\(\\s*${PEDIDO_DE_COMPRA}\\s*\\)\\s*\\.values\\s*\\(`, "gi")),
    ...[...s.matchAll(new RegExp(`\\.from\\(\\s*["']${PEDIDO_DE_COMPRA}["']\\s*\\)\\s*\\.insert\\(([\\s\\S]{0,800}?)\\)|\\.values\\(([\\s\\S]{0,800}?)\\)`, "gi"))].filter((m) => m[1] || new RegExp(`insert\\(\\s*${PEDIDO_DE_COMPRA}\\s*\\)`, "i").test(s)).map((m) => m[1] ?? m[2]),
    ...chamadas(s, /\.(?:query|execute)\s*\(/g).filter((c) => new RegExp(`insert\\s+into\\s+"?${PEDIDO_DE_COMPRA}\\b`, "i").test(c))];
  return alvos.some((c) => filhos.some((n) => usa(n).test(c)));
}

const PAGO = /\b(?:status|situacao|payment_?status|pago|paid|is_?paid)["']?\s*(?::|=)\s*(?:["'](?:pago|paga|paid|approved|aprovado|confirmado|active|ativa|ativo)["']|true\b)/i;
const PROVA = /signature|(?:headers?|x-)[^\n]{0,60}assinatura|assinatura[^\n]{0,60}(?:headers?|hmac)|(?:confer|verific|valid)\w*assinatura|assinatura\w*(?:confer|valid|recebid|esperad)|hmac|constructEvent|timingSafe|svix|secret|segredo|token|authoriz|\bfetch\s*\(|axios|\.retrieve\s*\(|\bpayments?\.(?:get|find)|gateway|provedor|provider|psp|stripe|mercado_?pago|asaas|pagar\.?me|efi|gerencianet|verif|admin|\brole\b|cargo|permiss|staff|equipe|operador|cron/i;
/** O cliente chama a rota, manda o número do pedido e ele vira "pago". Ninguém perguntou a quem cobra. */
export function pagoSemProva(s, f) {
  if (!NO_SERVIDOR(s, f) || PROVA.test(s) || /admin|backoffice|painel/i.test(f)) return false;
  if (!/\b(?:pix|pagament|payment|pago|paid|cobranca|checkout)/i.test(s) || !corpo(s).campos.concat(corpo(s).inteiro).length) return false;
  const de = [...corpo(s).campos, ...corpo(s).inteiro].map(foge).join("|");
  // Ou o próprio pedido diz qual é o estado, e "pago" é um dos aceitos.
  if (corpo(s).campos.includes("status") && /["'](?:pago|paid)["']/.test(s) && chamadas(s, new RegExp(`\\b${PEDIDO_DE_COMPRA}\\.update\\s*\\(`, "gi")).some((c) => /\bdata\s*:\s*\{[^{}]{0,200}\bstatus\s*[,}]/.test(c))) return true;
  return chamadas(s, /\.(?:update|updateOne|updateMany|query|execute|set)\s*\(/g).some((c) => PAGO.test(c) && (/^\.(?:query|execute)/.test(c) ? /\bupdate\s/i.test(c) : true) && (new RegExp(`\\b(?:${de})\\b`).test(c) || new RegExp(`\\.eq\\([^()]{1,60},\\s*(?:${de})\\b`).test(s)));
}

/** Entrar como alguém pelo número que veio no cabeçalho ou no pedido, sem senha. */
export const entraPeloNumero = (s) => { const n = [...s.matchAll(/\$(\w{1,40})\s*=\s*(?:\(int\)\s*)?\$request->(?:header|input|query|cookie|get)\(/g)].map((m) => m[1]);
  return /(?:loginUsingId|onceUsingId)\(\s*\$request->/.test(s) || (n.length > 0 && new RegExp(`(?:loginUsingId|onceUsingId)\\(\\s*\\$(?:${n.join("|")})\\b`).test(s) && !/hasValidSignature|hash_equals|Hash::check|decrypt|token|signed|abort_unless|isLocal|environment\(/i.test(s)); };

/** A senha vai para o banco do jeito que foi digitada. Quando o modelo cifra sozinho antes de gravar, o projeto inteiro mostra isso. */
export function senhaCrua(s, f, { modeloCifra = false } = {}) {
  if (modeloCifra || !NO_SERVIDOR(s, f) || /hash|bcrypt|argon|scrypt|pbkdf|crypt|cifra|signUp|createUser|\bauth\.|better-auth|clerk|firebase/i.test(s)) return false;
  const nomes = corpo(s).campos.filter((n) => /^(?:senha|password|passwd)$/i.test(n)).map(foge);
  for (const b of [...corpo(s).inteiro.map(foge), "req\\.body"]) nomes.push(`${b}\\.(?:senha|password)`);
  const N = nomes.join("|"), grava = new RegExp(`[{,]\\s*(?:(?:senha|password)\\s*:\\s*)?(?:${N})\\s*[,}]`, "i");
  return chamadas(s, /\.(?:create|insert|insertOne|values)\s*\(/g).some((c) => grava.test(c)) || chamadas(s, /\.(?:query|execute)\s*\(/g).some((c) => /insert\s+into\s+[^(]{1,40}\([^)]{0,200}\b(?:senha|password)\w*/i.test(c) && new RegExp(`[[,]\\s*(?:${N})\\s*[,\\]]`, "i").test(c));
}

/** `?userId=` no endereço decide de quem são os dados, e quem entrou só serve de reserva. */
export const donoNaUrl = (s, f) => NO_SERVIDOR(s, f) && !/admin|webhook|cron|internal|public/i.test(f) && !/\brole\b|admin|permiss|cargo|isStaff/i.test(s) && /getUser\s*\(|getServerSession|\bauth\s*\(|getSession|currentUser|req\.user\b/.test(s)
  && [...daUrl(s)].filter(([, c]) => /^(?:user|usuario|customer|cliente|owner|patient|paciente|account|conta)_?id$/i.test(c)).some(([n]) => !new RegExp(`\\b${foge(n)}\\s*[!=]==?|[!=]==?\\s*${foge(n)}\\b`).test(s)
    && new RegExp(`\\bwhere\\s*:\\s*\\{[^{}]{0,120}\\b(?:\\w*Id|\\w*_id)\\s*(?::\\s*${foge(n)}\\b)|\\bwhere\\s*:\\s*\\{\\s*${foge(n)}\\s*[,}]|\\.eq\\(\\s*["']\\w*_id["']\\s*,\\s*${foge(n)}\\s*\\)`).test(s));

/** Rota da equipe que só pergunta se a pessoa entrou, não quem ela é. */
export const equipeSemCargo = (s, f, { cargoNaPorta = false } = {}) => !cargoNaPorta && /(^|\/)(?:api|server|routes?)\/(?:[\w.[\]()-]+\/){0,4}admin\/[^\n]+\.[mc]?[jt]s$/i.test(f) && !/login|logout|sign-?in|auth/i.test(f) && NO_SERVIDOR(s, f)
  && /getServerSession|\bauth\s*\(\s*\)|getSession\s*\(|\.auth\.getUser|currentUser\s*\(|requireAuth|requireUser/.test(s)
  && /\b(?:prisma|db|supabase\w*|pool|knex|sql|client)\b[^\n]{0,40}[.(]/.test(s)
  && !/admin|role|cargo|papel|permiss|staff|superuser|\bowner|scope|\bcan\s*\(|abilit|policy|polic|allow|secret|equipe|member|org/i.test(s.replace(/["']service_role["']|SERVICE_ROLE\w*|supabaseAdmin/gi, ""));

/** Rota de admin do Next que não pergunta nada a ninguém: nem login, nem cargo, nem chave. Só no Next, onde cada arquivo é uma entrada; no Express a porta costuma estar no arquivo que junta as rotas. */
export const equipeSemPorta = (s, f, { porteiro = false, cargoNaPorta = false } = {}) => !porteiro && !cargoNaPorta && /(^|\/)(?:app\/(?:[^/\n]+\/){0,4}api\/(?:[^/\n]+\/){0,4}admin\/(?:[^/\n]+\/){0,6}route|pages\/api\/(?:[^/\n]+\/){0,4}admin\/[^\n]+)\.[mc]?[jt]s$/i.test(f) && !/login|logout|sign-?in|auth/i.test(f)
  && /\b(?:prisma|db|supabase\w*|pool|knex|sql|client)\b[^\n]{0,40}[.(]/.test(s)
  && !/export\s+(?:const\s+(?:GET|POST|PUT|PATCH|DELETE)|default)\s*(?:=\s*)?(?!async\b|function\b)\w[\w.]*\s*[(;\n]/.test(s)
  && !/auth|session|sess[aã]o|token|cookie|\.headers\b|\bheaders\s*\(|guard|protect|porta|require[A-Z]|exig|verif|confer|secret|segredo|process\.env|permiss|role|cargo|papel|admin|staff|equipe|\w*[uU]ser\s*\(|logad|jwt|assert|\b40[13]\b/i.test(s.replace(/SERVICE_ROLE\w*|supabaseAdmin/gi, ""));

const CARGO_JS = /admin|role|cargo|papel|permiss|staff|superuser|\bowner|scope|\bcan\s*\(|abilit|polic|allow|secret|equipe/i;
/** No Express: o endereço diz admin, a porta só pede login. */
export const equipeExpress = (s, f) => /\.[mc]?[jt]s$/.test(f) && [...s.matchAll(/\b(?:router|app|rota|rotas)\.(?:get|put|patch|delete|post)\s*\(\s*["'`]([^"'`\n]{0,120}\/admin\/[^"'`\n]{1,120}|\/admin\/[^"'`\n]{1,120})["'`]\s*,\s*([\w.]{1,60})\s*,/g)]
  .some((m, i, todas) => !/login|logout|auth/i.test(m[1]) && /^(?:requireAuth|requireLogin|ensureAuth\w*|isAuthenticated|authenticate\w*|autenticar|autenticado|verificarToken|verifyToken|authMiddleware|exigeLogin|protect)$/.test(m[2])
    && !CARGO_JS.test(s.slice(m.index + m[0].length, todas[i + 1]?.index ?? m.index + 3000).slice(0, 3000).replace(/\/admin\//g, "")) && !new RegExp(`\\.use\\([^)\\n]{0,200}(?:${CARGO_JS.source})`, "i").test(s));

/** `Math.random` e o `random` do Python são previsíveis: servem para jogo, não para chave. */
export const sorteioFraco = (s, f) => (f.endsWith(".py") ? /^[ \t]*\w*(?:token|senha|password|otp|secret|api_?key|reset_code|codigo_reset)\w*\s*=\s*[^\n]{0,80}\brandom\.(?:choices?|randint|sample|random|randrange)\(/im.test(s) && !/SystemRandom/.test(s)
  : /\.[mc]?[jt]s$/.test(f) && NO_SERVIDOR(s, f) && /\b\w*(?<!cancel|abort)(?:token|senha|password|otp|secret|api_?key)\s*(?::\s*string\s*)?[=:]\s*[^;\n]{0,80}\bMath\.random\s*\(/i.test(s));

/** A pasta inteira do projeto servida como site: `.env`, código e banco local vão junto. */
export const pastaExposta = (s, f) => /\.[mc]?[jt]s$/.test(f) && /\bexpress\.static\(\s*(?:process\.cwd\(\)|__dirname|import\.meta\.dirname|["']\.{1,2}\/?["']|path\.(?:join|resolve)\(\s*(?:__dirname|process\.cwd\(\))\s*(?:,\s*["']\.{0,2}\/?["']\s*)?\))\s*[,)]/.test(s);

/** Next e parecidos: `file.name` é o nome que o visitante deu ao arquivo. */
export const nomeDoFormulario = (s, f) => NO_SERVIDOR(s, f) && /\.formData\s*\(/.test(s) && /writeFile|createWriteStream|Bun\.write/.test(s) && !/randomUUID|uuid|nanoid|basename|\.replace\(|slug|sanitiz|extname/i.test(s)
  && [...s.matchAll(/\b(?:const|let|var)\s+(\w{1,40})\s*=\s*[^;\n]{0,40}\.get\(\s*["'][\w-]{1,40}["']\s*\)/g)].some((m) => new RegExp(`\\b(?:join|resolve)\\([^;\\n]{0,200}\\b${m[1]}\\.name\\b|[/]\\$\\{\\s*${m[1]}\\.name\\s*\\}\`\\s*[,;)]`).test(s));

/** Laravel: `$request->all()` gravado sem escolher os campos. No Eloquent o `$fillable` pode segurar; na tabela direta, nada segura. */
export function tudoDoPedido(s) {
  const nomes = [...s.matchAll(/\$(\w+)\s*=\s*\$request->(?:all|input|post)\(\s*\)/g)].map((m) => `\\$${m[1]}\\b`), T = [...nomes, "\\$request->(?:all|input|post)\\(\\s*\\)"].join("|");
  return new RegExp(`\\bDB::table\\([^()]{1,60}\\)(?:(?!;)[\\s\\S]){0,400}?->(?:update|insert|insertGetId)\\(\\s*(?:${T})\\s*\\)|->forceFill\\(\\s*(?:${T})\\s*\\)|\\$(?:user|usuario)->(?:update|fill)\\(\\s*(?:${T})\\s*\\)`).test(s);
}
/** Python: um laço que copia para o cadastro tudo o que veio no pedido. */
export const tudoDoPedidoPy = (s) => {
  const nomes = [...s.matchAll(/^[ \t]*(\w+)\s*=\s*(?:await\s+)?request\.(?:get_json\([^()\n]{0,30}\)|json(?:\(\))?|data|form)\s*$/gm)].map((m) => m[1]);
  return [...nomes, "request\\.(?:json|data|form)"].some((n) => { const m = new RegExp(`\\bfor\\s+(\\w+)\\s*,\\s*(\\w+)\\s+in\\s+${n}\\.items\\(\\)\\s*:\\s*\\n([^\\n]{0,200})`).exec(s); return !!m && new RegExp(`^\\s*setattr\\(\\s*\\w+\\s*,\\s*${m[1]}\\s*,\\s*${m[2]}\\s*\\)`).test(m[3]); });
};

const NOME_ENVIADO = "(?:\\w*(?:file|arquivo|foto|upload|imagem|documento|anexo)\\w*)\\.filename";
/** Python e PHP: a pasta mais o nome que o visitante escolheu. */
export function nomeDoVisitante(s, f) {
  if (f.endsWith(".php")) return /move_uploaded_file\s*\([^;]{0,300}\$_FILES\[[^\]]{1,40}\]\[\s*["']name["']\s*\]/.test(s) && !/pathinfo|in_array|finfo|uniqid|random_bytes|getimagesize/.test(s);
  if (/secure_filename|uuid|token_hex|token_urlsafe|basename|\.resolve\s*\(|is_relative_to|Path\([^()\n]{0,60}filename\s*\)\.(?:name|suffix)|splitext/.test(s)) return false;
  const nomes = [...s.matchAll(new RegExp(`^[ \\t]*(\\w+)\\s*=\\s*${NOME_ENVIADO}\\s*$`, "gm"))].map((m) => m[1]), N = `(?:${[NOME_ENVIADO, ...nomes].join("|")})`;
  return new RegExp(`\\b\\w+\\s*/\\s*${N}\\b|os\\.path\\.join\\([^()\\n]{1,120},\\s*${N}\\s*\\)|\\b(?:open|save)\\(\\s*f["'][^"'\\n]{0,120}\\{\\s*${N}\\s*\\}|=\\s*f["'][^"'\\n]{0,80}/\\{\\s*${N}\\s*\\}["']\\s*\\n(?:[^\\n]*\\n){0,4}?[^\\n]*\\b(?:open|save)\\(`).test(s);
}

const COISA_DE_ALGUEM = "(?:pedidos?|orders?|agendamentos?|appointments?|reservas?|bookings?|faturas?|invoices?|clientes?|customers?|mensage(?:m|ns)|documentos?|prontuarios?|pacientes?|patients?|enderecos?|address(?:es)?|boletos?|contratos?|contracts?|recibos?|receipts?|assinaturas?|subscriptions?|cobrancas?)";
/** Está logado, mas ninguém pergunta se o pedido, a consulta ou a fatura é dele: trocando o número na URL vem o do outro. */
export function semDono(s, f) {
  if (!/\.[mc]?[jt]s$/.test(f) || !NO_SERVIDOR(s, f) || /admin|webhook|cron|internal|backoffice/i.test(f)) return false;
  const DONO = /\b(?:user|usuario|owner|dono|author|tenant|org|organization|team|workspace|empresa|company|loja|store|membership|profile|conta|account)_?id\b|(?:user|usuario|cliente|session|auth|membro|account)\w*\??\.(?:id|uid|sub|userId|email|org\w*|tenant\w*|empresa\w*|role|cargo)\b|\brole\b|admin|permiss|authorize|\bcan\s*\(|polic|owner|assert\w*\(|scope|\.auth\.getUser|createServerClient|locals/i;
  const LOGADO = /\b(?:requireAuth|requireLogin|ensureAuth\w*|isAuthenticated|authenticate\w*|autenticar|autenticado|verificarToken|verifyToken|authMiddleware|exigeLogin|protect)\b/;
  const acha = new RegExp(`\\bselect\\s[^;\`"']{1,400}\\sfrom\\s+"?${COISA_DE_ALGUEM}"?\\s+(?:as\\s+)?(?:\\w{1,2}\\s+)?where\\s+(?:\\w+\\.)?id\\s*=\\s*(?:\\$1|\\?)\\s*(?:limit\\s+1\\s*)?;?["'\`]|\\b${COISA_DE_ALGUEM}\\.(?:findUnique|findFirst|findById|findByPk|findOne)\\s*\\(\\s*(?:\\{\\s*where\\s*:\\s*\\{\\s*)?(?:id\\b|Number\\(|params\\.|req\\.params)`, "i");
  // Express: olha uma rota de cada vez.
  const rotas = [...s.matchAll(/\b(?:router|app|rota|rotas|fastify)\.(?:get|put|patch|delete|post)\s*\(\s*["'`][^"'`\n]{0,120}:\w*id\w*["'`]([^\n]{0,200})/gi)];
  return rotas.some((m, i) => { const t = s.slice(m.index, rotas[i + 1]?.index ?? m.index + 3000).slice(0, 3000); return (LOGADO.test(m[1]) || new RegExp(`\\b(?:router|app)\\.use\\(\\s*${LOGADO.source}`).test(s)) && acha.test(t) && !DONO.test(t); });
}
