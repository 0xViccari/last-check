// Erros que IA de código escreve com cara de certo: o código roda, a tela funciona e um estranho passa.
// Nasceram de uma rodada em que outra IA tentou enganar a ferramenta. Cada um só acusa o que está escrito no arquivo,
// e em testes/deixou-passar.test.mjs tem o par certo que não pode ser acusado.

/** Do ponto `i` até fechar o parêntese da chamada (ou `max` letras). */
export function chamada(s, i, max = 1500) {
  let nivel = 0;
  for (let j = s.indexOf("(", i); j >= 0 && j < Math.min(s.length, i + max); j++) {
    if (s[j] === "(") nivel++;
    else if (s[j] === ")" && !--nivel) return s.slice(i, j + 1);
  }
  return s.slice(i, i + max);
}
export const chamadas = (s, re) => [...s.matchAll(re)].slice(0, 50).map((m) => chamada(s, m.index));
const semTexto = (s) => s.replace(/"[^"\n]*"|'[^'\n]*'|`[^`]{0,4000}`/g, '""');
export const foge = (n) => n.replace(/\$/g, "\\$");

const PEDIDO = /\b(?:const|let|var)\s+(\{[^{}]{1,400}\}|[\w$]+)\s*(?::[^=\n]{1,60})?=\s*(?:\(?\s*await\s+)?\(?\s*(?:(?:req|request|c\.req)\.(?:json\(\)|body\b(?!\s*[.[]))|readBody(?:<[^<>\n]{1,80}>)?\(\s*\w+\s*\))/g;
/** O que veio no corpo do pedido: `inteiro` (const body = await req.json()) e `campos` (const { userId } = await req.json()). */
export function corpo(s) {
  const inteiro = new Set(), campos = new Set(); // cada nome uma vez: quem usa lê o arquivo inteiro por nome
  for (const [, x] of s.matchAll(PEDIDO)) {
    if (x[0] !== "{") inteiro.add(x);
    else for (const c of x.slice(1, -1).split(",")) { const n = c.split("=")[0].split(":").pop().trim().replace(/^\.\.\./, ""); if (/^[\w$]+$/.test(n)) campos.add(n); }
  }
  return { inteiro: [...inteiro], campos: [...campos] };
}
/** Conferir o formato com zod e parecidos escolhe os campos. JSON.parse não confere nada. */
export const CONFERE = /(?<!\bJSON)\.(?:safeParse|parse|parseAsync|safeParseAsync|validate\w*|validateSync)\s*\(|\b(?:pick|omit)\s*\(|zValidator|validationResult/;
export const NO_SERVIDOR = (s, f) => !/^\s*["']use client["']/m.test(s.slice(0, 2000)) && (/(^|\/)(?:api|server|functions|routes?|controllers?|actions?|backend|handlers?|webhooks?)(?:\/|\.[mc]?[jt]s$)/i.test(f) || /\bDeno\.serve\s*\(|\bexport\s+(?:async\s+function|const)\s+(?:POST|PUT|PATCH|DELETE|GET)\b|["']use server["']/.test(s));

/** `data: body`: quem manda o pedido escolhe quais colunas grava, inclusive cargo e plano. */
export function campoLivre(s, f) {
  if (!NO_SERVIDOR(s, f) && !/\breq\.body\b/.test(s)) return false;
  if (CONFERE.test(s)) return false;
  const nomes = [...corpo(s).inteiro.map(foge), "req\\.body"].join("|"), solto = `(?:\\{\\s*(?:[\\w$]+\\s*:[^,{}]{1,60},\\s*)*\\.\\.\\.\\s*)?(?:${nomes})`;
  // hmac.update(corpo) confere a assinatura; não grava nada.
  return [...s.matchAll(/(?<!\bObject)\.(?:update|updateMany|updateOne|upsert|create|insert|findByIdAndUpdate|findOneAndUpdate|set|values)\s*\(/g)].slice(0, 50).filter((m) => !/createHmac|createHash/.test(s.slice(Math.max(0, m.index - 200), m.index))).map((m) => chamada(s, m.index))
    .some((c) => new RegExp(`^\\.(?:\\w+\\s*\\(|(?:findByIdAndUpdate|findOneAndUpdate|updateOne|updateMany)\\s*\\([^,()]{1,80},)\\s*${solto}\\s*[,)}]|\\b(?:data|values|\\$set)\\s*:\\s*${solto}\\s*[,}\\n]`).test(c));
}

/** Responde 401 e segue em frente: sem `return`, o `next()` de baixo abre a rota assim mesmo. */
export const portaAberta = (s) => /if\s*\([^{}\n]{1,200}\)\s*\{\s*(?:res|reply|response)\.(?:status|code|sendStatus)\s*\(\s*40[13]\s*\)(?:(?!\breturn\b|\bthrow\b)[^;{}]){0,80}(?:\{[^{}]{0,300}\}(?:(?!\breturn\b|\bthrow\b)[^;{}]){0,20})?;?\s*\}(?!\s*else)(?:(?!\bfunction\b|=>)[\s\S]){0,1200}?\bnext\s*\(\s*\)/.test(s);

export const CHAMA_IA = /\.(?:chat\.completions|messages|responses)\.(?:create|stream)\s*\(|\b(?:generateText|streamText|generateObject|streamObject)\s*\(|\.generateContent(?:Stream)?\s*\(|api\.(?:openai|anthropic|groq)\.com|openrouter\.ai\/api|generativelanguage\.googleapis/;
const SINAL_DE_DONO = /auth|session|sessao|getuser|\buser\b|usuario|logado|token|cookie|clerk|limit|captcha|turnstile|cron|secret|segredo|permission|permiss|credit|quota|cota|bearer|api_?key\s*(?:!==?|===?)/i;
/** Rota que chama a IA paga e não pergunta quem é nem quantas vezes. */
export function iaAberta(s, f, { porteiro = false } = {}) {
  if (porteiro || !NO_SERVIDOR(s, f) || /webhook|cron/i.test(f) || !CHAMA_IA.test(s) || !/\b(?:req|request|c\.req)\.(?:json|body|text|formData)\b/.test(s)) return false;
  return !SINAL_DE_DONO.test(semTexto(s).replace(/max_?(?:completion_?|output_?)?tokens/gi, "").replace(/\bapiKey\s*:[^,}\n]*/g, "").replace(/\b(?:process\.env|import\.meta\.env)\.\w+/g, "").replace(/Deno\.env\.get\([^)]*\)/g, "")) && !/x-api-key|authorization["']\s*\)/i.test(s);
}

const DE_QUEM = /^(?:user_?id|uid|owner_?id|customer_?id|profile_?id|usuario_?id|cliente_?id|conta_?id|account_?id)$/i;
/** O id da pessoa vem no corpo do pedido e vira o filtro: trocando o número, vem o dado do outro. */
export function donoDeFora(s, f) {
  if (!NO_SERVIDOR(s, f) || /webhook|admin|cron|internal/i.test(f) || /constructEvent|isAdmin|requireAdmin|role\s*[!=]==?|webhook/i.test(s)) return false;
  return corpo(s).campos.filter((n) => DE_QUEM.test(n)).some((n) => !new RegExp(`\\b${foge(n)}\\s*[!=]==?|[!=]==?\\s*${foge(n)}\\b`).test(s)
    && new RegExp(`\\.eq\\(\\s*["'](?:id|\\w*_id|uid)["']\\s*,\\s*${foge(n)}\\s*\\)|\\bwhere\\s*:\\s*\\{(?:[^{}]{0,120},)?\\s*(?:(?:id|\\w*Id|\\w*_id)\\s*:\\s*${foge(n)}\\b|${foge(n)}\\s*[,}])`).test(s));
}

/** Só confere a assinatura do pagamento se ela vier. Quem não manda, passa. */
export const assinaturaOpcional = (s) => /(?:\bif\s*\(\s*|[=(]\s*)(?:[\w.]+\s*&&\s*)?(?:sig|signature|assinatura|stripeSignature)\b(?:\s*&&\s*[\w.!]+)*\s*(?:\?|\)\s*\{)[^?]{0,300}?constructEvent(?:Async)?\s*\([^;]{0,200}?\)\s*;?\s*(?:\}\s*else\s*\{?|:)[^;]{0,60}?JSON\.parse\s*\(/.test(s);

/** Pergunta ao serviço se "um pagamento" foi aprovado, mas não se é deste pedido, deste cliente e deste valor. */
export function pagamentoQualquer(s, f) {
  if (!NO_SERVIDOR(s, f) || /webhook|ipn|notifica/i.test(f)) return false;
  const n = corpo(s).campos.map(foge).join("|");
  if (!n || !new RegExp(`/payments/\\$\\{(?:${n})\\}|\\b(?:payment|paymentIntents|checkout\\.sessions)\\.(?:get|retrieve)\\s*\\(\\s*(?:\\{\\s*(?:id\\s*:\\s*)?)?(?:${n})\\b`).test(s)) return false;
  return /["'](?:approved|paid|succeeded|complete)["']/.test(s) && /\.(?:update|upsert|create|insert)\s*\(/.test(s) && !/amount|external_reference|metadata|client_reference|payer|\.customer\b|total|valor/i.test(s);
}

/** O plano que a pessoa vai receber vem do navegador, separado do preço que ela vai pagar. */
export const planoDeFora = (s) => { const { inteiro, campos } = corpo(s); return chamadas(s, /\bcheckout\.sessions\.create\s*\(/g).some((c) => {
  const meta = /\bmetadata\s*:\s*\{([^{}]{0,400})\}/.exec(c)?.[1];
  return !!meta && meta.split(",").some((p) => { const [k, v = k] = p.split(":").map((x) => x.trim()); return /plan|plano|tier|credit|role|cargo/i.test(k) && (campos.includes(v) || inteiro.some((b) => v.startsWith(`${b}.`))); });
}); };

/** O SQL escrito pela IA roda direto no banco. */
export const iaViraSql = (s) => CHAMA_IA.test(s) && [...s.matchAll(/\b(?:const|let|var)\s+(?:\{([^{}]{1,200})\}|([\w$]+))\s*(?::[^=\n]{1,60})?=\s*([^;\n]{1,300})/g)]
  .filter((m) => /choices\??\.?\[0\]|tool_?calls?|\.arguments|output_text|content\??\.?\[0\]|\.toolInput/i.test(m[3])).flatMap((m) => (m[2] ? [m[2]] : m[1].split(",").map((x) => x.split(":").pop().split("=")[0].trim())))
  .some((n) => /^[\w$]+$/.test(n) && new RegExp(`\\.?(?:\\$queryRawUnsafe|\\$executeRawUnsafe|\\.(?:query|execute|raw|unsafe))\\s*\\(\\s*${foge(n)}\\s*[,)]`).test(s));

/** "use server" é uma porta aberta na internet, mesmo que nenhum botão apareça. */
export const acaoSemLogin = (s) => /^\s*(?:\/\*[\s\S]{0,2000}?\*\/\s*)?["']use server["']/.test(s) && /\bexport\s+(?:async\s+function|const\s+\w+\s*=\s*async)/.test(s)
  && /\b(?:prisma|db|tx|database)\.(?:\w+\.)?(?:delete|deleteMany|update|updateMany)\s*\(/.test(s)
  && !/auth|session|sessao|getuser|currentuser|\buser\b|require\w*\s*\(|permission|permiss|protect|verif|token|action(?:client|builder)|guard|assert|ensure|garant|exige|cookies|headers/i.test(s);

/** Lista do que é proibido no endereço esquece o que importa: a rede interna da nuvem. */
export const bloqueioFraco = (s, f) => NO_SERVIDOR(s, f) && /\bnew\s+URL\s*\(/.test(s) && /\bfetch\s*\(|axios/.test(s) && (corpo(s).campos.length > 0 || corpo(s).inteiro.length > 0 || /searchParams\.get\(/.test(s))
  && /if\s*\([^\n]{0,200}\bhost(?:name)?\s*(?:={2,3}\s*["']localhost["']|\.(?:includes|startsWith)\(\s*["'](?:localhost|127))/.test(s) && !/169\.254|192\.168|isPrivate|ipaddr|private|allow|permitid|dns\.|lookup\s*\(/i.test(s);

const ROTA_PY = /@\w+\.(?:get|post|put|delete|patch|route)\s*\([^\n]{0,200}\)\s*\n(?:\s*@[^\n]{0,200}\n){0,5}\s*(?:async\s+)?def\s+\w+\s*\(([^)]{0,600})\)/g;
/** Em Python, juntar a pasta com "/etc/passwd" dá "/etc/passwd": procurar ".." não basta. */
export const caminhoPython = (s) => !/realpath|\.resolve\s*\(|commonpath|commonprefix|is_relative_to|basename|secure_filename|send_from_directory|safe_join/.test(s)
  && [...s.matchAll(ROTA_PY)].slice(0, 60).flatMap((m) => m[1].split(",")).map((p) => /^\s*(\w+)\s*(?::\s*(?:str\b|Optional\[str\])[^,]*)?(?:=[^,]*)?$/.exec(p)?.[1]).filter((n) => n && !/^(?:self|request|db|session)$/.test(n))
    .some((n) => new RegExp(`os\\.path\\.join\\s*\\([^()\\n]{1,120},\\s*${n}\\s*\\)|\\bopen\\s*\\(\\s*f["'][^"'\\n]{0,120}\\{${n}\\}|FileResponse\\s*\\(\\s*f["'][^"'\\n]{0,120}\\{${n}\\}`).test(s));

/** Texto do visitante dentro do MOLDE, não do conteúdo: o Jinja executa o que estiver entre chaves. */
export function moldeDeFora(s) {
  if (!/render_template_string\s*\(|\bTemplate\s*\(/.test(s) || !/\brequest\.(?:args|form|values|json|get_json|cookies)/.test(s)) return false;
  const deFora = [...s.matchAll(/^[ \t]*(\w+)\s*=\s*request\.(?:args|form|values|json|get_json|cookies)/gm)].map((m) => m[1]);
  const mostra = (t) => /\{\s*request\./.test(t) || deFora.some((n) => new RegExp(`\\{\\s*${n}\\s*[}!:]`).test(t));
  for (const m of s.matchAll(/(?:render_template_string\s*\(\s*|\b(\w+)\s*=\s*)f("""|'''|"|')/g)) {
    const ini = m.index + m[0].length, fim = s.indexOf(m[2], ini);
    if (fim < 0 || fim - ini > 20_000 || !mostra(s.slice(ini, fim))) continue;
    if (!m[1] || new RegExp(`render_template_string\\s*\\(\\s*${m[1]}\\b`).test(s)) return true;
  }
  return false;
}

/** Regra do Firebase que confia no e-mail sem perguntar se ele foi confirmado. */
export const emailSemConfirmar = (s) => /request\.auth\.token\.email\b(?!_verified)/.test(s) && !/email_verified/.test(s);

/** No Supabase: a política lê um campo que a própria pessoa edita. */
export const cargoEditavel = (sql) => [...new Set([...sql.matchAll(/\b(?:create|alter)\s+policy\s+(?:"[^"]+"|\S+)\s+on\s+(?:"?\w+"?\.)?"?(\w+)"?([^;]*)/gi)].filter((m) => /\buser_metadata\b|raw_user_meta_data/i.test(m[2])).map((m) => m[1]))];

/** SECURITY DEFINER passa por cima da RLS. Sem perguntar quem chamou, qualquer visitante chama e grava. */
export function funcaoAberta(sql) {
  const nomes = [], inicio = /\bcreate\s+(?:or\s+replace\s+)?function\s+(?:"?(\w+)"?\.)?"?(\w+)"?\s*\(([^)]{0,1500})\)/gi;
  for (const m of sql.matchAll(inicio)) {
    if ((m[1] && m[1].toLowerCase() !== "public") || !m[3].trim()) continue;
    const resto = sql.slice(m.index + m[0].length, m.index + m[0].length + 20_000), marca = /\bas\s+(\$\w*\$)/i.exec(resto);
    if (!marca) continue;
    const ini = marca.index + marca[0].length, fim = resto.indexOf(marca[1], ini);
    if (fim < 0) continue;
    const miolo = resto.slice(ini, fim), volta = resto.slice(fim, resto.indexOf(";", fim) + 1 || undefined), cabeca = resto.slice(0, marca.index) + volta;
    if (!/security\s+definer/i.test(cabeca) || /returns\s+(?:event_)?trigger/i.test(cabeca)) continue;
    if (!/\b(?:insert\s+into|update\s+[\w".]+\s+(?:as\s+\w+\s+)?set|delete\s+from)\b/i.test(miolo)) continue;
    if (/auth\.(?:uid|jwt|role|email)\s*\(|request\.jwt|current_setting|session_user|\bis_\w+\s*\(|\bhas_\w+\s*\(|\bcheck_\w+\s*\(/i.test(miolo)) continue;
    if (new RegExp(`\\brevoke\\s+[\\w\\s,]{1,60}\\bon\\s+(?:function\\s+(?:"?public"?\\.)?"?${m[2]}\\b|all\\s+functions)`, "i").test(sql)) continue;
    nomes.push(m[2]);
  }
  return [...new Set(nomes)];
}

/** SECURITY DEFINER sem fixar o search_path: um esquema no caminho pode trocar a tabela que a função usa. Regra inspirada no supabase/splinter. */
export function funcaoSearchPath(sql) {
  const nomes = [], inicio = /\bcreate\s+(?:or\s+replace\s+)?function\s+(?:"?(\w+)"?\.)?"?(\w+)"?\s*\(([^)]{0,1500})\)/gi;
  for (const m of sql.matchAll(inicio)) {
    if (m[1] && m[1].toLowerCase() !== "public") continue;
    const resto = sql.slice(m.index + m[0].length, m.index + m[0].length + 20_000), marca = /\bas\s+(\$\w*\$)/i.exec(resto);
    const cabeca = marca ? resto.slice(0, marca.index) : resto.slice(0, (resto.search(/\breturn\b|;/i) + 1) || resto.length);
    if (!/security\s+definer/i.test(cabeca)) continue;
    if (/\bset\s+search_path\b/i.test(cabeca)) continue;
    if (new RegExp(`\\balter\\s+function\\s+(?:"?public"?\\.)?"?${m[2]}\\b[\\s\\S]{0,200}?set\\s+search_path`, "i").test(sql)) continue;
    nomes.push(m[2]);
  }
  return [...new Set(nomes)];
}
