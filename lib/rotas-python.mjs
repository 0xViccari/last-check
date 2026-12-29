// Lê rota por rota de FastAPI, Flask e Django: o que ela recebe, quem ela exige e se usa essa pessoa para alguma coisa.
// A maioria das falhas comuns aqui é uma ausência: a rota pede o login e nunca mais olha para quem entrou.
import { chamadas, foge } from "./acesso.mjs";

const LOGIN = /get_current(?:_active)?_user|current_user|login_required|IsAuthenticated|require_login|usuario_(?:atual|logado)|get_user\b|verify_token|jwt_required|CurrentUser|oauth2_scheme/;
const CARGO = /admin(?!_?(?:plan|rout|router|app|url|prefix|api)\w*)|superuser|is_staff|staff_member|\brole|cargo|papel|permiss|scope|\bcan_|owner|dono|equipe/i;
/** Fecha o parêntese aberto em `i`, sem se perder nos parênteses de dentro (`Depends(get_db)`). */
function fecha(s, i, max = 3000) {
  let n = 0;
  for (let j = i; j < Math.min(s.length, i + max); j++) { if (s[j] === "(") n++; else if (s[j] === ")" && !--n) return j; }
  return -1;
}
const partes = (t) => { const r = []; let n = 0, a = ""; for (const c of t) { if ("([{".includes(c)) n++; if (")]}".includes(c)) n--; if (c === "," && !n) { r.push(a); a = ""; } else a += c; } return [...r, a].map((x) => x.trim()).filter(Boolean); };

