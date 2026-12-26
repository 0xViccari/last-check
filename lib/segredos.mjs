// Chaves e senhas: nos arquivos de agora e em todo o histórico do git. O valor achado nunca é impresso.
import { spawn } from "node:child_process";
import { DE_TESTE, eEnv, git, GIT, t } from "./base.mjs";

/** Só formato que o próprio serviço usa para chave secreta. Padrão genérico ("senha = ...") erra demais e ensina a ignorar o aviso. */
const PADROES = [
  ["anthropic", "Anthropic", /\bsk-ant-[\w-]{20,}/],
  ["openai", "OpenAI", /\bsk-(?:proj-|svcacct-|admin-)[\w-]{40,}|\bsk-[A-Za-z0-9]{48}\b/],
  ["groq", "Groq", /\bgsk_[A-Za-z0-9]{40,}/],
  ["huggingface", "Hugging Face", /\bhf_[A-Za-z0-9]{34}\b/],
  ["stripe", "Stripe", /\b[sr]k_live_[A-Za-z0-9]{16,}/],
  ["webhook", "webhook (whsec)", /\bwhsec_[A-Za-z0-9+/]{24,}/],
  ["mercadopago", "Mercado Pago", /\bAPP_USR-\d{10,}-\d{6}-[0-9a-f]{20,}/],
  ["asaas", "Asaas", /\$aact_prod_[A-Za-z0-9+/=:]{40,}/],
  ["aws", "AWS", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ["googlesegredo", "Google (login)", /\bGOCSPX-[\w-]{28}\b/],
  ["github", "GitHub", /\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,})/],
  ["gitlab", "GitLab", /\bglpat-[\w-]{20,}/],
  ["npm", "npm", /\bnpm_[A-Za-z0-9]{36}\b/],
  ["pypi", "PyPI", /\bpypi-AgEIcHlwaS5vcmc[\w-]{50,}/],
  ["telegram", "Telegram", /\b\d{8,10}:AA[\w-]{33}\b/],
  ["discord", "Discord (webhook)", /discord(?:app)?\.com\/api\/webhooks\/\d{17,20}\/[\w-]{60,}/],
  ["slack", "Slack", /\bxox[abprs]-[\w-]{20,}|hooks\.slack\.com\/services\/T\w{8,}\/B\w{8,}\/\w{20,}/],
  ["resend", "Resend", /\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{20,}/],
  ["sendgrid", "SendGrid", /\bSG\.[\w-]{22}\.[\w-]{43}\b/],
  ["shopify", "Shopify", /\bshp(?:at|ca|pa|ss)_[a-fA-F0-9]{32}\b/],
  ["digitalocean", "DigitalOcean", /\bdo[opr]_v1_[a-f0-9]{64}\b/],
  ["supabase", "Supabase", /\bsb_secret_[\w-]{20,}/],
  ["banco", "banco de dados", /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^\s:@/'"`$<{]*:[^\s@/'"`$<{]{8,}@(?!localhost|127\.0\.0\.1|host\.docker|HOST|(?:db|host)\.(?:example|exemplo))[\w-]+(?:\.[\w-]+)+/],
  ["privada", "chave privada", /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----(?:\\n|\s)*[A-Za-z0-9+/=]{40,}/],
];
const FALSO = /exemplo|example|placeholder|xxxx|fake|falso|dummy|changeme|your[-_]|sua[-_]|0{8}|1234567890|A{8}|a{8}/i;
const JWT = /\beyJ[\w-]{10,}\.(eyJ[\w-]{20,})\.[\w-]{20,}/g;
export const nomeDe = (id) => (id === "supabase-servico" ? "Supabase (service_role)" : PADROES.find(([i]) => i === id)?.[1] ?? id);

export function segredosEm(texto) {
  const achou = [];
  for (const [id, , re] of PADROES) if ([...texto.matchAll(new RegExp(re.source, `${re.flags.replace("g", "")}g`))].some((m) => !FALSO.test(m[0]))) achou.push(id);
  // A chave anônima do Supabase é pública por desenho; a de serviço abre o banco inteiro.
  if (texto.includes("eyJ")) for (const m of texto.matchAll(JWT)) try { if (JSON.parse(Buffer.from(m[1], "base64url").toString()).role === "service_role") achou.push("supabase-servico"); } catch { /* não é JWT */ }
  return achou;
}

const SEM_LER = ["*.lock", "*lock.json", "*lock.yaml", "*.svg", "*.min.js", "*.map", "node_modules/**", ".env", ".env.*", ".dev.vars"];
/** O histórico inteiro em fluxo, sem carregar tudo na memória. Arquivo .env é apontado pelo nome, nunca lido. */
function historico(raiz) {
  return new Promise((ok) => {
    const fora = SEM_LER.map((p) => `:(exclude,glob)**/${p}`);
    const p = spawn("git", [...GIT, "-C", raiz, "log", "--all", "-p", "--unified=0", "--no-color", "--no-ext-diff", "--no-textconv", "--format=@@@%h", "--", ".", ...fora], { stdio: ["ignore", "pipe", "ignore"] });
    let resto = "", commit = "", arquivo = "";
    const vistos = new Map();
    p.stdout.setEncoding("utf8");
    p.stdout.on("data", (d) => {
      const linhas = (resto + d).split("\n");
      resto = linhas.pop().slice(0, 200_000);
      for (const l of linhas) {
        if (l.startsWith("@@@")) commit = l.slice(3, 12);
        else if (l.startsWith("+++ ")) arquivo = l.slice(6);
        else if (l.startsWith("+") && l.length > 20 && l.length < 200_000) for (const s of segredosEm(l)) vistos.set(`${s}:${arquivo}`, commit);
      }
    });
    p.on("error", () => ok({ vistos, falhou: true }));
    p.on("close", (c) => ok({ vistos, falhou: c !== 0 }));
  });
}

