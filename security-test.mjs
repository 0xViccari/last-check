#!/usr/bin/env node
/**
 * 0xViccari Security Test: a última conferência antes de publicar. Sem dependência, sem conta, sem IA, e o seu código não sai daqui.
 *
 *   npx github:0xViccari/security-test                     confere o projeto desta pasta
 *   npx github:0xViccari/security-test https://seusite.com  confere um site no ar
 *   npx github:0xViccari/security-test https://github.com/dono/projeto   confere um repositório pelo link (baixa, lê e apaga; nunca executa)
 *   npx github:0xViccari/security-test iniciar              cria o security-test.json com as regras do seu tipo de projeto
 *
 * Opções: --tudo (lista também o que está certo) · --ia[=arquivo] (o que corrigir, pronto para colar na sua IA) · --provar (roda os testes apontados) · --offline · --sem-historico · --pasta=… · --json=arquivo · --html=arquivo (relatório para PDF) · --diario[=arquivo] (uma linha por rodada, para acompanhar a evolução) · --lang=pt|en
 * Sai com 1 quando algo trava a publicação.
 */
import fs from "node:fs";
import path from "node:path";
import { achavel } from "./lib/achavel.mjs";
import { aparencia } from "./lib/aparencia.mjs";
import { opcoes, Projeto, Relatorio, t } from "./lib/base.mjs";
import { codigo } from "./lib/codigo.mjs";
import { dependencias } from "./lib/dependencias.mjs";
import { injecoes } from "./lib/injecoes.mjs";
import { pagina } from "./lib/pagina.mjs";
import { privacidade } from "./lib/privacidade.mjs";
import { acao, paraIa, prioridades, relatorioHtml } from "./lib/relatorio-html.mjs";
import { modelo, provas } from "./lib/provas.mjs";
import { regras, tipos } from "./lib/regras.mjs";
import { baixa, doRepositorio } from "./lib/repo.mjs";
import { segredos } from "./lib/segredos.mjs";
import { site } from "./lib/site.mjs";

