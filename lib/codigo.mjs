// Erros de código que abrem conta, pagamento ou servidor. Diferente de regras.mjs, aqui é preciso olhar o arquivo inteiro:
// só acusa quando o erro está escrito nele. "Trava" é erro certo; "avisa" é quando a proteção pode morar em outro arquivo.
import { DE_TESTE, semComentario, t } from "./base.mjs";

const JS = /\.(?:[mc]?[jt]sx?|vue|svelte|astro)$/, CODIGO = /\.(?:[mc]?[jt]sx?|vue|svelte|astro|py|php|rb|go)$/;
const MAX = 1_000_000;
const noNavegador = (s) => /^\s*["']use client["']/m.test(s.slice(0, 2000));
const PAGAMENTO = /\b(?:stripe|mercado_?pago|asaas|hotmart|kiwify|pagar\.?me|pagseguro|abacate_?pay|paypal|checkout\.session|payment_intent|invoice\.paid|PAYMENT_(?:CONFIRMED|RECEIVED))\b/i;

/** Do ponto `i` em diante, até fechar o parêntese da chamada (ou `max` letras). */
function chamada(s, i, max = 1500) {
  let nivel = 0;
  for (let j = s.indexOf("(", i); j >= 0 && j < Math.min(s.length, i + max); j++) {
    if (s[j] === "(") nivel++;
    else if (s[j] === ")" && !--nivel) return s.slice(i, j + 1);
  }
  return s.slice(i, i + max);
}
const chamadas = (s, re) => [...s.matchAll(re)].slice(0, 50).map((m) => chamada(s, m.index));

/** A chave da IA lida de variável e entregue ao navegador. Chave digitada pela própria pessoa (`apiKey: chaveDela`) é outro caso e passa. */
const iaNoNavegador = (s) => chamadas(s, /\bnew\s+(?:OpenAI|Anthropic|Groq|GoogleGenAI|GoogleGenerativeAI)\s*\(/g).some((c) => {
  const nome = (/\bapiKey\s*:\s*([A-Za-z_$][\w$]*)\s*[,}]/.exec(c) ?? /\{\s*(apiKey)\s*[,}]/.exec(c) ?? /^[^(]*\(\s*([A-Za-z_$][\w$]*)\s*[,)]/.exec(c))?.[1];
  const chave = (/\bapiKey\s*:\s*(?:process\.env|import\.meta\.env)\.(\w+)/.exec(c) ?? /^[^(]*\(\s*(?:process\.env|import\.meta\.env)\.(\w+)/.exec(c)
    ?? (nome && new RegExp(`\\b(?:const|let|var)\\s+${nome.replace(/\$/g, "\\$")}\\s*(?::\\s*\\w+\\s*)?=\\s*(?:process\\.env|import\\.meta\\.env)\\.(\\w+)`).exec(s)))?.[1];
  return chave && (/dangerouslyAllowBrowser\s*:\s*true/.test(c) || /^(?:NEXT_PUBLIC|VITE|PUBLIC|REACT_APP|EXPO_PUBLIC|NUXT_PUBLIC)_/.test(chave));
});

/** O cookie do Supabase vem do navegador: `getSession()` no servidor lê sem conferir. */
const sessaoSemConferir = (s, f) => !noNavegador(s) && (/(^|\/)(?:middleware|proxy|route)\.[mc]?[jt]s$|(^|\/)(?:api|server|actions)\//.test(f) || /^[ \t]*["']use server["']/m.test(s) || /["']next\/headers["']|createServerClient/.test(s))
  && /\.auth\.getSession\s*\(/.test(s) && !/\.auth\.(?:getUser|getClaims)\s*\(/.test(s) && /if\s*\(\s*!?\s*session\b|session\??\.user/.test(s);

/** Conferir pode ser assinatura, senha no cabeçalho ou perguntar de volta ao serviço quanto foi pago. Qualquer sinal disso basta. */
const avisoSemConferir = (s, f) => /webhook|ipn\b|notificac/i.test(f) && PAGAMENTO.test(s) && /\breq(?:uest)?\.(?:body|json|text|rawBody|get_json)\b|\$_POST|php:\/\/input/.test(s)
  && !/signature|assinatura|hmac|constructEvent|timingSafeEqual|hash_equals|compare_digest|hottok|svix|secret|segredo|token|autoriz|authoriz|\.retrieve\s*\(|\bfetch\s*\(|axios|(?<!headers\(?\)?|searchParams|cookies\(?\)?|params)\.get\s*\(/i.test(s)
  && !/verif|(?<!in)valid|confer/i.test(s.replace(/"[^"\n]*"|'[^'\n]*'|`[^`\n]*`/g, ""));

const jwtFraco = (s) => /\balgorithms?["']?\s*[:=]\s*\[[^\]]{0,120}["']none["']/i.test(s) || /verify_signature["']?\s*:\s*False/.test(s)
  || /\bjwt\.(?:sign|verify|encode|decode)\s*\((?:\{[^{}]{0,300}\}|[^,()\n]{1,120}),\s*(["'])[^"'\n]{1,80}\1/.test(s);
const segredoReserva = (s) => [...s.matchAll(/\b(?:process\.env\.\w*(?:SECRET|SEGREDO)\w*\s*(?:\|\||\?\?)|os\.(?:environ\.get|getenv)\(\s*["']\w*(?:SECRET|SEGREDO)\w*["']\s*,)\s*(["'])[^"'\n]{3,}\1/g)].some((m) => !/NODE_ENV|\bPROD\b|production/.test(s.slice(Math.max(0, m.index - 300), m.index + m[0].length + 300)));

/** Devolve a origem de quem pediu sem conferir numa lista. A conferência é procurada em volta do cabeçalho: um `===` qualquer do arquivo não é conferência. */
function devolveOrigem(s) {
  const m = /Access-Control-Allow-Origin["']?\s*[,:=]\s*(?:req(?:uest)?\.headers\.(?:origin\b|get\(\s*["']origin["']\s*\))|\$_SERVER\[\s*["']HTTP_ORIGIN["']\s*\])/i.exec(s);
  if (!m || !/Access-Control-Allow-Credentials["']?\s*[,:=]\s*["']?true/i.test(s)) return false;
  return !/includes\(|\.has\(|in_array|indexOf|startsWith|endsWith|\.test\(|allow(?:ed|list)(?!-)|permitid|origin\b[^\n]{0,40}={2,3}|={2,3}[^\n]{0,40}origin\b/i.test(s.slice(Math.max(0, m.index - 1500), m.index + 300));
}
const corsAberto = (s) => chamadas(s, /\bcors\s*\(/g).some((c) => /\borigin\s*:\s*true\b/.test(c) && /\bcredentials\s*:\s*true\b/.test(c))
  || (/^CORS_(?:ALLOW_ALL_ORIGINS|ORIGIN_ALLOW_ALL)\s*=\s*True/m.test(s) && /^CORS_ALLOW_CREDENTIALS\s*=\s*True/m.test(s))
  || (/CORSMiddleware/.test(s) && /allow_origins\s*=\s*\[\s*["']\*["']\s*\]/.test(s) && /allow_credentials\s*=\s*True/.test(s))
  || devolveOrigem(s);

/** O valor cobrado vindo direto do corpo do pedido. */
const precoDeFora = (s) => chamadas(s, /\b(?:checkout\.sessions|paymentIntents|charges|preference|payment|preferences|payments)\.create\s*\(/g)
  .some((c) => /\b(?:unit_amount|amount|transaction_amount|unit_price)\s*:\s*(?:Math\.\w+\(|Number\(|parse(?:Int|Float)\()?\s*(?:req(?:uest)?\.body|body|searchParams|formData)\b\s*[.[]/.test(c));

const cookieAberto = (s) => chamadas(s, /(?<=\bcookies\(\)\)?|\bcookies|\bres|\breply|\bcookieStore)\.(?:set|cookie|setCookie)\s*\(/g)
  .some((c) => /^[^(]*\(\s*(?:\{\s*name\s*:\s*)?["'`][\w-]*(?:sess|auth|token|jwt)[\w-]*["'`]/i.test(c) && !/csrf|xsrf/i.test(c.slice(0, 80)) && /\bhttpOnly\s*:\s*false\b/.test(c));

const nomeDeFora = (s) => /\b(?:path\.(?:join|resolve)|writeFile(?:Sync)?|createWriteStream|cb)\s*\([^;\n]{0,200}\b(?:file|arquivo|foto|upload)\w*\.(?:originalname|originalFilename)\b/.test(s) && !/randomUUID|uuid|nanoid|basename|\.replace\(|slug|sanitiz|extname/i.test(s);

const SAIDA_IA = "(?:choices\\[0\\]\\.message\\.content|content\\[0\\]\\.text|response\\.output_text)";
const iaViraCodigo = (s) => new RegExp(`(?:(?<![.\\w$])(?:eval|new\\s+Function|exec|execSync)|\\b(?:child_process|cp)\\.exec(?:Sync)?|\\bos\\.system)\\s*\\([^;\\n]{0,160}${SAIDA_IA}`).test(s);

/** Comando que baixa e roda algo sozinho na hora do `npm install`. */
const INSTALA = ["preinstall", "install", "postinstall", "prepare"];
const RUIM = /\b(?:curl|wget|iwr|Invoke-WebRequest)\b[^|\n]{0,300}\|\s*(?:sudo\s+)?(?:ba|z)?sh\b|\b(?:curl|wget)\b[^|\n]{0,300}\|\s*(?:node|python3?)\b|powershell[^\n]{0,80}\s-e(?:nc|ncodedcommand)?\s|\bnode\s+-e\s+[^\n]{0,400}(?:child_process|https?:|fetch\(|eval\(|base64)|base64\s+(?:-d|--decode)[^\n]{0,80}\|/i;
function instalaPerigoso(s) {
  let j; try { j = JSON.parse(s); } catch { return false; }
  return INSTALA.some((k) => typeof j?.scripts?.[k] === "string" && RUIM.test(j.scripts[k]));
}

const CONTA = () => t("Contas e pagamento", "Accounts & payments"), PACOTE = () => t("Instalação", "Install");
/** grupo, id, arquivos, o que acusa, nível, [item], [conserto]. `so` = só aparece quando acusa, para não encher de "certo" que ninguém pediu. */
const REGRAS = [
  [PACOTE, "pacote-script", /(^|\/)package\.json$/, instalaPerigoso, "trava", ["Instalar o projeto não baixa e roda nada escondido", "Installing never downloads and runs something hidden"], ["Não rode `npm install` aqui. Leia o comando; se for seu, troque por um passo à vista. Para testar código dos outros: `npm install --ignore-scripts`.", "Do not run `npm install` here. Read the command; if it is yours, make it an explicit step. To try other people's code: `npm install --ignore-scripts`."]],
  [CONTA, "ia-navegador", JS, iaNoNavegador, "trava", ["A chave da IA não vai para o navegador", "The AI key never reaches the browser"], ["Quem abre o site copia a chave e gasta na sua conta. Chame a IA por uma rota do servidor.", "Anyone opening the site can copy the key and spend on your account. Call the AI from a server route."]],
  [CONTA, "ia-codigo", CODIGO, iaViraCodigo, "trava", ["Resposta da IA não vira comando", "AI output never becomes a command"], ["Quem escreve para a IA passa a mandar no servidor. Trate a resposta como texto, ou aceite só opções de uma lista.", "Whoever writes to the AI gets to run code. Treat the answer as text, or accept only options from a list."]],
  [CONTA, "jwt", CODIGO, jwtFraco, "trava", ["O login não aceita crachá falso (JWT)", "Login tokens cannot be forged (JWT)"], ["Confira a assinatura com um algoritmo fixo e uma chave longa vinda do ambiente, nunca escrita no código.", "Verify the signature with a fixed algorithm and a long key from the environment, never written in code."]],
  [CONTA, "segredo-reserva", CODIGO, segredoReserva, "avisa", ["Sem a chave configurada, o sistema para em vez de usar uma conhecida", "With no key set, the app stops instead of using a known one"], ["Tire o valor de reserva: se a variável faltar no servidor, qualquer um que leu o código entra. Pare com erro.", "Drop the fallback value: if the variable is missing in production, anyone who read the code gets in. Fail instead."]],
  [CONTA, "cors-codigo", CODIGO, corsAberto, "trava", ["Outro site não usa o login do seu cliente (CORS)", "Other sites cannot use your customer's login (CORS)"], ["Troque por uma lista com os endereços do seu próprio site.", "Replace it with a list of your own addresses."]],
  [CONTA, "sessao-servidor", JS, sessaoSemConferir, "avisa", ["O servidor confere quem está logado (Supabase)", "The server verifies who is signed in (Supabase)"], ["No servidor use `getClaims()` ou `getUser()`: `getSession()` só lê o cookie, e o cookie vem do navegador.", "On the server use `getClaims()` or `getUser()`: `getSession()` only reads the cookie, and the cookie comes from the browser."]],
  [CONTA, "aviso-pagamento", CODIGO, avisoSemConferir, "avisa", ["O aviso de pagamento é conferido", "Payment notifications are verified"], ["Não vi conferência neste arquivo. Sem ela, qualquer um manda um “pagou” falso. Confira a assinatura ou pergunte de volta ao serviço.", "No verification seen in this file. Without it anyone can send a fake “paid”. Check the signature or ask the provider back."]],
  [CONTA, "preco-de-fora", JS, precoDeFora, "avisa", ["O preço cobrado não vem do navegador", "The charged price does not come from the browser"], ["Receba só o código do produto e busque o preço no servidor.", "Receive only the product id and look the price up on the server."]],
  [CONTA, "cookie-codigo", JS, cookieAberto, "avisa", ["O cookie de login fica fora do alcance dos scripts", "The login cookie is out of reach of scripts"], ["Use `httpOnly: true, secure: true, sameSite: \"lax\"`.", "Use `httpOnly: true, secure: true, sameSite: \"lax\"`."]],
  [CONTA, "arquivo-nome", JS, nomeDeFora, "avisa", ["Arquivo enviado não escolhe o próprio nome", "Uploads do not choose their own name"], ["Gere o nome (`crypto.randomUUID()`), limite o tamanho e confira o conteúdo: o nome enviado pode apontar para outra pasta.", "Generate the name (`crypto.randomUUID()`), cap the size and check the content: the sent name can point to another folder."]],
];

export function codigo(proj, cfg, rel) {
  const aceito = cfg.aceitos ?? {}, vale = proj.arquivos.filter((f) => !DE_TESTE.test(f) && !/\.min\.js$/.test(f)), limpos = new Map();
  const le = (f) => { if (!limpos.has(f)) { const s = proj.le(f); limpos.set(f, s && s.length <= MAX ? (f.endsWith(".json") ? s : semComentario(s, f)) : ""); } return limpos.get(f); };
  let certos = 0, grupoOk = CONTA();
  for (const [grupo, id, onde, acusa, nivel, item, conserto] of REGRAS) {
    const alvo = vale.filter((f) => onde.test(f));
    if (!alvo.length) continue;
    const maus = alvo.filter((f) => !aceito[`${id}:${f}`] && acusa(le(f), f));
    if (maus.length) rel.nota(grupo(), id, t(...item), nivel, `${maus.slice(0, 5).join(", ")}${maus.length > 5 ? "…" : ""}`, t(...conserto));
    else certos++;
  }
  // Uma linha só para o que está certo: dez vistos seguidos ninguém lê.
  if (certos) rel.nota(grupoOk, "codigo", t(`Erros conhecidos de login, pagamento e IA: ${certos} conferidos sem achar`, `Known login, payment and AI mistakes: ${certos} checked, none found`), "ok");
}