const PUBLICA = /\b(?:NEXT_PUBLIC|VITE|PUBLIC|EXPO_PUBLIC|REACT_APP|NUXT_PUBLIC|GATSBY)_\w*(?:SECRET|PRIVATE|SERVICE_ROLE|PASSWORD|SENHA|_SK)\w*/g;

export async function segredos(proj, cfg, rel, { semHistorico = false } = {}) {
  const g = t("Segredos", "Secrets"), aceito = cfg.aceitos ?? {};
  const trocar = t("Troque a chave no painel do serviço AGORA; depois tire do código e leia do ambiente. Apagar do código não basta: o git guarda.", "Rotate the key in the provider's dashboard NOW, then read it from the environment. Deleting the line is not enough: git remembers.");
  const conta = (vistos, fim) => {
    const novos = [...vistos].filter(([k]) => !aceito[k]);
    return [novos.length ? "trava" : "ok", novos.slice(0, 8).map(([k, c]) => `${nomeDe(k.split(":")[0])} ${t("em", "in")} ${k.slice(k.indexOf(":") + 1)}${c ? ` (${c})` : ""}`).join("; ") + (novos.length > 8 ? ` ${t("e mais", "and")} ${novos.length - 8}${t("", " more")}` : ""), fim];
  };

  const agora = new Map();
  for (const f of proj.arquivos) if (!/(\.lock|lock\.json|lock\.yaml|\.svg|\.min\.js|\.map)$/.test(f)) for (const s of segredosEm(proj.le(f))) agora.set(`${s}:${f}`, "");
  rel.nota(g, "segredo-arquivos", t("Nenhuma chave escrita nos arquivos", "No key written in the files"), ...conta(agora, trocar));

  if (!proj.temGit) rel.nota(g, "sem-git", t("Projeto guardado com git", "Project tracked with git"), "avisa", t("sem git não há histórico para conferir nem como voltar atrás", "without git there is no history to check and no way back"), t("Rode `git init` e grave a primeira versão.", "Run `git init` and commit a first version."));
  else {
    if (!semHistorico) {
      const { vistos, falhou } = await historico(proj.raiz);
      for (const k of agora.keys()) vistos.delete(k);
      const [n, d, c] = conta(vistos, trocar);
      const raso = git(proj.raiz, "rev-parse", "--is-shallow-repository").stdout?.trim() === "true";
      rel.nota(g, "segredo-historico", t("Nenhuma chave no histórico do git", "No key in the git history"), falhou || (raso && n === "ok") ? "avisa" : n, falhou ? t("o git não conseguiu ler o histórico", "git could not read the history") : raso && n === "ok" ? t("cópia sem o histórico completo", "shallow clone") : d, falhou || (raso && n === "ok") ? t("Rode numa cópia completa (`git fetch --unshallow`).", "Run on a full clone (`git fetch --unshallow`).") : c);
    }
    const nasceram = semHistorico ? "" : git(proj.raiz, "log", "--all", "--diff-filter=A", "--name-only", "--format=").stdout ?? "";
    const envs = [...new Set([...nasceram.split("\n"), ...(git(proj.raiz, "ls-files").stdout ?? "").split("\n")].filter((f) => f && eEnv(f)))].filter((f) => !aceito[`env:${f}`]);
    rel.nota(g, "env-no-git", t("Nenhum arquivo .env foi para o git", "No .env file ever reached git"), envs.length ? "trava" : "ok", envs.slice(0, 8).join(", "), t("Troque as chaves que estavam nele, tire com `git rm --cached` e ponha no .gitignore.", "Rotate every key in it, `git rm --cached` it and add it to .gitignore."));
    const ignora = [".env", ".env.local"].filter((f) => git(proj.raiz, "check-ignore", "-q", f).status !== 0);
    rel.nota(g, "gitignore", t("O .gitignore segura os arquivos .env", ".gitignore covers .env files"), ignora.length ? "trava" : "ok", ignora.length ? t(`não cobre ${ignora.join(" e ")}`, `does not cover ${ignora.join(" and ")}`) : "", t("Ponha no .gitignore: `.env*` e `!.env.example`.", "Add to .gitignore: `.env*` and `!.env.example`."));
  }

  const nomes = new Set();
  for (const f of proj.arquivos) if (!DE_TESTE.test(f) && /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|html|dart)$|\.env\.\w*example$/i.test(f)) for (const m of proj.le(f).matchAll(PUBLICA)) nomes.add(m[0]);
  const maus = [...nomes].filter((n) => !aceito[`nome:${n}`]);
  rel.nota(g, "nome-publico", t("Nenhuma variável secreta com nome público", "No secret in a public variable"), maus.length ? "trava" : "ok", maus.slice(0, 6).join(", "), t("Variável com esse prefixo vai para o navegador de todo mundo. Tire o prefixo e use só no servidor.", "That prefix ships the value to every visitor. Drop it and read it on the server only."));

  const cofres = proj.arquivos.filter((f) => /\.(jks|keystore|p12|pfx|p8|mobileprovision|ppk)$|(^|\/)(id_rsa|id_ed25519|wp-config\.php|serviceAccountKey\.json|firebase-adminsdk[^/]*\.json)$/i.test(f) && !/debug\.keystore$/.test(f) && !aceito[`arquivo:${f}`]);
  rel.nota(g, "arquivo-de-chave", t("Nenhum arquivo de chave ou certificado no projeto", "No key or certificate file in the project"), cofres.length ? "trava" : "ok", cofres.slice(0, 6).join(", "), t("Guarde fora do repositório. Se já foi para o GitHub, gere outro.", "Keep it out of the repository. If it was pushed, issue a new one."));
}
