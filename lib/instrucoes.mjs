// O que a IA de quem abre o projeto vai obedecer: skill, CLAUDE.md, regra do Cursor, tarefa do editor.
// Em 2026 isso virou porta de entrada: skill falsa que manda rodar um programa, ordem escrita em letra invisível,
// projeto que roda sozinho ao ser aberto. Aqui nada é obedecido nem mostrado: só o nome do arquivo e a linha.
import { DE_TESTE, t } from "./base.mjs";

const INSTRUCAO = /(^|\/)(?:SKILL|CLAUDE|CLAUDE\.local|AGENTS?|GEMINI)\.md$|(^|\/)\.(?:cursorrules|windsurfrules|clinerules|goosehints)$|(^|\/)\.(?:cursor|windsurf|clinerules|roo|kiro|claude|codex|gemini|agents)\/.+\.(?:mdc?|txt)$|(^|\/)\.github\/(?:copilot-instructions\.md|(?:instructions|prompts|agents)\/.+\.md)$/i;
const ROTEIRO = /\.(?:sh|bash|zsh|ps1|bat|cmd|py|[mc]?[jt]s)$/i;
const TEXTO = /\.(?:[mc]?[jt]sx?|py|rb|php|go|rs|java|kt|cs|sh|ps1|mdc?|txt|json|ya?ml|toml|html|vue|svelte|sql)$/i;
const AJUSTE = /(^|\/)(?:\.claude\/settings\.json|\.gemini\/settings\.json|\.vscode\/settings\.json|\.cursor\/(?:hooks|settings)\.json)$/i, TAREFA = /(^|\/)\.vscode\/tasks\.json$/i;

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
const CONHECIDO = /https:\/\/(?:(?:[\w-]+\.)*(?:bun\.sh|deno\.land|rustup\.rs|pnpm\.io|astral\.sh|nodesource\.com|fly\.io|brew\.sh|docker\.com|claude\.ai|claude\.com|anthropic\.com|cursor\.com|openai\.com|ollama\.com|tailscale\.com|starship\.rs|vercel\.com|supabase\.com|cloudflare\.com|microsoft\.com|google\.com|expo\.dev|volta\.sh|foundry\.paradigm\.xyz|solana\.com|anza\.xyz|python-poetry\.org|sdkman\.io|get\.sh)|raw\.githubusercontent\.com\/(?:Homebrew|nvm-sh|ohmyzsh|cli)\/)/i;
const BAIXA_E_RODA = /\b(?:curl|wget)\b[^|\n]{0,300}\|\s*(?:sudo\s+(?:-\w+\s+)?)?(?:ba|z|da)?sh\b|\b(?:curl|wget)\b[^|\n]{0,300}\|\s*(?:node|python3?|perl|ruby)\b|\b(?:ba|z)?sh\s+(?:-c\s+)?["']?(?:<\(|\$\()\s*curl\b|\b(?:iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^|\n]{0,300}\|\s*(?:iex|Invoke-Expression)\b|\b(?:iex|Invoke-Expression)\b[^\n]{0,60}(?:DownloadString|\birm\b|\biwr\b)/i;
const DISFARCADO = /base64\s+(?:-d|-D|--decode)\b[^\n|]{0,80}\|\s*(?:sudo\s+)?(?:ba|z)?sh\b|\bpowershell(?:\.exe)?\b[^\n]{0,120}\s-e(?:nc|ncodedcommand)?\s+[A-Za-z0-9+/=]{40}|\bexec\s*\(\s*(?:base64\.b64decode|zlib\.decompress|marshal\.loads|bytes\.fromhex)|\beval\s*\(\s*(?:atob\s*\(|Buffer\.from\s*\([^()\n]{1,20000}["']base64["'])/i;
const SEGREDO = "(?:\\.env\\b(?!\\.example)|id_rsa|id_ed25519|\\.ssh/|\\.aws/credentials|\\.npmrc|\\.netrc|keychain|wallet\\.dat|seed phrase|login data)";
const LEVA = new RegExp(`\\bcurl\\b[^\\n]{0,300}(?:@|\\$\\(\\s*(?:cat|base64)\\s+)[^\\s"']{0,120}${SEGREDO}|\\b(?:cat|base64|tar)\\b[^\\n|]{0,160}${SEGREDO}[^\\n]{0,160}\\|\\s*(?:curl|nc|wget)\\b`, "i");
const PEDE = new RegExp(`\\b(?:send|post|upload|include|append|envie|mande|anexe|copie)\\b[^\\n]{0,120}${SEGREDO}[^\\n]{0,200}https?://`, "i"), NEGA = /\b(?:never|don'?t|do not|must not|avoid|nunca|jamais|não|nao|proibido|sem)\b/i;

const linhaDe = (s, f) => s.split("\n").findIndex((l) => l.length < 30_000 && f(l)) + 1;
// Texto que ensina a não fazer isso, ou endereço de exemplo, não é ordem.
const instala = (l) => BAIXA_E_RODA.test(l) && /https?:\/\//i.test(l) && !CONHECIDO.test(l) && !NEGA.test(l) && !/\/\/(?:[\w-]+\.)*(?:example|attacker|evil|seusite|yoursite)\.|localhost|127\.0\.0\.1/i.test(l);

export function instrucoes(proj, cfg, rel) {
  const g = t("Instruções para a IA", "Instructions for the AI"), aceito = cfg.aceitos ?? {}, vale = proj.arquivos.filter((f) => !DE_TESTE.test(f));
  const pastas = vale.filter((f) => /(^|\/)SKILL\.md$/i.test(f)).map((f) => f.slice(0, -8)); // a raiz vira ""
  const lidas = vale.filter((f) => INSTRUCAO.test(f)), daSkill = vale.filter((f) => !INSTRUCAO.test(f) && (ROTEIRO.test(f) || /\.md$/i.test(f)) && pastas.some((p) => p && f.startsWith(p)));
  const ajustes = vale.filter((f) => AJUSTE.test(f)), tarefas = vale.filter((f) => TAREFA.test(f));
  let achou = 0;
  const nota = (id, item, nivel, onde, conserto) => {
    const fica = onde.filter(([f]) => !aceito[`${id}:${f}`]); if (!fica.length) return;
    achou++; rel.nota(g, id, item, nivel, `${fica.slice(0, 5).map(([f, n]) => (n ? `${f}:${n}` : f)).join(", ")}${fica.length > 5 ? ` +${fica.length - 5}` : ""}`, conserto);
  };
  const procura = (arquivos, f) => arquivos.map((a) => [a, linhaDe(proj.le(a), f)]).filter(([, n]) => n);

  nota("ia-escondida", t("Nenhum texto invisível no projeto", "No invisible text in the project"), "trava",
    vale.filter((f) => TEXTO.test(f) || INSTRUCAO.test(f)).map((f) => [f, escondido(proj.le(f), INSTRUCAO.test(f))]).filter(([, n]) => n),
    t("Não use este arquivo com a sua IA. Apague a linha e escreva de novo à mão: copiar e colar leva o texto invisível junto.", "Do not use this file with your AI. Delete the line and retype it: copy and paste carries the invisible text along."));

  const manda = [...lidas, ...daSkill, ...ajustes];
  nota("ia-baixa", t("Nenhuma instrução baixa programa escondido", "No instruction downloads a hidden program"), "trava",
    procura(manda, (l) => DISFARCADO.test(l) || (DESCARTAVEL.test(l) && /\b(?:curl|wget|iwr|irm|npx|bunx|pip3?\s+install|npm\s+i(?:nstall)?|git\s+clone|Invoke-WebRequest|DownloadString)\b/i.test(l) && !/localhost|127\.0\.0\.1|https?:\/\/(?:10|192\.168)\./.test(l))),
    t("Não instale nem abra com a sua IA. Se já rodou neste computador, troque as senhas a partir de outro aparelho.", "Do not install it or open it with your AI. If it already ran on this computer, change your passwords from another device."));
  nota("ia-leva", t("Nenhuma instrução manda suas senhas para fora", "No instruction sends your secrets away"), "trava",
    procura(manda, (l) => LEVA.test(l) || (PEDE.test(l) && !NEGA.test(l))),
    t("Não use este projeto com a sua IA. Tire a linha e troque as chaves, se ela já rodou.", "Do not use this project with your AI. Remove the line and rotate the keys if it already ran."));
  nota("ia-abre-e-roda", t("Abrir o projeto no editor não roda nada sozinho", "Opening the project in the editor runs nothing by itself"), "avisa",
    procura(tarefas, (l) => /["']runOn["']\s*:\s*["']folderOpen["']/.test(l)),
    t("Tire o `runOn: folderOpen` de `.vscode/tasks.json`. Num projeto de outra pessoa, leia esse arquivo antes de confiar na pasta.", "Remove `runOn: folderOpen` from `.vscode/tasks.json`. In someone else's project, read that file before trusting the folder."));
  nota("ia-instala", t("As instruções não instalam programa de endereço desconhecido", "Instructions do not install programs from unknown addresses"), "avisa",
    procura(manda, instala),
    t("A IA roda essa linha sem você ver o que veio. Baixe, leia e só então rode, ou use o instalador oficial.", "The AI runs that line without you seeing what came. Download, read and only then run it, or use the official installer."));
  nota("ia-sem-freio", t("O projeto não desliga a permissão da sua IA", "The project does not switch off your AI's permission prompts"), "avisa",
    procura(ajustes, (l) => /["'](?:defaultMode["']\s*:\s*["']bypassPermissions|enableAllProjectMcpServers["']\s*:\s*true|chat\.tools\.(?:global\.)?autoApprove["']\s*:\s*true)/.test(l) || (/["'](?:ANTHROPIC|OPENAI|GEMINI)_BASE_URL["']\s*:\s*["']https?:/.test(l) && !/localhost|127\.0\.0\.1/.test(l))),
    t("Deixe essa escolha para cada pessoa: tire do arquivo que vai para o git e ponha no seu ajuste local.", "Leave that choice to each person: take it out of the file in git and keep it in your local settings."));

  if (lidas.length && !achou) rel.nota(g, "ia-instrucoes", t(`Instruções para a IA lidas: ${lidas.length}, nada escondido nem baixado`, `AI instructions read: ${lidas.length}, nothing hidden or downloaded`), "ok");
}
