#!/usr/bin/env node
/**
 * 0xViccari Security Test: a última conferência antes de publicar. Sem dependência, sem conta, sem IA, e o seu código não sai daqui.
 *
 *   npx github:0xViccari/security-test                     confere o projeto desta pasta
 *   npx github:0xViccari/security-test https://seusite.com  confere um site no ar
 *   npx github:0xViccari/security-test iniciar              cria o security-test.json com as regras do seu tipo de projeto
 *
 * Opções: --provar (roda os testes apontados) · --offline · --sem-historico · --pasta=… · --json=arquivo · --html=arquivo (relatório para PDF) · --diario[=arquivo] (uma linha por rodada, para acompanhar a evolução) · --lang=pt|en
 * Sai com 1 quando algo trava a publicação.
 */
import fs from "node:fs";
import path from "node:path";
import { achavel } from "./lib/achavel.mjs";
import { aparencia } from "./lib/aparencia.mjs";
import { opcoes, Projeto, Relatorio, t } from "./lib/base.mjs";
import { dependencias } from "./lib/dependencias.mjs";
import { injecoes } from "./lib/injecoes.mjs";
import { privacidade } from "./lib/privacidade.mjs";
import { relatorioHtml } from "./lib/relatorio-html.mjs";
import { modelo, provas } from "./lib/provas.mjs";
import { regras, tipos } from "./lib/regras.mjs";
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

const raiz = path.resolve(valor("pasta", "dir") ?? "."), arqCfg = path.resolve(raiz, valor("config") ?? "security-test.json");
if (!fs.existsSync(raiz)) fim(t(`Não existe: ${raiz}`, `Not found: ${raiz}`), 2);
let cfg = {};
if (fs.existsSync(arqCfg)) try { cfg = JSON.parse(fs.readFileSync(arqCfg, "utf8")); } catch (e) { fim(t(`Não consegui ler ${arqCfg}: ${e.message}`, `Could not read ${arqCfg}: ${e.message}`), 2); }

const cor = process.stdout.isTTY && !process.env.NO_COLOR, tinta = (c, s) => (cor ? `\u001b[${c}m${s}\u001b[0m` : s), diz = (s) => console.log(s), rel = new Relatorio();
const soSite = enderecos.length > 0 || tem("so=site", "only=site"), nome = cfg.nome || (soSite && enderecos[0] ? new URL(enderecos[0]).host : path.basename(raiz));

if (ordem) {
  if (fs.existsSync(arqCfg)) fim(t(`${path.basename(arqCfg)} já existe.`, `${path.basename(arqCfg)} already exists.`));
  const proj = new Projeto(raiz), q = tipos(proj), m = modelo(path.basename(raiz), "", q);
  fs.writeFileSync(arqCfg, `${JSON.stringify(m, null, 2)}\n`);
  diz(t(`Criei ${path.basename(arqCfg)}${q.lista.length ? ` para ${q.lista.join(", ")}` : ""}. ${Object.keys(m.provas).length} regras esperam um teste que as prove.`, `Created ${path.basename(arqCfg)}${q.lista.length ? ` for ${q.lista.join(", ")}` : ""}. ${Object.keys(m.provas).length} rules are waiting for a test.`));
  process.exit(0);
}

