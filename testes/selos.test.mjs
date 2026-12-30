// O README é a primeira coisa que alguém vê: selo com "invalid" ou versão velha derruba a confiança no resto.
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { SELOS, selo } from "../docs/selos.mjs";

const le = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8").replaceAll("\r\n", "\n"), { version } = JSON.parse(le("package.json"));

test("cada selo está desenhado com a versão de agora", () => {
  for (const [f, s] of Object.entries(SELOS)) assert.equal(le(`docs/selos/${f}`), selo(s), `${f}: rode node docs/selos.mjs`);
});
test("o README não depende de serviço de fora para os selos, e toda imagem dele existe", () => {
  for (const f of ["README.md", "README.en.md"]) {
    const t = le(f);
    assert.doesNotMatch(t, /img\.shields\.io/, f);
    for (const [, u] of t.matchAll(/(?:!\[[^\]]*\]\(|src(?:set)?=")(?!https?:)([^)"\s]+)/g)) assert.ok(fs.existsSync(new URL(`../${u}`, import.meta.url)), `${f}: falta ${u}`);
    for (const [, v] of t.matchAll(/last-check@v(\d+\.\d+\.\d+)/g)) assert.equal(v, version, `${f}: versão antiga na Action`);
  }
});

test("os números escritos no README são os do código", async () => {
  const { TOTAL } = await import("./confere-portas.mjs"), { PADROES } = await import("../lib/segredos.mjs");
  for (const [f, cenarios, chaves] of [["README.md", /a cada mudança: (\d+)/, /\*\*Segredos:\*\* (\d+) tipos/], ["README.en.md", /on every change: (\d+)/, /(\d+) (?:types|kinds) of key/]]) {
    assert.equal(Number(cenarios.exec(le(f))?.[1]), TOTAL, `${f}: cenários`); assert.equal(Number(chaves.exec(le(f))?.[1]), PADROES.length, `${f}: tipos de chave`);
  }
  assert.match(le("CHANGELOG.md"), new RegExp(`^# Versões\\n\\n## ${version.replaceAll(".", "\\.")}\\n`), "a primeira versão do CHANGELOG é a de agora");
});

test("o motor pronto para o navegador é o desta versão", () => {
  const feito = fs.readFileSync(new URL("../web/pronto/security-test.web.js", import.meta.url), "utf8").slice(0, 200);
  assert.ok(feito.includes(`Last Check ${version} `), "rode node web/monta.mjs antes de lançar");
});
