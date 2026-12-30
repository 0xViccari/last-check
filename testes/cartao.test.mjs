// O cartão e o selo vão para a rede social de quem testou: não podem contar o que está aberto, nem de quem é o projeto.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { opcoes } from "../lib/base.mjs";
import { cartao, legenda, podeMostrar, seloReadme, seloSite } from "../lib/cartao.mjs";
import { emPdf, navegador } from "../lib/papel.mjs";
import { SELOS } from "../docs/selos.mjs";

const faz = (ok, avisa = 0, mais = []) => [...Array(avisa).fill({ grupo: "Banco", id: "rls", item: "Tabela pedidos aberta", nivel: "avisa", detalhe: "loja-da-ana/pedidos" }), ...Array(ok).fill({ grupo: "Segredos", id: "a", item: "Certo", nivel: "ok", detalhe: "" }), ...mais];
const FERRAMENTA = new URL("../security-test.mjs", import.meta.url);

test("só sai quando nada trava, nem na linha de base, e nunca para quem ataca a IA", () => {
  assert.ok(podeMostrar(faz(5))); assert.ok(podeMostrar(faz(5, 2)));
  assert.ok(!podeMostrar(faz(5, 0, [{ id: "x", nivel: "trava" }])));
  assert.ok(!podeMostrar(faz(5, 0, [{ id: "x", nivel: "antiga", era: "trava" }])), "falha grave antiga continua sendo porta aberta");
  assert.ok(!podeMostrar(faz(0, 1)), "sem nada certo não há o que mostrar");
});

test("o cartão não leva nome, arquivo, assunto nem a ordem do que está aberto", () => {
  opcoes.en = false;
  const c = cartao({ itens: faz(31, 2), quando: new Date("2026-12-29T15:00:00Z") });
  assert.doesNotMatch(c, /loja-da-ana|pedidos|Banco|Tabela|rls/i);
  assert.match(c, /31 pontos certos\. Nada trava\./); assert.match(c, /não que está seguro/); assert.match(c, /29 de dezembro de 2026/);
  const cores = [...c.matchAll(/<path fill="#(84ff2b|ffce54)" d="M[\d.]+ [\d.]+h([\d.]+)v\2h-\2z"/g)].map((m) => m[1]);
  assert.equal(cores.length, 33); assert.deepEqual(cores.slice(-2), ["ffce54", "ffce54"]); // os abertos sempre no fim
});

