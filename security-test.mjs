#!/usr/bin/env node
/**
 * 0xViccari Last Check: a última conferência antes de publicar. Sem dependência, sem conta e sem IA: o seu código só sai daqui se você pedir --com-ia.
 *
 *   npx github:0xViccari/last-check                     confere o projeto desta pasta
 *   npx github:0xViccari/last-check https://seusite.com  confere um site no ar
 *   npx github:0xViccari/last-check https://github.com/dono/projeto   confere um repositório pelo link (baixa, lê e apaga; nunca executa)
 *   npx github:0xViccari/last-check . https://seusite.com  confere os dois juntos: o projeto desta pasta e o site no ar
 *   npx github:0xViccari/last-check --abrir              o mesmo, e abre o relatório no navegador
 *   npx github:0xViccari/last-check exemplo              mostra numa loja com defeitos de propósito, sem precisar de projeto
 *   npx github:0xViccari/last-check iniciar              cria o security-test.json com as regras do seu tipo de projeto
 *
 *   npx github:0xViccari/last-check --com-ia         a mesma segunda leitura num comando só: chama o Claude Code deste computador, com a sua conta, só para ler
 *   npx github:0xViccari/last-check --a-fundo        prepara a segunda leitura: a sua IA lê porta por porta e a ferramenta confere o que ela disser
 *
 *   npx github:0xViccari/last-check --mapa           lista cada endereço e ação do sistema e guarda; depois, a rodada comum avisa o que abriu
 *
 *   npx github:0xViccari/last-check https://seusite.com --tela   abre no Chrome em seis larguras: rolagem, corte, menu encavalado, preço partido, botão pequeno, pulo e rastreador antes do sim
 *   npx github:0xViccari/last-check https://seusite.com --paginas=30   o mesmo em 30 páginas do sitemap, uma de cada pasta por vez; --paginas=todas abre todas
 *   npx github:0xViccari/last-check --limpar         mostra o que dá para tirar sem risco (recado da IA, console, comentário que repete); com --aplicar, tira; com --provar junto, roda os seus testes e desfaz se quebrar
 *
 *   npx github:0xViccari/last-check --linha-de-base   projeto que já tem falhas: guarda as de hoje e passa a travar só no que é novo
 *
 *   npx github:0xViccari/last-check --entrega --cliente="Padaria Sol" --por="Ana"   a folha para o seu cliente: o que foi conferido, o que está aberto e o que passa para o nome dele
 *
 * Opções: --tudo (lista também o que está certo) · --ia[=arquivo] (o que corrigir, pronto para colar na sua IA) · --provar (roda os testes apontados) · --so=seguranca (sem busca, lei e aparência) · --offline · --sem-historico · --pasta=… · --json=arquivo · --html=arquivo (relatório interativo) · --pdf=arquivo (para entregar: com --por e --cliente os nomes vão na capa) · --cartao=arquivo.png (imagem para postar) · --selo (para o README ou o rodapé do site) · --sarif=arquivo (aba Security do GitHub) · --diario[=arquivo] (uma linha por rodada, para acompanhar a evolução) · --lang=pt|en
 * Sai com 1 quando algo trava a publicação.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { limpo, opcoes, Projeto, Relatorio, t } from "./lib/base.mjs";
import { aplica, BASE, doDestino, encolhe, escreve, junta, le, menor, quantas, semOlhar } from "./lib/antigas.mjs";
import { anotacoes } from "./lib/anotacoes.mjs";
import { argumentos, emIngles, emPortugues } from "./lib/argumentos.mjs";
import { agrupa, confere } from "./lib/confere.mjs";
import { loja } from "./lib/exemplo.mjs";
import { folhaDeEntrega, impede } from "./lib/entrega.mjs";
import { cobra, pendentes, RESPOSTA, roteiro, ROTEIRO } from "./lib/fundo.mjs";
import { compara, confereMapa, entradas, guarda, MAPA, NOME } from "./lib/mapa.mjs";
import { ProjetoMemoria } from "./lib/memoria.mjs";
import { acao, golpe, ofereceIa, paraIa, prioridades, relatorioHtml, veredito } from "./lib/relatorio-html.mjs";
import { cartao, podeMostrar, seloReadme, seloSite } from "./lib/cartao.mjs";
import { abreNoNavegador, emPdf, emPng } from "./lib/papel.mjs";
import { modelo } from "./lib/provas.mjs";
import { tipos } from "./lib/regras.mjs";
import { baixa, doRepositorio } from "./lib/repo.mjs";
import { doProprioProjeto, lembraMotivo } from "./lib/perdao.mjs";
import { mudou, resumo } from "./lib/resumo.mjs";
import { sarif } from "./lib/sarif.mjs";
import { site } from "./lib/site.mjs";
import { MARCAVEIS } from "./lib/marca.mjs";
import { tela, TETO_PAGINAS } from "./lib/tela.mjs";
import { limpeza } from "./lib/limpeza.mjs";
import { leTudo, PORQUE } from "./lib/comia.mjs";

const { args, estranha } = argumentos(process.argv.slice(2)), tem = (...n) => n.some((x) => args.includes(`--${x}`)), valor = (...n) => { for (const x of n) { const a = args.find((y) => y.startsWith(`--${x}=`)); if (a) return a.slice(x.length + 3); } };
const lingua = valor("lang", "idioma") ?? process.env.SECURITY_TEST_LANG ?? Intl.DateTimeFormat().resolvedOptions().locale;
opcoes.en = !/^pt/i.test(lingua);
const fim = (m, c = 1) => { console.error(m); process.exit(c); };
const VERSAO = JSON.parse(fs.readFileSync(new URL("./package.json", import.meta.url), "utf8")).version;
if (tem("ajuda", "help")) fim(fs.readFileSync(new URL(import.meta.url), "utf8").split("*/")[0].replace(/^#!.*\n\/\*\*\n?/, "").replace(/^ \* ?/gm, ""), 0);
if (tem("versao", "version")) fim(VERSAO, 0);
if (estranha) fim(t(`Não conheço ${estranha.nome}.${estranha.perto ? ` Você quis dizer --${estranha.perto}?` : ""} Ajuda: --ajuda`, `Unknown option ${estranha.nome}.${estranha.perto ? ` Did you mean --${estranha.perto}?` : ""} Help: --help`), 2);
const soltos = args.filter((a) => !a.startsWith("--")), enderecos = soltos.filter((a) => /^https?:\/\//.test(a)), ordem = soltos.find((a) => ["iniciar", "init", "exemplo", "demo"].includes(a));
const ehPasta = (a) => { try { return fs.statSync(a).isDirectory(); } catch { return false; } };
const pastaSolta = !enderecos.some(doRepositorio) && !ordem && !valor("pasta", "dir") ? soltos.find(ehPasta) : undefined;
const estranho = soltos.find((a) => !enderecos.includes(a) && a !== ordem && a !== pastaSolta);
if (estranho) fim(t(`Não entendi "${estranho}". Endereço começa com https://, e pasta precisa existir. Ajuda: --ajuda`, `I did not get "${estranho}". Addresses start with https://, and a folder has to exist. Help: --help`), 2);

const exemplo = ["exemplo", "demo"].includes(ordem) && loja();
if (exemplo && enderecos.length) fim(t("O exemplo roda sozinho, sem endereço junto.", "The example runs on its own, with no address."), 2);
const repo = enderecos.map(doRepositorio).find(Boolean);
let baixado;
if (repo) {
  if (enderecos.length > 1 || ordem) fim(t("Um repositório por vez, sem outro endereço junto.", "One repository at a time, with no other address."), 2);
  if (tem("provar", "prove")) fim(t("--provar executa código, e código baixado nunca é executado aqui. Clone você e rode na pasta.", "--prove runs code, and downloaded code is never run here. Clone it yourself and run inside the folder."), 2);
  if (tem("offline", "sem-rede")) fim(t("Repositório pelo link precisa da internet.", "Checking a repository by link needs the internet."), 2);
  console.log(t(`\nBaixando ${repo.nome}...`, `\nDownloading ${repo.nome}...`));
  baixado = baixa(repo.origem, { semHistorico: tem("sem-historico", "no-history") });
  if (baixado.erro) fim({
    tempo: t("Passou de 3 minutos. Tente com --sem-historico.", "It took over 3 minutes. Try --no-history."),
    git: t("Não achei o git neste computador.", "git was not found on this computer."),
    baixar: t("Não consegui baixar. Confira o link; se for privado, entre no git deste computador.", "Could not download it. Check the link; if it is private, sign in to git on this computer."),
  }[baixado.erro], 2);
  process.on("exit", baixado.apaga);
  for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(130));
}
const aFundo = tem("a-fundo", "deep"), comIa = tem("com-ia", "with-ai") || !!valor("com-ia", "with-ai");
if (comIa && (enderecos.length || ordem)) fim(t("--com-ia roda dentro da pasta do projeto, sem endereço junto. Se for de outra pessoa, clone antes.", "--with-ai runs inside the project folder, with no address. If it is someone else's, clone it first."), 2);
if (comIa && (aFundo || tem("offline", "sem-rede"))) fim(t("--com-ia chama a sua IA pela internet: não vale junto de --offline nem de --a-fundo.", "--with-ai calls your AI over the internet: it does not work with --offline or --deep."), 2);
if (aFundo && (enderecos.length || ordem)) fim(t("--a-fundo roda dentro da pasta do projeto, sem endereço junto. Se for de outra pessoa, clone antes.", "--deep runs inside the project folder, with no address. If it is someone else's, clone it first."), 2);
const soMapa = tem("mapa", "map");
if (soMapa && (enderecos.length || ordem)) fim(t("--mapa roda dentro da pasta do projeto, sem endereço junto. Se for de outra pessoa, clone antes.", "--map runs inside the project folder, with no address. If it is someone else's, clone it first."), 2);
if (tem("aplicar", "apply") && !tem("limpar", "clean")) fim(t("--aplicar só vale junto de --limpar.", "--apply only works with --clean."), 2);
if (tem("limpar", "clean") && (enderecos.length || ordem)) fim(t("--limpar roda dentro da pasta do projeto, sem endereço junto.", "--clean runs inside the project folder, with no address."), 2);
const guardaBase = tem("linha-de-base", "baseline"), parcial = tem("offline", "sem-rede", "sem-historico", "no-history") || !!valor("so", "only");
if (guardaBase && (enderecos.length || ordem)) fim(t("--linha-de-base roda dentro da pasta do projeto, sem endereço junto.", "--baseline runs inside the project folder, with no address."), 2);
const entrega = valor("entrega", "handover"), paraQuem = valor("cliente", "client"), deQuem = valor("por", "by");
if (entrega && (enderecos.length || ordem || guardaBase)) fim(t("--entrega roda dentro da pasta do projeto, sem endereço junto. O site no ar entra pelo campo \"site\" do security-test.json.", "--handover runs inside the project folder, with no address. The live site comes from the \"site\" field of security-test.json."), 2);
if (entrega && parcial) fim(t("--entrega precisa da conferência inteira: tire --offline, --sem-historico e --so.", "--handover needs the full check: drop --offline, --no-history and --only."), 2);
if (!entrega && !valor("pdf") && !valor("html", "relatorio", "report") && (paraQuem || deQuem)) fim(t("--cliente e --por só valem junto de --pdf, --html ou --entrega.", "--client and --by only work with --pdf, --html or --handover."), 2);
if (!valor("pdf") && !valor("html", "relatorio", "report") && tem("so-falhas", "findings-only", "com-conserto", "with-fixes")) fim(t("--so-falhas e --com-conserto só valem junto de --pdf ou --html.", "--findings-only and --with-fixes only work with --pdf or --html."), 2);
if (guardaBase && parcial) fim(t("--linha-de-base precisa da conferência inteira: tire --offline, --sem-historico e --so.", "--baseline needs the full check: drop --offline, --no-history and --only."), 2);
const raiz = baixado?.raiz ?? path.resolve(valor("pasta", "dir") ?? pastaSolta ?? "."), arqCfg = path.resolve(raiz, valor("config") ?? "security-test.json");
if (!fs.existsSync(raiz)) fim(t(`Não existe: ${raiz}`, `Not found: ${raiz}`), 2);
const deles = repo ? doProprioProjeto(fs.existsSync(path.join(raiz, "security-test.json")) ? fs.readFileSync(path.join(raiz, "security-test.json"), "utf8") : "") : null;
let cfg = exemplo ? exemplo.cfg : repo ? { ...deles.cfg, nome: repo.nome } : {};
if (!repo && !exemplo && fs.existsSync(arqCfg)) try { cfg = emPortugues(JSON.parse(fs.readFileSync(arqCfg, "utf8"))); } catch (e) { fim(t(`Não consegui ler ${arqCfg}: ${e.message}`, `Could not read ${arqCfg}: ${e.message}`), 2); }

