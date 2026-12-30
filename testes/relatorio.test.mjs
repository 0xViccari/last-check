import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { COPIA, icone, SOMA_COPIA } from "../lib/relatorio-arte.mjs";
import { relatorioHtml } from "../lib/relatorio-html.mjs";

function rel() {
  const r = new Relatorio();
  r.nota("Segredos", "stripe", "Chave do Stripe no histórico", "trava", "src/a.ts", "Troque a chave.");
  r.nota("Injeção", "inj:api.js:2", "Consulta montada com texto", "avisa", "api.js:2", "Use parâmetro e um teste.");
  r.nota("Dependências", "ok", "Nenhuma falha conhecida", "ok");
  return r;
}

test("relatório traz veredito, contas e consertos", () => {
  opcoes.en = false;
  const h = relatorioHtml({ nome: "minha-loja", itens: rel().itens, trava: 1, avisa: 1, ok: 1, quando: new Date("2026-12-26T18:00:00Z") });
  assert.match(h, /<!DOCTYPE html>/);
  assert.match(h, /Ainda não\./); // tem trava → não vai
  assert.match(h, /minha-loja/);
  assert.match(h, /Troque a chave\./);
  assert.match(h, /<b>1<\/b>/);
  assert.match(h, /Injeção/);
});

test("o único script do relatório copia o pedido, e a trava do arquivo só deixa rodar esse", () => {
  const soma = (x) => `sha256-${createHash("sha256").update(x).digest("base64")}`;
  assert.equal(SOMA_COPIA, soma(COPIA), "mudou o script: atualize a soma");
  assert.doesNotMatch(COPIA, /fetch|XMLHttp|WebSocket|sendBeacon|import|eval|Function|innerHTML|https?:|<|localStorage|cookie/);
  opcoes.en = false; const h = cheio(), trava = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(h)[1];
  assert.deepEqual([...h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]), [COPIA]);
  assert.ok(h.indexOf("http-equiv") < h.indexOf("<style>"), "a trava vem antes de tudo");
  assert.match(trava, /^default-src 'none';/); assert.equal(/script-src ([^;]+)/.exec(trava)[1], `'${SOMA_COPIA}'`);
});

