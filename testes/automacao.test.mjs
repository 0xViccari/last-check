// As conferências das automações do GitHub: cada uma tem o par certo, que não pode ser acusado.
import assert from "node:assert/strict";
import { test } from "node:test";
import { acoes, acoesComFalha, automacao, codigoDeEstranho, pega } from "../lib/automacao.mjs";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { FALHA } from "../lib/falhas.mjs";
import { projeto } from "./ajuda.mjs";

opcoes.en = false;
const A = ".github/workflows/a.yml", SHA = "0123456789abcdef0123456789abcdef01234567";
const proj = (arquivos) => ({ arquivos: Object.keys(arquivos), le: (f) => arquivos[f], json: (f) => { try { return JSON.parse(arquivos[f]); } catch { return null; } } });
const roda = (arquivos, cfg = {}) => { const rel = new Relatorio(); automacao(proj(typeof arquivos === "string" ? { [A]: arquivos } : arquivos), cfg, rel); return rel.itens; };
const nivel = (itens, id) => itens.find((i) => i.id === id)?.nivel;
const passo = (gatilho, ...linhas) => `on: ${gatilho}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n${linhas.map((l) => `      ${l}`).join("\n")}\n`;

const PARES = [
  // Texto de estranho
  ["ci-texto", "trava", passo("issues", "- run: echo \"${{ github.event.issue.title }}\""), passo("issues", "- run: echo \"$T\"", "  env:", "    T: ${{ github.event.issue.title }}")],
  ["ci-texto", "trava", passo("issue_comment", "- uses: actions/github-script@v8", "  with:", "    script: |", "      const x = `${{ github.event.comment.body }}`"), passo("issue_comment", "- uses: actions/github-script@v8", "  with:", "    script: |", "      const x = ${{ toJSON(github.event.comment.body) }}")],
  ["ci-texto", "trava", passo("issue_comment", "- run: echo ${{ github.event.comment.body || 'nada' }}"), passo("issue_comment", "- run: echo ${{ contains(github.event.comment.body, '/publica') }}", "- run: echo ${{ github.event.issue.title == 'x' }}")],
  ["ci-texto", "trava", passo("workflow_run", "- run: git checkout ${{ github.event.workflow_run.head_branch }}"), passo("workflow_run", "- run: git checkout ${{ github.event.workflow_run.head_sha }}")],
  // No pull_request comum o GitHub já tira as chaves: avisa, não trava.
  ["ci-texto", "avisa", passo("pull_request", "- run: echo ${{ github.head_ref }}"), passo("pull_request", "- run: echo ${{ github.sha }}")],
  ["ci-mensagem", "avisa", passo("push", "- run: echo \"${{ github.event.head_commit.message }}\""), passo("push", "- run: echo ${{ github.event.head_commit.id }}", "- if: contains(github.event.head_commit.message, 'x')", "  run: date")],
  // Código de estranho
  ["ci-alvo", "trava", passo("pull_request_target", "- uses: actions/checkout@v4.2.2", "  with:", "    ref: ${{ github.event.pull_request.head.sha }}", "- run: npm test"), passo("pull_request_target", "- uses: actions/checkout@v4.2.2", "- run: npm test")],
  ["ci-alvo", "trava", passo("pull_request_target", "- uses: actions/checkout@v7", "  with:", "    ref: ${{ github.event.pull_request.head.sha }}", "    allow-unsafe-pr-checkout: true"), passo("pull_request", "- uses: actions/checkout@v7", "  with:", "    ref: ${{ github.event.pull_request.head.sha }}")],
  ["ci-alvo", "trava", passo("pull_request_target", "- run: |", "    gh pr checkout 1", "    npm test"), passo("pull_request_target", "- run: gh pr edit 1 --add-label x")],
  ["ci-alvo", "trava", passo("issue_comment", "- run: gh pr checkout ${{ github.event.issue.number }} && npm test"), passo("issue_comment", "- if: github.event.comment.author_association == 'OWNER'", "  run: gh pr checkout ${{ github.event.issue.number }} && npm test")],
  ["ci-alvo", "trava", `permissions:\n  contents: write\n${passo("issue_comment", "- run: gh pr checkout 1")}`, passo("pull_request_target", "- if: github.event.label.name == 'pode testar'", "  uses: actions/checkout@v4.2.2", "  with:", "    ref: ${{ github.event.pull_request.head.sha }}")],
  ["ci-alvo", "trava", passo("pull_request_target", `- uses: actions/checkout@${SHA} # v5.0.1`, "  with:", "    ref: ${{ github.head_ref }}"), passo("pull_request_target", "- if: github.event.pull_request.head.repo.full_name == github.repository", "  uses: actions/checkout@v4.2.2", "  with:", "    ref: ${{ github.event.pull_request.head.sha }}")],
  ["ci-recusa", "avisa", passo("pull_request_target", "- uses: actions/checkout@v4", "  with:", "    ref: ${{ github.event.pull_request.head.sha }}"), passo("pull_request_target", "- uses: actions/checkout@v4")],
  ["ci-recusa", "avisa", passo("pull_request_target", `- uses: actions/checkout@${SHA} # v5.1.0`, "  with:", "    ref: ${{ github.event.pull_request.head.sha }}"), passo("pull_request", "- uses: actions/checkout@v4")],
  // Só buscar o PR para comparar não roda nada; escrever o nome de quem pediu não confere nada.
  ["ci-alvo", "trava", passo("pull_request_target", "- run: |", "    git fetch origin pull/1/head:pr", "    git checkout pr && npm test"), passo("pull_request_target", "- run: |", "    git fetch origin pull/1/head:pr", "    git diff main..pr --stat")],
  ["ci-alvo", "trava", passo("pull_request_target", "- run: echo \"PR de ${{ github.actor }}\"", "- uses: actions/checkout@v4.2.2", "  with:", "    ref: ${{ github.event.pull_request.head.sha }}"), passo("pull_request_target", "- if: github.actor == 'fulana'", "  uses: actions/checkout@v4.2.2", "  with:", "    ref: ${{ github.event.pull_request.head.sha }}")],
  ["ci-alvo", "trava", passo("issue_comment", "- uses: actions/checkout@v7", "  with:", "    ref: refs/pull/${{ github.event.issue.number }}/merge"), passo("[pull_request, issue_comment]", "- if: github.event_name == 'pull_request'", "  uses: actions/checkout@v4.2.2", "  with:", "    ref: ${{ github.event.pull_request.head.sha }}")],
  // Pular o robô não é conferir quem pede; só aceitar o próprio repositório, sim.
  ["ci-alvo", "trava", passo("pull_request_target", "- if: github.actor != 'dependabot[bot]' && !contains(github.event.pull_request.labels.*.name, 'pula')", "  uses: actions/checkout@v4.2.2", "  with:", "    ref: ${{ github.event.pull_request.head.sha }}"), passo("pull_request_target", "- if: github.event.pull_request.head.repo.full_name == github.event.pull_request.base.repo.full_name", "  uses: actions/checkout@v4.2.2", "  with:", "    ref: ${{ github.event.pull_request.head.sha }}")],
  ["ci-texto", "trava", passo("issues", "- run: echo ${{ github.event.issue.body && github.event.issue.title }}"), passo("issues", "- run: echo \"${{ !github.event.issue.body && 'vazia' || 'ok' }} ${{ github.event.issue.title && 'tem' }}\"")],
  // `#` dentro de um bloco ou de aspas é texto; `script` dentro de `env:` é nome de variável
  ["ci-texto", "trava", passo("issues", "- run: |", "    echo \"Issue #${{ github.event.issue.number }}: ${{ github.event.issue.title }}\""), passo("issues", "- env:", "    script: ${{ github.event.issue.title }}", "    run: ${{ github.event.issue.title }}", "  run: echo \"$script\"")],
  ["ci-texto", "trava", passo("issues", "- run: \"echo '#1 ${{ github.event.issue.title }}'\""), passo("issues", "- run: echo ${{ contains(github.event.issue.title, 'fix(api)') }} ${{ contains(fromJSON('[\"a\"]'), github.event.issue.title) }}")],
  // Senha, condição, chaves
  ["ci-senha", "trava", "on: push\njobs:\n  a:\n    container:\n      image: x/y:1\n      credentials:\n        username: eu\n        password: troque123\n", "on: push\njobs:\n  a:\n    container:\n      image: x/y:1\n      credentials:\n        username: eu\n        password: ${{ secrets.SENHA }}\n    env:\n      password: nome-do-campo\n"],
  ["ci-condicao", "avisa", passo("push", "- if: ${{ github.ref == 'refs/heads/main' }} && success()", "  run: date"), passo("push", "- if: ${{ github.ref == 'refs/heads/main' && success() }}", "  run: date")],
  ["ci-condicao", "avisa", passo("push", "- if: |", "    ${{ github.ref == 'refs/heads/main' }}", "  run: date"), passo("push", "- if: |", "    github.ref == 'refs/heads/main' &&", "    success()", "  run: date", "- if: >-", "    ${{ github.ref == 'x' }}", "  run: date", "- if: \"${{ always() }}\"", "  run: date", "- if: &regra ${{ github.ref == 'x' }}", "  run: date", "- if: *regra", "  run: date", "- if: >", "    ${{ github.ref == 'x' }}", "  run: date", "- if: ${{ contains(fromJSON('{\"a\":{\"b\":1}}'), 'x') }}", "  run: date")],
  ["ci-condicao", "avisa", passo("push", "- if: steps.x.outputs.y == '${{ matrix.z }}'", "  run: date"), passo("push", "- if: steps.x.outputs.y == matrix.z", "  run: date")],
  ["ci-texto", "trava", passo("issues", "- run: echo \"${{ format('{0}!', github.event.issue.title) }}\""), passo("issues", "- run: echo \"${{ format('{0}!', github.event.issue.number) }}\"")],
  ["ci-contem", "avisa", passo("push", "- if: contains('refs/heads/main refs/heads/develop', github.ref)", "  run: date"), passo("push", "- if: contains(fromJSON('[\"refs/heads/main\"]'), github.ref)", "  run: date", "- if: contains(github.ref, 'release')", "  run: date")],
  ["ci-chaves", "avisa", passo("push", "- run: ./x", "  env:", "    TUDO: ${{ toJSON(secrets) }}"), passo("push", "- run: ./x", "  env:", "    UMA: ${{ secrets.UMA }}", "    MAPA: ${{ toJSON(matrix) }}")],
  ["ci-robo", "avisa", passo("pull_request_target", "- if: github.actor == 'dependabot[bot]'", "  run: gh pr merge --auto 1"), passo("pull_request_target", "- if: github.event.pull_request.user.login == 'dependabot[bot]'", "  run: gh pr merge --auto 1")],
  ["ci-robo", "avisa", passo("pull_request_target", "- if: \"'renovate[bot]' == github.actor\"", "  run: gh pr review --approve 1"), passo("pull_request_target", "- if: github.event.pull_request.user.login == 'dependabot[bot]' && github.actor == 'dependabot[bot]'", "  run: gh pr review --approve 1")],
  ["ci-robo", "avisa", passo("pull_request", "- if: github.actor == 'dependabot[bot]'", "  run: gh pr merge --auto 1"), passo("pull_request", "- if: github.actor != 'dependabot[bot]'", "  run: npm test", "- if: github.actor == 'dependabot[bot]'", "  run: npm test")],
  ["ci-antigo", "avisa", "on: push\nenv:\n  ACTIONS_ALLOW_UNSECURE_COMMANDS: true\n", "on: push\nenv:\n  ACTIONS_ALLOW_UNSECURE_COMMANDS: false\n"],
  // Etiqueta que muda de lugar
  ["ci-etiqueta", "avisa", passo("push", "- uses: alguem/publica@v2", "  with:", "    token: ${{ secrets.NPM }}"), passo("push", `- uses: alguem/publica@${SHA} # v2`, "  with:", "    token: ${{ secrets.NPM }}", "- uses: actions/setup-node@v7")],
  ["ci-etiqueta", "avisa", `permissions:\n  id-token: write\n${passo("push", "- uses: alguem/publica@v2")}`, passo("push", "- uses: alguem/publica@v2", "  with:", "    token: ${{ secrets.GITHUB_TOKEN }}")],
];