const dosDois = pastaSolta !== undefined && enderecos.length > 0;
if (dosDois) { cfg = { ...cfg, site: [...enderecos] }; enderecos.length = 0; }
const cor = process.stdout.isTTY && !process.env.NO_COLOR, tinta = (c, s) => (cor ? `\u001b[${c}m${s}\u001b[0m` : s), diz = (s) => console.log(s), rel = new Relatorio();
const soSite = (!repo && enderecos.length > 0) || tem("so=site", "only=site"), nome = cfg.nome || (soSite && enderecos[0] ? new URL(enderecos[0]).host : path.basename(raiz)), deFora = soSite || !!repo;

if (ordem && !exemplo) {
  if (fs.existsSync(arqCfg)) fim(t(`${path.basename(arqCfg)} já existe.`, `${path.basename(arqCfg)} already exists.`));
  const proj = new Projeto(raiz), q = tipos(proj), pt = modelo(path.basename(raiz), "", q), m = opcoes.en ? emIngles(pt) : pt;
  fs.writeFileSync(arqCfg, `${JSON.stringify(m, null, 2)}\n`);
  diz(t(`Criei ${path.basename(arqCfg)}${q.lista.length ? ` para ${q.lista.join(", ")}` : ""}. ${Object.keys(pt.provas).length} regras esperam um teste que as prove.`, `Created ${path.basename(arqCfg)}${q.lista.length ? ` for ${q.lista.join(", ")}` : ""}. ${Object.keys(pt.provas).length} rules are waiting for a test.`));
  process.exit(0);
}