test("a marca vai junto, e nada é buscado de fora", () => {
  for (const en of [false, true]) {
    opcoes.en = en;
    const c = cartao({ itens: faz(94) });
    assert.match(c, /0xViccari Last Check/); assert.ok(c.includes(en ? "github.com/0xViccari/last-check" : "viccari.com.br/last-check"));
    assert.deepEqual([...new Set([...c.matchAll(/https?:\/\/[^"'\s)<]+/g)].map((m) => m[0]))], ["http://www.w3.org/2000/svg"]);
    assert.doesNotMatch(c, /<script|<image|<foreignObject|\son\w+=/i);
  }
  opcoes.en = false;
});

test("a grade cabe no cartão com qualquer quantidade", () => {
  for (const n of [1, 2, 7, 33, 94, 240, 600]) for (const [, x, y, l] of cartao({ itens: faz(n) }).matchAll(/<path fill="#84ff2b" d="M([\d.]+) ([\d.]+)h([\d.]+)v\3h-\3z"/g)) {
    assert.ok(+x >= 72 && +x + +l <= 1009 && +y >= 640 && +y + +l <= 1013, `${n}: ${x} ${y} ${l}`);
  }
});

test("o selo do site passa pela trava do site: sem estilo solto, sem script, sem imagem de fora", () => {
  opcoes.en = false;
  const s = seloSite(new Date("2026-12-29T15:00:00Z"));
  assert.doesNotMatch(s, /style=|<style|<script|<img|src=|\son\w+=/i);
  assert.match(s, /^<a href="https:\/\/www\.viccari\.com\.br\/last-check"/); assert.match(s, /29\/12\/2026/);
  assert.doesNotMatch(s + seloReadme() + legenda(), /seguro\b(?!.*não)|100%/i);
  for (const en of [false, true]) { opcoes.en = en; const f = /docs\/selos\/([\w.]+)\)/.exec(seloReadme())[1]; assert.ok(SELOS[f] && existsSync(new URL(`../docs/selos/${f}`, import.meta.url)), f); }
  opcoes.en = false;
});

test("acha o navegador em cada sistema, e respeita o que a pessoa apontou", () => {
  const so = (quer) => (f) => f.replaceAll("\\", "/") === quer;
  assert.match(navegador({ PROGRAMFILES: "C:/Program Files", "PROGRAMFILES(X86)": "C:/x86" }, "win32", so("C:/x86/Microsoft/Edge/Application/msedge.exe")) ?? "", /msedge\.exe$/);
  assert.equal(navegador({}, "darwin", so("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
  assert.equal(navegador({ PATH: ".:/usr/bin" }, "linux", so("/usr/bin/chromium")), "/usr/bin/chromium");
  assert.equal(navegador({ PATH: "." }, "linux", () => true), undefined, "a pasta de agora nunca entra: um projeto estranho poderia trazer um chrome falso");
  assert.equal(navegador({ CHROME_PATH: "/nao/existe" }, "linux", () => false), undefined);
});

test("sem navegador não quebra: devolve falso", () => assert.equal(emPdf("<p>x</p>", "x.pdf", ""), false));

test("no terminal: a loja de exemplo não ganha cartão, e o arquivo não aparece", () => {
  const pasta = mkdtempSync(path.join(tmpdir(), "lc-cartao-")), arq = path.join(pasta, "c.svg");
  try {
    const r = spawnSync(process.execPath, [FERRAMENTA.pathname.replace(/^\/(\w:)/, "$1"), "exemplo", "--offline", "--lang=pt", `--cartao=${arq}`, "--selo"], { encoding: "utf8" });
    assert.match(r.stdout, /saem do seu projeto/); assert.ok(!existsSync(arq)); assert.doesNotMatch(r.stdout, /conferido\.svg/);
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

test("a impressão tem capa inteira, marca e número em cada folha", () => {
  const e = readFileSync(new URL("../lib/relatorio-arte.mjs", import.meta.url), "utf8");
  assert.match(e, /@page\{size:A4[^}]*@top-left\{content:"0xViccari Last Check"/); assert.match(e, /counter\(page\) " \/ " counter\(pages\)/); assert.match(e, /@page:first\{margin:0/);
});

test("o papel é um documento para cliente: quem fez, para quem, o alcance e só o que foi medido", async () => {
  const { relatorioHtml } = await import("../lib/relatorio-html.mjs"), i = (grupo, item, nivel) => ({ grupo, id: item, item, nivel, detalhe: "", conserto: nivel === "ok" ? "" : "Arrume." });
  const itens = [i("Banco", "Tabela aberta", "trava"), i("Banco", "Cópia guardada", "ok"), i("Lei", "Sem termos", "avisa")], base = { nome: "loja", itens, trava: 1, avisa: 1, ok: 1 };
  const papel = (o) => { const h = relatorioHtml({ ...base, ...o }); return h.slice(h.indexOf('<div class="papel">')); };
  const com = papel({ por: "Ana <b>", cliente: "Padaria Sol" });
  assert.match(com, /<dd class="p-por">Ana &lt;b&gt;<\/dd>/); assert.match(com, /<dd class="p-para">Padaria Sol<\/dd>/);
  assert.match(com, /1 falha grave em aberto\./); assert.match(com, /Foram conferidos 3 pontos em 2 áreas/); assert.match(com, /Não coberto/); assert.match(com, /Passar diz o que foi conferido/);
  assert.match(papel({}), /<dd class="p-por"><\/dd>/, "sem nome, a linha existe vazia e o estilo esconde");
  assert.match(papel({ site: true }), /páginas públicas do site/); assert.doesNotMatch(com, /páginas públicas do site/);
  assert.doesNotMatch(com, / k k\d/, "marcar na tela não muda o papel");
  const limpo = relatorioHtml({ nome: "loja", itens: [itens[1]], trava: 0, avisa: 0, ok: 1 }); assert.match(limpo, /Nenhuma falha nos 1 pontos|Nenhuma falha no ponto/);
});

test("o pedido para a IA manda confirmar antes de mexer e testar pelo mesmo caminho", async () => {
  const { paraIa } = await import("../lib/relatorio-html.mjs"), itens = [{ grupo: "Site", id: "x", item: "Link quebrado", nivel: "avisa", detalhe: "/a 404", conserto: "Conserte." }];
  const site = paraIa("loja.com.br", itens, { site: true }), projeto = paraIa("loja", itens);
  assert.match(site, /confirme que a falha existe/); assert.match(site, /viccari\.com\.br\/last-check/); assert.doesNotMatch(site, /npx/);
  assert.match(projeto, /npx github:0xViccari\/last-check/); assert.match(projeto, /^## 1\. "Link quebrado" \(atenção\)$/m);
});

test("PDF em duas versões: a de corrigir leva o conserto e o pedido para a IA; a do cliente, só a falha e o que ela causa", async () => {
  const { relatorioHtml } = await import("../lib/relatorio-html.mjs");
  const itens = [{ grupo: "Banco", id: "x", item: "Tabela aberta", nivel: "trava", detalhe: "clientes", risco: "Qualquer um lê seus clientes.", conserto: "Ligue a RLS." }], base = { nome: "loja", itens, trava: 1, avisa: 0, ok: 0 };
  const papel = (h) => h.slice(h.indexOf('<div class="papel">'));
  const meu = relatorioHtml(base), dele = relatorioHtml({ ...base, cliente: "Padaria Sol" });
  assert.match(papel(meu), /Ligue a RLS\./); assert.match(papel(meu), /Pedido para a sua IA/); assert.match(papel(meu), /Corrija no projeto &quot;loja&quot;/);
  assert.match(papel(dele), /Tabela aberta/); assert.match(papel(dele), /O que pode causar/); assert.match(papel(dele), /Qualquer um lê seus clientes/);
  assert.doesNotMatch(dele, /Ligue a RLS|Corrija no projeto|id="ia"/, "nem na folha nem na tela: o arquivo também vai para o cliente");
  assert.match(relatorioHtml({ ...base, cliente: "Padaria Sol", soFalhas: false }), /Ligue a RLS/, "quem quiser entrega com o conserto");
  assert.doesNotMatch(relatorioHtml({ ...base, soFalhas: true }), /Ligue a RLS/);
});
