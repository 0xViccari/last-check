import { spawn } from "node:child_process";
import { DE_TESTE, eEnv, git, GIT, t } from "./base.mjs";

/** Só formato que o próprio serviço usa para chave secreta. Padrão genérico ("senha = ...") erra demais e ensina a ignorar o aviso. */
export const PADROES = [
  ["anthropic", "Anthropic", /\bsk-ant-[\w-]{20,}/],
  ["openai", "OpenAI", /\bsk-(?:proj-|svcacct-|admin-)[\w-]{40,}|\bsk-[A-Za-z0-9]{48}\b/],
  ["groq", "Groq", /\bgsk_[A-Za-z0-9]{40,}/],
  ["huggingface", "Hugging Face", /\b(?:hf|api_org)_[A-Za-z0-9]{34}\b/],
  ["stripe", "Stripe", /\b[sr]k_live_[A-Za-z0-9]{16,}/],
  ["webhook", "webhook (whsec)", /\bwhsec_[A-Za-z0-9+/]{24,}/],
  ["mercadopago", "Mercado Pago", /\bAPP_USR-\d{10,}-\d{6}-[0-9a-f]{20,}/],
  ["asaas", "Asaas", /\$aact_prod_[A-Za-z0-9+/=:]{40,}/],
  ["aws", "AWS", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ["googlesegredo", "Google (login)", /\bGOCSPX-[\w-]{28}\b/],
  ["github", "GitHub", /\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,})/],
  ["gitlab", "GitLab", /\bgl(?:pat|dt|rt|ptt|agent|oas|cbt|soat|ft|imt)-[\w-]{20,}|\bGR1348941[\w-]{20}(?![\w-])/],
  ["npm", "npm", /\bnpm_[A-Za-z0-9]{36}\b/],
  ["pypi", "PyPI", /\bpypi-AgEIcHlwaS5vcmc[\w-]{50,}/],
  ["telegram", "Telegram", /\b\d{8,10}:AA[\w-]{33}\b/],
  ["discord", "Discord (webhook)", /discord(?:app)?\.com\/api\/webhooks\/\d{17,20}\/[\w-]{60,}/],
  ["slack", "Slack", /\bxox[abeoprs]-[\w-]{20,}|\bxoxe\.xox[bp]-[\w-]{40,}|\bxapp-\d-[A-Z0-9]{8,}-\d{8,}-[a-f0-9]{32,}|hooks\.slack\.com\/services\/T\w{8,}\/B\w{8,}\/\w{20,}/],
  ["resend", "Resend", /\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{20,}/],
  ["sendgrid", "SendGrid", /\bSG\.[\w-]{22}\.[\w-]{43}\b/],
  ["shopify", "Shopify", /\bshp(?:at|ca|pa|ss)_[a-fA-F0-9]{32}\b/],
  ["digitalocean", "DigitalOcean", /\bdo[opr]_v1_[a-f0-9]{64}\b/],
  ["supabase", "Supabase", /\bsb_secret_[\w-]{20,}/],
  ["supabaseconta", "Supabase (conta)", /\bsbp_[a-f0-9]{40}\b/],
  ["openrouter", "OpenRouter", /\bsk-or-v1-[a-f0-9]{64}\b/],
  ["xai", "xAI", /\bxai-[A-Za-z0-9]{60,}/],
  ["banco", "banco de dados", /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^\s:@/'"`$<{]*:[^\s@/'"`$<{]{8,}@(?!localhost|127\.0\.0\.1|host\.docker|HOST|(?:db|host)\.(?:example|exemplo|test\.(?:com?|org|net)(?![\w.-])))[\w-]+(?:\.[\w-]+)+/],
  // Formatos conferidos nas regras do Gitleaks (MIT, licença em segredos.LICENCA.txt)
  ["notion", "Notion", /\bntn_\d{11}[A-Za-z0-9]{35}\b/],
  ["linear", "Linear", /\blin_api_[A-Za-z0-9]{40}\b/],
  ["perplexity", "Perplexity", /\bpplx-[A-Za-z0-9]{48}\b/],
  ["brevo", "Brevo", /\bxkeysib-[a-f0-9]{64}-[A-Za-z0-9]{16}\b/],
  ["airtable", "Airtable", /\bpat[A-Za-z0-9]{14}\.[a-f0-9]{64}\b/],
  ["square", "Square", /\bsq0(?:atp|csp)-[\w-]{22,60}/],
  ["postman", "Postman", /\bPMAK-[a-f0-9]{24}-[a-f0-9]{34}\b/],
  ["sentry", "Sentry", /\bsntryu_[a-f0-9]{64}\b|\bsntrys_eyJ[A-Za-z0-9+/=]{40,400}_[A-Za-z0-9+/]{43}/],
  ["planetscale", "PlanetScale", /\bpscale_(?:tkn|pw|oauth)_[\w=.-]{32,64}/],
  ["grafana", "Grafana", /\bglsa_[A-Za-z0-9]{32}_[A-Fa-f0-9]{8}\b|\bglc_eyJ[A-Za-z0-9+/]{32,}/],
  ["meta", "Facebook e Instagram", /(?<![\w+/])EAA[MC][A-Za-z0-9]{100,}(?![+/=])/],
  ["cloudflareorigem", "Cloudflare (Origin CA)", /\bv1\.0-[a-f0-9]{24}-[a-f0-9]{146}\b/],
  ["onepassword", "1Password", /\bops_eyJ[A-Za-z0-9+/]{250,}/],
  ["doppler", "Doppler", /\bdp\.pt\.[A-Za-z0-9]{43}\b/],
  ["databricks", "Databricks", /\bdapi[a-f0-9]{32}\b/],
  ["heroku", "Heroku", /\bHRKU-AA[\w-]{58}/],
  ["fly", "Fly.io", /\bfo1_[\w-]{43}|\bfm(?:1[ar]|2)_[A-Za-z0-9+/]{100,}/],
  ["rubygems", "RubyGems", /\brubygems_[a-f0-9]{48}\b/],
  ["vault", "Vault", /\bhvs\.[\w-]{90,120}|\bhvb\.[\w-]{138,300}/],
  ["pulumi", "Pulumi", /\bpul-[a-f0-9]{40}\b/],
  ["terraform", "Terraform", /\b[A-Za-z0-9]{14}\.atlasv1\.[\w=-]{60,70}/],
  ["teams", "Teams (webhook)", /\.webhook\.office\.com\/webhookb2\/[a-f0-9-]{36}@[a-f0-9-]{36}\/IncomingWebhook\/[a-f0-9]{32}\//i],
  ["bedrock", "AWS Bedrock", /(?<![\w+/])ABSK[A-Za-z0-9+/]{109,269}/],
  ["age", "age", /\bAGE-SECRET-KEY-1[A-Z0-9]{58}\b/],
  ["shippo", "Shippo", /\bshippo_live_[a-fA-F0-9]{40}\b/],
  ["easypost", "EasyPost", /\bEZAK[A-Za-z0-9]{54}\b/],
  ["azure", "Azure (login)", /(?<![\w.~-])[\w.~]{3}\dQ~[\w.~-]{31,34}(?![\w.~-])/],
  ["artifactory", "Artifactory", /\bAKCp[A-Za-z0-9]{69}\b|\bcmVmd[A-Za-z0-9]{59}\b/],
  ["adobe", "Adobe", /\bp8e-[A-Za-z0-9]{32}\b/],
  ["alibaba", "Alibaba Cloud", /\bLTAI[A-Za-z0-9]{20}\b/],
  ["onepasswordcofre", "1Password (chave do cofre)", /\bA3-[A-Z0-9]{6}-(?:[A-Z0-9]{11}|[A-Z0-9]{6}-[A-Z0-9]{5})(?:-[A-Z0-9]{5}){3}\b/],
  ["authress", "Authress", /\b(?:sc|ext|scauth|authress)_[a-z0-9]{5,30}\.[a-z0-9]{4,6}\.acc[_-][a-z0-9-]{10,32}\.[A-Za-z0-9+/_=-]{30,120}/],
  ["clickhouse", "ClickHouse", /\b4b1d[A-Za-z0-9]{38}\b/],
  ["clojars", "Clojars", /\bCLOJARS_[a-z0-9]{60}\b/i],
  ["definednetworking", "Defined Networking", /\bdnkey-[a-z0-9=_-]{26}-[a-z0-9=_-]{52}/],
  ["duffel", "Duffel", /\bduffel_live_[\w=-]{43}/],
  ["dynatrace", "Dynatrace", /\bdt0c01\.[A-Za-z0-9]{24}\.[A-Za-z0-9]{64}\b/],
  ["flutterwave", "Flutterwave", /\bFLWSECK(?:_TEST)?-[a-h0-9]{32}-X\b/],
  ["frameio", "Frame.io", /\bfio-u-[\w=-]{64}/],
  ["harness", "Harness", /\b[ps]at\.[\w-]{22}\.[A-Za-z0-9]{24}\.[A-Za-z0-9]{20}\b/],
  ["infracost", "Infracost", /\bico-[A-Za-z0-9]{32}\b/],
  ["intra42", "Intra 42", /\bs-s4t2(?:ud|af)-[a-f0-9]{64}\b/],
  ["mailchimp", "Mailchimp", /\b[a-f0-9]{32}-us\d{1,2}\b/],
  ["mailgun", "Mailgun", /(?<![\w-])key-[a-f0-9]{32}\b/],
  ["maxmind", "MaxMind", /\b[A-Za-z0-9]{6}_[A-Za-z0-9]{29}_mmk\b/],
  ["newrelic", "New Relic", /\bNRAK-[A-Z0-9]{27}\b|\bNRII-[A-Za-z0-9-]{32}(?![\w-])/],
  ["octopus", "Octopus Deploy", /\bAPI-[A-Z0-9]{26}\b/],
  ["openshift", "OpenShift", /\bsha256~[\w-]{43}(?![\w-])/],
  ["plaid", "Plaid", /\baccess-(?:development|production)-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/],
  ["prefect", "Prefect", /\bpnu_[A-Za-z0-9]{36}\b/],
  ["readme", "ReadMe", /\brdme_[a-z0-9]{70}\b/],
  ["scalingo", "Scalingo", /\btk-us-[\w-]{48}(?![\w-])/],
  ["settlemint", "SettleMint", /\bsm_(?:aat|pat|sat)_[A-Za-z0-9]{16}\b/],
  ["sourcegraph", "Sourcegraph", /\bsgp_(?:(?:[a-fA-F0-9]{16}|local)_)?[a-fA-F0-9]{40}\b/],
  ["twilio", "Twilio", /\bSK[0-9a-f]{32}\b/],
  ["typeform", "Typeform", /\btfp_[\w.=-]{59}(?![\w.=-])/],
  ["yandex", "Yandex Cloud", /\bAQVN[\w-]{35,38}(?![\w-])/],
  ["elevenlabs", "ElevenLabs", /\bsk_[0-9a-f]{48}\b/],
  ["woocommerce", "WooCommerce", /\bcs_[0-9a-f]{40}\b/],
  ["mapbox", "Mapbox (secreto)", /\bsk\.eyJ[\w-]{20,200}\.[\w-]{20,40}\b/],
  ["fcm", "Firebase Cloud Messaging", /\bAAAA[\w-]{7}:[\w-]{140}(?![\w-])/],
  ["cloudinary", "Cloudinary", /\bcloudinary:\/\/\d{12,18}:[\w-]{27}@/],
  ["gmailapp", "Gmail (senha de app)", /(?:pass|senha|pwd|pw)\w{0,20}["']?\s*(?:=>|[:=,])\s*["'](?![a-z ]*(?:your|pass|word|code|here|this|with|abcd|xxxx|aaaa|test|aqui))[a-z]{4} [a-z]{4} [a-z]{4} [a-z]{4}["']/i],
  ["pagbank", "PagBank", /(?<![\w-])[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{76}(?![\w-])/],
  ["zapi", "Z-API", /\bz-api\.io\/instances\/[0-9A-F]{32}\/token\/[0-9A-F]{24}\b/i],
  ["discordbot", "Discord (bot)", /(?<![\w-])[MNO][\w-]{23,27}\.[\w-]{6}\.[\w-]{27,38}(?![\w.-])/],
  ["hubspot", "HubSpot", /\bpat-(?:na|eu|ap)\d-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/],
  ["azurearmazem", "Azure Storage", /\bAccountKey=[A-Za-z0-9+/]{86}==/],
  ["privada", "chave privada", /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----(?:\\[rn]|[\s"'`+,]){0,60}(?:[A-Za-z0-9+/=]{40,}|[A-Za-z0-9+/=]{16,39}\\n[A-Za-z0-9+/=]{40,})/],
  ["senhaescrita", "senha", /["'](?:senha|password|passwd|db_pass(?:word)?)["']\s*=>\s*(["'])(?=[^"'\n]{0,60}\d)(?=[^"'\n]{0,60}[a-z])(?=[^"'\n]{0,60}[A-Z!@#%&*+=?~^-])(?![^"'\n]{0,60}[\s${}<>(:|])[^"'\n]{10,64}\1/i],
];
const FALSO = /MfKQ9r8GKYqr|exemplo|example|placeholder|xxxx|fake|falso|dummy|changeme|your[-_]|sua[-_]|0{8}|1234567890|A{8}|a{8}|a1b2c3d4|xyz123abc/i;
const JWT = /\beyJ[\w-]{10,}\.(eyJ[\w-]{20,})\.[\w-]{20,}/g;
/** "aabbccdd…": cada letra é igual ou vizinha da anterior, do começo ao fim. Chave sorteada não sai assim; um pedaço em ordem colado numa chave de verdade não dispensa nada. */
function escadinha(s) { const m = s.slice(Math.max(s.lastIndexOf("_"), s.lastIndexOf("-")) + 1); return m.length >= 16 && [...m].every((c, i) => !i || Math.abs(c.charCodeAt(0) - m.charCodeAt(i - 1)) < 2); }
/** Chave privada é texto embaralhado: a de SSH sempre traz "AAAAAAAA". Só é enfeite se tem palavra de exemplo ou quase não varia. */
const enfeite = (id, s) => (id !== "privada" ? FALSO.test(s) || escadinha(s) : /exemplo|example|placeholder|xxxx|changeme|your[-_]|sua[-_]/i.test(s) || new Set(s.replace(/-----[^-]+-----|\\[rn]|\s/g, "")).size < 12);
const ABRE_CHAVE = /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----\s*$/, MIOLO = /^\+\s*[A-Za-z0-9+/=]{40,}\s*$/;
export const nomeDe = (id) => (id === "supabase-servico" ? "Supabase (service_role)" : id === "gemini" ? "Gemini" : PADROES.find(([i]) => i === id)?.[1] ?? id);

export function segredosEm(texto, arquivo = "") {
  const achou = [];
  for (const [id, , re] of PADROES) if (!(id === "senhaescrita" && (DE_TESTE.test(arquivo) || /(?:seed|factor|fixture|locale|lang|example|sample)/i.test(arquivo))) && [...texto.matchAll(new RegExp(re.source, `${re.flags.replace("g", "")}g`))].some((m) => !enfeite(id, m[0]))) achou.push(id);
  if (texto.includes("eyJ")) for (const m of texto.matchAll(JWT)) try { const j = JSON.parse(atob(m[1].replaceAll("-", "+").replaceAll("_", "/"))); if (j.role === "service_role" && j.iss !== "supabase-demo") achou.push("supabase-servico"); } catch { }
  return achou;
}

const SEM_LER = ["*.lock", "*lock.json", "*lock.yaml", "*.svg", "*.min.js", "*.map", "node_modules/**", ".env", ".env.*", ".dev.vars"];
/** O histórico inteiro em fluxo, sem carregar tudo na memória. Arquivo .env é apontado pelo nome, nunca lido. */
export function historico(raiz, limite = 180_000) {
  return new Promise((ok) => {
    const fora = SEM_LER.map((p) => `:(exclude,glob)**/${p}`);
    const p = spawn("git", [...GIT, "-C", raiz, "log", "--all", "-p", "--unified=0", "--no-color", "--no-ext-diff", "--no-textconv", "--format=@@@%h", "--", ".", ...fora], { stdio: ["ignore", "pipe", "ignore"] });
    let resto = "", commit = "", arquivo = "", chave = false, demorou = false;
    const mata = () => p.kill(), relogio = setTimeout(() => { demorou = true; mata(); }, limite), acaba = (r) => { clearTimeout(relogio); process.off("exit", mata); ok({ ...r, demorou }); };
    process.once("exit", mata);
    const vistos = new Map();
    p.stdout.setEncoding("utf8");
    p.stdout.on("data", (d) => {
      const linhas = (resto + d).split("\n");
      resto = linhas.pop().slice(0, 200_000);
      for (const l of linhas) {
        if (l.startsWith("@@@")) { commit = l.slice(3, 12); chave = false; }
        else if (l.startsWith("+++ ")) { arquivo = l.slice(6); chave = false; }
        else if (l.startsWith("+") && l.length < 200_000) {
          if (chave && MIOLO.test(l) && !enfeite("privada", l.slice(1))) vistos.set(`privada:${arquivo}`, commit);
          chave = ABRE_CHAVE.test(l) || (chave && /^\+(?:Proc-Type:|DEK-Info:|\s*$)/.test(l));
          if (l.length > 20) for (const s of segredosEm(l, arquivo)) vistos.set(`${s}:${arquivo}`, commit);
        }
      }
    });
    p.on("error", () => acaba({ vistos, falhou: true }));
    p.on("close", (c) => acaba({ vistos, falhou: c !== 0 }));
  });
}

const PUBLICA = /\b(?:NEXT_PUBLIC|VITE|PUBLIC|EXPO_PUBLIC|REACT_APP|NUXT_PUBLIC|GATSBY)_\w*(?:SECRET|PRIVATE|SERVICE_ROLE|PASSWORD|SENHA|_SK|(?:OPENAI|ANTHROPIC|CLAUDE|GEMINI|GOOGLE_AI|GOOGLE_GENERATIVE_AI|GOOGLE_GENAI|GROQ|OPENROUTER|DEEPSEEK|MISTRAL|ASAAS|RESEND|SENDGRID|TWILIO)_\w*(?:KEY|TOKEN)|(?:MERCADO_?PAGO|MP)_ACCESS_TOKEN)\w*/g;

/** Uma pasta de textos não tem .env para vazar. Só cobra o .gitignore de quem lê variável de ambiente, tem lista de pacotes ou já tem um .env. */
const PACOTES = /(^|\/)(?:package\.json|requirements[\w.-]*\.txt|pyproject\.toml|composer\.json|Gemfile|go\.mod|Cargo\.toml|pubspec\.yaml|wrangler\.(?:toml|jsonc?)|Dockerfile|(?:docker-)?compose[\w.-]*\.ya?ml)$/i;
const LE_AMBIENTE = /\bprocess\.env\b|\bimport\.meta\.env\b|\bos\.(?:environ|getenv)\b|\bgetenv\s*\(|\$_ENV\b|\bDeno\.env\b|\bdotenv\b|\bENV\[/;
const usaEnv = (proj) => proj.arquivos.some((f) => eEnv(f) || /(^|\/)\.env\b/.test(f) || PACOTES.test(f)) || proj.arquivos.some((f) => /\.(?:[mc]?[jt]sx?|py|rb|php|go|rs|sh|ps1|vue|svelte|astro)$/i.test(f) && LE_AMBIENTE.test(proj.le(f)));

/** .env de pasta de teste ou do ambiente de desenvolvimento costuma ter só valor de mentira: vale olhar, não trava. */
const DE_ENSAIO = (f) => DE_TESTE.test(f) || /(^|\/)\.devcontainer\//.test(f);
const nivelEnv = (envs) => (envs.some((f) => !DE_ENSAIO(f)) ? "trava" : envs.length ? "avisa" : "ok");
const primeiroOsDeVerdade = (envs) => [...envs].sort((a, b) => DE_ENSAIO(a) - DE_ENSAIO(b)).slice(0, 8).join(", ");
const FOI_PARA_O_GIT = () => t("Troque as chaves que estavam nele, tire com `git rm --cached` e ponha no .gitignore.", "Rotate every key in it, `git rm --cached` it and add it to .gitignore.");
/** Sem git por perto (navegador e exemplo): o que está na lista foi publicado; o histórico fica para o comando. */
function semDisco(proj, aceito, rel, g) {
  const jaTem = proj.arquivos.some((f) => eEnv(f) && !DE_ENSAIO(f));
  if (proj.veioDoGit) {
    const envs = [...proj.arquivos, ...(proj.prontos ?? [])].filter((f) => eEnv(f) && !aceito[`env:${f}`]);
    rel.nota(g, "env-no-git", t("Nenhum arquivo .env foi para o git", "No .env file ever reached git"), nivelEnv(envs), primeiroOsDeVerdade(envs), FOI_PARA_O_GIT()).em(envs);
  } else {
    const soltos = proj.arquivos.filter((f) => eEnv(f) && !DE_ENSAIO(f) && !aceito[`env:${f}`]);
    rel.nota(g, "env-no-git", soltos.length ? t("Arquivo .env no projeto, sem nada que o segure", "A .env file in the project, with nothing holding it back") : t("Nenhum arquivo .env à vista", "No .env file in sight"), soltos.length ? "avisa" : "ok", primeiroOsDeVerdade(soltos), t("Antes de mandar para o GitHub ou passar o zip a alguém, tire o arquivo e ponha `.env*` no .gitignore.", "Before you push to GitHub or hand the zip to anyone, remove the file and add `.env*` to .gitignore."), true).em(soltos);
  }
  const faltam = [".env", ".env.local"].filter((f) => !proj.ignora(f));
  if (!faltam.length || usaEnv(proj)) rel.nota(g, "gitignore", t("O .gitignore segura os arquivos .env", ".gitignore covers .env files"), faltam.length ? (jaTem && !proj.veioDoGit ? "trava" : "avisa") : "ok", faltam.length ? t(`não cobre ${faltam.join(" e ")}`, `does not cover ${faltam.join(" and ")}`) : "", t("Ponha no .gitignore: `.env*` e `!.env.example`.", "Add to .gitignore: `.env*` and `!.env.example`."));
}

export async function segredos(proj, cfg, rel, { semHistorico = false } = {}) {
  const g = t("Segredos", "Secrets"), aceito = cfg.aceitos ?? {};
  const trocar = t("Troque a chave no painel do serviço AGORA; depois tire do código e leia do ambiente. Apagar do código não basta: o git guarda.", "Rotate the key in the provider's dashboard NOW, then read it from the environment. Deleting the line is not enough: git remembers.");
  const conta = (vistos, fim) => {
    const novos = [...vistos].filter(([k]) => !aceito[k]);
    return [novos.length ? "trava" : "ok", novos.slice(0, 8).map(([k, c]) => `${nomeDe(k.split(":")[0])} ${t("em", "in")} ${k.slice(k.indexOf(":") + 1)}${c ? ` (${c})` : ""}`).join("; ") + (novos.length > 8 ? ` ${t("e mais", "and")} ${novos.length - 8}${t("", " more")}` : ""), fim];
  };

  const onde = (vistos) => [...vistos.keys()].filter((k) => !aceito[k]).map((k) => { const q = nomeDe(k.split(":")[0]), f = k.slice(k.indexOf(":") + 1); return { onde: f, chave: q, texto: `${q} ${t("em", "in")} ${f}` }; });

  const agora = new Map();
  for (const f of [...proj.arquivos, ...(proj.prontos ?? []).slice(0, 600)]) if (!/(\.lock|lock\.json|lock\.yaml|\.svg|\.min\.js|\.map)$/.test(f)) {
    const s = proj.le(f);
    for (const x of segredosEm(s, f)) agora.set(`${x}:${f}`, "");
    if (!DE_TESTE.test(f) && /\bAIza[\w-]{35}\b/.test(s) && /GoogleGenAI|GoogleGenerativeAI|generativelanguage\.googleapis|google\.generativeai/.test(s) && !FALSO.test(/\bAIza[\w-]{35}\b/.exec(s)[0])) agora.set(`gemini:${f}`, "");
  }
  rel.nota(g, "segredo-arquivos", t("Nenhuma chave escrita nos arquivos", "No key written in the files"), ...conta(agora, trocar)).em(onde(agora));

  if (proj.ignora) semDisco(proj, aceito, rel, g);
  if (proj.raiz && !proj.temGit && !/-(?:main|master|[0-9a-f]{40})[\\/]*$/.test(proj.raiz)) rel.nota(g, "sem-git", t("Projeto guardado com git", "Project tracked with git"), "avisa", t("sem git não há histórico para conferir nem como voltar atrás", "without git there is no history to check and no way back"), t("Rode `git init` e grave a primeira versão.", "Run `git init` and commit a first version."));
  if (!proj.ignora) {
    if (!semHistorico) {
      const { vistos, falhou, demorou } = await historico(proj.raiz);
      for (const k of agora.keys()) vistos.delete(k);
      const [n, d, c] = conta(vistos, trocar);
      const raso = git(proj.raiz, "rev-parse", "--is-shallow-repository").stdout?.trim() === "true";
      const parcial = n === "ok" && (falhou || raso);
      rel.nota(g, "segredo-historico", t("Nenhuma chave no histórico do git", "No key in the git history"), parcial ? "avisa" : n,
        !parcial ? d : demorou ? t("passou de 3 minutos e parou no meio", "took over 3 minutes and stopped midway") : falhou ? t("o git não conseguiu ler o histórico", "git could not read the history") : t("cópia sem o histórico completo", "shallow clone"),
        !parcial ? c : demorou ? t("Histórico muito grande: confira com uma ferramenta dedicada, como o Gitleaks.", "Very large history: check it with a dedicated tool such as Gitleaks.") : t("Rode numa cópia completa (`git fetch --unshallow`).", "Run on a full clone (`git fetch --unshallow`)."), parcial).em(onde(vistos));
      if (falhou || raso) rel.itens.at(-1).incompleto = true;
    }
    const nasceram = semHistorico ? "" : git(proj.raiz, "log", "--all", "--diff-filter=A", "--name-only", "--format=").stdout ?? "";
    const envs = [...new Set([...nasceram.split("\n"), ...(git(proj.raiz, "ls-files").stdout ?? "").split("\n")].filter((f) => f && eEnv(f)))].filter((f) => !aceito[`env:${f}`]);
    rel.nota(g, "env-no-git", t("Nenhum arquivo .env foi para o git", "No .env file ever reached git"), nivelEnv(envs), primeiroOsDeVerdade(envs), t("Troque as chaves que estavam nele, tire com `git rm --cached` e ponha no .gitignore.", "Rotate every key in it, `git rm --cached` it and add it to .gitignore.")).em(envs);
    if (git(proj.raiz, "rev-parse", "--is-shallow-repository").stdout?.trim() === "true") rel.itens.at(-1).incompleto = true;
    const ignora = [".env", ".env.local"].filter((f) => git(proj.raiz, "check-ignore", "-q", f).status !== 0), jaTem = proj.arquivos.some((f) => eEnv(f) && !DE_ENSAIO(f) && !envs.includes(f));
    if (!ignora.length || usaEnv(proj)) rel.nota(g, "gitignore", t("O .gitignore segura os arquivos .env", ".gitignore covers .env files"), ignora.length ? (jaTem ? "trava" : "avisa") : "ok", ignora.length ? t(`não cobre ${ignora.join(" e ")}`, `does not cover ${ignora.join(" and ")}`) : "", t("Ponha no .gitignore: `.env*` e `!.env.example`.", "Add to .gitignore: `.env*` and `!.env.example`."));
  }

  const nomes = new Set();
  for (const f of proj.arquivos) if (!DE_TESTE.test(f) && /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|html|dart)$|\.env\.\w*example$/i.test(f)) for (const m of proj.le(f).matchAll(PUBLICA)) nomes.add(m[0]);
  const maus = [...nomes].filter((n) => !aceito[`nome:${n}`]);
  rel.nota(g, "nome-publico", t("Nenhuma variável secreta com nome público", "No secret in a public variable"), maus.length ? "trava" : "ok", maus.slice(0, 6).join(", "), t("Variável com esse prefixo vai para o navegador de todo mundo. Tire o prefixo e use só no servidor.", "That prefix ships the value to every visitor. Drop it and read it on the server only.")).em(maus);

  const cofres = proj.arquivos.filter((f) => /\.(jks|keystore|p12|pfx|p8|mobileprovision|ppk)$|(^|\/)(id_rsa|id_ed25519|wp-config\.php|serviceAccountKey\.json|firebase-adminsdk[^/]*\.json)$/i.test(f) && !/debug\.keystore$/.test(f) && !aceito[`arquivo:${f}`]);
  rel.nota(g, "arquivo-de-chave", t("Nenhum arquivo de chave ou certificado no projeto", "No key or certificate file in the project"), cofres.length ? "trava" : "ok", cofres.slice(0, 6).join(", "), t("Guarde fora do repositório. Se já foi para o GitHub, gere outro.", "Keep it out of the repository. If it was pushed, issue a new one.")).em(cofres);
}