if (tem("limpar", "clean")) process.exit(limpeza(new Projeto(raiz), { aplica: tem("aplicar", "apply"), prova: tem("provar", "prove"), diz: (s) => console.log(s) }));

if (soMapa) {
  const p = new Projeto(raiz), lista = entradas(p), abertas = lista.filter((x) => !x.ve), arq = path.join(raiz, MAPA), nomes = NOME(), c = fs.existsSync(arq) ? compara(lista, fs.readFileSync(arq, "utf8")) : null;
  if (!lista.length) fim(t("Não achei endereço nem ação de servidor nesta pasta. Rode dentro do projeto.", "Found no server address or action in this folder. Run it inside your project."), 2);
  const poe = (x) => `  ${tinta(x.ve ? "32" : "33", x.ve ? "✓" : "?")} ${limpo(x.chave)} ${tinta("2", `· ${nomes[x.ve]} · ${limpo(x.arquivo)}:${x.linha}`)}`;
  diz(`\n${tinta("1", t(`${nome}: ${lista.length} entrada${lista.length === 1 ? "" : "s"}, ${abertas.length} sem conferência à vista`, `${nome}: ${lista.length} entr${lista.length === 1 ? "y" : "ies"}, ${abertas.length} with no check in sight`))}`);
  if (abertas.length) diz(`${t("Um estranho pode chamar estas? Abra cada uma.", "May a stranger call these? Open each one.")}\n${abertas.map(poe).join("\n")}`);
  if (tem("tudo", "all")) diz(lista.filter((x) => x.ve).map(poe).join("\n"));
  if (c) diz(`\n${t(`Desde o mapa guardado: ${c.novas.length} nova(s), ${c.perdeu.length} sem a conferência que tinha, ${c.sumiram.length} a menos.`, `Since the saved map: ${c.novas.length} new, ${c.perdeu.length} lost their check, ${c.sumiram.length} gone.`)}${c.perdeu.length ? `\n${c.perdeu.map(poe).join("\n")}` : ""}`);
  fs.writeFileSync(arq, guarda(lista));
  diz(tinta("2", `\n${t(`Guardei em ${MAPA}. Ponha no Git: a rodada comum avisa quando uma entrada nova abrir ou uma perder a conferência.`, `Saved to ${MAPA}. Commit it: the normal run warns when a new entry opens or one loses its check.`)}\n${t("O mapa diz o que está escrito no código, não que está protegido.", "The map says what is written in the code, not that it is protected.")}`));
  process.exit(0);
}