diz(`\n${tinta("2", "0xViccari Security Test")} ${tinta("2", `— ${t("tudo antes de publicar", "everything before you publish")}`)}\n${tinta("1", `${nome}: ${soSite ? t("o que dá pra melhorar?", "what to improve?") : t("vai pro ar?", "ready to ship?")}`)}`);
if (!soSite) {
  const proj = new Projeto(raiz);
  if (!proj.arquivos.length) fim(t("Esta pasta está vazia. Rode dentro do projeto.", "This folder is empty. Run it inside your project."), 2);
  const quem = tipos(proj);
  if (quem.lista.length) diz(tinta("2", `${t("Achei aqui", "Found here")}: ${[...quem.lista, quem.pagamento && t("pagamento", "payments"), quem.ia && t("IA", "AI")].filter(Boolean).join(", ")}`));
  await segredos(proj, cfg, rel, { semHistorico: tem("sem-historico", "no-history") });
  await dependencias(proj, cfg, rel, { semRede: tem("offline", "sem-rede") });
  regras(proj, cfg, rel);
  injecoes(proj, cfg, rel);
  achavel(proj, cfg, rel, quem);
  aparencia(proj, cfg, rel, quem);
  privacidade(proj, cfg, rel, quem);
  provas(proj, cfg, rel, { rodar: tem("provar", "prove"), quem });
}
const locais = enderecos.length ? enderecos : tem("so=projeto", "only=project", "offline", "sem-rede") ? [] : [cfg.site ?? []].flat().filter(Boolean);
for (const s of locais) await site(s, enderecos.length ? { ...cfg, site: undefined, privadas: [], publicas: [] } : cfg, rel);

const marca = { ok: tinta("32", "✓"), avisa: tinta("33", "!"), trava: tinta("31", "✕") }, grupos = [...new Set(rel.itens.map((i) => i.grupo))];
for (const g of grupos) {
  diz(`\n${tinta("1", g)}`);
  for (const i of rel.itens.filter((x) => x.grupo === g)) {
    diz(`  ${marca[i.nivel]} ${i.item}${i.detalhe ? tinta(i.nivel === "ok" ? "2" : "0", `: ${i.detalhe}`) : ""}`);
    if (i.conserto) diz(tinta("2", `      ${i.conserto}`));
  }
}
const [trava, avisa, ok] = ["trava", "avisa", "ok"].map(rel.conta);
const vereda = soSite
  ? (trava ? t("Tem o que resolver.", "Needs fixing.") : avisa ? t("Quase lá.", "Almost there.") : t("Está em ordem.", "All good."))
  : (trava ? t("Ainda não.", "Not yet.") : avisa ? t("Vai, com ressalvas.", "Go, with care.") : t("Vai pro ar.", "Ship it."));
diz(`\n${tinta(trava ? "1;31" : "1;32", vereda)} ${t(`Trava: ${trava}. Avisa: ${avisa}. Certo: ${ok}.`, `Blocking: ${trava}. Warnings: ${avisa}. Fine: ${ok}.`)}`);
diz(tinta("2", t("Passar aqui diz o que foi conferido, não que está seguro.", "Passing means these things were checked, not that you are secure.")));
if (valor("json")) fs.writeFileSync(path.resolve(valor("json")), JSON.stringify({ nome, quando: new Date().toISOString(), trava, avisa, ok, itens: rel.itens }, null, 1));
if (tem("diario", "log") || valor("diario", "log")) {
  // Uma linha por rodada, para ver a evolução. Guarda contagem e nível por item, nunca o detalhe (pode ter caminho ou nome de chave). Repo público: deixe fora do Git.
  const alvo = path.resolve(valor("diario", "log") || "security-test-historico.jsonl"), novo = !fs.existsSync(alvo);
  const linha = { quando: new Date().toISOString(), nome, modo: soSite ? "site" : "pasta", versao: VERSAO, trava, avisa, ok, itens: rel.itens.map((i) => ({ grupo: i.grupo, id: i.id, nivel: i.nivel })) };
  fs.appendFileSync(alvo, `${JSON.stringify(linha)}\n`);
  diz(tinta("2", t(`Diário em ${alvo} (uma linha por rodada${novo ? "; ponha no .gitignore" : ""}).`, `Diary at ${alvo} (one line per run${novo ? "; add it to .gitignore" : ""}).`)));
}
if (valor("html", "relatorio", "report")) {
  const arq = path.resolve(valor("html", "relatorio", "report"));
  fs.writeFileSync(arq, relatorioHtml({ nome, itens: rel.itens, trava, avisa, ok, noAr: soSite }));
  diz(tinta("2", t(`Relatório em ${arq} — abra no navegador e use "Salvar como PDF".`, `Report at ${arq} — open it in your browser and use "Save as PDF".`)));
}
process.exitCode = trava ? 1 : 0;
