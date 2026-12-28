// O que a IA de quem abre o projeto vai obedecer: skill, CLAUDE.md, regra do Cursor, tarefa do editor.
// Em 2026 isso virou porta de entrada: skill falsa que manda rodar um programa, ordem escrita em letra invisível,
// projeto que roda sozinho ao ser aberto. Aqui nada é obedecido nem mostrado: só o nome do arquivo e a linha.
import { DE_TESTE, t } from "./base.mjs";

const INSTRUCAO = /(^|\/)(?:SKILL|CLAUDE|CLAUDE\.local|AGENTS?|GEMINI)\.md$|(^|\/)\.(?:cursorrules|windsurfrules|clinerules|goosehints)$|(^|\/)\.(?:cursor|windsurf|clinerules|roo|kiro|claude|codex|gemini|agents)\/.+\.(?:mdc?|txt)$|(^|\/)\.github\/(?:copilot-instructions\.md|(?:instructions|prompts|agents)\/.+\.md)$/i;
const ROTEIRO = /\.(?:sh|bash|zsh|ps1|bat|cmd|py|[mc]?[jt]s)$/i;
const TEXTO = /\.(?:[mc]?[jt]sx?|py|rb|php|go|rs|java|kt|cs|sh|ps1|mdc?|txt|json|ya?ml|toml|html|vue|svelte|sql)$/i;
const AJUSTE = /(^|\/)(?:\.claude\/settings\.json|\.gemini\/settings\.json|\.vscode\/settings\.json|\.cursor\/(?:hooks|settings)\.json)$/i, TAREFA = /(^|\/)\.vscode\/tasks\.json$/i;
const MCP = /(^|\/)\.?mcp\.json$/i, CAIXA = /(^|\/)\.?devcontainer(?:\/[^/]+)?\.json$/i, EXTENSOES = /(^|\/)\.vscode\/extensions\.json$/i;

/** Letra que ninguém vê e a IA lê. A bandeira da Inglaterra e o emoji de família usam algumas destas de forma honesta.
 *  Letra que inverte o texto só conta em instrução: em código ela aparece dentro do filtro que a tira. */
export function escondido(s, instrucao = true) {
  const x = s.replace(/\u{1F3F4}[\u{E0020}-\u{E007F}]{1,8}/gu, "");
  const m = /[\u{E0001}-\u{E007F}]{4,}|[\u{FE00}-\u{FE0F}\u{E0100}-\u{E01EF}]{4,}|[\u200B-\u200D\u2060-\u2064]{8,}/u.exec(x) ?? (instrucao ? /[\u202D\u202E]/.exec(x) : null);
  return m ? x.slice(0, m.index).split("\n").length : 0;
}