diz(`\n${tinta("2", "0xViccari Last Check")} ${tinta("2", `— ${t("tudo antes de publicar", "everything before you publish")}`)}\n${tinta("1", `${nome}: ${deFora ? t("o que dá pra melhorar?", "what to improve?") : t("vai pro ar?", "ready to ship?")}`)}`);
let arquivos = [], projeto, doCodigo = [], base = null, oQueE = ""; const recados = [];
if (deles?.perdoados) recados.push(t(`O projeto marcou ${deles.perdoados === 1 ? "1 ponto" : `${deles.perdoados} pontos`} como alarme falso. Aqui conta tudo, porque ele pode ser de outra pessoa. Se é seu, rode dentro da pasta.`, `The project marked ${deles.perdoados === 1 ? "1 point" : `${deles.perdoados} points`} as false alarms. They still count here, because it may be someone else's. If it is yours, run inside the folder.`));
if (!soSite) {
  const proj = exemplo ? new ProjetoMemoria(exemplo.textos) : new Projeto(raiz);
  if (!proj.arquivos.length) fim(t("Esta pasta está vazia. Rode dentro do projeto, ou veja como funciona: npx github:0xViccari/last-check exemplo", "This folder is empty. Run it inside your project, or see how it works: npx github:0xViccari/last-check demo"), 2);
  arquivos = proj.arquivos; projeto = proj;
  const quem = tipos(proj);
  if (quem.lista.length) diz(tinta("2", `${t("Achei aqui", "Found here")}: ${[...quem.lista, quem.pagamento && t("pagamento", "payments"), quem.ia && t("IA", "AI")].filter(Boolean).join(", ")}`));
  const visto = await confere(proj, cfg, rel, { semHistorico: tem("sem-historico", "no-history"), semRede: tem("offline", "sem-rede"), rodar: !repo && tem("provar", "prove"), semLoja: !!exemplo, soSeguranca: tem("so=seguranca", "only=security") });
  lembraMotivo(rel.itens, deles?.motivos);
  if (visto.oQueE) diz(tinta("2", visto.oQueE));
  oQueE = visto.oQueE;
  const arqBase = path.join(raiz, BASE), escrita = repo || exemplo || !fs.existsSync(arqBase) ? null : fs.readFileSync(arqBase, "utf8");
  if (escrita !== null) {
    base = le(escrita);
    if (!base) recados.push(t(`Não consegui ler ${BASE}: tudo conta como novo.`, `Could not read ${BASE}: everything counts as new.`));
    const ramo = guardaBase ? "" : process.env.GITHUB_BASE_REF, destino = base ? doDestino(raiz, ramo) : undefined;
    if (base && ramo && destino === undefined) recados.push(t(`Não achei o ramo ${limpo(ramo)} para ler o ${BASE} de lá, então tudo conta como novo. Baixe com fetch-depth: 0.`, `Could not find the ${limpo(ramo)} branch to read its ${BASE}, so everything counts as new. Check out with fetch-depth: 0.`));
        const la = destino ? le(destino) : null;
    if (base && destino !== undefined && !la) recados.push(t(`O ramo de destino ainda não tem um ${BASE} que sirva, e um PR não perdoa a si mesmo: tudo conta como novo. Leia o arquivo e, se concordar, é você quem aceita o PR.`, `The target branch has no usable ${BASE} yet, and a PR cannot forgive itself: everything counts as new. Read the file and, if you agree, merging is your call.`));
    if (base && ramo && !la) base = null;
    if (la) { const antes = quantas(base).reduce((a, n) => a + n), fica = menor(base, la), perdeu = antes - quantas(fica).reduce((a, n) => a + n); if (perdeu) recados.push(t(`${perdeu} falha${perdeu === 1 ? "" : "s"} marcada${perdeu === 1 ? "" : "s"} como antiga${perdeu === 1 ? "" : "s"} aqui não est${perdeu === 1 ? "á" : "ão"} no ramo de destino. Vale o arquivo de lá.`, `${perdeu} finding${perdeu === 1 ? "" : "s"} marked as old here ${perdeu === 1 ? "is" : "are"} not on the target branch. The file over there is the one that counts.`)); base = fica; }
  }
  if (guardaBase) {
    if (escrita !== null && !base) fim(t(`Não consegui ler ${BASE}. Apague o arquivo e rode de novo para começar outro.`, `Could not read ${BASE}. Delete it and run again to start over.`), 2);
    const hoje = junta(rel.itens, proj), fica = base ? encolhe(base, hoje, semOlhar(rel.itens)) : hoje, [tr, av] = quantas(fica);
    fs.writeFileSync(arqBase, escreve(fica, VERSAO));
    const resto = aplica(rel.itens, fica, proj).itens.filter((i) => i.nivel === "trava");
    if (base) { const saiu = quantas(base).reduce((a, n) => a + n) - tr - av; diz(t(`\nSaíram ${saiu} resolvidas. Continuam ${tr + av} antigas, ${tr} delas graves.`, `\n${saiu} fixed and removed. ${tr + av} old ones remain, ${tr} of them blocking.`)); }
    else { diz(t(`\nGuardei ${tr + av} falhas de hoje em ${BASE}, ${tr} delas graves:`, `\nSaved today's ${tr + av} findings to ${BASE}, ${tr} of them blocking:`)); for (const i of agrupa(aplica(rel.itens, fica, proj).itens.filter((x) => x.era === "trava"))) diz(`  ${tinta("33", "·")} ${i.item}${i.detalhe ? `: ${i.detalhe}` : ""}`); }
    if (resto.length) { diz(`\n${tinta("31", t("Isto continua travando:", "These still block:"))}`); for (const i of agrupa(resto)) diz(`  ${tinta("31", "✕")} ${i.item}${i.detalhe ? `: ${i.detalhe}` : ""}`); diz(tinta("2", base ? t("Falha nova não entra na linha de base. Resolva, ou aceite uma a uma, com o motivo, em security-test.json.", "New findings never enter the baseline. Fix them, or accept them one by one, with a reason, in security-test.json.") : t("Chave no código, golpe contra a sua IA e teste que falta nunca entram na linha de base.", "Keys in the code, attacks on your AI and missing proofs never enter the baseline."))); }
    diz(tinta("2", `\n${t(`Ponha ${BASE} no Git. Daqui em diante a conferência trava só no que for novo. Guardar não resolve: as antigas seguem abertas.`, `Commit ${BASE}. From now on the check blocks only what is new. Saving is not fixing: the old ones are still open.`)}`));
    process.exit(resto.length ? 1 : 0);
  }
  if (base) {
    const r = aplica(rel.itens, base, proj); rel.itens = r.itens;
    if (r.sobrou && !parcial && !semOlhar(r.itens).size) recados.push(t(`${r.sobrou} da linha de base já não aparece${r.sobrou === 1 ? "" : "m"}. Rode --linha-de-base para tirar do arquivo, assim não volta${r.sobrou === 1 ? "" : "m"} sem aviso.`, `${r.sobrou} baseline finding${r.sobrou === 1 ? " is" : "s are"} gone. Run --baseline to drop ${r.sobrou === 1 ? "it" : "them"} from the file, so ${r.sobrou === 1 ? "it" : "they"} cannot come back unnoticed.`));
    if (base.versao !== VERSAO && rel.conta("trava")) recados.push(t(`A linha de base foi guardada na versão ${base.versao}, e esta é a ${VERSAO}: uma regra nova pode estar acusando código antigo.`, `The baseline was saved by version ${base.versao} and this is ${VERSAO}: a new rule may be flagging old code.`));
  }
  doCodigo = [...rel.itens];
}
let deixou = 0, naoLeu = false;
if (!soSite && !repo && !exemplo) {
  const p = new Projeto(raiz); let lida = p.texto(RESPOSTA);
  if (comIa) {
    const q = pendentes(p, lida);
    const paro = (porque) => { naoLeu = true; rel.nota(t("Revisão a fundo", "Deep review"), "leitura:parou", t("A leitura com a sua IA não terminou", "The reading with your AI did not finish"), "avisa", porque, t("Rode `--com-ia` de novo depois de resolver.", "Run `--with-ai` again once it is solved."), true); };
    if (golpe(rel.itens)) paro(t("há ordem escondida no projeto", "the project hides an order")), diz(tinta("31", t("\nEste projeto tem ordem escondida para a sua IA. Não chamei nenhuma.", "\nThis project hides an order for your AI. I did not call one.")));
    else if (q.lista.length) {
      diz(t(`\nO Claude Code deste computador vai ler ${q.lista.length} arquivos, com a sua conta. Ele só lê, e só esta pasta. O que ele ler vai para a IA, como numa conversa sua. Leva alguns minutos.`, `\nClaude Code on this computer will read ${q.lista.length} files, with your account. It only reads, and only this folder. What it reads goes to the AI, like any chat of yours. It takes a few minutes.`));
      const r = leTudo(raiz, q.lista, (l) => roteiro(nome, { lista: l, fora: 0 }), { modelo: valor("com-ia", "with-ai"), conta: (n, de, k) => de > 1 && diz(tinta("2", t(`  parte ${n} de ${de}: ${k} arquivos`, `  part ${n} of ${de}: ${k} files`))) });
      if (r.erro) { diz(tinta("33", PORQUE(r))); paro(PORQUE(r)); }
    }
    lida = new Projeto(raiz).texto(RESPOSTA);
  }
  if (lida !== null) cobra(p, lida, rel);
  const mapa = p.texto(MAPA);
  if (mapa !== null) confereMapa(p, cfg, rel, mapa);
  if (aFundo) { const q = pendentes(p, lida); deixou = q.lista.length; if (deixou) fs.writeFileSync(path.join(raiz, ROTEIRO), roteiro(nome, q)); }
}
const locais = repo || exemplo ? [] : enderecos.length ? enderecos : tem("so=projeto", "only=project", "offline", "sem-rede") ? [] : [cfg.site ?? []].flat().filter(Boolean);
const daPasta = rel.itens.length;
const cfgDoSite = enderecos.length ? { ...cfg, site: undefined, privadas: [], publicas: [] } : cfg, quantasPaginas = valor("paginas", "pages"), paginas = /^(?:todas|all)$/i.test(quantasPaginas ?? "") ? TETO_PAGINAS : Number(quantasPaginas ?? 0), querTela = tem("tela", "screen") || valor("tela", "screen") || quantasPaginas !== undefined;
if (quantasPaginas !== undefined && !(Number.isInteger(paginas) && paginas > 0)) fim(t("--paginas precisa de um número ou de \"todas\". Ex.: --paginas=30", "--pages needs a number or \"all\". E.g.: --pages=30"), 2);
if (querTela && !locais.length) fim(t("--tela precisa de um endereço no ar (ou http://localhost). Ex.: --tela https://seu-site.com.br", "--screen needs a live address (or http://localhost). E.g.: --screen https://your-site.com"), 2);
const medi = [];
for (const s of locais) {
  await site(s, cfgDoSite, rel);
  if (!querTela) continue;
  const medidas = await tela(s, cfgDoSite, rel, { fotos: valor("tela", "screen"), marcar: !!valor("tela", "screen") || !!valor("pdf") || !!valor("html", "relatorio", "report") || tem("abrir", "open"), paginas, conta: paginas && process.stderr.isTTY ? (i, n, p) => process.stderr.write(`\r\x1b[K${i}/${n} ${p.slice(0, 60)}${i === n ? "\r\x1b[K" : ""}`) : undefined });
  if (paginas && medidas) medi.push([new Set(medidas.map((m) => m.pagina)).size, medidas.length]);
}
if (daPasta && rel.itens.length > daPasta) { const noAr = new Set(rel.itens.slice(daPasta).map((i) => i.id)); rel.itens = rel.itens.filter((i, n) => n >= daPasta || !/^(?:legal:id|legal:termos|lgpd:politica|lgpd:cookie)$/.test(i.id) || !noAr.has(i.id)); }