test("acusa o errado e deixa passar o certo", () => {
  for (const [id, n, ruim, bom] of PARES) {
    assert.equal(nivel(roda(ruim), id), n, `${id} não acusou:\n${ruim}`);
    assert.ok([undefined, "ok"].includes(nivel(roda(bom), id)), `${id} acusou o certo:\n${bom}`);
    assert.ok(nivel(roda(ruim.replaceAll("\n", "\r\n")), id) === n, `${id} muda com a quebra de linha do Windows`);
    assert.ok(id in FALHA, id);
  }
});

test("comentário não vale, e o que a pessoa aceitou some", () => {
  assert.equal(nivel(roda(passo("issues", "# - run: echo ${{ github.event.issue.title }}", "- run: date")), "ci-texto"), "ok");
  assert.equal(nivel(roda(PARES[0][2], { aceitos: { [`ci-texto:${A}`]: "motivo" } }), "ci-texto"), "ok");
  assert.deepEqual(roda({ "a.yml": PARES[0][2], "docs/.github/workflows/a.yml": PARES[0][2] }), []);
});

test("o arquivo de trava do GitHub resolve a etiqueta, e a ação do próprio dono não conta", () => {
  const ruim = PARES.find(([id]) => id === "ci-etiqueta")[2], trava = "version: 'v0.0.3'\nworkflows:\n  .github/workflows/a.yml:\n    - alguem/publica@v2\n";
  assert.equal(nivel(roda({ [A]: ruim, ".github/workflows/actions.lock": trava }), "ci-etiqueta"), undefined);
  assert.equal(nivel(roda({ [A]: ruim, ".github/workflows/actions.lock": trava.replace("a.yml", "outra.yml") }), "ci-etiqueta"), "avisa");
  for (const r of ['"https://github.com/Alguem/loja"', '"github:alguem/loja"', '"alguem/loja"', '{"type":"git","url":"git+https://github.com/alguem/loja.git"}']) assert.equal(nivel(roda({ [A]: ruim, "package.json": `{"repository":${r}}` }), "ci-etiqueta"), undefined, r);
  assert.equal(nivel(roda({ [A]: ruim, "package.json": '{"repository":"github:outra/loja"}' }), "ci-etiqueta"), "avisa");
  assert.equal(codigoDeEstranho("on: push\n"), null);
});

