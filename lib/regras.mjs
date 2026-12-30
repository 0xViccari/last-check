// Descuidos que o próprio arquivo prova, por tipo de projeto. Regra aqui só entra se quase nunca erra: na dúvida, é trabalho do Semgrep.
import { baldePublico } from "./esquecidos.mjs";
import { cargoEditavel, emailSemConfirmar, funcaoAberta, funcaoSearchPath } from "./acesso.mjs";
import { DE_TESTE, semComentario, t } from "./base.mjs";
import { funcaoSemPorta, imagemDeFora, segredoNoWrangler, visaoAberta } from "./nuvem.mjs";

const CODIGO = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|py|php|go|rb|java|kt|cs|swift|dart|rs)$/;

const APP = () => t("Aplicativo de celular", "Mobile app"), PC = () => t("Programa de computador", "Desktop app"), EXT = () => t("Extensão de navegador", "Browser extension"), SRV = () => t("Servidor", "Server"), BD = () => t("Banco", "Database"), CI = "GitHub Actions";

/** grupo, id, quais arquivos, o que acusa, nível, [item pt, en], [conserto pt, en] */
const REGRAS = [
  [APP, "android-debug", /AndroidManifest\.xml$/, /android:debuggable\s*=\s*"true"/, "trava", ["Android sem modo de depuração", "Android is not debuggable"], ["Tire `android:debuggable`: com ele, qualquer um abre o app por dentro.", "Remove `android:debuggable`: with it anyone can attach to the app."]],
  [APP, "android-http", /AndroidManifest\.xml$/, /android:usesCleartextTraffic\s*=\s*"true"/, "avisa", ["Android só conversa por https", "Android talks https only"], ["Tire `usesCleartextTraffic` e use https em toda chamada.", "Drop `usesCleartextTraffic` and call https everywhere."]],
  [APP, "ios-http", /Info\.plist$/, /<key>NSAllowsArbitraryLoads<\/key>\s*<true\s*\/>/, "avisa", ["iPhone só conversa por https", "iOS talks https only"], ["Tire `NSAllowsArbitraryLoads`; a Apple também pede justificativa.", "Remove `NSAllowsArbitraryLoads`; Apple asks you to justify it too."]],
  [APP, "flutter-env", /(^|\/)pubspec\.yaml$/, /^\s+-\s+["']?(?:[\w/]+\/)?\.env\b/m, "trava", ["O .env não vai dentro do app Flutter", "The .env is not bundled in the Flutter app"], ["Arquivo em `assets` viaja dentro do app e qualquer um extrai. Deixe a chave no servidor.", "Anything in `assets` ships in the package and can be extracted. Keep the key on a server."]],
  [PC, "electron-node", /\.(m?js|cjs|ts)$/, /nodeIntegration\s*:\s*true/, "trava", ["Janela do Electron sem acesso ao computador", "Electron windows have no Node access"], ["Use `nodeIntegration: false` e fale com o sistema por um `preload` pequeno.", "Set `nodeIntegration: false` and go through a small `preload`."]],
  [PC, "electron-isola", /\.(m?js|cjs|ts)$/, /contextIsolation\s*:\s*false/, "trava", ["Electron com a página isolada", "Electron context isolation is on"], ["Tire `contextIsolation: false`: o padrão já protege.", "Remove `contextIsolation: false`: the default is safe."]],
  [PC, "electron-web", /\.(m?js|cjs|ts)$/, /webSecurity\s*:\s*false/, "trava", ["Electron com a proteção do navegador ligada", "Electron web security is on"], ["Tire `webSecurity: false`.", "Remove `webSecurity: false`."]],
  [PC, "tauri-csp", /(^|\/)tauri\.conf\.json$/, /"csp"\s*:\s*null/, "avisa", ["Tauri com política de conteúdo", "Tauri has a content policy"], ["Preencha `csp` com `default-src 'self'` e abra só o que usa.", "Set `csp` to `default-src 'self'` and open only what you use."]],
  [EXT, "ext-tudo", /(^|\/)manifest\.json$/, (s) => /"manifest_version"/.test(s) && /"(?:host_permissions|permissions)"\s*:\s*\[[^\]]*"(?:<all_urls>|\*:\/\/\*\/\*|https?:\/\/\*\/\*)"/.test(s), "avisa", ["A extensão pede só os sites que usa", "The extension asks only for the sites it uses"], ["Troque `<all_urls>` pelos endereços de verdade: a loja revisa e a pessoa confia mais.", "Replace `<all_urls>` with the real hosts: reviews go faster and people trust it more."]],
  [EXT, "ext-eval", /(^|\/)manifest\.json$/, (s) => /"manifest_version"/.test(s) && /unsafe-eval/.test(s.replace(/wasm-unsafe-eval/g, "")), "trava", ["A extensão não roda texto como código", "The extension never evals text"], ["Tire `unsafe-eval` da política.", "Remove `unsafe-eval` from the policy."]],
  [SRV, "tls", CODIGO, /rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED['"\]]*\s*=\s*['"]?0|\bverify\s*=\s*False\b|InsecureSkipVerify\s*:\s*true|CURLOPT_SSL_VERIFYPEER\s*(?:,|=>)\s*(?:false|0)|OpenSSL::SSL::VERIFY_NON[E]/, "avisa", ["Nenhuma conexão aceita certificado falso", "No connection accepts a fake certificate"], ["Sem conferir o certificado, alguém no meio lê tudo. Corrija o certificado em vez de desligar a conferência.", "Without that check anyone in the middle reads everything. Fix the certificate instead of disabling it."]],
  [SRV, "django-debug", /(^|\/)settings(\/(base|prod\w*|__init__))?\.py$/, /^DEBUG\s*=\s*True\b/m, "trava", ["Django sem modo de depuração", "Django debug is off"], ["Leia do ambiente: `DEBUG = os.environ.get('DEBUG') == '1'`.", "Read it from the environment: `DEBUG = os.environ.get('DEBUG') == '1'`."]],
  [SRV, "django-host", /(^|\/)settings(\/(base|prod\w*|__init__))?\.py$/, /^ALLOWED_HOSTS\s*=\s*\[\s*['"]\*['"]/m, "avisa", ["Django só atende o seu endereço", "Django answers only for your host"], ["Troque `*` pelo seu domínio em ALLOWED_HOSTS.", "Replace `*` with your domain in ALLOWED_HOSTS."]],
  [SRV, "flask-debug", /\.py$/, /\.run\([^)]*debug\s*=\s*True/, "avisa", ["Flask sem modo de depuração", "Flask debug is off"], ["O modo de depuração deixa rodar código pela página de erro. Leia do ambiente e publique com gunicorn.", "Debug mode runs code from the error page. Read it from the environment and serve with gunicorn."]],
  [SRV, "php-info", /\.php$/, /\bphpinfo\s*\(\s*\)/, "avisa", ["Nenhuma página mostra a configuração do PHP", "No page prints the PHP configuration"], ["Apague a página com `phpinfo()`.", "Delete the page that calls `phpinfo()`."]],
  [SRV, "dev-rede", /(^|\/)(vite\.config\.\w+|package\.json)$/, /\bhost:\s*(?:true|["']0\.0\.0\.0["'])|"dev[^"]*":\s*"[^"]*(?:--host(?!name)(?!\s+(?:127|localhost))|-H 0\.0\.0\.0)/, "avisa", ["Servidor de desenvolvimento só neste computador", "The dev server stays on this machine"], ["Aberto na rede, quem está no mesmo wi-fi lê o seu projeto. Tire o `--host`.", "Open to the network, anyone on the same wifi reads your project. Drop `--host`."]],
  [SRV, "docker-chave", /(^|\/)(?:[\w.-]+\.)?Dockerfile(?:\.[\w-]+)?$/, /^[ \t]*(?:COPY|ADD)\s+(?:--\S+\s+)*(?:\S+\/)?\.env(?:\.(?!example|exemplo|sample|template)\w+)?\s|^[ \t]*(?:ENV|ARG)\s+\w*(?:SECRET|PASSWORD|PRIVATE_KEY|API_KEY|TOKEN)\w*(?:=|\s+)["']?[^\s"'$]{8,}/m, "trava", ["Nenhuma chave dentro da imagem Docker", "No key baked into the Docker image"], ["Quem baixa a imagem lê tudo. Passe a chave na hora de rodar.", "Whoever pulls the image reads it. Pass the key at run time."]],
  [SRV, "docker-porta", /(^|\/)(docker-)?compose[\w.-]*\.ya?ml$/, /^[ \t]*-\s*["']?(?:0\.0\.0\.0:)?(?:5432|3306|27017|6379|9200|5984|1433):\d+/m, "avisa", ["O banco no Docker não fica aberto para a internet", "The Docker database is not open to the internet"], ["Use `127.0.0.1:5432:5432`: no Linux, o Docker passa por cima do firewall.", "Use `127.0.0.1:5432:5432`: on Linux, Docker bypasses the firewall."]],
  [SRV, "docker-privilegio", /(^|\/)(docker-)?compose[\w.-]*\.ya?ml$/, /^[ \t]*privileged\s*:\s*true\b|\/var\/run\/docker\.sock/m, "avisa", ["O container não manda no servidor inteiro", "The container does not control the whole server"], ["Tire `privileged: true` e o `docker.sock`: com eles, quem invade o container leva o servidor. Se for painel ou proxy que precisa, deixe fora da internet e anote em `aceitos`.", "Drop `privileged: true` and `docker.sock`: with them, breaking into the container means owning the server. If a panel or proxy needs it, keep it off the internet and record it in `aceitos`."]],
  [CI, "ci-poder", /^\.github\/workflows\/[^/]+\.ya?ml$/, /^[ \t]*permissions\s*:\s*write-all\b/m, "avisa", ["A automação só pode o que precisa", "The workflow can only do what it needs"], ["Troque `write-all` por `contents: read` e libere o resto só no passo que usa.", "Replace `write-all` with `contents: read` and grant the rest only where needed."]],
  [CI, "ci-versao", /^\.github\/workflows\/[^/]+\.ya?ml$/, /^[ \t]*(?:-\s+)?uses\s*:\s*["']?(?!actions\/|github\/|\.\/|docker:)[\w.-]+\/[\w./-]+@(?:main|master|HEAD|dev|develop)\b/m, "avisa", ["Ação de terceiro fica numa versão fixa", "Third-party actions are pinned to a version"], ["`@main` muda sem você ver, e roda com as suas chaves. Aponte uma versão ou o código do commit.", "`@main` changes without you noticing and runs with your secrets. Pin a version or a commit."]],
  [SRV, "imagem-de-fora", /(^|\/)next\.config\.(?:[mc]?js|ts)$/, imagemDeFora, "avisa", ["O Next só trata imagem dos seus endereços", "Next only optimizes images from your own hosts"], ["Troque `**` em `remotePatterns` pelos endereços de onde as suas imagens vêm.", "Replace `**` in `remotePatterns` with the hosts your images come from."]],
  [BD, "firebase", /(^|\/)(?:firestore|storage)\.rules$/, /allow\s+(?:read|write|get|list|create|update|delete)[\w\s,]{0,80}(?::\s*if\s+true\s*;|;)/, "trava", ["Regras do Firebase conferem quem está pedindo", "Firebase rules check who is asking"], ["`if true` abre para o mundo. Exija `request.auth.uid == resource.data.dono`.", "`if true` is open to the world. Require `request.auth.uid == resource.data.owner`."]],
  [BD, "firebase-email", /(^|\/)(?:firestore|storage)\.rules$/, emailSemConfirmar, "avisa", ["Regra do Firebase só confia em e-mail confirmado", "Firebase rules only trust a verified email"], ["Acrescente `request.auth.token.email_verified == true`: sem isso, basta criar uma conta escrevendo o e-mail de outra pessoa.", "Add `request.auth.token.email_verified == true`: without it anyone can sign up typing someone else's email."]],
  [BD, "firebase-prazo", /(^|\/)(?:firestore|storage)\.rules$/, /request\.time\s*<\s*timestamp\.date/, "trava", ["Firebase fora do modo de teste", "Firebase is out of test mode"], ["O modo de teste libera tudo até a data. Escreva as regras de verdade.", "Test mode opens everything until the date. Write the real rules."]],
  [BD, "firebase-rt", /(^|\/)database\.rules\.json$/, /"\.(?:read|write)"\s*:\s*(?:true|"true")/, "trava", ["Banco em tempo real do Firebase fechado", "Firebase realtime database is closed"], ["Troque `true` por `auth != null` e pelo dono do dado.", "Replace `true` with `auth != null` and the owner check."]],
];

/** O que existe no projeto. Serve para mostrar à pessoa e para sugerir regras. */
export function tipos(proj) {
  const deps = new Set(), txt = [];
  for (const f of proj.arquivos) if (!DE_TESTE.test(f)) {
    if (/(^|\/)package\.json$/.test(f)) { const j = proj.json(f); for (const d of Object.keys({ ...j?.dependencies, ...j?.devDependencies })) deps.add(d); }
    else if (/(^|\/)(requirements[\w.-]*\.txt|pyproject\.toml|composer\.json|go\.mod|Gemfile|Cargo\.toml|pubspec\.yaml|build\.gradle(\.kts)?|pom\.xml|[^/]+\.csproj)$/.test(f)) txt.push(proj.le(f).toLowerCase());
  }
  const fala = (re) => proj.arquivos.some((f) => CODIGO.test(f) && !DE_TESTE.test(f) && re.test(proj.le(f)));
  const m = txt.join("\n"), d = (re) => [...deps].some((x) => re.test(x)), tem = proj.tem;
  const lista = [
    ["Next.js", d(/^next$/)], ["Nuxt", d(/^nuxt$/)], ["Astro", d(/^astro$/)], ["SvelteKit", d(/^@sveltejs\/kit$/)], ["React", d(/^react$/) && !d(/^(next|react-native|expo)$/)], ["Vue", d(/^vue$/) && !d(/^nuxt$/)],
    ["React Native", d(/^(react-native|expo)$/)], ["Flutter", /flutter:/.test(m)], ["Android", tem(/AndroidManifest\.xml$/)], ["iOS", tem(/(^|\/)Info\.plist$|\.xcodeproj\//)],
    ["Electron", d(/^electron$/)], ["Tauri", tem(/tauri\.conf\.json$/)], [t("extensão de navegador", "browser extension"), proj.arquivos.some((f) => /(^|\/)manifest\.json$/.test(f) && !DE_TESTE.test(f) && /"manifest_version"/.test(proj.le(f)))],
    ["Express", d(/^express$/)], ["NestJS", d(/^@nestjs\/core$/)], ["Django", /\bdjango\b/.test(m)], ["Flask", /\bflask\b/.test(m)], ["FastAPI", /\bfastapi\b/.test(m)], ["Laravel", /laravel\/framework/.test(m)], ["WordPress", tem(/(^|\/)wp-content\//)],
    ["Go", tem(/(^|\/)go\.mod$/)], ["Rails", /gem ["']rails["']/.test(m)], ["Rust", tem(/(^|\/)Cargo\.toml$/)], [".NET", tem(/\.csproj$/)], ["Java/Kotlin", /spring-boot|org\.springframework/.test(m)],
    ["Cloudflare Workers", tem(/(^|\/)wrangler\.(toml|jsonc?)$/)], ["Supabase", d(/^@supabase\//) || tem(/(^|\/)supabase\/(config\.toml|migrations\/)/) || /\bsupabase\b/.test(m)], ["Firebase", d(/^(firebase|firebase-admin)$/) || tem(/(^|\/)(firebase\.json|firestore\.rules)$/)], ["Docker", tem(/(^|\/)Dockerfile/)],
  ].filter(([, x]) => x).map(([n]) => n);
  const pag = d(/^(stripe|@stripe\/|mercadopago|@mercadopago|@paypal|@lemonsqueezy|@paddle|asaas|@polar-sh|pagarme|@pagarme|pagseguro|abacatepay|sdk-node-apis-efi|gn-api-sdk)/) || /\b(stripe|mercadopago|mercadopago\/dx-php|laravel\/cashier|asaas|paypal|pagarme|pagseguro|efipay|gerencianet)\b/.test(m) || fala(/api\.(?:stripe|mercadopago|asaas|pagar|paypal|abacatepay|pagseguro)\.(?:com|me)\b|\b(?:pay\.(?:hotmart|kiwify|cakto)|sun\.eduzz|buy\.stripe)\.com\b/);
  const ia = d(/^(openai|@anthropic-ai\/|@google\/genai|@google\/generative-ai|ai$|@ai-sdk\/|langchain|@langchain\/|groq-sdk|ollama)/) || /\b(openai|anthropic|google-genai|langchain|groq|ollama)\b/.test(m) || fala(/api\.(?:openai|anthropic|groq)\.com\b|generativelanguage\.googleapis\.com/);
  const login = d(/^(next-auth|@auth\/|better-auth|@clerk\/|lucia|passport|jsonwebtoken|jose|bcrypt|bcryptjs|argon2|@node-rs\/argon2|firebase|@supabase\/|@workos-inc|@kinde-oss)/) || /\b(django|laravel\/|flask-login|devise|passlib|pyjwt|fastapi-users|golang-jwt|supabase|firebase_auth)\b/.test(m) || lista.includes("WordPress");
  const envio = d(/^(multer|formidable|busboy|@uploadthing|uploadthing|@aws-sdk\/client-s3|cloudinary|@vercel\/blob|sharp)/) || /\b(django-storages|pillow|python-multipart|carrierwave|image_picker|file_picker|intervention\/image)\b/.test(m);
  // Ter pagamento não quer dizer receber aviso dele (há quem leia as vendas pela API), nem ter cupom.
  // Só se cala com prova: o código lê vendas e não cria cobrança em lugar nenhum. Na falta de leitura, pergunta.
  const soConsulta = fala(/\.(?:charges|payments?|sales|subscriptions|invoices|balanceTransactions|sessions)\.(?:list|search|retrieve|get)\b/i) && !fala(/\.(?:charges|payments?|paymentIntents|subscriptions|invoices|sessions|preferences?|orders?)\.create\b/i);
  const avisoPago = pag && (!soConsulta || proj.arquivos.some((f) => /webhook|\bipn\b|postback/i.test(f)) || fala(/webhook|notification_url|constructEvent|postback|\bipn\b/i));
  const cupom = pag && fala(/cupo(?:m|ns)|coupon|promo(?:tion)?[_-]?code|discount|comiss[aãoõ]|commission|afiliad|affiliate|referral|indica[cç][aã]o/i);
  return { lista, pagamento: pag, avisoPago, cupom, ia, login, envio };
}

export function regras(proj, cfg, rel) {
  const aceito = cfg.aceitos ?? {}, eletron = proj.arquivos.some((f) => /(^|\/)package\.json$/.test(f) && /"electron"\s*:/.test(proj.le(f)));
  const vale = proj.arquivos.filter((f) => !DE_TESTE.test(f));
  for (const [grupo, id, onde, acusa, nivel, item, conserto] of REGRAS) {
    if (id.startsWith("electron") && !eletron) continue;
    const alvo = vale.filter((f) => onde.test(f));
    if (!alvo.length) continue;
    const maus = alvo.filter((f) => { const s = semComentario(proj.le(f), f); return s && (typeof acusa === "function" ? acusa(s) : acusa.test(s)) && !aceito[`${id}:${f}`]; });
    if (!maus.length && ["php-info", "flask-debug", "dev-rede", "docker-privilegio", "ci-poder", "ci-versao", "imagem-de-fora"].includes(id)) continue; // só aparece quando acusa: dizer "ok" aqui não informa nada
    rel.nota(typeof grupo === "function" ? grupo() : grupo, id, t(...item), maus.length ? nivel : "ok", maus.slice(0, 5).join(", "), t(...conserto)).em(maus);
  }
  const cofre = vale.filter((f) => /(^|\/)wrangler\.(?:toml|jsonc?)$/.test(f)).flatMap((f) => segredoNoWrangler(proj.le(f), f).filter((n) => !aceito[`segredo-wrangler:${n}`]).map((n) => ({ onde: f, chave: n, texto: `${n} ${t("em", "in")} ${f}` })));
  if (cofre.length) rel.nota(t("Segredos", "Secrets"), "segredo-wrangler", t("Nenhum segredo em `vars` do wrangler", "No secret in wrangler `vars`"), "trava", cofre.slice(0, 6).map((x) => x.texto).join(", "), t("Troque a chave, tire do arquivo e guarde com `wrangler secret put NOME`: o que está em `vars` vai para o git e aparece no painel.", "Rotate the key, remove it from the file and store it with `wrangler secret put NAME`: `vars` goes to git and shows in the dashboard.")).em(cofre);
  const semPorta = funcaoSemPorta(proj, vale).filter(([n]) => !aceito[`funcao-sem-porta:${n}`]);
  if (semPorta.length) rel.nota(BD(), "funcao-sem-porta", t("Função do Supabase confere quem chamou", "Supabase functions check who called"), "avisa", semPorta.slice(0, 6).map(([n]) => n).join(", "), t("Com `verify_jwt = false`, quem confere é você: leia o `Authorization` e use `getUser()`, ou compare um segredo só seu se quem chama é um agendamento.", "With `verify_jwt = false` the check is yours: read `Authorization` and call `getUser()`, or compare a secret of your own if a schedule calls it.")).em(semPorta.map(([n, f]) => ({ onde: f, chave: n, texto: n })));
  supabase(proj, aceito, rel, vale);
}

/** No Supabase, tabela em `public` sem RLS responde a qualquer pessoa com a chave que está no site. */
function supabase(proj, aceito, rel, vale) {
  if (!vale.some((f) => /(^|\/)supabase\//.test(f)) && !vale.some((f) => /(^|\/)package\.json$/.test(f) && /"@supabase\//.test(proj.le(f)))) return;
  const sql = vale.filter((f) => /\.sql$/.test(f)).sort().map((f) => semComentario(proj.le(f), f)).join("\n;\n");
  const editavel = cargoEditavel(sql).filter((n) => !aceito[`politica-editavel:${n}`]), abertasFn = funcaoAberta(sql).filter((n) => !aceito[`funcao-aberta:${n}`]);
  const semPath = funcaoSearchPath(sql).filter((n) => !aceito[`funcao-search-path:${n}`]);
  if (editavel.length) rel.nota(BD(), "politica-editavel", t("A permissão não vem de um campo que a pessoa edita", "Permission never comes from a field people can edit"), "trava", editavel.slice(0, 8).join(", "), t("Troque `user_metadata` por `app_metadata`, ou leia o cargo de uma tabela sua: o `user_metadata` a própria pessoa muda pelo navegador.", "Replace `user_metadata` with `app_metadata`, or read the role from your own table: people change `user_metadata` from the browser.")).em(editavel);
  if (abertasFn.length) rel.nota(BD(), "funcao-aberta", t("Função do banco confere quem chamou", "Database functions check who called"), "avisa", abertasFn.slice(0, 8).join(", "), t("`security definer` passa por cima da RLS. Confira `auth.uid()` dentro da função, ou tire o acesso: `revoke execute on function NOME from public, anon, authenticated;`.", "`security definer` skips RLS. Check `auth.uid()` inside the function, or remove access: `revoke execute on function NAME from public, anon, authenticated;`.")).em(abertasFn);
  if (semPath.length) rel.nota(BD(), "funcao-search-path", t("Função SECURITY DEFINER fixa o caminho dos nomes", "SECURITY DEFINER functions pin their search_path"), "avisa", semPath.slice(0, 8).join(", "), t("Sem `set search_path = ''`, quem cria um esquema no caminho troca a tabela que a função usa. Acrescente `set search_path = ''` e escreva os nomes com o esquema (public.x). Inspirado no supabase/splinter.", "Without `set search_path = ''`, anyone who puts a schema on the path can swap the table the function uses. Add `set search_path = ''` and schema-qualify names (public.x). Inspired by supabase/splinter.")).em(semPath);
  const baldes = baldePublico(sql).filter((n) => !aceito[`balde-publico:${n}`]);
  if (baldes.length) rel.nota(BD(), "balde-publico", t("Pasta de documento de cliente é privada", "Folders with customer documents are private"), "avisa", baldes.slice(0, 8).join(", "), t("Crie com `public` em `false`, uma política que confira `auth.uid()`, e entregue o arquivo com `createSignedUrl`.", "Create it with `public` set to `false`, a policy that checks `auth.uid()`, and serve files with `createSignedUrl`.")).em(baldes);
  // Projeto que só usa a guarda de arquivos: não há tabela para conferir.
  if (sql && /\bstorage\./i.test(sql) && !/\bcreate\s+table|\balter\s+table|\bpublic\./i.test(sql) && !vale.some((f) => /\.(?:[mc]?[jt]sx?|vue|svelte|py|dart)$/.test(f) && /(?<!storage\s{0,20})\.(?:from|table)\(\s*["'`]\w/.test(proj.le(f) ?? ""))) return;
  if (!/create\s+table/i.test(sql)) {
    // Sem a estrutura no projeto não dá para dizer que está fechado: silêncio aqui viraria "certo" na cabeça de quem lê.
    if (!aceito.rls) rel.nota(BD(), "rls", t("Toda tabela do Supabase com RLS ligada", "Every Supabase table has RLS on"), "avisa", t("não conferi: as tabelas não estão no projeto", "not checked: the tables are not in the project"), t("Traga a estrutura com `supabase db pull` e rode de novo, ou olhe no painel do Supabase em Advisors > Security.", "Bring the schema with `supabase db pull` and run again, or look at Advisors > Security in the Supabase dashboard."), true);
    return;
  }
  // Lê na ordem: recriar a tabela ou desligar a trava depois reabre. Ligar antes de criar vale, porque a ordem dos arquivos pode não ser a da execução.
  const estado = new Map(), ligadas = new Set();
  // `foreach t in array array['pedidos','itens'] loop execute format('alter table public.%I enable row level security', t)`: os nomes estão escritos, é só ler.
  const aberto = sql.replace(/\b(?:foreach\s+(\w+)\s+in\s+array|for\s+(\w+)\s+in\s+select\s+unnest\s*\()\s*array\s*\[([^\]]{1,6000})\]([\s\S]{0,3000}?)\bend\s+loop\b/gi, (b, v1, v2, lista, corpo) =>
    new RegExp(String.raw`execute\s+format\s*\(\s*'\s*alter\s+table\s+(?:only\s+)?(?:"?public"?\.)?%I\s+enable\s+row\s+level\s+security;?\s*'\s*,\s*${v1 ?? v2}\s*\)`, "i").test(corpo)
      ? `${b};${[...lista.matchAll(/'(\w{1,63})'/g)].map((m) => `alter table ${m[1]} enable row level security;`).join("")}` : b);
  for (const [, op, nome, r] of aberto.matchAll(/\b(create|drop|alter)\s+table\s+(?:if\s+(?:not\s+)?exists\s+)?(?:only\s+)?(?:"?public"?\.)?"?([a-z_]\w*)"?([^;]*)/gi)) {
    if (r.startsWith(".")) continue; // outro esquema: não fica à mostra
    const n = nome.toLowerCase(), o = op.toLowerCase();
    if (o === "create") { if (/^\s*(?:\(|as\b)/i.test(r) && !estado.has(n)) estado.set(n, ligadas.has(n)); }
    else if (o === "drop") for (const x of [n, ...r.split(",").slice(1).map((y) => /^\s*(?:"?public"?\.)?"?(\w+)/i.exec(y)?.[1].toLowerCase())]) { estado.delete(x); ligadas.delete(x); }
    else {
      const novo = /\brename\s+to\s+"?(\w+)/i.exec(r)?.[1].toLowerCase(), trava = /\b(enable|disable)\s+row\s+level\s+security/i.exec(r)?.[1].toLowerCase();
      if (novo && estado.has(n)) { estado.set(novo, estado.get(n) || ligadas.has(novo)); estado.delete(n); }
      if (!trava) continue;
      if (trava === "enable") ligadas.add(n); else ligadas.delete(n);
      if (estado.has(n)) estado.set(n, trava === "enable");
    }
  }
  const abertas = [...estado].filter(([n, fechada]) => !fechada && !aceito[`rls:${n}`]).map(([n]) => n);
  // Quem liga a trava num laço (execute format) não deixa o nome escrito: aí não dá para afirmar.
  const laco = /execute\s+(?:format\s*\()?\s*'[^']*enable\s+row\s+level\s+security/i.test(sql);
  rel.nota(BD(), "rls", t("Toda tabela do Supabase com RLS ligada", "Every Supabase table has RLS on"), !abertas.length ? "ok" : laco ? "avisa" : "trava", abertas.length ? `${abertas.slice(0, 8).join(", ")}${abertas.length > 8 ? "…" : ""}${laco ? ` (${t("há um laço que liga em várias; confira no painel", "a loop enables it for some; check the dashboard")})` : ""}` : "", t("Ligue a trava (RLS) em cada tabela: `alter table NOME enable row level security;`, com uma política que confira `auth.uid()`.", "`alter table NAME enable row level security;` plus a policy that checks `auth.uid()`.")).em(abertas);
  const vistas = visaoAberta(sql, new Set([...estado].filter(([, x]) => x).map(([n]) => n))).filter(([n]) => !aceito[`visao-aberta:${n}`]);
  if (vistas.length) rel.nota(BD(), "visao-aberta", t("Visão do banco respeita a RLS da tabela", "Database views respect the table's RLS"), "avisa", vistas.slice(0, 6).map(([n, de]) => `${n} (${t("lê", "reads")} ${de.slice(0, 3).join(", ")})`).join("; "), t("`alter view NOME set (security_invoker = true);` (Postgres 15 ou mais novo). Se ela é para todos de propósito, anote em `aceitos`. Inspirado no supabase/splinter.", "`alter view NAME set (security_invoker = true);` (Postgres 15 or newer). If it is public on purpose, record it in `aceitos`. Inspired by supabase/splinter.")).em(vistas.map(([n]) => n));
  const livres = [...sql.matchAll(/create\s+policy\s+("[^"]+"|\S+)\s+on\s+(?:"?public"?\.)?"?(\w+)"?([^;]*)/gi)].filter((m) => /for\s+(?:all|insert|update|delete)|^(?![\s\S]*\bfor\s+select)/i.test(m[3]) && /(?:using|with\s+check)\s*\(\s*true\s*\)/i.test(m[3]) && !/to\s+"?service_role/i.test(m[3])).map((m) => m[2]);
  const soltas = [...new Set(livres)].filter((n) => !aceito[`politica:${n}`]);
  rel.nota(BD(), "politica", t("Nenhuma política deixa todo mundo gravar", "No policy lets everyone write"), soltas.length ? "avisa" : "ok", soltas.slice(0, 8).join(", "), t("`true` numa política de gravação é o mesmo que não ter política. Exija `auth.uid() = dono`.", "`true` on a write policy is the same as no policy. Require `auth.uid() = owner`.")).em(soltas);
  // Ler sem entrar é normal num catálogo; numa tabela com e-mail, telefone ou CPF, é a lista de clientes à mostra.
  const colunas = new Map([...sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:"?public"?\.)?"?(\w+)"?\s*\(([^;]{0,20000})/gi)].map((m) => [m[1].toLowerCase(), m[2]]));
  const lidas = [...sql.matchAll(/create\s+policy\s+("[^"]+"|\S+)\s+on\s+(?:"?public"?\.)?"?(\w+)"?([^;]*)/gi)].filter((m) => /using\s*\(\s*true\s*\)/i.test(m[3]) && !/for\s+(?:insert|update|delete)/i.test(m[3]) && !/to\s+"?(?:service_role|authenticated)/i.test(m[3])).map((m) => m[2].toLowerCase())
    .filter((n) => /^\s*"?(?:e_?mail|telefone|phone\w*|celular|whatsapp|cpf|address|endereco|birth\w*|nascimento)"?\s+\w/im.test((colunas.get(n) ?? "").replace(/,/g, "\n")));
  const mostram = [...new Set(lidas)].filter((n) => estado.has(n) && !aceito[`leitura:${n}`]);
  if (mostram.length) rel.nota(BD(), "leitura", t("Dado de cliente só para o dono", "Customer data only for its owner"), "avisa", mostram.slice(0, 8).join(", "), t("A política deixa qualquer pessoa ler e a tabela tem contato de gente. Troque `using (true)` por `using (auth.uid() = dono)`.", "The policy lets anyone read a table that holds people's contact data. Replace `using (true)` with `using (auth.uid() = owner)`.")).em(mostram);
}
