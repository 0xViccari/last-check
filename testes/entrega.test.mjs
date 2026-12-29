// A folha de entrega vai para as mãos de um cliente: ela não pode sair com falha grave, prometer segurança nem mostrar coisa de dentro do projeto.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { folhaDeEntrega, impede } from "../lib/entrega.mjs";

const PROG = fileURLToPath(new URL("../security-test.mjs", import.meta.url));
function limpa() {
  const r = new Relatorio();
  r.nota("Segredos", "chave", "Nenhuma chave no código", "ok", "lib/interno.ts");
  r.nota("Injeção", "x", "Consulta com texto solto", "avisa", "src/rota-secreta.ts:42", "Use parâmetro em `db.query`.");
  return r.itens;
}
/** Projeto de verdade numa pasta, com a chave montada aqui para este arquivo não ser acusado. */
function pasta(arquivos) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "entrega-"));
  for (const [f, s] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s); }
  return d;
}
const roda = (d, ...a) => { const r = spawnSync(process.execPath, [PROG, "--lang=pt", ...a], { cwd: d, encoding: "utf8" }); return { cod: r.status, tudo: r.stdout + r.stderr }; };

test("mostra o que é do cliente, o que está aberto e o que foi conferido, sem caminho de arquivo nem conserto técnico", () => {
  opcoes.en = false;
  const h = folhaDeEntrega({ nome: "loja", itens: limpa(), cliente: "Padaria Sol", por: "Ana", quando: new Date("2026-12-29T12:00:00Z") });
  for (const x of ["O que é seu", "Domínio", "Ainda em aberto", "Consulta com texto solto", "Nenhuma chave no código", 'value="Padaria Sol"', 'value="Ana"', "29 de dezembro de 2026"]) assert.ok(h.includes(x), x);
  assert.doesNotMatch(h, /rota-secreta|interno\.ts|db\.query/);
  assert.match(h, /Só o código\. O site no ar não entrou/);
});

test("não promete segurança, não roda script e não busca nada fora", () => {
  for (const en of [false, true]) {
    opcoes.en = en;
    const h = folhaDeEntrega({ nome: "loja", itens: limpa(), noAr: ["https://loja.com"] });
    assert.doesNotMatch(h.split("<body>")[1], /100%|está seguro|totalmente segur|is secure|fully secure/i);
    assert.doesNotMatch(h, /<script|src=|<link|@import|url\(/i);
    assert.match(h, en ? /does not guarantee/ : /Não garante/);
  }
  opcoes.en = false;
});

test("nome, cliente e motivo com HTML viram texto", () => {
  const mau = '"><img src=x onerror=alert(1)>';
  const h = folhaDeEntrega({ nome: mau, itens: limpa(), cliente: mau, por: mau, aceitos: [mau] });
  assert.doesNotMatch(h, /<img/);
});

test("falha grave impede, também a que ficou guardada na linha de base", () => {
  assert.equal(impede(limpa()).length, 0);
  assert.equal(impede([{ nivel: "trava" }, { nivel: "antiga", era: "trava" }, { nivel: "antiga", era: "avisa" }]).length, 2);
  assert.throws(() => folhaDeEntrega({ nome: "x", itens: [{ nivel: "antiga", era: "trava", item: "a", grupo: "b" }] }));
});

test("no terminal: projeto com chave no código sai com 1 e sem folha; projeto limpo grava a folha", () => {
  const chave = `sk_${"live"}_${"4eC39HqLyjWDarjtT1zdp7dcAbCdEf"}`, ruim = pasta({ "package.json": "{}", "pago.js": `const stripe = "${chave}";\n` });
  const r = roda(ruim, "--entrega");
  assert.equal(r.cod, 1); assert.match(r.tudo, /A folha de entrega não saiu/); assert.ok(!fs.existsSync(path.join(ruim, "folha-de-entrega.html")));
  // Guardar a falha na linha de base não libera a folha.
  roda(ruim, "--linha-de-base");
  const de = roda(ruim, "--entrega");
  assert.equal(de.cod, 1); assert.ok(!fs.existsSync(path.join(ruim, "folha-de-entrega.html")));

  const bom = pasta({ "LEIA.md": "# Oi\n", "conta.js": "export const soma = (a, b) => a + b;\n" }), b = roda(bom, "--entrega", "--cliente", "Padaria Sol", "--por=Ana");
  assert.equal(b.cod, 0, b.tudo); assert.match(fs.readFileSync(path.join(bom, "folha-de-entrega.html"), "utf8"), /Padaria Sol/);
  for (const d of [ruim, bom]) fs.rmSync(d, { recursive: true, force: true });
});

test("conferência pela metade não vira folha, e --cliente sozinho avisa em vez de sumir", () => {
  const d = pasta({ "a.js": "1;\n" });
  for (const a of [["--entrega", "--offline"], ["--entrega", "--so=seguranca"], ["--entrega", "https://exemplo.com"], ["--cliente=Ana"]]) assert.equal(roda(d, ...a).cod, 2, a.join(" "));
  fs.rmSync(d, { recursive: true, force: true });
});
