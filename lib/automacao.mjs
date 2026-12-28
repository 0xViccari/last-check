// As automações do GitHub Actions: quem roda, com quais chaves e de quem é o código. Ideias conferidas no zizmor (MIT), sem código copiado.
// Aqui só entra o que quase nunca erra. Para a varredura completa de Actions, o zizmor continua sendo a referência.
import { DE_TESTE, semComentario, t } from "./base.mjs";
import { consultaAcoes, maior, peso } from "./dependencias.mjs";

const CI = "GitHub Actions", ONDE = /^\.github\/workflows\/[^/]+\.ya?ml$/, TRAVA = ".github/workflows/actions.lock";
const recuo = (l) => l.search(/\S/);

/** Texto que um estranho escreve: título, comentário, nome do ramo. */
const DE_FORA = /\bgithub\.(?:head_ref\b|event\.(?:(?:issue|comment|pull_request|review|discussion)\.(?:title|body)\b|pull_request\.head\.(?:ref|label)\b|workflow_run\.(?:head_branch|head_commit\.message|display_title)\b))/;
/** Mensagem e autor do commit: também vêm de quem mandou a mudança, mas só depois de alguém aceitar. */
const DO_COMMIT = /\bgithub\.event\.(?:head_commit|commits(?:\[\d+\]|\.\*)?)\.(?:message|author\.(?:name|email))\b/;
/** Comparar o texto devolve sim ou não, e isso não vira comando. Dentro de `script:`, `toJSON` também sai como dado. */
const SIM_OU_NAO = /\b(?:contains|startsWith|endsWith)\([^()]*\)|[\w.]+\s*[!=]=\s*(?:'[^']*'|[\w.]+)|'[^']*'\s*[!=]=\s*[\w.]+/g;
const chega = (l, re, script) => [...l.matchAll(/\$\{\{([^}]{0,400})\}\}/g)].some(([, e]) => { const s = e.replace(SIM_OU_NAO, ""); return re.test(script ? s.replace(/\btoJSON\([^()]*\)/gi, "") : s); });

/** O texto aparece dentro de um `run:` ou `script:`? Linha a linha: uma expressão só trava em arquivo grande. */
function noComando(s, re) {
  let col = -1, script = false;
  for (const l of s.split("\n")) {
    if (!l.trim()) continue;
    const m = /^(\s*(?:-\s+)?)(run|script):\s*(.*)$/.exec(l);
    if (m) { col = m[1].length; script = m[2] === "script"; if (chega(m[3], re, script)) return true; continue; }
    if (col >= 0 && recuo(l) > col) { if (chega(l, re, script)) return true; } else col = -1;
  }
  return false;
}
export const textoNoComando = (s) => noComando(s, DE_FORA);
export const commitNoComando = (s) => noComando(s, DO_COMMIT);

/** O que está dentro de `on:`. */
function gatilhos(s) {
  const linhas = s.split("\n"), i = linhas.findIndex((l) => /^(?:on|"on"|'on')\s*:/.test(l));
  if (i < 0) return "";
  let f = i + 1;
  while (f < linhas.length && (!linhas[f].trim() || /^[\s-]/.test(linhas[f]))) f++;
  return linhas.slice(i, f).join("\n");
}
/** Num `pull_request` de fora o GitHub já tira as chaves; nestes gatilhos, não. Fluxo chamado por outro herda o gatilho de quem chama. Sem `on:` à vista, vale o pior. */
function comChaves({ f, s }, lista, vistos = new Set()) {
  const g = gatilhos(s);
  if (!g || /\b(?:issues|issue_comment|pull_request_target|workflow_run|discussion|discussion_comment)\b/.test(g)) return true;
  if (vistos.has(f) || !/\bworkflow_call\b/.test(g)) return false;
  vistos.add(f);
  return lista.some((x) => x.s.includes(`./${f}`) && comChaves(x, lista, vistos));
}