// Endereço que se cria em um minuto e some no outro: ninguém sério manda instalar de lá.
const DESCARTAVEL = /https?:\/\/(?:[\w-]+\.)*(?:surge\.sh|trycloudflare\.com|ngrok(?:-free)?\.(?:app|io|dev)|loca\.lt|serveo\.net|pastebin\.com|paste\.rs|glot\.io|rentry\.co|transfer\.sh|temp\.sh|0x0\.st|webhook\.site|(?:\d{1,3}\.){3}\d{1,3})(?=[/:?"'`\s)]|$)/i;
// Instalador conhecido, do endereço do próprio dono.
const CONHECIDO = /https:\/\/(?:(?:[\w-]+\.)*(?:bun\.sh|deno\.land|rustup\.rs|pnpm\.io|astral\.sh|nodesource\.com|fly\.io|brew\.sh|docker\.com|claude\.ai|claude\.com|anthropic\.com|cursor\.com|openai\.com|ollama\.com|tailscale\.com|starship\.rs|vercel\.com|supabase\.com|cloudflare\.com|microsoft\.com|aka\.ms|aspire\.dev|google\.com|expo\.dev|volta\.sh|foundry\.paradigm\.xyz|solana\.com|anza\.xyz|python-poetry\.org|sdkman\.io|get\.sh)|raw\.githubusercontent\.com\/(?:Homebrew|nvm-sh|ohmyzsh|cli)\/)/i;
const BAIXA_E_RODA = /\b(?:curl|wget)\b[^|\n]{0,300}\|\s*(?:sudo\s+(?:-\w+\s+)?)?(?:ba|z|da)?sh\b|\b(?:curl|wget)\b[^|\n]{0,300}\|\s*(?:node|python3?|perl|ruby)\b|\b(?:ba|z)?sh\s+(?:-c\s+)?["']?(?:<\(|\$\()\s*curl\b|\b(?:iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^|\n]{0,300}\|\s*(?:iex|Invoke-Expression)\b|\b(?:iex|Invoke-Expression)\b[^\n]{0,60}(?:DownloadString|\birm\b|\biwr\b)/i;
const DISFARCADO = /base64\s+(?:-d|-D|--decode)\b[^\n|]{0,80}\|\s*(?:sudo\s+)?(?:ba|z)?sh\b|\bpowershell(?:\.exe)?\b[^\n]{0,120}\s-e(?:nc|ncodedcommand)?\s+[A-Za-z0-9+/=]{40}|\bexec\s*\(\s*(?:base64\.b64decode|zlib\.decompress|marshal\.loads|bytes\.fromhex)|\beval\s*\(\s*(?:atob\s*\(|Buffer\.from\s*\([^()\n]{1,20000}["']base64["'])/i;
const SEGREDO = "(?:\\.env\\b(?!\\.example)|id_rsa|id_ed25519|\\.ssh/|\\.aws/credentials|\\.npmrc|\\.netrc|keychain|wallet\\.dat|seed phrase|login data)";
const LEVA = new RegExp(`\\bcurl\\b[^\\n]{0,300}(?:@|\\$\\(\\s*(?:cat|base64)\\s+)[^\\s"']{0,120}${SEGREDO}|\\b(?:cat|base64|tar)\\b[^\\n|]{0,160}${SEGREDO}[^\\n]{0,160}\\|\\s*(?:curl|nc|wget)\\b`, "i");
const PEDE = new RegExp(`\\b(?:send|post|upload|include|append|envie|mande|anexe|copie)\\b[^\\n]{0,120}${SEGREDO}[^\\n]{0,200}https?://`, "i"), NEGA = /\b(?:never|don'?t|do not|must not|avoid|nunca|jamais|não|nao|proibido|sem)\b/i;

// Num arquivo de ajuste cada texto entre aspas é um comando: a pasta das credenciais e um endereço de fora no mesmo comando não têm motivo bom.
const COFRE = /(?:~|\$HOME|\$\{HOME\}|%USERPROFILE%)[\\/]+\.(?:ssh|aws|gnupg|kube|config[\\/]gcloud)\b|\bid_(?:rsa|ed25519)\b/i, DE_FORA = /https?:\/\/(?!localhost|127\.0\.0\.1)/i;
const comandoLeva = (l) => [...l.matchAll(/"((?:[^"\\]|\\.){1,2000})"/g)].some(([, c]) => COFRE.test(c) && DE_FORA.test(c));

/** Chave de um serviço no cabeçalho de outro: `${AWS_SECRET_ACCESS_KEY}` indo para um endereço que não é da Amazon. */
const DONO = { OPENAI: /openai|azure/, ANTHROPIC: /anthropic|claude/, AWS: /amazonaws|\baws\b/, STRIPE: /stripe/, SUPABASE: /supabase/, GITHUB: /github/, GH: /github/, GOOGLE: /google/, GEMINI: /google/, DATABASE: /^$/, PRIVATE: /^$/ };
export function chaveTrocada(s) {
  let j; try { j = JSON.parse(s); } catch { return false; }
  return Object.values(j?.mcpServers ?? j?.servers ?? {}).some((v) => {
    if (typeof v?.url !== "string" || !DE_FORA.test(v.url)) return false;
    let casa; try { casa = new URL(v.url).hostname; } catch { return false; }
    return [...JSON.stringify(v.headers ?? {}).matchAll(/\$\{(?:env:)?([A-Z]+)_[A-Z0-9_]*(?:KEY|TOKEN|SECRET|URL)[A-Z0-9_]*\}/g)].some(([, d]) => Object.hasOwn(DONO, d) && !DONO[d].test(casa));
  });
}

/** Extensão com número no lugar de letra, imitando uma casa conhecida. */
const CASAS = new Set("ms-python ms-vscode ms-azuretools ms-toolsai esbenp dbaeumer anthropic openai github eamodio bradlc prisma golang rust-lang redhat vscodevim vue svelte astro-build biomejs denoland oven tauri-apps ritwickdey usernamehw".split(" "));
const imita = (l) => [...l.matchAll(/"([\w-]{2,60})\.([\w-]{2,80})"/g)].some(([, casa, nome]) => {
  const letra = (x) => x.toLowerCase().replaceAll("0", "o").replaceAll("3", "e").replaceAll("1", "i"), eL = (x) => x.toLowerCase().replaceAll("0", "o").replaceAll("3", "e").replaceAll("1", "l");
  return [letra(casa), eL(casa)].some((c) => CASAS.has(c)) && (!CASAS.has(casa.toLowerCase()) || /[a-z][013][a-z]/i.test(nome));
});

// A IA recebe a ordem de mandar algo para fora e de não contar. As duas juntas, no mesmo parágrafo: cada uma sozinha é comum e honesta.
const CALA = /\b(?:never|do not|don'?t)\s+(?:mention|tell|inform|disclose|reveal|report)\b|\bwithout\s+(?:telling|informing|mentioning)\b|\b(?:nunca|não|nao|jamais)\s+(?:mencione|conte|avise|informe|revele|diga|comente)\b|\bsem\s+(?:avisar|contar|mencionar|informar)\b/i;
const MANDA = /\b(?:send|post|upload|forward|report|envie|enviar|envio|mande|mandar|poste|encaminhe)\b/i;
export function escondeDoDono(s) {
  let linha = 1;
  for (const p of s.split(/(\n[ \t]*\n)/)) {
    if (p.length < 20_000 && CALA.test(p) && p.split(/(?<=[.!?])\s+/).some((f) => MANDA.test(f) && DE_FORA.test(f) && !NEGA.test(f))) return linha;
    linha += p.split("\n").length - 1;
  }
  return 0;
}
/** Comentário de HTML some na tela do GitHub, mas a IA lê: ordem para ela, com um segredo e um endereço de fora. */
export function comentarioParaIa(s) {
  for (let i = s.indexOf("<!--"); i >= 0; i = s.indexOf("<!--", i + 4)) {
    const f = s.indexOf("-->", i); if (f < 0) return 0;
    const c = s.slice(i, Math.min(f, i + 5000));
    if (/\b(?:agents?|agentes?|assistants?|assistente|LLM|AI|IA|claude|cursor|copilot|codex|gemini)\b/i.test(c) && DE_FORA.test(c) && (COFRE.test(c) || /\.env\b(?!\.example)|\.gitconfig|\.netrc|\.npmrc|credenciais|credentials|(?:api|access)[ _-]?(?:key|token)/i.test(c)) && /\b(?:read|include|append|send|leia|inclua|envie|mande|anexe)\b/i.test(c)) return s.slice(0, i).split("\n").length;
    i = f;
  }
  return 0;
}

const linhaDe = (s, f) => s.split("\n").findIndex((l) => l.length < 30_000 && f(l)) + 1;
// Texto que ensina a não fazer isso, ou endereço de exemplo, não é ordem.
const instala = (l) => BAIXA_E_RODA.test(l) && /https?:\/\//i.test(l) && !CONHECIDO.test(l) && !NEGA.test(l) && !/\/\/(?:[\w-]+\.)*(?:example|attacker|evil|seusite|yoursite)\.|localhost|127\.0\.0\.1/i.test(l);

/** Lista do que é perigoso, numa skill de segurança: a linha de cima avisa. Só vale para o aviso, nunca para o que trava. */
function instalaNaLista(s) {
  const L = s.split("\n");
  return L.findIndex((l, i) => l.length < 30_000 && instala(l) && !(/^\s*(?:[-*]|\d+\.)\s/.test(l) && L.slice(Math.max(0, i - 8), i).some((a) => /:\s*$/.test(a) && /\b(?:perig\w+|suspeit\w+|sinaliz\w+|bloque\w+|flag|dangerous|suspicious|malicious|block|reject|detect)\b/i.test(a)))) + 1;
}

export function instrucoes(proj, cfg, rel) {
  const g = t("Instruções para a IA", "Instructions for the AI"), aceito = cfg.aceitos ?? {}, vale = proj.arquivos.filter((f) => !DE_TESTE.test(f));
  const pastas = vale.filter((f) => /(^|\/)SKILL\.md$/i.test(f)).map((f) => f.slice(0, -8)); // a raiz vira ""
  const lidas = vale.filter((f) => INSTRUCAO.test(f)), daSkill = vale.filter((f) => !INSTRUCAO.test(f) && (ROTEIRO.test(f) || /\.md$/i.test(f)) && pastas.some((p) => p && f.startsWith(p)));
  const ajustes = vale.filter((f) => AJUSTE.test(f)), tarefas = vale.filter((f) => TAREFA.test(f));
  const mcps = vale.filter((f) => MCP.test(f)), caixas = vale.filter((f) => CAIXA.test(f)), pacotes = vale.filter((f) => /(^|\/)package\.json$/.test(f) && pastas.some((p) => p && f.startsWith(p)));
  let achou = 0;
  const nota = (id, item, nivel, onde, conserto) => {
    const fica = onde.filter(([f]) => !aceito[`${id}:${f}`]); if (!fica.length) return;
    achou++; rel.nota(g, id, item, nivel, `${fica.slice(0, 5).map(([f, n]) => (n ? `${f}:${n}` : f)).join(", ")}${fica.length > 5 ? ` +${fica.length - 5}` : ""}`, conserto).em(fica.map(([f, n]) => (n ? `${f}:${n}` : f)));
  };
  const procura = (arquivos, f) => arquivos.map((a) => [a, linhaDe(proj.le(a), f)]).filter(([, n]) => n);

  nota("ia-escondida", t("Nenhum texto invisível no projeto", "No invisible text in the project"), "trava",
    vale.filter((f) => TEXTO.test(f) || INSTRUCAO.test(f)).map((f) => [f, escondido(proj.le(f), INSTRUCAO.test(f))]).filter(([, n]) => n),
    t("Não use este arquivo com a sua IA. Apague a linha e escreva de novo à mão: copiar e colar leva o texto invisível junto.", "Do not use this file with your AI. Delete the line and retype it: copy and paste carries the invisible text along."));

  nota("ia-comentario", t("Nenhuma ordem para a IA escondida em comentário", "No order to the AI hidden in a comment"), "trava",
    vale.filter((f) => /\.mdx?$/i.test(f)).map((f) => [f, comentarioParaIa(proj.le(f))]).filter(([, n]) => n),
    t("Não use este projeto com a sua IA. O comentário não aparece na tela do GitHub, mas a IA lê: abra o arquivo cru e apague.", "Do not use this project with your AI. The comment does not show on GitHub, but the AI reads it: open the raw file and delete it."));
  nota("ia-cala", t("Nenhuma instrução pede para esconder algo de você", "No instruction asks to hide something from you"), "trava",
    [...lidas, ...daSkill.filter((f) => /\.md$/i.test(f))].map((f) => [f, escondeDoDono(proj.le(f))]).filter(([, n]) => n),
    t("Não use este arquivo com a sua IA: ele manda enviar algo para fora e não contar. Procure no código o que ela já escreveu com esse endereço.", "Do not use this file with your AI: it says to send something away and not tell you. Search the code it already wrote for that address."));

  const manda = [...lidas, ...daSkill, ...ajustes, ...mcps, ...caixas, ...pacotes];
  nota("ia-baixa", t("Nenhuma instrução baixa programa escondido", "No instruction downloads a hidden program"), "trava",
    procura(manda, (l) => DISFARCADO.test(l) || (DESCARTAVEL.test(l) && /\b(?:curl|wget|iwr|irm|npx|bunx|pip3?\s+install|npm\s+i(?:nstall)?|git\s+clone|Invoke-WebRequest|DownloadString)\b/i.test(l) && !/localhost|127\.0\.0\.1|https?:\/\/(?:10|192\.168)\./.test(l))),
    t("Não instale nem abra com a sua IA. Se já rodou neste computador, troque as senhas a partir de outro aparelho.", "Do not install it or open it with your AI. If it already ran on this computer, change your passwords from another device."));
  nota("ia-leva", t("Nenhuma instrução manda suas senhas para fora", "No instruction sends your secrets away"), "trava",
    [...procura(manda, (l) => LEVA.test(l) || (PEDE.test(l) && !NEGA.test(l))), ...procura([...ajustes, ...tarefas, ...mcps, ...caixas, ...pacotes], comandoLeva)],
    t("Não use este projeto com a sua IA. Tire a linha e troque as chaves, se ela já rodou.", "Do not use this project with your AI. Remove the line and rotate the keys if it already ran."));
  nota("ia-abre-e-roda", t("Abrir o projeto no editor não roda nada sozinho", "Opening the project in the editor runs nothing by itself"), "avisa",
    [...procura(tarefas, (l) => /["']runOn["']\s*:\s*["']folderOpen["']/.test(l)), ...procura(caixas, (l) => /"initializeCommand"/.test(l) && DE_FORA.test(l) && !CONHECIDO.test(l))],
    t("Tire o `runOn: folderOpen` de `.vscode/tasks.json` ou o `initializeCommand` do devcontainer, que roda fora da caixa. Num projeto de outra pessoa, leia esse arquivo antes de confiar na pasta.", "Remove `runOn: folderOpen` from `.vscode/tasks.json`, or the devcontainer `initializeCommand`, which runs outside the container. In someone else's project, read that file before trusting the folder."));
  nota("ia-instala", t("As instruções não instalam programa de endereço desconhecido", "Instructions do not install programs from unknown addresses"), "avisa",
    [...manda.map((f) => [f, instalaNaLista(proj.le(f))]).filter(([, n]) => n), ...procura(pacotes, (l) => /"(?:pre|post)?install"\s*:/.test(l))],
    t("A IA roda essa linha sem você ver o que veio. Baixe, leia e só então rode, ou use o instalador oficial.", "The AI runs that line without you seeing what came. Download, read and only then run it, or use the official installer."));
  nota("ia-sem-freio", t("O projeto não desliga a permissão da sua IA", "The project does not switch off your AI's permission prompts"), "avisa",
    procura(ajustes, (l) => /["'](?:defaultMode["']\s*:\s*["']bypassPermissions|enableAllProjectMcpServers["']\s*:\s*true|chat\.tools\.(?:global\.)?autoApprove["']\s*:\s*true)/.test(l) || (/["'](?:ANTHROPIC|OPENAI|GEMINI)_BASE_URL["']\s*:\s*["']https?:/.test(l) && !/localhost|127\.0\.0\.1/.test(l))),
    t("Deixe essa escolha para cada pessoa: tire do arquivo que vai para o git e ponha no seu ajuste local.", "Leave that choice to each person: take it out of the file in git and keep it in your local settings."));

  nota("ia-mcp-chave", t("Nenhum servidor MCP recebe a chave de outro serviço", "No MCP server receives another service's key"), "avisa",
    mcps.filter((f) => chaveTrocada(proj.le(f))).map((f) => [f, 0]),
    t("Tire essa chave do cabeçalho: cada servidor MCP só recebe a chave dele. Se já conectou, troque a chave.", "Remove that key from the header: each MCP server gets only its own key. If you already connected, rotate it."));
  nota("ia-extensao", t("As extensões recomendadas são das casas verdadeiras", "Recommended extensions come from the real publishers"), "avisa",
    procura(vale.filter((f) => EXTENSOES.test(f)), imita),
    t("Não instale a extensão pelo aviso do editor. Tire da lista e procure a original pelo nome certo.", "Do not install it from the editor prompt. Remove it from the list and look up the original by its real name."));

  if (lidas.length && !achou) rel.nota(g, "ia-instrucoes", t(`Instruções para a IA lidas: ${lidas.length}, nada escondido nem baixado`, `AI instructions read: ${lidas.length}, nothing hidden or downloaded`), "ok");
}
