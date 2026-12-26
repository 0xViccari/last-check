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

test("e-mail sozinho na URL não é cobrado (comum e legítimo)", () => {
  const r = roda({
    "pagina.html": "<html><body><form><input name=x></form></body></html>",
    "news.js": 'const u = "https://x.com/lista?email=" + email;',
  });
  assert.equal(r.nivel("lgpd:dado"), "ok");
});