/** Uma entrada por rota: endereço, porta (decoradores e assinatura), miolo, nome da pessoa logada, textos e corpos recebidos. */
export function rotasPy(s) {
  const r = [];
  for (const m of [...s.matchAll(/^(?:async )?def (\w+)\(/gm)].slice(0, 200)) {
    const abre = m.index + m[0].length - 1, f = fecha(s, abre);
    if (f < 0) continue;
    const cima = []; // os decoradores logo acima, inclusive em várias linhas
    for (const l of s.slice(Math.max(0, m.index - 1500), m.index).split("\n").slice(0, -1).reverse()) { if (!l.trim() && cima.length === 0) continue; if (/^[@ )\]]/.test(l)) cima.unshift(l); else break; }
    const enfeite = cima.join("\n"), assinatura = s.slice(abre + 1, f), rota = /@\w+\.(?:get|post|put|patch|delete|route|api_route)\s*\(\s*(?:path\s*=\s*)?["']([^"'\n]{0,200})["']/.exec(enfeite);
    const django = !rota && /^\s*request\b/.test(assinatura);
    if (!rota && !django) continue;
    const resto = s.slice(f + 1), fim = /\n(?=[^\s#)])/.exec(resto), miolo = resto.slice(0, fim ? fim.index : 6000).slice(0, 6000);
    const texto = [], corpo = [], numero = []; let quem = "";
    for (const p of partes(assinatura)) {
      const x = /^(\w+)\s*(?::\s*([\s\S]{1,200}?))?\s*(?:=\s*([\s\S]{0,300}))?$/.exec(p);
      if (!x || /^(?:self|request|req|response|args|kwargs)$/.test(x[1])) continue;
      if (/Depends|Security|CurrentUser|current_user/.test(p)) { if (LOGIN.test(p)) quem = x[1]; continue; }
      if (!x[2] || /^(?:str|Optional\[str\]|str\s*\|\s*None|Annotated\[\s*str\b)/.test(x[2])) texto.push(x[1]);
      else if (/^(?:int|float|bool|UUID|date|Optional\[int\])/.test(x[2])) numero.push(x[1]);
      else if (/^[A-Z]\w+$/.test(x[2].trim()) && !/^(?:Session|AsyncSession|Request|Response|UploadFile|BackgroundTasks)/.test(x[2])) corpo.push({ nome: x[1], tipo: x[2].trim() });
    }
    r.push({ caminho: rota?.[1] ?? "", porta: enfeite + assinatura, miolo, quem, texto, numero, corpo, django, logado: !!quem || LOGIN.test(enfeite) });
  }
  return r;
}
/** A rota usa a pessoa logada em algum ponto do miolo? `quem.id`, `quem=quem`, `request.user`, `current_user`. */
const usaQuem = (r) => (r.quem && new RegExp(`\\b${foge(r.quem)}\\b`).test(r.miolo)) || /\brequest\.user\b|\bcurrent_user\b|\bget_queryset|\bsession\[|\bg\.user/.test(r.miolo);

const COISA = "(?:pedido|order|agendamento|appointment|reserva|booking|fatura|invoice|cliente|customer|mensagem|message|documento|document|prontuario|paciente|patient|endereco|address|boleto|contrato|contract|recibo|receipt|assinatura|subscription|cobranca|consulta|exame|nota|note|arquivo|file|item|task|tarefa|projeto|project)s?";
export const semDonoPy = (s, f) => /\.py$/.test(f) && !/admin|webhook|cron|internal/i.test(f) && !/dependencies\s*=\s*\[[^\]]{0,200}(?:admin|superuser|staff)/i.test(s) && rotasPy(s).some((r) => {
  const ids = [...r.texto, ...r.numero].filter((n) => /(?:^|_)(?:id|uuid|codigo|numero)$|_id$|^pk$/i.test(n));
  if (!r.logado || usaQuem(r) || CARGO.test(r.porta) || CARGO.test(r.miolo) || !ids.length) return false;
  const N = ids.map(foge).join("|");
  return new RegExp(`\\b(${COISA})\\.id\\s*==\\s*(?:${N})\\b|\\.(?:get|query)\\(\\s*(${COISA})\\s*,\\s*(?:${N})\\b|\\b(${COISA})\\.(?:objects|query)\\.(?:get|filter|filter_by)\\(\\s*(?:id|pk)\\s*=\\s*(?:${N})\\s*\\)|get_object_or_404\\(\\s*(${COISA})\\s*,\\s*(?:id|pk)\\s*=\\s*(?:${N})\\s*\\)`, "i").test(r.miolo);
});

/** Rota com "admin" no endereço que só pede login. */
export const equipePy = (s, f) => /\.py$/.test(f) && !/(?:include_router|APIRouter|Blueprint)\s*\([^)]{0,300}(?:require_admin|admin_only|superuser|is_admin)/i.test(s)
  && rotasPy(s).some((r) => !r.django && /(?:^|\/)admin(?:\/|$)/i.test(r.caminho) && !/login|logout/i.test(r.caminho) && r.logado && !usaQuem(r) && !CARGO.test(r.porta.split(r.caminho).join("")) && !CARGO.test(r.miolo));

/** A rota chama a IA paga e não exige login, limite nem chave. */
export const IA_PY = /\.(?:chat\.completions|messages|responses)\.create\s*\(|\.generate_content\s*\(|api\.(?:openai|anthropic|groq)\.com/;
export const iaPy = (s, f) => /\.py$/.test(f) && !/webhook|cron|worker|task/i.test(f) && IA_PY.test(s) && !/limiter|ratelimit|rate_limit|throttle|slowapi|quota|cota|api_key_header|APIKeyHeader|HTTPBearer|OAuth2|before_request|captcha|turnstile|(?:APIRouter|FastAPI)\s*\([^)]{0,300}dependencies/i.test(s)
  && rotasPy(s).some((r) => !r.logado && !usaQuem(r) && IA_PY.test(r.miolo) && !/Depends|Security|auth|login|token|session|permission/i.test(r.porta.replace(/max_tokens/g, "")) && !/authorization|session|\buser\b|credit|saldo/i.test(r.miolo.replace(/["']role["']\s*:\s*["']user["']/g, "")));

const DINHEIRO = "(?:preco|price|valor|total|amount|valor_total|total_price|valor_reais|valor_centavos|amount_cents)";
/** O valor da cobrança é o que o visitante mandou. Doação e recarga são de valor livre mesmo. */
export const precoPy = (s, f) => /\.py$/.test(f) && !/doac|donat|gorjeta|\btip|recarga|top_?up|deposit|admin|webhook/i.test(s + f) && rotasPy(s).some((r) => r.corpo.some(({ nome }) => {
  const V = `${foge(nome)}\\.${DINHEIRO}\\b`;
  const cobra = /\b\w{0,40}(?:cobranca|pix|payment|pagamento|charge|checkout|preference|invoice|PaymentIntent)\w{0,40}(?:\.\w+){0,2}\s*\(/gi;
  return chamadas(r.miolo, cobra).some((c) => new RegExp(V, "i").test(c)) && !new RegExp(`${V}\\s*(?:[!=]=|[<>])|(?:[!=]=|[<>]=?)\\s*${V}`).test(r.miolo);
}));

/** Troca a senha de quem o pedido disser, sem senha atual, sem código e sem login. */
export const trocaSenhaPy = (s, f) => /\.py$/.test(f) && rotasPy(s).some((r) => !r.logado && /\.set_password\s*\(|\.(?:senha|password)(?:_hash)?\s*=\s*\w/.test(r.miolo) && /(?:filter|filter_by|get)\(\s*(?:\w+\.)?email\s*={1,2}/.test(r.miolo)
  && !/check_password|token|codigo|code|otp|authenticate|verify|signature|request\.user|current_user|create|session|loads\(\s*\w+\s*,\s*max_age/i.test(r.miolo + r.porta) && /nova|new|reset|troc|alter|change|redefin/i.test(r.miolo + r.caminho));

const PROVA = /signature|hmac|compare_digest|verif|valida_|confere|Header\(|headers|secret|segredo|token|requests\.|httpx|aiohttp|\.retrieve\(|consulta_|stripe\.|gateway|provedor|provider/i;
/** O pedido vira pago porque alguém chamou a rota dizendo que foi pago. */
export const pagoPy = (s, f) => /\.py$/.test(f) && !/admin|backoffice/i.test(f) && rotasPy(s).some((r) => {
  const tudo = r.porta + r.miolo;
  if (PROVA.test(tudo) || CARGO.test(tudo) || !/pix|pagament|payment|\bpag[oa]\b|\bpaid\b|webhook|cobranca/i.test(r.caminho + r.miolo)) return false;
  if (r.corpo.length && /\.(?:status|pago|paid|ativa|ativo)\s*=\s*(?:["'](?:pago|paga|paid|ativa|ativo|active|aprovado|approved)["']|True)/.test(r.miolo)) return true;
  // `pedido.status = novo`, com o novo vindo do pedido e "pago" entre os aceitos.
  const n = /^[ \t]*(\w+)\s*=\s*(?:\w+|request\.(?:POST|data|json))(?:\.get\(\s*|\[\s*)["']status["']/m.exec(r.miolo)?.[1];
  return !!n && /["'](?:pago|paid)["']/.test(r.miolo) && new RegExp(`\\b\\w*(?:pedido|order|compra|fatura|invoice|cobranca)\\w*\\.status\\s*=\\s*${n}\\b`, "i").test(r.miolo);
});

/** Lista completa de clientes, com e-mail e CPF, para qualquer pessoa que entrou. */
export const listaDeTodos = (s, f) => /\.py$/.test(f) && !/staff_member_required|user_passes_test|permission_required|UserPassesTestMixin/.test(s) && rotasPy(s).some((r) => r.logado && !usaQuem(r) && !CARGO.test(r.porta.split(r.caminho || "\0").join("")) && !CARGO.test(r.miolo)
  && /\b(?:Cliente|Customer|User|Usuario|Paciente|Patient|Membro|Member|Aluno|Lead)s?\.objects\.(?:all\(\)|values\()/.test(r.miolo) && /["'](?:email|cpf|telefone|phone|documento)["']/.test(r.miolo));

/** Nomes de texto livre que chegam pela assinatura da rota. */
export const textosDaRota = (s) => rotasPy(s).flatMap((r) => r.texto);
