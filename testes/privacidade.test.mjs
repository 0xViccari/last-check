import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Projeto, Relatorio } from "../lib/base.mjs";
import { privacidade } from "../lib/privacidade.mjs";
import { projeto } from "./ajuda.mjs";

function roda(arquivos, quem = {}, cfg = {}) {
  opcoes.en = false;
  const p = projeto(arquivos, { git: false });
  try {
    const rel = new Relatorio();
    privacidade(new Projeto(p.raiz), cfg, rel, quem);
    return { itens: rel.itens, nivel: (id) => rel.itens.find((i) => i.id === id)?.nivel, item: (id) => rel.itens.find((i) => i.id === id) };
  } finally { p.fim(); }
}

test("site que coleta dado, rastreia sem avisar e não tem política: dois avisos", () => {
  const r = roda({
    "pagina.html": '<html><body><form action="/entrar"><input name="email"></form></body></html>',
    "app.js": "gtag('config', 'G-123');",
  });
  assert.equal(r.nivel("lgpd:politica"), "avisa");
  assert.equal(r.nivel("lgpd:cookie"), "avisa");
  assert.equal(r.nivel("lgpd:dado"), "ok");
  assert.ok(r.itens.every((i) => i.nivel !== "trava"), "privacidade não trava");
});

test("com política e rastreador sem cookie (Plausible): tudo ok", () => {
  const r = roda({
    "pagina.html": '<html><body><form><input name="email"></form><a href="/privacidade">Privacidade</a></body></html>',
    "privacidade.html": "<html><body>Política de privacidade.</body></html>",
    "app.js": "import Plausible from 'plausible-tracker';",
  });
  assert.equal(r.nivel("lgpd:politica"), "ok");
  assert.equal(r.nivel("lgpd:cookie"), "ok");
  assert.match(r.item("lgpd:cookie").detalhe, /não usa rastreador/);
});

test("projeto que não coleta dado de ninguém não gera o grupo", () => {
  const r = roda({ "soma.js": "export const soma = (a, b) => a + b;" });
  assert.equal(r.itens.length, 0);
});

test("dado pessoal na URL ou no log vira aviso", () => {
  const r = roda({
    "pagina.html": "<html><body><form><input name=x></form></body></html>",
    "srv.js": 'console.log("cpf do cliente", cliente.cpf);',
  });
  assert.equal(r.nivel("lgpd:dado"), "avisa");
  const r2 = roda({
    "pagina.html": "<html><body><form><input name=x></form></body></html>",
    "pag.js": 'const u = "https://x.com/pagar?password=" + senha;',
  });
  assert.equal(r2.nivel("lgpd:dado"), "avisa");
});

test("loja sem CNPJ à vista avisa a identificação (CDC)", () => {
  const r = roda({ "loja.html": "<html><body><button>adicionar ao carrinho</button></body></html>" }, { pagamento: true });
  assert.equal(r.nivel("legal:id"), "avisa");
  assert.match(r.item("legal:id").detalhe, /CNPJ/);
  assert.equal(r.nivel("legal:termos"), "avisa");
});

test("site com CNPJ, endereço, contato, política e termos: legal ok", () => {
  const r = roda({
    "index.html": '<html><body>CNPJ 12.345.678/0001-90 · Rua X, CEP 88000-000 · <a href="mailto:a@b.com">contato</a> · <a href="/privacidade">Privacidade</a> · <a href="/termos">Termos</a><form><input name=nome></form></body></html>',
  });
  assert.equal(r.nivel("legal:id"), "ok");
  assert.equal(r.nivel("legal:termos"), "ok");
  assert.equal(r.nivel("lgpd:politica"), "ok");
});

test("termos que abrem na própria página contam; termo de busca não", () => {
  const de = (a) => roda({ "loja.html": `<html><body><button>adicionar ao carrinho</button>${a}</body></html>` }, { pagamento: true }).nivel("legal:termos");
  assert.equal(de('<a href="/#termos">Termos</a>'), "ok"); assert.equal(de('<a href="#terms">Terms</a>'), "ok");
  assert.equal(de("<p>Veja os termos mais buscados #termos</p>"), "avisa");
});

