import assert from "node:assert/strict";
import { test } from "node:test";
import { Relatorio, opcoes } from "../lib/base.mjs";
import { corrigida, dependencias, LEITORES, maior } from "../lib/dependencias.mjs";

const le = (f, s) => LEITORES.find(([re]) => re.test(f))[2](typeof s === "string" ? s : JSON.stringify(s)).map((x) => `${x.n}@${x.v}`);
test("lê o arquivo de trava de cada linguagem e deixa de fora o que é só de desenvolvimento", () => {
  assert.deepEqual(le("package-lock.json", { packages: { "": {}, "node_modules/a": { version: "1.0.0" }, "node_modules/b": { version: "2.0.0", dev: true }, "node_modules/a/node_modules/@x/c": { version: "3.0.0" } } }), ["a@1.0.0", "@x/c@3.0.0"]);
  const p = "lockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    dependencies:\n      a:\n        specifier: ^1\n        version: 1.0.0(react@19.0.0)\n    devDependencies:\n      z:\n        specifier: ^9\n        version: 9.0.0\n\npackages:\n\n  a@1.0.0:\n    resolution: {integrity: x}\n\nsnapshots:\n\n  a@1.0.0(react@19.0.0):\n    dependencies:\n      '@x/c': 3.0.0\n      react: 19.0.0\n\n  '@x/c@3.0.0': {}\n\n  react@19.0.0: {}\n\n  z@9.0.0: {}\n";
  assert.deepEqual(le("pnpm-lock.yaml", p).sort(), ["@x/c@3.0.0", "a@1.0.0", "react@19.0.0"]);
  assert.deepEqual(le("pnpm-lock.yaml", p.replaceAll("\n", "\r\n")).sort(), ["@x/c@3.0.0", "a@1.0.0", "react@19.0.0"]);
  assert.deepEqual(le("yarn.lock", 'a@^1.0.0, a@^1.1.0:\n  version "1.2.0"\n\n"@x/c@npm:^3":\n  version: 3.0.0\n'), ["a@1.2.0", "@x/c@3.0.0"]);
  assert.deepEqual(le("composer.lock", { packages: [{ name: "a/b", version: "v1.2.3" }], "packages-dev": [{ name: "z/z", version: "1.0.0" }] }), ["a/b@1.2.3"]);
  assert.deepEqual(le("requirements.txt", "Django==4.0  # x\nuvicorn[standard]==0.30.1\nsolto>=1\n"), ["Django@4.0", "uvicorn@0.30.1"]);
  assert.deepEqual(le("poetry.lock", '[[package]]\nname = "a"\nversion = "1.0"\ngroups = ["main"]\n\n[[package]]\nname = "z"\nversion = "9.0"\ngroups = ["dev"]\n'), ["a@1.0"]);
  assert.deepEqual(le("go.mod", "module x\n\nrequire (\n\tgolang.org/x/crypto v0.1.0\n\tgithub.com/a/b v2.0.0+incompatible // indirect\n)\n"), ["golang.org/x/crypto@0.1.0", "github.com/a/b@2.0.0"]);
  assert.deepEqual(le("Gemfile.lock", "GEM\n  specs:\n    rails (6.0.0)\n      actionpack (= 6.0.0)\n"), ["rails@6.0.0"]);
  assert.deepEqual(le("Cargo.lock", '[[package]]\nname = "eu"\nversion = "0.1.0"\n\n[[package]]\nname = "a"\nversion = "1.0.0"\nsource = "registry+https://x"\n'), ["a@1.0.0"]);
  assert.deepEqual(le("pubspec.lock", 'packages:\n  http:\n    dependency: "direct main"\n    description:\n      name: http\n    source: hosted\n    version: "0.13.0"\n'), ["http@0.13.0"]);
  assert.deepEqual(le("packages.lock.json", { dependencies: { net10: { "A.B": { resolved: "1.0.0" }, projeto: { type: "Project" } } } }), ["A.B@1.0.0"]);
});
test("compara versão por número e escolhe a menor que corrige tudo", () => {
  assert.ok(maior("1.10.0", "1.9.9") && !maior("1.0.0", "1.0.0"));
  const v = (...f) => ({ affected: [{ package: { name: "a" }, ranges: f.map((x) => ({ events: [{ introduced: "0" }, { fixed: x }] })) }] });
  assert.equal(corrigida([v("1.2.0", "2.0.0"), v("1.3.1")], "a", "1.1.0"), "1.3.1");
  assert.equal(corrigida([v("1.2.0"), v()], "a", "1.1.0"), null);
});