test("sem dono no package.json, vale o endereço do git", () => {
  const p = projeto({ [A]: PARES.find(([id]) => id === "ci-etiqueta")[2] });
  try {
    assert.equal(p.roda().nivel("ci-etiqueta"), "avisa");
    p.git("remote", "add", "origin", "git@github.com:Alguem/loja.git");
    assert.equal(p.roda().nivel("ci-etiqueta"), undefined);
  } finally { p.fim(); }
});

test("fluxo chamado por outro vale pelo gatilho de quem chama", () => {
  const dentro = passo("\n  workflow_call:", "- run: echo ${{ github.head_ref }}"), chama = (g) => `on: ${g}\njobs:\n  b:\n    uses: ./${A}\n`, B = ".github/workflows/b.yml";
  assert.equal(nivel(roda({ [A]: dentro, [B]: chama("pull_request_target") }), "ci-texto"), "trava");
  assert.equal(nivel(roda({ [A]: dentro, [B]: chama("pull_request") }), "ci-texto"), "avisa");
  assert.equal(nivel(roda({ [A]: dentro.replace("- run: echo", `- uses: ./${A}\n      - run: echo`) }), "ci-texto"), "avisa");
});

test("automação que começa depois de outra só pesa se a outra roda em pull request", () => {
  const depois = (ref) => `on:\n  workflow_run:\n    workflows: ["Testes", Outra]\n    types: [completed]\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@${ref}\n        with:\n          ref: \${{ github.event.workflow_run.head_sha }}\n`;
  const antes = (g) => `name: Testes\non: ${g}\njobs: {}\n`, B = ".github/workflows/b.yml", diz = (a, b) => nivel(roda({ [A]: a, [B]: b }), "ci-alvo");
  assert.equal(diz(depois("v4.2.2"), antes("[push, pull_request]")), "trava");
  assert.equal(diz(depois("v4.2.2"), antes("push")), "ok");
  assert.equal(diz(depois("v4"), antes("pull_request")), "ok"); // o checkout recusa sozinho
  const so = (cond) => diz(depois("v4.2.2").replace("    steps:", `    if: ${cond}\n    steps:`), antes("pull_request"));
  assert.equal(so("github.event.workflow_run.event == 'push'"), "ok");
  assert.equal(so("github.event.workflow_run.head_repository.full_name == github.repository"), "ok");
  assert.equal(so("github.event.workflow_run.event == 'pull_request'"), "trava");
  assert.equal(diz(depois("v4.2.2").replace("          ref:", "          repository: ${{ github.event.workflow_run.head_repository.full_name }}\n          ref:"), antes("pull_request")), "trava");
});

