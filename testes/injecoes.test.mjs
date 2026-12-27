import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Projeto, Relatorio } from "../lib/base.mjs";
import { injecoes } from "../lib/injecoes.mjs";
import { projeto } from "./ajuda.mjs";

/** Monta um projeto com os arquivos dados, roda só a parte de injeção e devolve os ids achados. */
function roda(arquivos, cfg = {}) {
  opcoes.en = false;
  const p = projeto(arquivos, { git: false });
  try {
    const rel = new Relatorio();
    injecoes(new Projeto(p.raiz), cfg, rel);
    return { ids: rel.itens.map((i) => i.id), itens: rel.itens, item: (id) => rel.itens.find((i) => i.id === id) };
  } finally { p.fim(); }
}

test("acha cada tipo de injeção, uma vez por linha", () => {
  const r = roda({
    "api.js": [
      "export function busca(req, res) {",
      "  db.query(`SELECT * FROM u WHERE nome = '${req.query.nome}'`);", // sql
      "  execSync('convert ' + req.body.arquivo);", // comando
      "  fs.readFile(req.params.caminho, cb);", // arquivo
      "  fetch(req.query.url).then(ok);", // endereco
      "  el.innerHTML = req.body.texto;", // html
      "}",
      "eval(nomeDoModulo);", // codigo: não exige dado de fora
    ].join("\n"),
  });
  for (const k of ["sql", "comando", "arquivo", "endereco", "html", "codigo"]) {
    assert.ok(r.ids.some((id) => id.startsWith(`inj:api.js`) && r.item(id)), k);
  }
  // Consulta e comando com o pedido escrito dentro do texto são erro certo; nos outros a proteção pode estar em outro lugar.
  assert.deepEqual(r.itens.filter((i) => i.nivel === "trava").map((i) => i.id), ["inj:api.js:2", "inj:api.js:3"]);
  assert.ok(r.itens.every((i) => i.detalhe.startsWith("api.js:")), "aponta arquivo e linha");
});

test("código seguro não vira alarme", () => {
  const r = roda({
    "ok.js": [
      "db.query('SELECT * FROM u WHERE id = $1', [req.params.id]);", // com parâmetro
      "db.query(`SELECT * FROM paises WHERE ativo = true`);", // sem dado de fora
      "execFile('git', ['log', '--oneline']);", // lista, sem shell",
      "fetch('https://api.interna/precos');", // endereço fixo
      "el.textContent = req.body.texto;", // texto, não HTML
      "const base = fs.readFileSync(path.join(PASTA, path.basename(req.query.f)));", // tem guarda de caminho
    ].join("\n"),
  });
  assert.deepEqual(r.ids, ["injecao"]);
  assert.equal(r.item("injecao").nivel, "ok");
});

test("exemplo, teste e comentário não contam", () => {
  const r = roda({
    "exemplos/mau.js": "db.query(`... ${req.query.x}`);",
    "src/x.test.js": "db.query(`... ${req.body.x}`);",
    "src/y.js": "// db.query(`... ${req.query.x}`)  (anotação, não roda)",
  });
  assert.deepEqual(r.ids, ["injecao"]);
});

test("o que já foi aceito some, por linha ou por arquivo", () => {
  const arq = { "a.js": "fetch(req.query.url);\nel.innerHTML = req.body.t;" };
  assert.equal(roda(arq, { aceitos: { "inj:a.js:1": "lista de destinos conferida no teste t.js" } }).ids.filter((id) => id.startsWith("inj:a.js:1")).length, 0);
  assert.deepEqual(roda(arq, { aceitos: { "inj:a.js": "arquivo de proxy interno, coberto por teste" } }).ids, ["injecao"]);
});

test("arquivo gigante ou linha gigante não trava a conferência", () => {
  const r = roda({ "g.js": `db.query(\`\${req.query.x}\`);\n${"a".repeat(300000)}\n${"x = y + ".repeat(60000)}z` });
  assert.ok(r.ids.includes("inj:g.js:1"));
});

test("o corpo que vai junto não é o destino; o endereço e o caminho são", () => {
  const acha = (linha) => { const p = projeto({ "a.js": linha }); try { return p.roda("--sem-historico").itens.some((i) => i.id.startsWith("inj:")); } finally { p.fim(); } };
  for (const l of [
    'r = await env.MOTOR.fetch(new Request(`${motor}/api/vale`, { method: "POST", body: request.body }));',
    "fs.writeFileSync(destino, JSON.stringify(req.body, null, 2));",
    'await fetch(`${URL}/ligar${process.argv.includes("--ia") ? "?ia" : ""}`);',
  ]) assert.equal(acha(l), false, l);
  for (const l of [
    "await fetch(req.query.url);",
    "await fetch(BASE); await fetch(req.query.url);",
    "await fetch(new Request(`https://${req.query.host}/a`, { method: 'POST' }));",
    "fs.readFileSync('./dados/' + req.params.nome, 'utf8');",
  ]) assert.equal(acha(l), true, l);
});

test("servidor MCP: argumento de ferramenta virando comando é dado de fora", () => {
  const topo = 'import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";';
  const r = roda({
    "mcp.js": [topo, "server.tool('chave', forma, async ({ comment }) => {", "  execSync(`ssh-keygen -C \"${comment}\"`);", "  execSync('git log ' + ramo);", "});"].join("\n"),
    // argumentos em lista, comando fixo e a mesma linha fora de um servidor MCP: nada a dizer
    "bom.js": [topo, "execFileSync('ssh-keygen', ['-C', `${comment}`]);", "execSync('git status');"].join("\n"),
    "montar.js": "execSync(`git tag v${versao}`);",
  });
  assert.deepEqual(r.ids.sort(), ["inj:mcp.js:3", "inj:mcp.js:4"]);
});