const base = (falhas) => async (u, o) => {
  if (u.endsWith("querybatch")) return Response.json({ results: JSON.parse(o.body).queries.map((q) => (falhas[q.package.name] ? { vulns: [{ id: `G-${q.package.name}` }] } : {})) });
  const n = u.split("G-")[1]; return Response.json({ id: `G-${n}`, ...falhas[n] });
};
const grave = (n) => ({ database_specific: { severity: "HIGH" }, affected: [{ package: { name: n }, ranges: [{ events: [{ fixed: "2.0.0" }] }] }] });
const proj = (arq) => ({ arquivos: Object.keys(arq), le: (f) => arq[f], json: (f) => JSON.parse(arq[f]), tem: (re) => Object.keys(arq).some((f) => re.test(f)) });
const roda = async (arq, falhas, cfg = {}, op = {}) => { opcoes.en = false; const r = new Relatorio(); await dependencias(proj(arq), cfg, r, { busca: base(falhas), ...op }); return r.itens; };
const LOCK = { "package-lock.json": JSON.stringify({ packages: { "node_modules/a": { version: "1.0.0" }, "node_modules/b": { version: "1.0.0" } } }) };

test("falha alta trava e mostra para onde ir; menor avisa; aceita com motivo passa; retirada não conta", async () => {
  const [x] = await roda(LOCK, { a: grave("a") });
  assert.equal(x.nivel, "trava"); assert.match(x.detalhe, /a 1\.0\.0 → 2\.0\.0/);
  assert.equal((await roda(LOCK, { a: { ...grave("a"), database_specific: { severity: "MODERATE" } } }))[0].nivel, "avisa");
  assert.equal((await roda(LOCK, { a: grave("a") }, { dependenciasAceitas: { a: "não usamos a parte com falha" } }))[0].nivel, "ok");
  assert.match((await roda(LOCK, { a: grave("a") }, { dependenciasAceitas: { a: "não usamos a parte com falha" } }))[0].item, /fora o que você aceitou: a /);
  assert.equal((await roda(LOCK, { a: { ...grave("a"), withdrawn: "2026-01-01" } }))[0].nivel, "ok");
});
test("onde não dá para separar o que é de desenvolvimento, falha alta avisa em vez de travar", async () => assert.equal((await roda({ "yarn.lock": 'a@^1:\n  version "1.0.0"\n' }, { a: grave("a") }))[0].nivel, "avisa"));
test("base fora do ar e arquivo quebrado viram aviso, nunca aprovação", async () => {
  assert.equal((await roda(LOCK, {}, {}, { busca: async () => { throw new Error("rede"); } }))[0].nivel, "avisa");
  assert.equal((await roda({ "composer.lock": "{quebrado" }, {}))[0].nivel, "avisa");
  assert.equal((await roda(LOCK, {}, {}, { semRede: true }))[0].nivel, "avisa");
});
test("lista de pacotes sem trava avisa; trava numa pasta de cima vale", async () => {
  const P = JSON.stringify({ dependencies: { a: "^1" } });
  assert.equal((await roda({ "package.json": P }, {}))[0].id, "sem-trava:package.json");
  assert.ok(!(await roda({ ...LOCK, "apps/web/package.json": P }, {})).some((i) => i.id.startsWith("sem-trava")));
});
