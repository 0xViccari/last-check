// Erros de código que abrem conta, pagamento ou servidor. Diferente de regras.mjs, aqui é preciso olhar o arquivo inteiro:
// só acusa quando o erro está escrito nele. "Trava" é erro certo; "avisa" é quando a proteção pode morar em outro arquivo.
import { acaoSemLogin, assinaturaOpcional, bloqueioFraco, caminhoPython, campoLivre, chamadas, corpo, donoDeFora, iaAberta, iaViraSql, moldeDeFora, pagamentoQualquer, planoDeFora, portaAberta } from "./acesso.mjs";
import { DE_TESTE, semComentario, t } from "./base.mjs";
import { arquivoDoOutro, contaDupla, entrarComoOutro, envioLivre, filtroLivre, linkDoHost, origemRefletida, pagoPelaUrl, quantidadeNegativa, segredoFixo, senhaNaConsulta, senhaSemEspera, shellLigado, vmDeFora, voltaSemConferir } from "./golpes.mjs";

const JS = /\.(?:[mc]?[jt]sx?|vue|svelte|astro)$/, CODIGO = /\.(?:[mc]?[jt]sx?|vue|svelte|astro|py|php|rb|go)$/;
const MAX = 1_000_000;
const noNavegador = (s) => /^\s*["']use client["']/m.test(s.slice(0, 2000));
const PAGAMENTO = /\b(?:stripe|mercado_?pago|asaas|hotmart|kiwify|pagar\.?me|pagseguro|abacate_?pay|paypal|checkout\.session|payment_intent|invoice\.paid|PAYMENT_(?:CONFIRMED|RECEIVED))\b/i;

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
  .some((c) => /\b(?:unit_amount|amount|transaction_amount|unit_price)\s*:\s*(?:Math\.\w+\(|Number\(|parse(?:Int|Float)\()?\s*(?:req(?:uest)?\.body|body|searchParams|formData)\b\s*[.[]/.test(c)
    || corpo(s).campos.some((n) => new RegExp(`\\b(?:unit_amount|amount|transaction_amount|unit_price)\\s*:\\s*(?:Math\\.\\w+\\(|Number\\(|parse(?:Int|Float)\\()?\\s*${n.replace(/\$/g, "\\$")}\\b(?!\\s*[.[])`).test(c)));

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
  // O jeito que o Husky ensina de não instalar em produção: roda só o próprio Husky.
  const semHusky = (c) => c.replace(/require\(['"](?:node:)?child_process['"]\)\.execSync\(\s*['"]husky(?: install)?['"][^()]{0,60}\)/g, "");
  return INSTALA.some((k) => typeof j?.scripts?.[k] === "string" && RUIM.test(semHusky(j.scripts[k])));
}

const CONTA = () => t("Contas e pagamento", "Accounts & payments"), PACOTE = () => t("Instalação", "Install"), SERVIDOR = () => t("Servidor", "Server");
/** grupo, id, arquivos, o que acusa, nível, [item], [conserto]. `so` = só aparece quando acusa, para não encher de "certo" que ninguém pediu. */
const REGRAS = [
  [PACOTE, "pacote-script", /(^|\/)package\.json$/, instalaPerigoso, "trava", ["Instalar o projeto não baixa e roda nada escondido", "Installing never downloads and runs something hidden"], ["Não rode `npm install` aqui. Leia o comando; se for seu, troque por um passo à vista. Para testar código dos outros: `npm install --ignore-scripts`.", "Do not run `npm install` here. Read the command; if it is yours, make it an explicit step. To try other people's code: `npm install --ignore-scripts`."]],
  [CONTA, "ia-navegador", JS, iaNoNavegador, "trava", ["A chave da IA não vai para o navegador", "The AI key never reaches the browser"], ["Quem abre o site copia a chave e gasta na sua conta. Chame a IA por uma rota do servidor.", "Anyone opening the site can copy the key and spend on your account. Call the AI from a server route."]],
  [CONTA, "ia-codigo", CODIGO, (s) => iaViraCodigo(s) || iaViraSql(s), "trava", ["Resposta da IA não vira comando", "AI output never becomes a command"], ["Quem escreve para a IA passa a mandar no servidor ou no banco. Trate a resposta como texto, ou aceite só opções de uma lista.", "Whoever writes to the AI gets to run code or queries. Treat the answer as text, or accept only options from a list."]],
  [CONTA, "jwt", CODIGO, jwtFraco, "trava", ["O login não aceita crachá falso (JWT)", "Login tokens cannot be forged (JWT)"], ["Confira a assinatura com um algoritmo fixo e uma chave longa vinda do ambiente, nunca escrita no código.", "Verify the signature with a fixed algorithm and a long key from the environment, never written in code."]],
  [CONTA, "segredo-reserva", CODIGO, segredoReserva, "avisa", ["Sem a chave configurada, o sistema para em vez de usar uma conhecida", "With no key set, the app stops instead of using a known one"], ["Tire o valor de reserva: se a variável faltar no servidor, qualquer um que leu o código entra. Pare com erro.", "Drop the fallback value: if the variable is missing in production, anyone who read the code gets in. Fail instead."]],
  [CONTA, "cors-codigo", CODIGO, (s) => corsAberto(s) || origemRefletida(s), "trava", ["Outro site não usa o login do seu cliente (CORS)", "Other sites cannot use your customer's login (CORS)"], ["Troque por uma lista com os endereços do seu próprio site.", "Replace it with a list of your own addresses."]],
  [CONTA, "sessao-servidor", JS, sessaoSemConferir, "avisa", ["O servidor confere quem está logado (Supabase)", "The server verifies who is signed in (Supabase)"], ["No servidor use `getClaims()` ou `getUser()`: `getSession()` só lê o cookie, e o cookie vem do navegador.", "On the server use `getClaims()` or `getUser()`: `getSession()` only reads the cookie, and the cookie comes from the browser."]],
  [CONTA, "aviso-pagamento", CODIGO, avisoSemConferir, "avisa", ["O aviso de pagamento é conferido", "Payment notifications are verified"], ["Não vi conferência neste arquivo. Sem ela, qualquer um manda um “pagou” falso. Confira a assinatura ou pergunte de volta ao serviço.", "No verification seen in this file. Without it anyone can send a fake “paid”. Check the signature or ask the provider back."]],
  [CONTA, "preco-de-fora", JS, precoDeFora, "avisa", ["O preço cobrado não vem do navegador", "The charged price does not come from the browser"], ["Receba só o código do produto e busque o preço no servidor.", "Receive only the product id and look the price up on the server."]],
  [CONTA, "cookie-codigo", JS, cookieAberto, "avisa", ["O cookie de login fica fora do alcance dos scripts", "The login cookie is out of reach of scripts"], ["Use `httpOnly: true, secure: true, sameSite: \"lax\"`.", "Use `httpOnly: true, secure: true, sameSite: \"lax\"`."]],
  [CONTA, "arquivo-nome", JS, nomeDeFora, "avisa", ["Arquivo enviado não escolhe o próprio nome", "Uploads do not choose their own name"], ["Gere o nome (`crypto.randomUUID()`), limite o tamanho e confira o conteúdo: o nome enviado pode apontar para outra pasta.", "Generate the name (`crypto.randomUUID()`), cap the size and check the content: the sent name can point to another folder."]],
  [CONTA, "porta-aberta", JS, portaAberta, "trava", ["Quem não pode entrar é barrado de verdade", "Who may not enter is really stopped"], ["Ponha `return` antes de `res.status(401)` e de `res.status(403)`: sem ele o código continua e o `next()` abre a rota.", "Put `return` before `res.status(401)` and `res.status(403)`: without it the code goes on and `next()` opens the route."]],
  [CONTA, "assinatura-opcional", JS, assinaturaOpcional, "trava", ["A assinatura do pagamento é sempre exigida", "The payment signature is always required"], ["Sem assinatura, recuse com erro 400. Tire o caminho que lê o aviso com `JSON.parse`.", "With no signature, refuse with a 400. Remove the path that reads the event with `JSON.parse`."]],
  [CONTA, "pagamento-qualquer", JS, pagamentoQualquer, "avisa", ["O pagamento conferido é o deste pedido", "The payment checked belongs to this order"], ["Além de aprovado, confira o valor, de quem é o pagamento e se ele já foi usado antes de liberar.", "Besides approved, check the amount, who paid and whether it was already used before releasing."]],
  [CONTA, "plano-de-fora", JS, planoDeFora, "avisa", ["O plano liberado vem do preço pago", "The plan granted comes from the price paid"], ["Receba só o código do produto e descubra no servidor qual plano ele dá. O nome do plano que o navegador manda não vale.", "Receive only the product id and find on the server which plan it grants. The plan name the browser sends does not count."]],
  [CONTA, "campo-livre", JS, campoLivre, "avisa", ["O cliente só muda os campos permitidos", "Customers can only change allowed fields"], ["Escolha os campos um a um (`{ nome: body.nome }`) ou confira com um esquema. Nunca grave o corpo inteiro do pedido.", "Pick fields one by one (`{ name: body.name }`) or validate with a schema. Never save the whole request body."]],
  [CONTA, "dono-de-fora", JS, donoDeFora, "avisa", ["O servidor sabe de quem são os dados", "The server knows whose data it is"], ["Use o id de quem está logado (o da sessão), não o que veio no pedido.", "Use the id of the signed-in person (from the session), not the one in the request."]],
  [CONTA, "acao-sem-login", JS, acaoSemLogin, "avisa", ["Ação do servidor confere quem chamou", "Server actions check who called"], ["Função com `\"use server\"` pode ser chamada por qualquer pessoa, mesmo sem botão na tela. Confira a sessão e o dono dentro dela.", "A `\"use server\"` function can be called by anyone, even with no button on screen. Check the session and the owner inside it."]],
  [CONTA, "ia-aberta", JS, iaAberta, "avisa", ["A rota da IA sabe quem está usando", "The AI route knows who is using it"], ["Não vi login nem limite neste arquivo. Exija conta, limite as vezes por pessoa e fixe o modelo e o tamanho da resposta no servidor.", "No sign-in or limit seen in this file. Require an account, cap uses per person and fix the model and answer size on the server."]],
  [SERVIDOR, "caminho-python", /\.py$/, caminhoPython, "avisa", ["O visitante não escolhe o arquivo que o servidor abre", "Visitors do not choose which file the server opens"], ["Use `Path(pasta, nome).resolve()` e confira com `is_relative_to(pasta)`: procurar `..` não segura um caminho que começa com `/`.", "Use `Path(folder, name).resolve()` and check `is_relative_to(folder)`: looking for `..` does not stop a path that starts with `/`."]],
  [SERVIDOR, "molde-de-fora", /\.py$/, moldeDeFora, "trava", ["Texto do visitante não entra no molde da página", "Visitor text never enters the page template"], ["Passe o texto como variável: `render_template_string(\"<h2>{{ nome }}</h2>\", nome=nome)`.", "Pass the text as a variable: `render_template_string(\"<h2>{{ name }}</h2>\", name=name)`."]],
  [SERVIDOR, "endereco-interno", JS, bloqueioFraco, "avisa", ["O endereço que o visitante manda não alcança a rede interna", "A visitor's address cannot reach the internal network"], ["Barrar `localhost` não basta: `169.254.169.254` entrega as chaves da nuvem. Aceite só uma lista de sites, ou resolva o endereço e recuse os internos, também depois de redirecionar.", "Blocking `localhost` is not enough: `169.254.169.254` hands over cloud keys. Allow only listed sites, or resolve the address and refuse internal ones, after redirects too."]],
  [CONTA, "senha-sem-espera", JS, senhaSemEspera, "trava", ["A senha é conferida de verdade", "The password is really checked"], ["Ponha `await` antes de `compare`: sem ele a resposta é sempre \"sim\" e qualquer senha entra.", "Put `await` before `compare`: without it the answer is always \"yes\" and any password works."]],
  [CONTA, "senha-na-consulta", CODIGO, senhaNaConsulta, "trava", ["A senha não é conferida dentro da consulta ao banco", "The password is not checked inside the database query"], ["Busque a pessoa só pelo e-mail e compare a senha com `bcrypt.compare` ou argon2. Guarde a senha cifrada, nunca como foi digitada.", "Look the person up by email only and compare the password with `bcrypt.compare` or argon2. Store it hashed, never as typed."]],
  [CONTA, "segredo-fixo", /\.(?:[mc]?[jt]s|py)$/, segredoFixo, "trava", ["O segredo do login vem do ambiente", "The sign-in secret comes from the environment"], ["Leia de uma variável do servidor e crie um novo, longo e sorteado: o que está no código já não vale.", "Read it from a server variable and create a new, long, random one: the one in the code is burned."]],
  [CONTA, "pago-pela-url", JS, pagoPelaUrl, "trava", ["O pagamento é confirmado com quem cobra", "Payment is confirmed with the provider"], ["O endereço da volta só mostra a tela. Marque como pago no aviso do serviço de pagamento, ou consulte o pagamento lá antes de gravar.", "The return address only shows the screen. Mark as paid from the provider's event, or look the payment up there before saving."]],
  [CONTA, "quantidade-negativa", JS, quantidadeNegativa, "avisa", ["A quantidade do pedido é conferida", "The order quantity is checked"], ["Aceite só número inteiro de 1 para cima: com quantidade negativa, um item desconta o outro.", "Accept only whole numbers from 1 up: with a negative quantity one item discounts another."]],
  [CONTA, "conta-dupla", JS, contaDupla, "avisa", ["Saldo e cupom aguentam dois pedidos juntos", "Balance and coupons survive two requests at once"], ["Confira e desconte no mesmo comando do banco (`update ... where saldo >= valor`), ou dentro de uma transação com a linha travada.", "Check and deduct in the same database command (`update ... where balance >= amount`), or in a transaction with the row locked."]],
  [CONTA, "entrar-como-outro", JS, entrarComoOutro, "avisa", ["Só a equipe entra na conta de outra pessoa", "Only staff can enter someone else's account"], ["Estar logado não basta: confira o cargo de quem pede antes de criar o login, e anote quem fez.", "Being signed in is not enough: check the caller's role before creating the login, and log who did it."]],
  [CONTA, "link-do-host", JS, linkDoHost, "avisa", ["O link de entrar leva ao seu endereço", "The sign-in link leads to your address"], ["Monte o link com o endereço fixo do seu site (uma variável do servidor), nunca com o cabeçalho `host` do pedido.", "Build the link from your site's fixed address (a server variable), never from the request `host` header."]],
  [CONTA, "volta-sem-conferir", JS, voltaSemConferir, "avisa", ["A volta da conexão é da mesma pessoa que começou", "The connection returns to whoever started it"], ["Guarde um `state` sorteado no cookie, compare na volta e use a loja de quem está logado.", "Store a random `state` in a cookie, compare it on return and use the signed-in person's store."]],
  [CONTA, "arquivo-do-outro", JS, arquivoDoOutro, "avisa", ["Cada um baixa só os próprios arquivos", "People only download their own files"], ["Com a chave de administrador as regras do Supabase não valem. Confira se o caminho começa com o id de quem está logado.", "With the admin key Supabase rules do not apply. Check that the path starts with the signed-in person's id."]],
  [CONTA, "envio-livre", JS, envioLivre, "avisa", ["Você decide que tipo de arquivo entra", "You decide which file types get in"], ["Aceite só os tipos de uma lista (imagem, PDF) e crie o nome do arquivo no servidor.", "Accept only types from a list (images, PDF) and create the file name on the server."]],
  [SERVIDOR, "filtro-livre", /\.py$/, filtroLivre, "avisa", ["O visitante não escolhe o campo da busca", "Visitors do not choose the search field"], ["Copie só os filtros permitidos, um a um. Com `filter(**pedido)` dá para perguntar pela senha, letra por letra.", "Copy only the allowed filters, one by one. With `filter(**request)` anyone can ask about the password, letter by letter."]],
  [SERVIDOR, "vm-de-fora", JS, vmDeFora, "avisa", ["Texto de estranho não roda como código", "Stranger text does not run as code"], ["O `vm` do Node não isola nada, segundo a documentação dele. Para conta, use uma biblioteca que só faz conta.", "Node's `vm` isolates nothing, per its own docs. For math, use a library that only does math."]],
  [SERVIDOR, "shell-ligado", JS, shellLigado, "avisa", ["Argumento de fora não vira comando", "Outside arguments never become commands"], ["Tire o `shell: true`: a lista de argumentos só protege sem ele. E ponha `--` antes do que veio de fora.", "Remove `shell: true`: the argument list only protects without it. And put `--` before outside values."]],
];

export function codigo(proj, cfg, rel) {
  const aceito = cfg.aceitos ?? {}, vale = proj.arquivos.filter((f) => !DE_TESTE.test(f) && !/\.min\.js$/.test(f)), limpos = new Map();
  const le = (f) => { if (!limpos.has(f)) { const s = proj.le(f); limpos.set(f, s && s.length <= MAX ? (f.endsWith(".json") ? s : semComentario(s, f)) : ""); } return limpos.get(f); };
  // Quem confere o login num arquivo só (middleware) não repete a conferência em cada rota.
  const ctx = { porteiro: vale.some((f) => /(^|\/)(?:middleware|proxy)\.[mc]?[jt]s$/.test(f) && /auth|session|getUser|clerk|token/i.test(le(f))) };
  let certos = 0, grupoOk = CONTA();
  for (const [grupo, id, onde, acusa, nivel, item, conserto] of REGRAS) {
    const alvo = vale.filter((f) => onde.test(f));
    if (!alvo.length) continue;
    const maus = alvo.filter((f) => !aceito[`${id}:${f}`] && acusa(le(f), f, ctx));
    if (maus.length) rel.nota(grupo(), id, t(...item), nivel, `${maus.slice(0, 5).join(", ")}${maus.length > 5 ? "…" : ""}`, t(...conserto));
    else certos++;
  }
  // Uma linha só para o que está certo: dez vistos seguidos ninguém lê.
  if (certos) rel.nota(grupoOk, "codigo", t(`Erros conhecidos de login, pagamento e IA: ${certos} conferidos sem achar`, `Known login, payment and AI mistakes: ${certos} checked, none found`), "ok");
}