test("a conferência vale para o trabalho dela e para quem espera por ela", () => {
  const baixa = "    steps:\n      - uses: actions/checkout@v4.2.2\n        with:\n          ref: ${{ github.event.pull_request.head.sha }}\n", topo = "on: pull_request_target\njobs:\n";
  const porta = "  porta:\n    environment: revisao\n    steps:\n      - run: date\n";
  assert.equal(codigoDeEstranho(`${topo}  testa:\n${baixa}  publica:\n    needs: testa\n    environment: loja\n    steps:\n      - run: ./x\n`), "trava");
  for (const n of ["porta", "[porta, outra]", "\n      - outra\n      - porta"]) assert.equal(codigoDeEstranho(`${topo}${porta}  testa:\n    needs: ${n}\n${baixa}`), null, n);
  assert.equal(codigoDeEstranho(`${topo}${porta}  meio:\n    needs: porta\n    steps:\n      - run: date\n  testa:\n    needs: meio\n${baixa}`), null);
  assert.equal(codigoDeEstranho(`${topo}  a:\n    needs: b\n${baixa}  b:\n    needs: a\n    steps:\n      - run: date\n`), "trava"); // um espera o outro: não entra em laço
});

test("etiqueta só pesa no trabalho que tem chave, e o cofre inteiro não vai para a casa dos outros", () => {
  const dois = "on: push\njobs:\n  limpa:\n    steps:\n      - uses: alguem/lint@v2\n  publica:\n    steps:\n      - run: ./x\n        env:\n          K: ${{ secrets.NPM }}\n";
  assert.equal(nivel(roda(dois), "ci-etiqueta"), undefined);
  assert.equal(nivel(roda(dois.replace("on: push\n", "on: push\nenv:\n  K: ${{ secrets.NPM }}\n")), "ci-etiqueta"), "avisa");
  assert.equal(nivel(roda(dois.replace("on: push\n", "on: push\npermissions:\n  contents: write\n").replace("  limpa:\n", "  limpa:\n    permissions:\n      contents: read\n")), "ci-etiqueta"), undefined);
  const chama = (de) => `on: push\njobs:\n  b:\n    uses: ${de}/fluxos/.github/workflows/x.yml@${SHA}\n    secrets: inherit\n`, pk = { "package.json": '{"repository":"minha/loja"}' };
  assert.equal(nivel(roda({ [A]: chama("outra"), ...pk }), "ci-chaves"), "avisa");
  assert.equal(nivel(roda({ [A]: chama("minha"), ...pk }), "ci-chaves"), undefined);
  assert.equal(nivel(roda(chama("outra")), "ci-chaves"), undefined); // sem saber de quem é o projeto, não acusa
});