/** Cada passo, com as linhas dele. */
function passos(s) {
  const saida = [];
  let lista = -1, atual = null;
  for (const l of s.split("\n")) {
    if (!l.trim()) { atual?.push(l); continue; }
    const r = recuo(l), novo = /^\s*-\s/.test(l);
    if (/^\s*steps:\s*$/.test(l)) { lista = -2; atual = null; continue; }
    if (lista === -2) { if (!novo) { lista = -1; continue; } lista = r; }
    if (lista < 0) continue;
    if (r === lista && novo) saida.push((atual = [l])); else if (r > lista) atual?.push(l); else { lista = -1; atual = null; }
  }
  return saida.map((x) => x.join("\n"));
}

// Com a marca `m`, `\s*` atravessa linhas e um arquivo de linhas vazias trava a leitura: aqui é só espaço e tab.
const DO_PR = /^[ \t]*(?:-[ \t]+)?(?:ref|repository):[^\n]*(?:github\.event\.pull_request\.(?:head\.(?:sha|ref|repo\.full_name)|merge_commit_sha)|github\.head_ref|refs\/pull\/)/m;
const PEGA_PR = /\bgh\s+pr\s+checkout\b|\bgit\s+(?:fetch|pull)\b[^\n]*\bpull\//;
/** A pessoa já só aceita PR do próprio repositório. */
const SO_DE_CASA = /head\.repo\.full_name\s*==\s*github\.repository\b|github\.repository\s*==\s*github\.event\.pull_request\.head\.repo\.full_name|!\s*github\.event\.pull_request\.head\.repo\.fork|head\.repo\.fork\s*==\s*false/;
/** Quem pede passa por alguma conferência: da equipe, ou uma etiqueta que só a equipe põe. */
const SO_DA_EQUIPE = /author_association|collaborator|permission(?!s?["']?\s*:)|github\.(?:triggering_)?actor\b|(?:comment|pull_request)\.user\.login|sender\.login|event\.label\.name|labels\.\*\.name/i;
/** Desde 20/07/2026 o checkout recusa o código de um PR de fora. Conferido versão por versão no action.yml de cada uma. */
const DESDE = { 3: "3.7.0", 4: "4.4.0", 5: "5.1.0", 6: "6.1.0", 7: "7.0.0" };
function checkoutProtegido(passo, notas) {
  const ref = /uses:\s*["']?actions\/checkout@([\w.-]+)/.exec(passo)?.[1] ?? "", v = /^v?(\d+(?:\.\d+)*)$/.exec(notas.get(ref) ?? ref)?.[1];
  if (!v || /allow-unsafe-pr-checkout:\s*["']?true/.test(passo)) return false;
  const [n] = v.split(".");
  if (v === n) return !notas.has(ref) && Number(n) >= 2; // `@v4` anda sozinho; "# v4" ao lado do commit não diz qual
  return Number(n) > 7 || (n in DESDE && !maior(DESDE[n], v));
}

/** "trava": roda código de estranho com as chaves. "recusa": o GitHub já para essa automação. `cru` traz a versão anotada ao lado do commit. */
export function codigoDeEstranho(s, cru = s) {
  const quando = gatilhos(s), alvo = /\bpull_request_target\b/.test(quando), comenta = /\bissue_comment\b/.test(quando);
  if ((!alvo && !comenta) || SO_DE_CASA.test(s) || SO_DA_EQUIPE.test(s)) return null;
  const pega = passos(s).filter((x) => (/uses:\s*["']?actions\/checkout@/.test(x) && DO_PR.test(x)) || (/^[ \t]*(?:-[ \t]+)?run:/m.test(x) && PEGA_PR.test(x)));
  if (!pega.length) return null;
  const notas = new Map([...cru.matchAll(/actions\/checkout@([0-9a-f]{40})["']?[ \t]*#[ \t]*(\S+)/g)].map((m) => [m[1], m[2]]));
  return alvo && !comenta && pega.every((x) => checkoutProtegido(x, notas)) ? "recusa" : "trava";
}

/** `if:` com texto em volta do `${{ }}` vira uma frase, e frase é sempre verdadeira. */
export function condicaoSempreVale(s) {
  const linhas = s.split("\n");
  for (let i = 0; i < linhas.length; i++) {
    const m = /^(\s*(?:-\s+)?)if:\s*(?:&\S+\s+)?(.*?)\s*$/.exec(linhas[i]);
    if (!m) continue;
    const bloco = /^([|>])([+-]?)\d*$/.exec(m[2]), resto = [];
    for (let j = i + 1; j < linhas.length && (!linhas[j].trim() || recuo(linhas[j]) > m[1].length); j++) resto.push(linhas[j].trim());
    let v = bloco ? resto.join(" ").trim() : [m[2], ...resto].join(" ").trim();
    if (!bloco && /^(["']).*\1$/.test(v)) v = v.slice(1, -1).trim();
    if (!v.includes("${{")) continue;
    // Bloco com `|` guarda a quebra de linha do fim: já é texto em volta. O `>` fica de fora: a própria ferramenta do GitHub escreve assim.
    if ((bloco?.[1] === "|" && bloco[2] !== "-") || v.split("${{").length > 2 || !/^\$\{\{[^}]*\}\}$/.test(v)) return true;
  }
  return false;
}
/** `contains('main develop', github.ref)` procura um pedaço de texto: o ramo "dev" também passa. */
export const contemTexto = (s) => /\bcontains\(\s*'[^'\n]*'\s*,\s*github\.(?:ref|ref_name|head_ref|base_ref|actor|triggering_actor)\s*\)/.test(s);
export const todasAsChaves = (s) => /\$\{\{[^}]{0,300}\btoJSON\(\s*secrets\s*\)/i.test(s);
/** `github.actor` é quem mexeu por último, não quem abriu o PR. Só pesa onde o robô ganha poder. */
export const roboPeloNome = (s) => /github\.(?:triggering_)?actor\s*==\s*'[\w-]+\[bot\]'|'[\w-]+\[bot\]'\s*==\s*github\.(?:triggering_)?actor/.test(s) && (/\bpull_request_target\b|\bworkflow_run\b/.test(gatilhos(s)) || /\bgh\s+pr\s+(?:merge|review)\b|auto-?merge/i.test(s));
export const comandoAntigo = (s) => /^[ \t]*(?:-[ \t]+)?ACTIONS_ALLOW_UNSECURE_COMMANDS:\s*["']?true\b/im.test(s);
export function senhaDoContainer(s) {
  let col = -1;
  for (const l of s.split("\n")) {
    if (!l.trim()) continue;
    if (/^\s*credentials:\s*$/.test(l)) { col = recuo(l); continue; }
    if (col >= 0 && recuo(l) <= col) col = -1;
    if (col >= 0 && /^\s*password:\s*(?!["']?\$\{\{)["']?[^\s"']/.test(l)) return true;
  }
  return false;
}

const arquivos = (proj) => proj.arquivos.filter((f) => ONDE.test(f) && !DE_TESTE.test(f));
/** Arquivo salvo no Windows termina a linha com dois sinais, e o "." das expressões para no primeiro. */
const texto = (proj, f) => (proj.le(f) ?? "").replaceAll("\r\n", "\n");
/** As ações de outras pessoas, com a versão que dá para saber. O commit só diz a versão pelo comentário ao lado. */
export function acoes(proj) {
  const saida = new Map();
  for (const f of arquivos(proj)) for (const [, n, ref, nota] of texto(proj, f).matchAll(/^[ \t]*(?:-[ \t]+)?uses:[ \t]*["']?([\w.-]+\/[\w.-]+)(?:\/[\w./-]+)?@([\w./-]+)["']?[ \t]*(?:#[ \t]*(\S+))?/gm)) {
    const commit = /^[0-9a-f]{40}$/i.test(ref), v = /^v?(\d+(?:\.\d+)*)$/.exec(commit ? (nota ?? "") : ref)?.[1] ?? null, k = `${n}@${ref}`;
    if (!saida.has(k)) saida.set(k, { n, ref, v, commit, onde: [] });
    if (!saida.get(k).onde.includes(f)) saida.get(k).onde.push(f);
  }
  return [...saida.values()];
}

/** id, o que acusa, nível, [item pt, en], [conserto pt, en] */
const REGRAS = [
  ["ci-texto", textoNoComando, (achou, lista) => (achou.some((x) => comChaves(x, lista)) ? "trava" : "avisa"), ["Título de issue não vira comando", "An issue title never becomes a command"], ["Passe o texto por `env:` e use \"$VARIAVEL\" no comando.", "Pass the text through `env:` and use \"$VARIABLE\" in the command."]],
  ["ci-senha", senhaDoContainer, "trava", ["Nenhuma senha escrita na automação", "No password typed into the workflow"], ["Troque a senha e guarde nos segredos do repositório: `password: ${{ secrets.NOME }}`.", "Rotate the password and keep it in the repository secrets: `password: ${{ secrets.NAME }}`."]],
  ["ci-mensagem", commitNoComando, "avisa", ["Mensagem de commit não vira comando", "A commit message never becomes a command"], ["Quem manda uma mudança escreve a mensagem. Passe por `env:` e use \"$VARIAVEL\" no comando.", "Whoever sends a change writes the message. Pass it through `env:` and use \"$VARIABLE\" in the command."]],
  ["ci-condicao", condicaoSempreVale, "avisa", ["A condição da automação filtra de verdade", "The workflow condition really filters"], ["Com texto fora do `${{ }}`, ou com `if: |`, o GitHub lê uma frase, e frase é sempre verdadeira. Escreva tudo sem `${{ }}`: `if: github.ref == 'refs/heads/main' && success()`.", "With text outside `${{ }}`, or with `if: |`, GitHub reads a string, and a string is always true. Write it with no `${{ }}`: `if: github.ref == 'refs/heads/main' && success()`."]],
  ["ci-contem", contemTexto, "avisa", ["A automação compara o nome inteiro", "The workflow compares the whole name"], ["`contains('main develop', github.ref)` aceita qualquer pedaço do texto. Use uma lista: `contains(fromJSON('[\"refs/heads/main\"]'), github.ref)`.", "`contains('main develop', github.ref)` accepts any piece of the text. Use a list: `contains(fromJSON('[\"refs/heads/main\"]'), github.ref)`."]],
  ["ci-chaves", todasAsChaves, "avisa", ["Cada passo recebe só a chave que usa", "Each step gets only the key it uses"], ["Troque `toJSON(secrets)` pelas chaves que o passo usa, uma por uma.", "Replace `toJSON(secrets)` with the keys the step uses, one by one."]],
  ["ci-robo", roboPeloNome, "avisa", ["O robô é reconhecido por quem abriu o PR", "The bot is recognized by who opened the PR"], ["`github.actor` é quem mexeu por último. Use `github.event.pull_request.user.login == 'dependabot[bot]'`.", "`github.actor` is whoever touched it last. Use `github.event.pull_request.user.login == 'dependabot[bot]'`."]],
  ["ci-antigo", comandoAntigo, "avisa", ["A automação não aceita ordem escondida no texto", "The workflow takes no orders hidden in its output"], ["Tire `ACTIONS_ALLOW_UNSECURE_COMMANDS` e escreva em `$GITHUB_ENV` e `$GITHUB_PATH`.", "Remove `ACTIONS_ALLOW_UNSECURE_COMMANDS` and write to `$GITHUB_ENV` and `$GITHUB_PATH`."]],
];
/** Onde há chave ou permissão de escrita: é o que uma ação trocada levaria. */
const TEM_PODER = /\bsecrets\.(?!GITHUB_TOKEN\b)\w+|^[ \t]*secrets:[ \t]*inherit\b|^[ \t]*(?:id-token|contents|packages):[ \t]*write\b|\bwrite-all\b/m;

export function automacao(proj, cfg, rel) {
  const aceito = cfg.aceitos ?? {}, lista = arquivos(proj).map((f) => { const cru = texto(proj, f); return { f, cru, s: semComentario(cru, f) }; }).filter((x) => x.s);
  if (!lista.length) return;
  const com = (id, fn) => lista.filter((x) => !aceito[`${id}:${x.f}`] && fn(x.s, x.cru)), nomes = (l) => l.map((x) => x.f);
  const roda = nomes(com("ci-alvo", (s, cru) => codigoDeEstranho(s, cru) === "trava")), recusa = nomes(com("ci-recusa", (s, cru) => codigoDeEstranho(s, cru) === "recusa"));
  rel.nota(CI, "ci-alvo", t("Código de estranho não roda com as suas chaves", "Strangers' code never runs with your secrets"), roda.length ? "trava" : "ok", roda.slice(0, 5).join(", "),
    t("`pull_request_target` e comentário de issue rodam com as suas chaves. Para testar o código do PR, use `pull_request`; se precisa mesmo, exija que quem pediu seja da equipe.", "`pull_request_target` and issue comments run with your secrets. To test the PR's code use `pull_request`; if you really need it, require that whoever asked is on your team.")).em(roda);
  if (recusa.length) rel.nota(CI, "ci-recusa", t("A automação de PR ainda funciona", "The PR workflow still works"), "avisa", recusa.slice(0, 5).join(", "),
    t("Desde julho de 2026 o `actions/checkout` recusa o código de um PR de fora em `pull_request_target`, e desde 2 de dezembro o GitHub bloqueia esse gatilho em repositório público. Troque por `pull_request`.", "Since July 2026 `actions/checkout` refuses an outside PR's code under `pull_request_target`, and since December 2 GitHub blocks that trigger in public repositories. Switch to `pull_request`.")).em(recusa);
  for (const [id, acusa, nivel, item, conserto] of REGRAS) {
    const achou = com(id, acusa), maus = nomes(achou);
    if (maus.length || id === "ci-texto") rel.nota(CI, id, t(...item), !maus.length ? "ok" : typeof nivel === "function" ? nivel(achou, lista) : nivel, maus.slice(0, 5).join(", "), t(...conserto)).em(maus);
  }
  // Etiqueta de versão muda de lugar: em 2026 trocaram as do Trivy e de outras por código que copiava chaves. Só pesa onde há chave.
  const trava = new Set((proj.arquivos.includes(TRAVA) ? proj.le(TRAVA) ?? "" : "").split(/[\s"':]+/));
  const comPoder = new Set(nomes(lista.filter(({ f, s }) => !trava.has(f) && !trava.has(f.split("/").pop()) && TEM_PODER.test(s))));
  const dono = /github\.com[/:]([\w.-]+)\//.exec(JSON.stringify(proj.json?.("package.json")?.repository ?? ""))?.[1]?.toLowerCase();
  const soltas = acoes(proj).filter((a) => !a.commit && !/^(?:actions|github)\//i.test(a.n) && a.n.split("/")[0].toLowerCase() !== dono && !/^(?:main|master|HEAD|dev|develop)$/.test(a.ref) && a.onde.some((f) => comPoder.has(f)) && !aceito[`ci-etiqueta:${a.n}`]);
  if (soltas.length) rel.nota(CI, "ci-etiqueta", t("Ação de terceiro presa no código exato, onde há chave", "Third-party actions locked to exact code where keys are used"), "avisa", `${soltas.slice(0, 5).map((a) => `${a.n}@${a.ref}`).join(", ")}${soltas.length > 5 ? ` +${soltas.length - 5}` : ""}`,
    t("O dono da ação, ou quem invadir a conta dele, troca o que `@v1` baixa. O GitHub trava tudo de uma vez: `gh extension install github/gh-actions-lock` e depois `gh actions-lock`.", "The action's owner, or whoever breaks into that account, can change what `@v1` downloads. GitHub locks them all at once: `gh extension install github/gh-actions-lock`, then `gh actions-lock`."))
    .em(soltas.map((a) => ({ onde: a.onde.find((f) => comPoder.has(f)), chave: a.n, texto: `${a.n}@${a.ref}` })));
}

/** Invadidas em 2026, bloqueadas pelo próprio GitHub e sem ficha na base pública (conferido na API do GitHub em 28/12/2026). */
const BLOQUEADAS = new Set(["actions-cool/issues-helper", "actions-cool/maintain-one-comment", "codfish/semantic-release-action"]);
const tamanho = (v) => v.split(".").length;
/** Compara só as partes escritas: `@v46` já anda sozinho até a última 46. */
const antes = (v, limite) => maior(limite.replace(/^v/, "").split(".").slice(0, tamanho(v)).join("."), v);
/** A falha pega esta versão? Devolve a versão que corrige, "" se não há, ou null se não pega. */
export function pega(ficha, n, v) {
  for (const a of ficha.affected ?? []) if (a.package?.name?.toLowerCase() === n.toLowerCase()) for (const r of a.ranges ?? []) {
    if (r.type === "GIT") continue;
    let de = null;
    const entrou = () => de !== null && (de === "0" || !antes(v, de));
    for (const e of r.events ?? []) {
      if (e.introduced) de = e.introduced;
      if (e.fixed) { if (entrou() && antes(v, e.fixed)) return e.fixed; de = null; }
      if (e.last_affected) { if (entrou() && (tamanho(v) < tamanho(e.last_affected) ? antes(v, e.last_affected) : !maior(v, e.last_affected))) return ""; de = null; }
    }
    // Sem "corrigida em", a ficha do GitHub guarda o limite num campo à parte: "< 3.0.0".
    const [, igual, limite] = /^<(=?)\s*v?([\d.]+)$/.exec(a.database_specific?.last_known_affected_version_range ?? "") ?? [];
    if (entrou() && (!limite || antes(v, limite) || (igual && v === limite))) return "";
  }
  return null;
}
export async function acoesComFalha(proj, cfg, rel, { semRede = false, busca = fetch } = {}) {
  const aceito = cfg.aceitos ?? {}, todas = acoes(proj).filter((a) => !aceito[`ci-invadida:${a.n}`]), bloqueada = (a) => BLOQUEADAS.has(a.n.toLowerCase());
  const item = t("Nenhuma ação do GitHub com falha conhecida", "No GitHub action with a known hole"), maus = todas.filter(bloqueada).map((a) => ({ ...a, p: 3, bloqueada: true })), sei = todas.filter((a) => a.v && !bloqueada(a));
  let falhou = semRede;
  if (!semRede && sei.length) try {
    const fichas = await consultaAcoes([...new Set(sei.map((a) => a.n))], busca);
    for (const a of sei) {
      const f = (fichas.get(a.n) ?? []).map((d) => ({ d, para: pega(d, a.n, a.v) })).filter((x) => x.para !== null);
      if (f.length) maus.push({ ...a, p: Math.max(...f.map((x) => peso(x.d))), para: f.some((x) => !x.para) ? "" : f.map((x) => x.para).reduce((x, y) => (maior(x, y) ? x : y)), ids: f.map((x) => x.d.id) });
    }
  } catch { falhou = true; }
  if (maus.length) {
    maus.sort((a, b) => b.p - a.p);
    const diz = (a) => `${a.n}@${a.commit ? a.v ?? a.ref.slice(0, 7) : a.ref} ${a.bloqueada ? t("(invadida, bloqueada pelo GitHub)", "(hijacked, blocked by GitHub)") : a.para ? `→ ${a.para}` : t("(sem correção)", "(no fix yet)")}`;
    // Presa no commit, a troca de etiqueta não a alcança: avisa.
    rel.nota(CI, "ci-invadida", item, maus.some((a) => a.p >= 2 && !a.commit) ? "trava" : "avisa", `${maus.slice(0, 6).map(diz).join(", ")}${maus.length > 6 ? ` +${maus.length - 6}` : ""}`,
      t("Atualize para a versão depois da seta; a bloqueada, tire. Se ela rodou enquanto estava invadida, troque as chaves que a automação usa.", "Upgrade to the version after the arrow; remove the blocked one. If it ran while hijacked, rotate the keys the workflow uses."))
      .em(maus.flatMap((a) => (a.ids ?? ["bloqueada"]).map((id) => ({ onde: a.onde[0], chave: `${a.n} ${id}`, texto: `${a.n}@${a.ref}` }))));
  }
  if (!sei.length) return;
  const cegas = todas.filter((a) => !a.v && !bloqueada(a)).length;
  if (falhou) rel.nota(CI, "ci-invadida-rede", item, "avisa", semRede ? t("não conferi: rodando sem rede", "not checked: running offline") : t("a base osv.dev não respondeu", "osv.dev did not answer"), t("Rode de novo com internet.", "Run again online."), true);
  else if (!maus.length) rel.nota(CI, "ci-invadida", item, "ok", `${t("ações vistas", "actions checked")}: ${sei.length}${cegas ? `; ${t("sem versão legível, não conferi", "no readable version, not checked")}: ${cegas}` : ""}`);
}