const args = process.argv.slice(2), tem = (...n) => n.some((x) => args.includes(`--${x}`)), valor = (...n) => { for (const x of n) { const a = args.find((y) => y.startsWith(`--${x}=`)); if (a) return a.slice(x.length + 3); } };
const lingua = valor("lang", "idioma") ?? process.env.SECURITY_TEST_LANG ?? Intl.DateTimeFormat().resolvedOptions().locale;
opcoes.en = !/^pt/i.test(lingua);
const fim = (m, c = 1) => { console.error(m); process.exit(c); };
const VERSAO = JSON.parse(fs.readFileSync(new URL("./package.json", import.meta.url), "utf8")).version;
if (tem("ajuda", "help")) fim(fs.readFileSync(new URL(import.meta.url), "utf8").split("*/")[0].replace(/^#!.*\n\/\*\*\n?/, "").replace(/^ \* ?/gm, ""), 0);
if (tem("versao", "version")) fim(VERSAO, 0);
const soltos = args.filter((a) => !a.startsWith("--")), enderecos = soltos.filter((a) => /^https?:\/\//.test(a)), ordem = soltos.find((a) => ["iniciar", "init"].includes(a));
const estranho = soltos.find((a) => !enderecos.includes(a) && a !== ordem);
if (estranho) fim(t(`Não entendi "${estranho}". Endereço começa com https://. Ajuda: --ajuda`, `I did not get "${estranho}". Addresses start with https://. Help: --help`), 2);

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
const raiz = baixado?.raiz ?? path.resolve(valor("pasta", "dir") ?? "."), arqCfg = path.resolve(raiz, valor("config") ?? "security-test.json");
if (!fs.existsSync(raiz)) fim(t(`Não existe: ${raiz}`, `Not found: ${raiz}`), 2);
let cfg = repo ? { nome: repo.nome } : {}; // o arquivo do repositório baixado não vale: ele poderia mandar calar um achado
if (!repo && fs.existsSync(arqCfg)) try { cfg = JSON.parse(fs.readFileSync(arqCfg, "utf8")); } catch (e) { fim(t(`Não consegui ler ${arqCfg}: ${e.message}`, `Could not read ${arqCfg}: ${e.message}`), 2); }

const cor = process.stdout.isTTY && !process.env.NO_COLOR, tinta = (c, s) => (cor ? `\u001b[${c}m${s}\u001b[0m` : s), diz = (s) => console.log(s), rel = new Relatorio();
const soSite = (!repo && enderecos.length > 0) || tem("so=site", "only=site"), nome = cfg.nome || (soSite && enderecos[0] ? new URL(enderecos[0]).host : path.basename(raiz)), deFora = soSite || !!repo;

if (ordem) {
  if (fs.existsSync(arqCfg)) fim(t(`${path.basename(arqCfg)} já existe.`, `${path.basename(arqCfg)} already exists.`));
  const proj = new Projeto(raiz), q = tipos(proj), m = modelo(path.basename(raiz), "", q);
  fs.writeFileSync(arqCfg, `${JSON.stringify(m, null, 2)}\n`);
  diz(t(`Criei ${path.basename(arqCfg)}${q.lista.length ? ` para ${q.lista.join(", ")}` : ""}. ${Object.keys(m.provas).length} regras esperam um teste que as prove.`, `Created ${path.basename(arqCfg)}${q.lista.length ? ` for ${q.lista.join(", ")}` : ""}. ${Object.keys(m.provas).length} rules are waiting for a test.`));
  process.exit(0);
}

diz(`\n${tinta("2", "0xViccari Security Test")} ${tinta("2", `— ${t("tudo antes de publicar", "everything before you publish")}`)}\n${tinta("1", `${nome}: ${deFora ? t("o que dá pra melhorar?", "what to improve?") : t("vai pro ar?", "ready to ship?")}`)}`);
if (!soSite) {
  const proj = new Projeto(raiz);
  if (!proj.arquivos.length) fim(t("Esta pasta está vazia. Rode dentro do projeto.", "This folder is empty. Run it inside your project."), 2);
  const quem = tipos(proj);
  if (quem.lista.length) diz(tinta("2", `${t("Achei aqui", "Found here")}: ${[...quem.lista, quem.pagamento && t("pagamento", "payments"), quem.ia && t("IA", "AI")].filter(Boolean).join(", ")}`));
  await segredos(proj, cfg, rel, { semHistorico: tem("sem-historico", "no-history") });
  await dependencias(proj, cfg, rel, { semRede: tem("offline", "sem-rede") });
  regras(proj, cfg, rel);
  injecoes(proj, cfg, rel);
  codigo(proj, cfg, rel);
  achavel(proj, cfg, rel, quem);
  aparencia(proj, cfg, rel, quem);
  pagina(proj, cfg, rel);
  privacidade(proj, cfg, rel, quem);
  if (!repo) provas(proj, cfg, rel, { rodar: tem("provar", "prove"), quem });
}
const locais = repo ? [] : enderecos.length ? enderecos : tem("so=projeto", "only=project", "offline", "sem-rede") ? [] : [cfg.site ?? []].flat().filter(Boolean);
for (const s of locais) await site(s, enderecos.length ? { ...cfg, site: undefined, privadas: [], publicas: [] } : cfg, rel);

const marca = { ok: tinta("32", "✓"), avisa: tinta("33", "!"), trava: tinta("31", "✕") }, grupos = [...new Set(rel.itens.map((i) => i.grupo))];
for (const g of grupos) {
  diz(`\n${tinta("1", g)}`);
  const doGrupo = rel.itens.filter((x) => x.grupo === g), certos = doGrupo.filter((x) => x.nivel === "ok");
  // O que está certo vira uma linha: quem lê precisa ver primeiro o que falta.
  if (certos.length > 1 && !tem("tudo", "all")) diz(`  ${marca.ok} ${tinta("2", t(`${certos.length} conferidos e certos`, `${certos.length} checked and fine`))}`);
  for (const i of doGrupo) {
    if (i.nivel === "ok" && certos.length > 1 && !tem("tudo", "all")) continue;
    diz(`  ${marca[i.nivel]} ${i.item}${i.detalhe ? tinta(i.nivel === "ok" ? "2" : "0", `: ${i.detalhe}`) : ""}`);
    if (i.conserto) diz(tinta("2", `      ${i.conserto}`));
  }
}
const [trava, avisa, ok] = ["trava", "avisa", "ok"].map(rel.conta);
const vereda = deFora
  ? (trava ? t("Tem o que resolver.", "Needs fixing.") : avisa ? t("Quase lá.", "Almost there.") : t("Está em ordem.", "All good."))
  : (trava ? t("Ainda não.", "Not yet.") : avisa ? t("Vai, com ressalvas.", "Go, with care.") : t("Vai pro ar.", "Ship it."));
diz(`\n${tinta(trava ? "1;31" : "1;32", vereda)} ${t(`Trava: ${trava}. Avisa: ${avisa}. Certo: ${ok}.`, `Blocking: ${trava}. Warnings: ${avisa}. Fine: ${ok}.`)}`);
const primeiro = prioridades(rel.itens);
if (trava + avisa > 3) { diz(`\n${tinta("1", t("Comece por aqui", "Start here"))}`); primeiro.forEach((i, n) => diz(`  ${n + 1}. ${acao(i)}${i.detalhe ? tinta("2", ` (${i.detalhe.slice(0, 90)})`) : ""}`)); diz(""); }
diz(tinta("2", t("Passar aqui diz o que foi conferido, não que está seguro.", "Passing means these things were checked, not that you are secure.")));
if (valor("json")) fs.writeFileSync(path.resolve(valor("json")), JSON.stringify({ nome, quando: new Date().toISOString(), trava, avisa, ok, itens: rel.itens }, null, 1));
if (tem("diario", "log") || valor("diario", "log")) {
  // Uma linha por rodada, para ver a evolução. Guarda contagem e nível por item, nunca o detalhe (pode ter caminho ou nome de chave). Repo público: deixe fora do Git.
  const alvo = path.resolve(valor("diario", "log") || "security-test-historico.jsonl"), novo = !fs.existsSync(alvo);
  const linha = { quando: new Date().toISOString(), nome, modo: repo ? "repositorio" : soSite ? "site" : "pasta", versao: VERSAO, trava, avisa, ok, itens: rel.itens.map((i) => ({ grupo: i.grupo, id: i.id, nivel: i.nivel })) };
  fs.appendFileSync(alvo, `${JSON.stringify(linha)}\n`);
  diz(tinta("2", t(`Diário em ${alvo} (uma linha por rodada${novo ? "; ponha no .gitignore" : ""}).`, `Diary at ${alvo} (one line per run${novo ? "; add it to .gitignore" : ""}).`)));
}
if (tem("ia", "ai") || valor("ia", "ai")) {
  const texto = paraIa(nome, rel.itens), arq = valor("ia", "ai");
  if (arq) { fs.writeFileSync(path.resolve(arq), `${texto}\n`); diz(tinta("2", t(`Lista para a sua IA em ${path.resolve(arq)}.`, `List for your AI at ${path.resolve(arq)}.`))); } else diz(`\n${texto}`);
}
if (valor("html", "relatorio", "report")) {
  const arq = path.resolve(valor("html", "relatorio", "report"));
  fs.writeFileSync(arq, relatorioHtml({ nome, itens: rel.itens, trava, avisa, ok, noAr: deFora }));
  diz(tinta("2", t(`Relatório em ${arq} — abra no navegador e use "Salvar como PDF".`, `Report at ${arq} — open it in your browser and use "Save as PDF".`)));
}
process.exitCode = trava ? 1 : 0;