test("e-mail sozinho na URL não é cobrado (comum e legítimo)", () => {
  const r = roda({
    "pagina.html": "<html><body><form><input name=x></form></body></html>",
    "news.js": 'const u = "https://x.com/lista?email=" + email;',
  });
  assert.equal(r.nivel("lgpd:dado"), "ok");
});

test("a palavra numa mensagem não é dado; o valor dentro do log é", () => {
  const nivel = (linha, f = "srv.js") => roda({ "pagina.html": "<html><body><form><input name=x></form></body></html>", [f]: linha }).nivel("lgpd:dado");
  for (const l of ["console.log('Dados completos (nome, CPF válido, e-mail).');", 'console.error("link de senha não enviado:", e.message);', 'const u = "https://mapa.com/v1?api_key=" + CHAVE;'])
    assert.equal(nivel(l), "ok", l);
  for (const l of ["console.log(`novo cliente ${cliente.cpf}`);", 'console.log("cpf: " + doc);', "console.log(senha);"])
    assert.equal(nivel(l), "avisa", l);
  assert.equal(nivel('print(f"cliente {cpf}")', "srv.py"), "avisa");
});

test("rota de política e termos montada pelo código conta; dizer se guardou não mostra o segredo", () => {
  const r = roda({ "src/Rodape.tsx": 'export const R = () => <form><a href={link("termos")}>{ui.t}</a><a href={link("privacidade")}>{ui.p}</a></form>;', "srv.js": "console.log(`Chave: ${guarda('X', secret) ? \"ok\" : \"FALHOU\"}`);" });
  assert.equal(r.nivel("lgpd:politica"), "ok");
  assert.notEqual(r.nivel("legal:termos"), "avisa");
  assert.equal(r.nivel("lgpd:dado"), "ok");
});

test("a palavra solta não vale como página de política", () => {
  const r = roda({ "src/App.tsx": 'const filtro = { "termos": ["a"], "privacy": "public" }; export const A = () => <form><input name="email" /></form>;' });
  assert.equal(r.nivel("lgpd:politica"), "avisa");
});

test("página que não vende nem coleta: só diz que mostra quem responde quando mostra", () => {
  const vazia = roda({ "index.html": '<!doctype html><html lang="pt-BR"><head><title>Oi</title></head><body><h1>Oi</h1></body></html>' });
  assert.equal(vazia.item("legal:id"), undefined, "sem identificação na página não existe certo para dar");
  const comContato = roda({ "index.html": '<!doctype html><html lang="pt-BR"><body><h1>Oi</h1><a href="mailto:a@b.com">contato</a></body></html>' });
  assert.equal(comContato.nivel("legal:id"), "ok");
});

test("rastreador do LinkedIn: o de verdade conta; a regra copiada num pacote montado, não", () => {
  const politica = { "privacidade.html": "<html><body>Política de privacidade.</body></html>" };
  const real = roda({ ...politica, "app.js": '_linkedin_partner_id = "12345";' });
  assert.equal(real.nivel("lgpd:cookie"), "avisa");
  const fs = [String.raw`var r=/snap\.licdn\.com|_linkedin_partner_id\s*=/i;`, String.raw`var r=/snap\.licdn\.com|_linkedin_partner/i;`];
  for (const js of fs) assert.equal(roda({ "pacote.js": js }).itens.length, 0, js);
});

test("QR das duas etapas e senha mostrada por programa de terminal não são vazamento", () => {
  const f = "<form><input type=email></form>", linha = 'console.log(`senha: ${senha}`)';
  assert.equal(roda({ "a.html": f, "src/totp.ts": "export const u = (s, c, i) => `otpauth://totp/${encodeURIComponent(`${i}:${c}`)}?secret=${s}&issuer=${i}`;", "scripts/demo.ts": linha }).nivel("lgpd:dado"), "ok");
  assert.equal(roda({ "a.html": f, "src/entra.ts": linha }).nivel("lgpd:dado"), "avisa");
  assert.equal(roda({ "a.html": f, "scripts/x.ts": "fetch(`https://a.com/?senha=${senha}`)" }).nivel("lgpd:dado"), "avisa", "na URL conta em qualquer lugar");
});