test("o botão de copiar está no começo e no bloco, e só existe quando há pedido para copiar", () => {
  opcoes.en = false; const [topo, resto] = cheio().split("</header>");
  assert.match(topo, /<a class="copiar levar" href="#ia"/); assert.match(resto, /<section class="sobre-lima ia" id="ia">/);
  assert.match(resto, /<button type="button" class="copiar"[^>]* hidden>/); // sem script, some: botão que não funciona engana
  opcoes.en = true; assert.match(cheio(), /Copy the request for my AI/); opcoes.en = false;
  const limpo = new Relatorio(); limpo.nota("Banco", "b", "Tudo trancado", "ok");
  const golpe = new Relatorio(); golpe.nota("Instruções para a IA", "ia-cala", "Manda a IA esconder algo de você", "trava", "SKILL.md:3", "Não instale.");
  for (const [r, trava, ok] of [[limpo, 0, 1], [golpe, 1, 0]]) assert.doesNotMatch(relatorioHtml({ nome: "x", itens: r.itens, trava, avisa: 0, ok }), /<script|script-src|class="copiar/i);
});

test("escapa o que veio do projeto e nunca injeta HTML", () => {
  opcoes.en = false;
  const r = new Relatorio();
  r.nota("X", "x", "<img src=x onerror=alert(1)>", "avisa", "a&b<c>", 'fecha "aspas"');
  const h = relatorioHtml({ nome: "<b>eu</b>", itens: r.itens, trava: 0, avisa: 1, ok: 0 });
  assert.doesNotMatch(h, /<img src=x/);
  assert.match(h, /&lt;img src=x/);
  assert.match(h, /&lt;b&gt;eu&lt;\/b&gt;/);
});

test("em inglês muda os rótulos", () => {
  opcoes.en = true;
  const h = relatorioHtml({ nome: "my-shop", itens: rel().itens.filter((i) => i.nivel === "ok"), trava: 0, avisa: 0, ok: 3 });
  assert.match(h, /Ship it\./);
  assert.match(h, /Blocking/);
  opcoes.en = false;
});

const cheio = (extra = {}) => {
  const r = rel(), n = (v) => r.itens.filter((i) => i.nivel === v).length;
  return relatorioHtml({ nome: "minha-loja", itens: r.itens, trava: n("trava"), avisa: n("avisa"), ok: n("ok"), ...extra });
};

test("não busca nada de fora: os únicos endereços são o site e o repositório, e só como link", () => {
  opcoes.en = false;
  const h = cheio({ versao: "9.9.9", exemplo: true });
  const ende = new Set([...h.matchAll(/https?:\/\/[^"'\s)<]+/g)].map((m) => m[0]));
  assert.deepEqual([...ende].sort(), ["https://github.com/0xViccari/last-check", "https://www.viccari.com.br/last-check"]);
  assert.doesNotMatch(h, /\ssrc=|@import|<link|<iframe|<object|\son\w+=/i);
  for (const [, u] of h.matchAll(/url\(([^)]{0,30})/g)) assert.match(u, /^data:font\/woff2;base64,/);
});

test("o nome, o site e o GitHub aparecem no começo e no fim", () => {
  opcoes.en = false;
  const [topo, resto] = cheio().split("</header>"), fim = resto.split("<footer")[1];
  assert.match(topo, /0xViccari Last Check/);
  for (const parte of [topo, fim]) { assert.match(parte, /viccari\.com\.br\/last-check<\/a>/); assert.match(parte, /0xViccari\/last-check<\/a>/); }
  assert.match(fim, /class="qr"/);
});

test("um quadradinho por conferência, e cada falha leva para o cartão dela", () => {
  opcoes.en = false;
  const r = new Relatorio();
  for (let i = 0; i < 9; i++) r.nota("Injeção", `i${i}`, `Falha ${i}`, i % 2 ? "avisa" : "trava", `a${i}.js`, "Arrume.");
  for (let i = 0; i < 30; i++) r.nota("Segredos", `s${i}`, `Certo ${i}`, "ok");
  const h = relatorioHtml({ nome: "x", itens: r.itens, trava: 5, avisa: 4, ok: 30 });
  assert.equal(h.match(/<g class="q /g).length, 78, "39 na tela e 39 no papel");
  const papel = h.slice(h.indexOf('<div class="papel">')); assert.deepEqual([...new Set([...papel.matchAll(/href="#(p\d+)"/g)].map((m) => m[1]))].sort(), [...papel.matchAll(/ id="(p\d+)"/g)].map((m) => m[1]).sort());
  const vai = [...h.matchAll(/href="#(f\d+)"/g)].map((m) => m[1]), tem = [...h.matchAll(/ id="(f\d+)"/g)].map((m) => m[1]);
  assert.equal(tem.length, 9); assert.deepEqual([...new Set(vai)].sort(), [...tem].sort());
});

test("o estilo não muda com o projeto: a página de exemplo libera ele pela soma", () => {
  const estilo = (h) => /<style>([\s\S]*?)<\/style>/.exec(h)[1];
  opcoes.en = false; const a = cheio(), b = relatorioHtml({ nome: "outro </style> nome", itens: [], trava: 0, avisa: 0, ok: 0 });
  opcoes.en = true; const c = cheio(); opcoes.en = false;
  assert.equal(estilo(a), estilo(b)); assert.equal(estilo(a), estilo(c));
  assert.doesNotMatch(a, /\sstyle="/); // estilo solto na tag não passaria pela trava da página
});

test("só o exemplo diz que é exemplo, e a contagem concorda com o número", () => {
  opcoes.en = false;
  assert.doesNotMatch(cheio(), /loja inventada/); assert.match(cheio({ exemplo: true }), /loja inventada/);
  assert.match(cheio(), /<b>1<\/b> Trava</); assert.match(cheio({ trava: 2 }), /<b>2<\/b> Travam</);
});

test("cada assunto tem o seu ícone", () => {
  const nomes = ["Segredos", "Banco", "Injeção", "Contas e pagamento", "Dependências", "GitHub Actions", "Instruções para a IA", "Servidor", "Achável (busca e IA)", "Aparência (visual e celular)", "Acessibilidade", "Velocidade", "Legal (identificação e LGPD)", "Regras do seu negócio", "Domínio e e-mail", "Entradas do sistema", "Revisão a fundo", "Site loja.example"];
  const sem = icone("assunto que ninguém conhece");
  assert.equal(new Set(nomes.map(icone)).size, nomes.length);
  for (const n of nomes) assert.notEqual(icone(n), sem, n);
});

/** :has dentro de :has é inválido, e o navegador joga a regra inteira fora sem avisar. */
function hasDentroDeHas(css) {
  const pilha = [];
  for (let i = 0; i < css.length; i++) {
    if (css[i] === "(") { const eHas = css.slice(0, i).endsWith(":has"); if (eHas && pilha.includes(true)) return css.slice(Math.max(0, i - 60), i + 20); pilha.push(eHas); }
    else if (css[i] === ")") pilha.pop();
  }
  return "";
}

test("marcar o que já foi arrumado funciona sem script: cada caixa tem o seu cartão, o seu quadradinho e a sua regra", () => {
  opcoes.en = false;
  const r = new Relatorio();
  for (let i = 0; i < 5; i++) r.nota("Banco", `i${i}`, `Falha ${i} "com aspas"`, i > 2 ? "avisa" : "trava", "", "Arrume.");
  const h = relatorioHtml({ nome: "x", itens: r.itens, trava: 3, avisa: 2, ok: 0 }), estilo = /<style>([\s\S]*?)<\/style>/.exec(h)[1];
  const caixas = [...h.matchAll(/<input type="checkbox" class="m( a)?" id="(m\d+)"/g)];
  assert.equal(caixas.length, 5); assert.equal(caixas.filter((m) => m[1]).length, 2);
  for (let i = 1; i <= 5; i++) {
    assert.ok(h.includes(`for="m${i}"`), `sem botão ${i}`);
    assert.ok(estilo.includes(`:root:has(#m${i}:checked) .k${i}`), `sem regra ${i}`);
    assert.equal(h.split(` k${i}"`).length - 1, 2, `quadradinho e cartão ${i}: o papel mostra o que foi medido, não o que foi marcado`);
  }
  assert.match(h, /Só uma nova conferência diz se ficou certo/); // marcar não é prova, e o relatório diz isso
  assert.equal(hasDentroDeHas(estilo.replace(/data:font[^)]*/, "")), "");
});

test("golpe contra a sua IA não se resolve marcando caixinha, e projeto limpo não tem o que marcar", () => {
  opcoes.en = false;
  const r = new Relatorio(); r.nota("Instruções para a IA", "ia-cala", "Manda a IA esconder algo de você", "trava", "SKILL.md:3", "Não instale.");
  assert.doesNotMatch(relatorioHtml({ nome: "x", itens: r.itens, trava: 1, avisa: 0, ok: 0 }), /type="checkbox"|Já arrumei/);
  const limpo = new Relatorio(); limpo.nota("Banco", "b", "Tudo trancado", "ok");
  assert.doesNotMatch(relatorioHtml({ nome: "x", itens: limpo.itens, trava: 0, avisa: 0, ok: 1 }), /type="checkbox"|Já arrumei/);
});

test("o relatório diz o que o projeto é e o que ficou de fora, na tela e no papel", () => {
  const de = (x) => relatorioHtml({ nome: "x", itens: [{ grupo: "Segredos", id: "a", item: "b", nivel: "ok", detalhe: "", conserto: "" }], trava: 0, avisa: 0, ok: 1, oQueE: x });
  assert.equal(de("Skill para IA: 2 textos <b>").split("Skill para IA: 2 textos &lt;b&gt;").length, 3); assert.doesNotMatch(de(""), /class="que"/);
});
