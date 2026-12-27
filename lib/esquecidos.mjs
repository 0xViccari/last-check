// Quarta prova às cegas: o que passou era quase sempre uma conferência que alguém esqueceu de escrever.
// Mesma lei de lib/acesso.mjs: só acusa o que está no arquivo, e cada um tem o par certo em testes/prova-cega.test.mjs.
import { CONFERE, NO_SERVIDOR, chamadas, corpo, foge } from "./acesso.mjs";
import { metodos } from "./rotas-php.mjs";
import { rotasPy } from "./rotas-python.mjs";

const linhaDe = (s, i) => s.slice(0, i).split("\n").length;
const SABE_QUEM = /auth|session|sessao|getuser|currentuser|\buser\b|usuario|require\w*\s*\(|permiss|protect|verif|token|guard|assert|ensure|garant|exige|cookies|headers|cliente\w*\s*[:=]\s*await/i;

const DE_ALGUEM = "(?:pedido|order|agendamento|appointment|reserva|booking|fatura|invoice|nota_?fiscal|notaFiscal|cliente|customer|mensagem|message|prontuario|paciente|patient|endereco|address|boleto|contrato|contract|recibo|receipt|assinatura|subscription|cobranca|exame|laudo)s?";
/** `"use server"`: a função é uma rota aberta. Recebe o número da fatura e devolve, sem perguntar quem é. */
export function acaoQueMostra(s) {
  if (!/^\s*["']use server["']/m.test(s.slice(0, 2000)) || SABE_QUEM.test(s.replace(/["']use server["']/g, ""))) return false;
  const nomes = [...s.matchAll(/\bexport\s+async\s+function\s+\w+\s*\(([^()]{1,300})\)/g)].flatMap((m) => m[1].split(",").map((x) => x.split(":")[0].trim())).filter((n) => /^\w*id$/i.test(n)).map(foge);
  return nomes.length > 0 && new RegExp(`\\.${DE_ALGUEM}\\.(?:findUnique|findFirst|findUniqueOrThrow|findFirstOrThrow)\\s*\\(\\s*\\{\\s*where\\s*:\\s*\\{\\s*(?:id\\s*:\\s*)?(?:${nomes.join("|")}|Number\\(\\s*(?:${nomes.join("|")})\\s*\\))\\s*,?\\s*\\}`, "i").test(s);
}

/** Acha a pessoa pelo e-mail que veio no pedido e já entrega o login: ninguém provou que o e-mail é de quem pediu. */
export function loginSoEmail(s, f) {
  if (!NO_SERVIDOR(s, f) || !/\b(?:jwt\.sign|new\s+SignJWT|criarSessao|createSession|signToken|gerarToken|generateToken)\s*\(/.test(s)) return false;
  const { campos } = corpo(s);
  return campos.some((n) => /^e_?mail$/i.test(n)) && !/senha|passw|\bsenh|codigo|\bcode\b|\botp\b|\bpin\b|credential|id_?token|access_?token|refresh|verif|compare|signature|assinatura|magic|convite|invite|insert\s+into|\.create\s*\(|signup|cadastr|register|getUser|req\.user/i.test(s)
    && /\bwhere\b[\s\S]{0,80}\bemail\b|\bfindOne\s*\(\s*\{\s*email\b|\.eq\(\s*["']email["']/i.test(s);
}

const SENHA = "(?:senha|password|passwd)";
/** A senha digitada vai para o registro do servidor, que muita gente lê e que fica guardado. */
export function senhaNoLog(s, f) {
  if (/(^|\/)(?:scripts?|cli|bin|seeds?|tools?|migrations?)\//i.test(f)) return false;
  const usa = new RegExp(`(?:^|[^\\w$.'"-])(?:\\$?\\w{1,30}(?:\\.|->|\\[["'])){0,2}\\$?${SENHA}(?:["']\\])?\\s*(?:[,)}!:]|$)`, "i");
  if (f.endsWith(".py")) return rotasPy(s).length > 0 && chamadas(s, /\b(?:logger|logging|log|app\.logger|print)(?:\.(?:info|debug|warning|warn|error|exception|critical))?\s*\(/g).some((c) => {
    const miolo = c.slice(c.indexOf("(") + 1).replace(/[fF](["'])((?:(?!\1)[^\n]){0,600})\1/g, (_, a, t) => [...t.matchAll(/\{([^{}]{1,80})\}/g)].map((m) => `,${m[1]},`).join("")).replace(/(["'])(?:(?!\1)[^\n]){0,600}\1/g, '""');
    return usa.test(miolo) && !/hash|len\(|bool\(|\*{3}|mask|redact/i.test(miolo);
  });
  if (!/\.[mc]?[jt]s$/.test(f) || !NO_SERVIDOR(s, f)) return false;
  return chamadas(s, /\b(?:console|logger|log)\.(?:log|info|debug|warn|error)\s*\(/g).some((c) => {
    const miolo = c.slice(c.indexOf("(") + 1).replace(/`([^`]{0,600})`/g, (_, t) => [...t.matchAll(/\$\{([^{}]{1,80})\}/g)].map((m) => `,${m[1]},`).join("")).replace(/(["'])(?:(?!\1)[^\n]){0,600}\1/g, '""');
    return usa.test(miolo) && !/hash|\.length|!!|\*{3}|mask|redact|=>/i.test(miolo);
  });
}

/** Lê o saldo, compara e só depois desconta, com a consulta escrita à mão. O `where saldo >= valor` junto do desconto resolve. */
export function saldoEmDuasIdas(s, f) {
  if (!NO_SERVIDOR(s, f) || /\btransaction\b|for\s+update|["'`]\s*begin\b|serializable|\block\b|redlock|mutex|\bidempot/i.test(s)) return false;
  const m = /\bif\s*\([^{}\n]{0,160}?\.((?:saldo|balance|creditos?|credits?|pontos|points|estoque|stock)\w*)\s*(?:<=?|>=?)\s*[\w.$]+/i.exec(s);
  if (!m) return false;
  const n = foge(m[1]);
  return [...s.slice(m.index).matchAll(new RegExp(`\\bupdate\\s+[\\w".]{1,60}\\s+set\\s+[^\`;]{0,200}?\\b${n}\\s*=\\s*${n}\\s*-[^\`;]{0,300}`, "gi"))].some((u) => !new RegExp(`\\bwhere\\b[\\s\\S]*\\b${n}\\s*>`, "i").test(u[0]));
}

/** Confere que o Pix foi pago e soma o crédito, sem anotar que aquele Pix já foi usado: o mesmo código vale quantas vezes a pessoa mandar. */
export function pagamentoRepetido(s, f) {
  if (!NO_SERVIDOR(s, f) || /webhook|ipn/i.test(f)) return false;
  const nomes = corpo(s).campos.filter((n) => /^(?:tx_?id|e2e_?id|(?:payment|pagamento|charge|cobranca|transaction|transacao|pix)_?id|id_?(?:pagamento|transacao|pix|cobranca))$/i.test(n)).map(foge);
  if (!nomes.length || !/\bfetch\s*\(|axios|\.(?:retrieve|get)\s*\(/.test(s) || !/\bincrement\s*:|\b(\w*(?:saldo|credit|balance|ponto)\w*)\s*=\s*\1\s*\+/i.test(s)) return false;
  // Gravado ou procurado em algum lugar do banco: aí existe a anotação.
  const N = nomes.join("|"), banco = chamadas(s, /\.(?:create|createMany|insert|insertOne|upsert|findUnique|findFirst|findOne|update|updateMany|query|execute|eq|values|set|setnx|sadd|has|add)\s*\(/g);
  return !banco.some((c) => new RegExp(`\\b(?:${N})\\b`).test(c)) && !/idempot|ja_?usad|already|processed|\bused\b|usado/i.test(s);
}

const SEGREDO = /senha|password|codigo|\bcode|otp|\bpin\b|token|secret|chave|api_?key/i;
/** O Mongo aceita um objeto no lugar do texto: `{ "$ne": null }` no campo do código quer dizer "qualquer um serve". */
export function filtroMongo(s, f) {
  if (!NO_SERVIDOR(s, f) || CONFERE.test(s) || !/\.collection\s*(?:<[^<>()]{1,60}>)?\(/.test(s) || /mongo-?sanitize|typeof\s+\w+/i.test(s)) return false;
  const { campos, inteiro } = corpo(s);
  return chamadas(s, /\.(?:findOne|findOneAndUpdate|find|countDocuments)\s*\(/g).some((c) => {
    const filtro = /^[^(]*\(\s*\{([^{}]{1,400})\}/.exec(c)?.[1];
    return !!filtro && filtro.split(",").some((p) => { const [k, v = k] = p.split(/:(.*)/s).map((x) => x.trim()); return SEGREDO.test(k) && (campos.includes(v) || inteiro.some((b) => v.startsWith(`${b}.`)) || /^req\.body\.\w+$/.test(v)); });
  });
}

const GENTE = /coment[aá]rio|comments?(?![a-z])|(?<![a-z])reviews?(?![a-z])|avalia[cç]|depoimento|testimonial|recado|guestbook|discuss|(?<![a-z])chat|mensagem|(?<![a-z])msg/i;
/** O texto que outra pessoa escreveu entra no HTML: no navegador com `innerHTML`, no Django com `mark_safe`. */
export function recadoComoHtml(s, f) {
  if (/sanitiz|DOMPurify|escapeHtml|\bescape\w*\s*\(|format_html|bleach|nh3|markdown|marked/i.test(s)) return [];
  if (/\.[mc]?[jt]sx?$/.test(f)) return [...s.matchAll(/\.(?:innerHTML\s*\+?=|insertAdjacentHTML\(\s*["']\w+["']\s*,)\s*`([^`]{1,3000})`/g)]
    .filter((m) => [...m[1].matchAll(/\$\{\s*(\w{1,40})\??\.(\w{1,40})\s*\}/g)].some(([, de, campo]) => /^(?:texto?|text|body|corpo|conteudo|content|mensagem|message|coment\w*|comment\w*|autor|author|nome|name|titulo|title)$/i.test(campo) && (GENTE.test(de) || (GENTE.test(f.split("/").pop()) && !/^(?:e|err|error|erro|i18n|t|config|labels?)$/i.test(de)))))
    .map((m) => ({ linha: linhaDe(s, m.index), certo: false }));
  if (!f.endsWith(".py") || !/\bmark_safe\s*\(/.test(s)) return [];
  return [...s.matchAll(/\bmark_safe\(\s*(?:([fF]["'])|(\w{1,40})\s*\))/g)].filter((m) => {
    const antes = s.slice(0, m.index), funcao = [...antes.matchAll(/^[ \t]*def (\w{1,60})\s*\(([^)]{0,400})\)/gm)].pop();
    if (!funcao || ![funcao[1], funcao[2], f.split("/").pop()].some((x) => GENTE.test(x))) return false;
    const args = funcao[2].split(",").map((x) => x.split(/[:=]/)[0].trim()).filter((x) => /^\w+$/.test(x) && x !== "self"), miolo = antes.slice(funcao.index) + s.slice(m.index, m.index + 600);
    const nomes = [...args, ...[...miolo.matchAll(/^[ \t]*(\w{1,40})\s*=\s*(\w{1,40})\.(?:replace|strip|lower)\(/gm)].filter((x) => args.includes(x[2])).map((x) => x[1])].map(foge);
    return nomes.length > 0 && new RegExp(`[fF]["'][^\\n]{0,400}\\{\\s*(?:${nomes.join("|")})(?:\\.\\w+)?\\s*\\}`).test(miolo);
  }).map((m) => ({ linha: linhaDe(s, m.index), certo: false }));
}

/** O cadastro é aberto e o cargo vem escrito no pedido: basta mandar `role: "admin"`. */
export function cargoDeFora(s, f) {
  const CARGO = "(?:role|cargo|papel|is_?admin|is_?staff|is_?superuser)";
  if (f.endsWith(".py")) return rotasPy(s).some((r) => !r.logado && r.corpo.some(({ nome, tipo }) => new RegExp(`\\b${CARGO}\\s*=\\s*${foge(nome)}\\.${CARGO}\\b`, "i").test(r.miolo)
    && !new RegExp(`${foge(nome)}\\.${CARGO}\\s*(?:[!=]=|(?:not\\s+)?in\\b)`, "i").test(r.miolo) && !new RegExp(`class\\s+${foge(tipo)}\\b[^\\n]*\\n(?:[ \\t]+[^\\n]*\\n|\\s*\\n){0,40}?[ \\t]+${CARGO}\\s*:\\s*(?:Literal|\\w*(?:Enum|Publico|Public))`, "i").test(s)));
  if (!/\.[mc]?[jt]s$/.test(f) || !NO_SERVIDOR(s, f) || CONFERE.test(s) || !/regist|signup|sign-up|cadastr|criar-?conta/i.test(f + s) || /requireAdmin|isAdmin\s*\(|req\.user|getServerSession|\bauth\s*\(\s*\)|getUser|includes\(\s*(?:role|cargo|papel)/i.test(s)) return false;
  const { campos, inteiro } = corpo(s), nomes = [...campos.filter((n) => new RegExp(`^${CARGO}$`, "i").test(n)).map(foge), ...inteiro.map((b) => `${foge(b)}\\.${CARGO}`)];
  return nomes.length > 0 && !new RegExp(`(?:${nomes.join("|")})\\s*[!=]==?`).test(s) && chamadas(s, /\.(?:create|insert|insertOne|values|query|execute)\s*\(/g).some((c) => new RegExp(`[{,[]\\s*(?:${CARGO}\\s*:\\s*)?(?:${nomes.join("|")})\\s*(?:(?:\\|\\||\\?\\?)\\s*["'][^"']{0,20}["']\\s*)?[,}\\]]`, "i").test(c));
}

/** Laravel: o nome que o visitante deu ao arquivo, gravado na pasta pública. Um `.php` ali roda. */
export const nomeNoLaravel = (s) => /getClientOriginalName\s*\(/.test(s) && !/mimes|extensions:|in_array|getClientOriginalExtension|guessExtension|Str::|uniqid|random|basename|preg_replace/.test(s)
  && metodos(s).some(({ miolo }) => { const n = [...miolo.matchAll(/\$(\w{1,40})\s*=\s*\$[^;\n]{1,120}getClientOriginalName\(\)\s*;/g)].map((m) => `\\$${foge(m[1])}\\b`);
    return new RegExp(`->move\\(\\s*(?:public_path\\(|["']\\.{0,2}/?(?:public|uploads))[^;]{0,200}?,\\s*(?:${[...n, "\\$[^;,]{1,80}getClientOriginalName\\(\\)"].join("|")})\\s*\\)`).test(miolo); });

const SO_ENTROU = /if\s*\(\s*!\s*(?:\$request->user\(\)|auth\(\)->(?:check|user)\(\)|Auth::(?:check|user)\(\))\s*\)/g;
const CONSULTA = /\bDB::(?:table|select)\(|\b[A-Z]\w+::(?:query|all|where\w*|with|count|sum|latest|orderBy\w*|paginate)\(/;
/** Laravel: a tela da equipe pergunta só se a pessoa entrou. */
export const equipePhp = (s, f, { cargoNoLaravel = false } = {}) => !cargoNoLaravel && /\.php$/.test(f) && /controllers?\/[^\n]*admin/i.test(f) && !/login|auth|middleware\(|authorize|Gate::|->can\(|role|cargo|papel|permiss|is_?admin|is_?staff|abort_(?:if|unless)|403/i.test(s.replace(SO_ENTROU, "").replace(/"[^"\n]{0,200}"|'[^'\n]{0,200}'/g, (x) => (/^.(?:admin|role|cargo|is_)/i.test(x) ? x : "''")).replace(/^[ \t]*(?:namespace|use|class)\s[^\n]*$/gm, "").replace(/\bauth\(\)|\bAuth::/g, ""))
  && metodos(s).some(({ miolo }) => { const resto = miolo.replace(SO_ENTROU, ""); return resto !== miolo && CONSULTA.test(resto); });

/** Laravel: o pedido vira pago porque alguém chamou a rota dizendo que foi. */
export const pagoPhp = (s, f) => /\.php$/.test(f) && !/admin|painel|backoffice/i.test(f) && !/signature|hmac|hash_equals|openssl|verif|valida[rt]?\w*\(|confer|secret|segredo|token|->header\(|Http::|curl_|guzzle|stripe|mercado_?pago|middleware\(|role|cargo|permiss|authorize|Gate::|user\(\)/i.test(s)
  && metodos(s).some(({ miolo }) => /\$request->/.test(miolo) && /->update\(\s*\[[^\]]{0,300}["'](?:status|situacao|pago|paid)["']\s*=>\s*(?:["'](?:pago|paga|paid|aprovado|approved|ativo|active)["']|true)/i.test(miolo)
    && /(?:where|find|findOrFail)\(\s*(?:["']\w{1,40}["']\s*,\s*)?\$request->/.test(miolo) && /pedido|order|pagament|payment|cobranca|assinatura|compra/i.test(miolo));

/** Laravel: a rota chama a IA paga e não pergunta quem é nem quantas vezes. */
export const iaPhp = (s, f, { portaNoLaravel = false } = {}) => !portaNoLaravel && /\.php$/.test(f) && /controllers?\//i.test(f) && !/auth|->user\(|middleware\(|RateLimiter|throttle|session\(|authorize|captcha|turnstile|quota|cota|credito/i.test(s)
  && metodos(s).some(({ miolo }) => /\$request->|\brequest\(/.test(miolo) && /api\.(?:openai|anthropic|groq|mistral)\.com|generativelanguage\.googleapis|\bOpenAI::(?:chat|responses|completions)\(\)/.test(miolo));

/** A rota de configuração devolve a chave secreta inteira. `!!process.env.X` só diz se ela existe. */
export const segredoNaResposta = (s, f) => NO_SERVIDOR(s, f) && chamadas(s, /\b(?:res(?:\.status\(\d+\))?|Response|NextResponse|reply|c)\.(?:json|send)\s*\(/g).some((c) => [...c.matchAll(/(?:^\.?[^(]*\(\s*|[{,]\s*|:\s*)process\.env\.(\w{1,80})\s*(?:(?:\|\||\?\?)\s*["'`][^"'`\n]{0,80}["'`]\s*)?[,}\n)]/g)].some((m) => /SECRET|API_?KEY|TOKEN|SERVICE_ROLE|PRIVATE|PASSWORD|DATABASE_URL/i.test(m[1]) && !/PUBLIC|PUBLISHABLE|ANON|VITE_|CLIENT_ID|SITE_?KEY|SEARCH|MAPS?/i.test(m[1])));

/** Segredo sem formato conhecido (banco, Pix, sistema da empresa), digitado no código. Só com nome que diz o que é e valor com cara de sorteado. */
export const segredoEscrito = (s, f) => !/(^|\/)(?:examples?|exemplos?|docs?|fixtures?|mocks?|stories|locales?|i18n)\/|\.(?:d\.ts|stories\.\w+)$/i.test(f) && [...s.matchAll(/(?<![\w$])\$?\w{0,30}?(?:client_?secret|api_?secret|app_?secret|secret_?key|webhook_?secret|private_?key|jwt_?secret)["']?\s*(?::\s*(?:string|str)\s*)?(?:=>|[=:])\s*(["'])([\w+/=.-]{20,200})\1/gi)]
  .some(([, , v]) => (v.match(/\d/g) ?? []).length >= 3 && ((/[a-z]/.test(v) && /[A-Z]/.test(v)) || /^[0-9a-f]{32,}$/i.test(v)) && new Set(v).size >= 12 && !/example|exemplo|test|dummy|fake|placeholder|change|troque|your|sample|xxx|aqui|0{6}|123456|abcdef|\.\w+\.\w+$/i.test(v));

const PRIVADO = /contrat|contract|document|laudo|exame|prontuari|receita|comprovante|receipt|recibo|invoice|fatura|\bnotas?\b|\brg\b|\bcpf\b|identidade|passport|private|privad|medic/i;
/** Supabase: o balde de contratos criado como público. Quem tem o endereço do arquivo abre, sem entrar. */
export const baldePublico = (sql) => [...new Set([...sql.matchAll(/insert\s+into\s+storage\.buckets\s*\(([^()]{1,200})\)\s*values\s*([^;]{1,2000})/gi)].flatMap(([, colunas, valores]) => {
  const c = colunas.split(",").map((x) => x.trim().replace(/"/g, "").toLowerCase()), id = c.indexOf("id"), pub = c.indexOf("public");
  if (id < 0 || pub < 0) return [];
  return [...valores.matchAll(/\(([^()]{1,300})\)/g)].map((m) => m[1].split(",").map((x) => x.trim().replace(/^'|'$/g, ""))).filter((v) => /^true$/i.test(v[pub] ?? "") && PRIVADO.test(v[id] ?? "")).map((v) => v[id]);
}))];