for (const [n, telas] of medi) diz(t(`\nMedi ${n} ${n === 1 ? "página" : "páginas"} em ${telas} telas.`, `\nMeasured ${n} ${n === 1 ? "page" : "pages"} on ${telas} screens.`));
const marca = { ok: tinta("32", "✓"), avisa: tinta("33", "!"), trava: tinta("31", "✕"), antiga: tinta("2", "·") }, grupos = [...new Set(rel.itens.map((i) => i.grupo))];
for (const g of grupos) {
  if (!tem("tudo", "all") && rel.itens.every((x) => x.grupo !== g || x.nivel === "antiga")) continue;
  diz(`\n${tinta("1", g)}`);
  const doGrupo = agrupa(rel.itens.filter((x) => x.grupo === g)), certos = doGrupo.filter((x) => x.nivel === "ok");
  if (certos.length > 1 && !tem("tudo", "all")) diz(`  ${marca.ok} ${tinta("2", t(`${certos.length} conferidos e certos`, `${certos.length} checked and fine`))}`);
  for (const i of doGrupo) {
    if ((i.nivel === "antiga" || (i.nivel === "ok" && certos.length > 1)) && !tem("tudo", "all")) continue;
    diz(`  ${marca[i.nivel]} ${i.item}${i.detalhe ? tinta(i.nivel === "ok" ? "2" : "0", `: ${i.detalhe}`) : ""}`);
    if (i.risco) diz(`      ${i.risco}`);
    if (i.conserto) diz(tinta("2", `      ${i.conserto}`));
  }
}
const linhas = agrupa(rel.itens), [trava, avisa, ok, antigas] = ["trava", "avisa", "ok", "antiga"].map((n) => linhas.filter((i) => i.nivel === n).length);
const cru = { trava: rel.conta("trava"), avisa: rel.conta("avisa"), ok: rel.conta("ok"), ...(base ? { antiga: rel.conta("antiga") } : {}) };
const vereda = veredito(rel.itens, deFora);
diz(`\n${tinta(trava ? "1;31" : "1;32", vereda)} ${t(`Trava: ${trava}. Avisa: ${avisa}. Certo: ${ok}.`, `Blocking: ${trava}. Warnings: ${avisa}. Fine: ${ok}.`)}`);
if (antigas) { const graves = linhas.filter((i) => i.era === "trava").length; diz(t(`Antigas, ainda abertas: ${antigas}${graves ? ` (${graves} grave${graves === 1 ? "" : "s"})` : ""}. Veja com --tudo.`, `Old, still open: ${antigas}${graves ? ` (${graves} blocking)` : ""}. List them with --all.`)); }
for (const r of recados) diz(tinta("33", r));
if (querTela && !rel.itens.some((i) => i.foto) && rel.itens.some((i) => MARCAVEIS.includes(i.id) && i.nivel === "avisa")) diz(tinta("2", t("Para ver a foto de cada defeito, com ele contornado: rode de novo com --abrir.", "To see a picture of each flaw, outlined: run again with --open.")));
const primeiro = prioridades(rel.itens);
if (trava + avisa > 3) { diz(`\n${tinta("1", t("Comece por aqui", "Start here"))}`); primeiro.forEach((i, n) => diz(`  ${n + 1}. ${acao(i)}${i.detalhe ? tinta("2", ` (${i.detalhe.slice(0, 90)})`) : ""}`)); diz(""); }
diz(tinta("2", t("Passar aqui diz o que foi conferido, não que está seguro.", "Passing means these things were checked, not that you are secure.")));
if (ofereceIa({ trava, avisa, temIa: tem("ia", "ai") || !!valor("ia", "ai"), tty: process.stdout.isTTY })) {
  const g = golpe(rel.itens);
  diz(`\n${tinta("1", g ? t("Atenção", "Careful") : t("Cole isto na sua IA (Claude Code, ChatGPT, Cursor) e peça para corrigir:", "Paste this into your AI (Claude Code, ChatGPT, Cursor) and ask it to fix:"))}`);
  diz(paraIa(nome, rel.itens, { site: !!soSite }));
  if (!g) diz(tinta("2", t("Alarme falso? Conte em github.com/0xViccari/last-check/issues/new?template=alarme-falso.yml", "False alarm? Tell us at github.com/0xViccari/last-check/issues/new?template=alarme-falso.yml")));
}
if (aFundo) diz(deixou ? `\n${tinta("1", t("Agora diga à sua IA:", "Now tell your AI:"))}\n  ${t(`Leia ${ROTEIRO} e faça o que ele pede.`, `Read ${ROTEIRO} and do what it asks.`)}\n${tinta("2", t(`${deixou === 1 ? "É 1 arquivo" : `São ${deixou} arquivos`}. Depois rode de novo: eu confiro o que ela disser. Deixe os dois arquivos fora do Git (${ROTEIRO} e ${RESPOSTA}): eles contam onde estão as falhas.`, `${deixou} file${deixou === 1 ? "" : "s"} to read. Then run again: I check what it says. Keep both files out of Git (${ROTEIRO} and ${RESPOSTA}): they tell where the flaws are.`))}` : t("Todos os arquivos já foram lidos a fundo e nada mudou desde então.", "Every file was already read in depth and nothing changed since."));
if (valor("json")) fs.writeFileSync(path.resolve(valor("json")), JSON.stringify({ nome, quando: new Date().toISOString(), ...cru, itens: rel.itens.map(({ foto, ...i }) => i) }, null, 1));
if (tem("diario", "log") || valor("diario", "log")) {
  const alvo = path.resolve(valor("diario", "log") || "security-test-historico.jsonl"), novo = !fs.existsSync(alvo);
  const linha = { quando: new Date().toISOString(), nome, modo: repo ? "repositorio" : soSite ? "site" : "pasta", versao: VERSAO, ...cru, itens: rel.itens.map((i) => ({ grupo: i.grupo, id: i.id, nivel: i.nivel })) };
  const m = novo ? undefined : mudou(fs.readFileSync(alvo, "utf8"), linha);
  fs.appendFileSync(alvo, `${JSON.stringify(linha)}\n`);
  if (m) diz(t(`Desde a última vez: ${m.resolvidos} resolvido${m.resolvidos === 1 ? "" : "s"}, ${m.novos} novo${m.novos === 1 ? "" : "s"}.`, `Since last time: ${m.resolvidos} fixed, ${m.novos} new.`));
  diz(tinta("2", t(`Diário em ${alvo} (uma linha por rodada${novo ? "; ponha no .gitignore" : ""}).`, `Diary at ${alvo} (one line per run${novo ? "; add it to .gitignore" : ""}).`)));
}
if (tem("ia", "ai") || valor("ia", "ai")) {
  const texto = paraIa(nome, tem("tudo", "all") ? rel.itens.map((i) => (i.era ? { ...i, nivel: i.era } : i)) : rel.itens, { site: !!soSite }), arq = valor("ia", "ai");
  if (arq) { fs.writeFileSync(path.resolve(arq), `${texto}\n`); diz(tinta("2", t(`Lista para a sua IA em ${path.resolve(arq)}.`, `List for your AI at ${path.resolve(arq)}.`))); } else diz(`\n${texto}`);
}
const relatorio = () => relatorioHtml({ nome, itens: linhas, trava, avisa, ok, antigas, noAr: deFora, site: !!soSite, versao: VERSAO, exemplo: !!exemplo, por: deQuem || "", cliente: paraQuem || "", oQueE, soFalhas: tem("so-falhas", "findings-only") || (!!paraQuem && !tem("com-conserto", "with-fixes")) });
if (valor("html", "relatorio", "report")) {
  const arq = path.resolve(valor("html", "relatorio", "report"));
  fs.writeFileSync(arq, relatorio());
  diz(tinta("2", t(`Relatório em ${arq}. Abra no navegador. Para imprimir ou mandar: --pdf.`, `Report at ${arq}. Open it in your browser. To print or send it: --pdf.`)));
}
if (tem("abrir", "open")) {
  let arq = valor("html", "relatorio", "report") && path.resolve(valor("html", "relatorio", "report"));
  if (!arq) { arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "last-check-")), "relatorio.html"); fs.writeFileSync(arq, relatorio()); }
  diz(tinta(abreNoNavegador(arq) ? "2" : "33", t(`Relatório: ${arq}`, `Report: ${arq}`)));
}
if (valor("pdf")) {
  const arq = path.resolve(valor("pdf")), html = relatorio();
  if (emPdf(html, arq)) diz(tinta("2", t(`PDF em ${arq}.`, `PDF at ${arq}.`) + (paraQuem && !tem("com-conserto", "with-fixes") ? t(" Versão do cliente: só as falhas e o que elas causam. Com o conserto: --com-conserto.", " Client version: only the flaws and what they can cause. To include the fixes: --with-fixes.") : "")));
  else { const reserva = `${arq.replace(/\.pdf$/i, "")}.html`; fs.writeFileSync(reserva, html); diz(tinta("33", t(`Não achei Chrome, Edge nem Brave para fazer o PDF. O relatório ficou em ${reserva}: abra e use "Salvar como PDF".`, `No Chrome, Edge or Brave found to make the PDF. The report is at ${reserva}: open it and use "Save as PDF".`))); }
}
const aMostra = !!valor("cartao", "card") || tem("selo", "badge");
if (aMostra && (exemplo || !podeMostrar(rel.itens))) diz(tinta("33", exemplo ? t("O cartão e o selo saem do seu projeto, não da loja de exemplo.", "The card and the badge come from your project, not from the example shop.") : t("O cartão e o selo saem quando nada trava: mostrar agora contaria a todos que há uma porta aberta.", "The card and the badge come out when nothing blocks: showing them now would tell everyone a door is open.")));
else if (aMostra) {
  const arq = valor("cartao", "card") && path.resolve(valor("cartao", "card"));
  if (arq) {
    const svg = cartao({ itens: linhas });
    if (/\.svg$/i.test(arq)) fs.writeFileSync(arq, svg);
    const saiu = /\.svg$/i.test(arq) || emPng(svg, arq), reserva = `${arq.replace(/\.png$/i, "")}.svg`;
    if (!saiu) fs.writeFileSync(reserva, svg);
    diz(tinta("2", saiu ? t(`Cartão para postar em ${arq}. Ele não leva o nome do projeto.`, `Card to post at ${arq}. It does not carry the project name.`) : t(`Não achei Chrome, Edge nem Brave para fazer a imagem. O desenho ficou em ${reserva}.`, `No Chrome, Edge or Brave found to make the image. The drawing is at ${reserva}.`)));
  }
  if (tem("selo", "badge")) diz(`\n${tinta("1", t("Para o README:", "For the README:"))}\n${seloReadme()}\n\n${tinta("1", t("Para o rodapé do site:", "For your site's footer:"))}\n${seloSite()}`);
} else if (process.stdout.isTTY && !exemplo && !deFora && podeMostrar(rel.itens)) diz(tinta("2", t("Quer mostrar? --cartao faz a imagem para postar, --selo faz o do README.", "Want to show it? --card makes an image to post, --badge makes the README one.")));
if (entrega) {
  const arq = path.resolve(entrega), presa = impede(rel.itens).length;
  if (presa) diz(tinta("31", t(`A folha de entrega não saiu: ${presa === 1 ? "1 falha grave ainda está aberta" : `${presa} falhas graves ainda estão abertas`}. Resolva e rode de novo.`, `No handover sheet: ${presa === 1 ? "1 serious finding is" : `${presa} serious findings are`} still open. Fix and run again.`)));
  else {
    const q = tipos(projeto), motivos = [cfg.aceitos, cfg.dependenciasAceitas].flatMap((o) => Object.values(o ?? {})).filter((m) => typeof m === "string" && m.trim());
    fs.writeFileSync(arq, folhaDeEntrega({ nome, itens: linhas, cliente: paraQuem, por: deQuem, aceitos: motivos, noAr: locais, tem: { pagamento: !!q.pagamento, ia: !!q.ia } }));
    diz(tinta("2", t(`Folha de entrega em ${arq}. Abra, preencha os campos e salve como PDF para o cliente.`, `Handover sheet at ${arq}. Open it, fill in the fields and save it as PDF for your client.`)));
  }
}
if (valor("resumo", "summary")) fs.appendFileSync(path.resolve(valor("resumo", "summary")), resumo({ nome, itens: linhas, trava, avisa, ok, antigas, vereda, recados }));
const rumo = path.relative(process.cwd(), raiz), daqui = repo || rumo.startsWith("..") || path.isAbsolute(rumo) ? "" : rumo;
if (valor("sarif") && projeto) { const arq = path.resolve(valor("sarif")); fs.writeFileSync(arq, sarif({ itens: doCodigo, proj: projeto, versao: VERSAO, pasta: daqui })); diz(tinta("2", t(`Resultado para a aba Security do GitHub em ${arq}.`, `GitHub Security tab results at ${arq}.`))); }
if (tem("anotar", "annotate")) for (const a of anotacoes(rel.itens, arquivos, daqui)) diz(a);
process.exitCode = trava || naoLeu || (entrega && impede(rel.itens).length) ? 1 : 0;
