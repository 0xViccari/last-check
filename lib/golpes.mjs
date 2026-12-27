// Segunda rodada contra outra IA: erros de regra do negócio que dá para ver lendo um arquivo só.
// Mesma lei de lib/acesso.mjs: só acusa o que está escrito, e cada um tem o par certo em testes/deixou-passar.test.mjs.
import { CONFERE, NO_SERVIDOR, chamadas, corpo, foge } from "./acesso.mjs";

/** O que veio no endereço: nome da variável → nome do campo na URL. */
export function daUrl(s) {
  const r = new Map();
  for (const m of s.matchAll(/\b(?:const|let|var)\s+([\w$]+)\s*(?::[^=\n]{1,60})?=\s*[^;\n]{0,80}?(?:searchParams|\bparams|\bquery)\.get\(\s*["']([\w-]{1,40})["']\s*\)/g)) r.set(m[1], m[2]);
  for (const m of s.matchAll(/\b(?:const|let|var)\s+\{([^{}]{1,300})\}\s*=\s*(?:await\s+)?(?:(?:req|request)\.query|c\.req\.query\(\)|getQuery\(\s*\w+\s*\))/g))
    for (const p of m[1].split(",")) { const [campo, nome = campo] = p.split("=")[0].split(":").map((x) => x.trim()); if (/^[\w$]+$/.test(nome)) r.set(nome, campo); }
  return r;
}
const deFora = (s) => [...new Set([...corpo(s).campos, ...daUrl(s).keys()])];
const GRAVA = /\.(?:update|updateOne|updateMany|upsert|insert|create|set)\s*\(/;

/** CORS que devolve o endereço de quem pediu, com login: é o mesmo que aceitar qualquer site. */
export const origemRefletida = (s) => chamadas(s, /\bcors\s*\(/g).some((c) => /\bcredentials\s*:\s*true\b/.test(c)
    && (/\borigin\s*:\s*(?:async\s*)?\(?\s*(\w+)[^()=]{0,60}\)?\s*=>\s*\1\s*(?:(?:\|\||\?\?)\s*["'][^"'\n]{0,80}["']\s*)?[,}\n]/.test(c) || /\borigin\s*:\s*(?:async\s*)?\(\s*\w+[^()]{0,60}\)\s*=>\s*\{?\s*(?:return\s+)?\w+\(\s*null\s*,\s*true\s*\)\s*;?\s*[,}\n]/.test(c)));

/** O link de entrar vai por e-mail com o endereço que veio no cabeçalho: quem pede escolhe para onde o token vai. */
export function linkDoHost(s) {
  if (!/send\w*(?:mail|email)|emails?\.send|mailer|transporter|resend/i.test(s)) return false;
  const nomes = [...s.matchAll(/\b(?:const|let|var)\s+(\w+)\s*(?::[^=\n]{1,40})?=\s*[^;\n]{0,80}?(?:headers(?:\(\))?\s*(?:\.get\(\s*|\[\s*)["'](?:x-forwarded-host|host)["']|headers\.host\b|\breq(?:uest)?\.get\(\s*["']host["'])/gi)].map((m) => m[1]);
  return [...s.matchAll(/`[^`]{1,400}`/g)].some(([l]) => /token|c[oó]digo|code=|otp/i.test(l)
    && (/:\/\/\$\{\s*(?:req|request)\.(?:headers\.host|headers\.get\(\s*["'](?:x-forwarded-)?host|get\(\s*["']host)/i.test(l) || nomes.some((n) => new RegExp(`://\\$\\{\\s*${foge(n)}\\s*\\}`).test(l) && !new RegExp(`(?:includes|has|test)\\(\\s*${foge(n)}\\b|\\b${foge(n)}\\s*[!=]==?`).test(s))));
}

/** Lê o saldo (ou os usos do cupom), confere e só depois grava: dois pedidos juntos passam pela mesma conferência. */
export function contaDupla(s, f) {
  if (!NO_SERVIDOR(s, f) || /transaction\s*\(|\btransaction\b|for\s+update|\.rpc\s*\(|updateMany|\b(?:lt|lte|gt|gte)\s*[:(]|\bidempot|\block\b|redlock|mutex/i.test(s)) return false;
  const m = /\bif\s*\([^{}\n]{0,160}?\.(used_?count|times_?used|uses|usos|usados|redemptions?|redeemed_?count|balance\w*|saldo\w*|credits?|creditos?|points|pontos|stock|estoque)\s*(>=|<=?)\s*[\w.$]+/i.exec(s);
  if (!m) return false;
  const n = foge(m[1]);
  return new RegExp(`\\b${n}\\s*:\\s*(?:\\{\\s*(?:increment|decrement)\\b|[\\w.$]+\\.${n}\\s*[-+])`).test(s.slice(m.index));
}

/** Django: o visitante escolhe o campo do filtro, inclusive a senha, e descobre letra por letra. */
export function filtroLivre(s) {
  const FONTE = "request\\.(?:query_params|GET|data|POST)";
  if (new RegExp(`\\.(?:filter|exclude|get)\\(\\s*\\*\\*\\s*(?:dict\\(\\s*)?${FONTE}`).test(s)) return true;
  return [...s.matchAll(new RegExp(`^[ \\t]*(\\w+)\\s*=\\s*([^\\n]{0,120}${FONTE}[^\\n]{0,120})$`, "gm"))].some(([, n, v]) => (/^\{\s*(\w+)\s*:\s*\w+\s+for\b/.test(v) || /^(?:dict\(\s*)?request\.\w+(?:\.dict\(\))?\s*\)?\s*$/.test(v))
    && !/\bif\b/.test(v) && new RegExp(`\\.(?:filter|exclude|get)\\(\\s*\\*\\*\\s*${n}\\b`).test(s));
}

/** Com a chave de administrador o Supabase não confere dono: o arquivo pedido no endereço é entregue. */
export const arquivoDoOutro = (s, f) => NO_SERVIDOR(s, f) && /SERVICE_ROLE|supabaseAdmin/i.test(s) && deFora(s).some((n) => new RegExp(`\\.(?:createSignedUrl|download|remove)\\(\\s*\\[?\\s*${foge(n)}\\s*[,)\\]]`).test(s)
  && !new RegExp(`\\b${foge(n)}\\.(?:startsWith|split|includes|match)\\(|\\.eq\\([^()]{1,60},\\s*${foge(n)}\\s*\\)|\\bwhere\\s*:\\s*\\{[^{}]{0,120}\\b${foge(n)}\\b|\\.test\\(\\s*${foge(n)}\\b`).test(s));

/** Cria um login para a pessoa que o pedido disser, sem ver se quem pede é da equipe. */
export const entrarComoOutro = (s, f) => NO_SERVIDOR(s, f) && !/role|\badmin|isAdmin|permiss|cargo|equipe|staff|\bhas\(|secret|timingSafe/i.test(s.replace(/auth\.admin|firebase-admin|SUPABASE_SERVICE_ROLE_KEY|supabaseAdmin|process\.env\.\w+/g, ""))
  && chamadas(s, /\b(?:createSignInToken|signInTokens\.create|createCustomToken|generateLink)\s*\(/g).some((c) => deFora(s).some((n) => /user|uid|target|email|cliente|conta|^id$/i.test(n) && new RegExp(`(?:[(,:{]\\s*)${foge(n)}\\s*[,)}\\n]`).test(c)));

/** Sem `await`, a conferência da senha devolve uma promessa, que sempre vale como "sim". */
export const senhaSemEspera = (s) => [...s.matchAll(/(?:\b(?:const|let|var)\s+(\w+)\s*(?::[^=\n]{1,40})?=\s*|\bif\s*\(\s*(?:[^(){}\n]{0,120}(?:&&|\|\|)\s*)?!?\s*)(?:bcrypt(?:js)?|argon2|Bun\.password)\.(?:compare|verify)\s*\(([^()]{1,200})\)\s*([^\n]{0,20})/g)]
  .some((m) => !/=>|function/.test(m[2]) && !/^\s*\.(?:then|catch)/.test(m[3]) && (!m[1] || (new RegExp(`\\bif\\s*\\([^{}\\n]{0,120}?!?\\b${m[1]}\\b|\\b${m[1]}\\s*(?:\\?|&&)`).test(s.slice(m.index + m[0].length)) && !new RegExp(`await\\s+${m[1]}\\b|\\b${m[1]}\\.then|Promise\\.all`).test(s))));

/** A página de "obrigado" marca como pago porque o endereço diz que está. Qualquer um digita esse endereço. */
export function pagoPelaUrl(s) {
  if (/\b(?:payments?|paymentIntents|sessions|preapproval)\.(?:get|retrieve|find\w*)\s*\(|\bfetch\s*\(|axios|constructEvent|createHmac|timingSafe|signature/i.test(s)) return false;
  return [...daUrl(s)].some(([n, campo]) => /^(?:(?:collection_|payment_|redirect_)?status|success|paid|pago|sucesso|approved)$/i.test(campo)
    && new RegExp(`\\b${foge(n)}\\s*={2,3}\\s*["'](?:approved|paid|success|succeeded|complete|true|1|pago)["']`, "i").test(s))
    && chamadas(s, /\.(?:update|upsert|insert|updateOne)\s*\(/g).some((c) => /paid|pago|approved|aprovad|active|ativo|premium|\bpro\b|plan|credit/i.test(c));
}

/** Preço certo vezes quantidade do navegador: com -5 de um item barato, o caro sai de graça. */
export const quantidadeNegativa = (s, f) => NO_SERVIDOR(s, f) && !CONFERE.test(s) && (corpo(s).campos.length > 0 || corpo(s).inteiro.length > 0)
  && /\b\w*(?:price|preco|valor|amount|cents)\w*\s*\*\s*(?:Number\(|parseInt\(|\+)?\s*(?:\w+\.)?(?:quantity|qty|quantidade|qtd)\b/i.test(s)
  && !/\b(?:quantity|qty|quantidade|qtd)\)?\s*(?:<|>)|Math\.(?:max|abs)|isInteger|isSafeInteger|\.min\(|positive|checkout\.sessions/i.test(s) && /asaas|mercadopago|mercadopago|pagar\.?me|paymentIntents|preference|\bpix\b|\/payments|charge|\b(?:pedido|order|compra|venda)s?\.create\s*\(|insert\s+into\s+"?(?:pedidos|orders|compras|vendas)\b/i.test(s);

/** O `state` do OAuth serve para provar que a volta é da mesma pessoa. Usado só como id, liga a conta do golpista à loja dos outros. */
export const voltaSemConferir = (s) => /authorization_code|oauth/i.test(s) && !/cookie|session|getUser|currentUser|\bauth\s*\(|requireUser|verify|createHmac|timingSafe|jwt|redis|kv\./i.test(s)
  && [...daUrl(s)].some(([n, campo]) => campo === "state" && new RegExp(`\\bid\\s*:\\s*${foge(n)}\\b|\\.eq\\(\\s*["']\\w*["']\\s*,\\s*${foge(n)}\\s*\\)`).test(s)) && GRAVA.test(s);

/** `node:vm` não é cofre: a própria documentação do Node diz para não rodar código de estranho ali. */
export const vmDeFora = (s, f) => /["'](?:node:)?vm2?["']/.test(s) && (NO_SERVIDOR(s, f) || /webhook/i.test(f)) && /\b(?:req|request|c\.req)\.(?:json|body|text|query)\b|readBody\(/.test(s)
  && /\b(?:vm\.)?(?:runInNewContext|runInContext|runInThisContext)\s*\(\s*(?!["'`])[\w$]|new\s+(?:vm\.)?Script\s*\(\s*(?!["'`])[\w$]|new\s+(?:VM|NodeVM)\b/.test(s);

/** Lista de argumentos com `shell: true` volta a ser uma linha de comando: o `;` do visitante funciona. */
export const shellLigado = (s, f) => { const mcp = /@modelcontextprotocol\/sdk/.test(s); return (mcp || (NO_SERVIDOR(s, f) && deFora(s).length > 0)) && chamadas(s, /\b(?:spawn|spawnSync|execFile|execFileSync|execa)\s*\(/g).some((c) => /\bshell\s*:\s*true/.test(c)
  && (/\[([^\]]{0,600})\]/.exec(c)?.[1] ?? "").split(",").map((x) => x.trim()).some((x) => (mcp ? /^[a-z][\w$]*$|\$\{/.test(x) : deFora(s).some((n) => new RegExp(`\\b${foge(n)}\\b`).test(x) && !/^["']/.test(x))) && !/^(?:true|false|null)$/.test(x))); };

/** Quem envia escolhe o tipo do arquivo: uma página com script fica hospedada no seu endereço. */
export const envioLivre = (s, f) => NO_SERVIDOR(s, f) && !CONFERE.test(s) && /getSignedUrl|createPresignedPost/.test(s) && chamadas(s, /\b(?:PutObjectCommand|createPresignedPost)\s*\(/g).some((c) => {
  const n = /\b["']?Content-?Type["']?\s*(?::\s*([\w$.]+))?/.exec(c); const nome = n && (n[1] ?? "ContentType");
  const { campos, inteiro } = corpo(s); if (!nome || !(campos.includes(nome) || inteiro.some((b) => nome.startsWith(`${b}.`)))) return false;
  return !new RegExp(`(?:includes|has|get|test)\\(\\s*${foge(nome)}\\b|\\[\\s*${foge(nome)}\\s*\\]|\\b${foge(nome)}\\s*[!=]==?|\\b${foge(nome)}\\.(?:startsWith|match)`).test(s);
});

/** Achar a pessoa pela senha dentro da consulta só funciona se a senha está guardada como foi digitada, ou cifrada sem sal. */
const SENHA = "(?:password|passwd|senha)";
const SENHA_NO_FILTRO = new RegExp(`[{,]\\s*${SENHA}\\s*(?:[,}]|:\\s*(?:(?:req|request)\\.body|body|data|input|dados)\\s*\\.\\s*${SENHA}\\b|:\\s*${SENHA}\\s*[,}])`, "i");
const SENHA_NO_SQL = new RegExp(`\\bselect\\b[^;\`]{0,300}\\bwhere\\b[^;\`]{0,300}\\b${SENHA}\\s*=\\s*(?:\\?|\\$\\d|%s|:\\w|@\\w|["']?\\s*(?:\\$\\{|\\{|\\.\\s*\\$|\\+\\s*\\w|\\$\\w)|["']\\s*["']\\s*[+.])`, "i");
export const senhaNaConsulta = (s) => chamadas(s, /\.(?:find|findOne|findFirst|findUnique|findAll|where)\s*\(/g).some((c) => SENHA_NO_FILTRO.test(c.slice(0, 400).split(/\bselect\s*:|=>|function/)[0])) || SENHA_NO_SQL.test(s);

/** O segredo que assina o login, escrito no código: quem lê o código fabrica o login de qualquer pessoa. */
export const segredoFixo = (s, f) => (/\.py$/.test(f)
  ? !/(?:^|[/_.-])(?:dev|local|tests?|example|ci)\w*\.py$/i.test(f) && /^(?:SECRET_KEY|app\.secret_key|app\.config\[["']SECRET_KEY["']\])\s*=\s*[rbu]?["'][^"'\n]{3,}["']\s*$/m.test(s)
  : chamadas(s, /(?<![.\w])(?:session|expressSession|cookieSession)\s*\(/g).some((c) => /\bsecret\s*:\s*(["'])[^"'\n]{3,}\1/.test(c) || /\bkeys\s*:\s*\[\s*(["'])[^"'\n]{3,}\1/.test(c)) && /express-session|cookie-session/.test(s));