test("lê a versão da etiqueta e a do comentário ao lado do commit", () => {
  const p = proj({ [A]: passo("push", "- uses: a/b@v1.2", `- uses: "c/d/sub@${SHA}" # v3.4.5`, `- uses: e/f@${SHA}`, "- uses: ./local", "- uses: docker://alpine:3") });
  assert.deepEqual(acoes(p).map((a) => [a.n, a.v, a.commit]), [["a/b", "1.2", false], ["c/d", "3.4.5", true], ["e/f", null, true]]);
});

const ficha = (...eventos) => ({ id: "GHSA-x", affected: [{ package: { name: "a/b" }, ranges: [{ type: "ECOSYSTEM", events: eventos }] }], database_specific: { severity: "CRITICAL" } });
test("compara a etiqueta com a faixa da falha sem inventar versão", () => {
  const f = ficha({ introduced: "0" }, { fixed: "46.0.1" });
  assert.equal(pega(f, "a/b", "45"), "46.0.1"); assert.equal(pega(f, "A/B", "45.0.7"), "46.0.1");
  for (const v of ["46", "46.0", "46.0.1", "47"]) assert.equal(pega(f, "a/b", v), null, v);
  const faixa = ficha({ introduced: "4.0.0" }, { fixed: "4.1.3" });
  assert.equal(pega(faixa, "a/b", "4.1.0"), "4.1.3"); assert.equal(pega(faixa, "a/b", "4"), null); assert.equal(pega(faixa, "a/b", "3.9"), null);
  const ate = ficha({ introduced: "0" }, { last_affected: "1.0.5" });
  assert.equal(pega(ate, "a/b", "1.0.5"), ""); assert.equal(pega(ate, "a/b", "1"), null); assert.equal(pega(ate, "a/b", "1.0.6"), null);
  const duas = ficha({ introduced: "0" }, { fixed: "1.2.0" }, { introduced: "2.0.0" }, { fixed: "2.3.0" });
  assert.equal(pega(duas, "a/b", "1.5.0"), null); assert.equal(pega(duas, "a/b", "2.1.0"), "2.3.0");
  const aberta = ficha({ introduced: "2.26.11" }); aberta.affected[0].database_specific = { last_known_affected_version_range: "< 3.0.0" };
  assert.equal(pega(aberta, "a/b", "2.27.0"), ""); assert.equal(pega(aberta, "a/b", "4"), null); assert.equal(pega(aberta, "a/b", "3.0.0"), null);
  assert.equal(pega(ficha({ introduced: "0" }), "a/b", "9"), ""); assert.equal(pega(f, "outra/acao", "1"), null);
});

const comBase = (vulns) => async (_, o) => ({ ok: true, json: async () => ({ vulns: JSON.parse(o.body).package.name === "a/b" ? vulns : [] }) });
const invade = async (uses, busca, op = {}) => { const rel = new Relatorio(); await acoesComFalha(proj({ [A]: passo("push", `- uses: ${uses}`) }), {}, rel, { busca, ...op }); return rel.itens; };
test("ação com falha trava pela etiqueta, avisa pelo commit e diz quando não conferiu", async () => {
  const b = comBase([ficha({ introduced: "0" }, { fixed: "2.0.0" })]);
  const [x] = await invade("a/b@v1", b);
  assert.equal(x.nivel, "trava"); assert.match(x.detalhe, /a\/b@v1 → 2\.0\.0/);
  assert.equal((await invade(`a/b@${SHA} # v1.9.0`, b))[0].nivel, "avisa");
  assert.equal((await invade("a/b@v2", b))[0].nivel, "ok");
  assert.equal((await invade("a/b@v1", comBase([{ ...ficha({ introduced: "0" }), withdrawn: "2026-01-01" }])))[0].nivel, "ok");
  assert.deepEqual(await invade("./local", b), []);
  for (const [busca, op] of [[async () => { throw new Error("rede"); }, {}], [b, { semRede: true }]]) assert.ok((await invade("a/b@v1", busca, op))[0].duvida);
});
test("ação que o GitHub bloqueou é acusada até sem rede", async () => {
  const [x] = await invade("codfish/semantic-release-action@v3", null, { semRede: true });
  assert.equal(x.nivel, "trava"); assert.match(x.detalhe, /bloqueada pelo GitHub/);
});
