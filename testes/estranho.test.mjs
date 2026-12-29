// O que chega de um estranho. Cada regra tem o par errado e o certo, e o certo não pode ser acusado.
import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { dominioDe, mesmoDono } from "../lib/donos.mjs";
import { deOndePuxa, estranho, scriptsNoAr, tomados } from "../lib/estranho.mjs";
import { FALHA } from "../lib/falhas.mjs";
import { injecoes } from "../lib/injecoes.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { risco } from "../lib/riscos.mjs";

opcoes.en = false;
const roda = (textos, cfg = {}, tamanhos = {}) => { const rel = new Relatorio(), p = new ProjetoMemoria(textos, { tamanhos }); estranho(p, cfg, rel); injecoes(p, cfg, rel); return rel; };
const nivel = (textos, id, cfg, tamanhos) => roda(textos, cfg, tamanhos).itens.find((i) => i.id === id)?.nivel;
const objeto = (f, s) => roda({ [f]: s }).itens.find((i) => i.regra === "inj:objeto")?.nivel;

test("script de endereço tomado: acusa quem carrega, em qualquer tipo de página", () => {
  const ruins = {
    "index.html": '<script src="https://polyfill.io/v3/polyfill.min.js?features=es6"></script>',
    "app/layout.tsx": '<Script src="https://cdn.polyfill.io/v2/polyfill.min.js" />',
    "docs/index.html": '<link rel="stylesheet" href="//cdn.bootcss.com/font-awesome/4.7.0/css/font-awesome.min.css">',
    "src/carrega.js": "const s = document.createElement('script'); s.src = 'https://cdn.staticfile.org/jquery/3.6.0/jquery.min.js';",
    "vue.config.js": 'const cdn = { js: ["https://cdn.bootcdn.net/ajax/libs/vue/3.2.0/vue.global.js"] };',
    "tema.css": "@import url(https://cdn.staticfile.net/animate.css/4.1.1/animate.min.css);",
    "mkdocs.yml": "extra_javascript:\n  - https://polyfill.io/v3/polyfill.min.js?features=es6\n",
  };
  for (const [f, s] of Object.entries(ruins)) assert.equal(nivel({ [f]: s }, "script-tomado"), "trava", f);
  assert.match(roda({ "index.html": ruins["index.html"] }).itens.find((i) => i.id === "script-tomado").detalhe, /polyfill\.io em index\.html/);
  assert.equal(nivel({ "index.html": ruins["index.html"] }, "script-tomado", { aceitos: { "script-tomado:index.html": "página de aula" } }), undefined);
});
test("citar o nome, bloquear ou comentar não é carregar", () => {
  const bons = {
    "index.html": '<script src="https://cdnjs.cloudflare.com/polyfill/v3/polyfill.min.js"></script><script src="https://cdn.jsdelivr.net/npm/vue@3.2.0/dist/vue.global.js"></script>',
    "blog.html": '<p>Tire o polyfill.io do site. <a href="https://polyfill.io/v3/url-builder/">era aqui</a></p><pre>&lt;script src="https://polyfill.io/v3/polyfill.min.js"&gt;</pre>',
    "bloqueio.js": 'export const RUINS = ["polyfill.io", "bootcss.com", "staticfile.org"]; if (url.includes("polyfill.io")) tira(url);',
    "velho.html": '<!-- <script src="https://polyfill.io/v3/polyfill.min.js"></script> -->',
    "velho.js": '// s.src = "https://polyfill.io/v3/polyfill.min.js";\nconst a = 1;',
    "outro.html": '<script src="https://meupolyfill.io/a.js"></script><script src="https://polyfill.io.exemplo.com/a.js"></script>',
    "testes/pagina.html": '<script src="https://polyfill.io/v3/polyfill.min.js"></script>',
  };
  for (const [f, s] of Object.entries(bons)) assert.equal(nivel({ [f]: s }, "script-tomado"), undefined, f);
});

const REQ = 'import express from "express";\nimport multer from "multer";\n';
test("zip que grava fora da pasta: o nome do arquivo de dentro vai direto para o disco", () => {
  const adm = (meio) => `${REQ}import AdmZip from "adm-zip";\napp.post("/zip", up.single("z"), (req, res) => {\n  const zip = new AdmZip(req.file.buffer);\n  for (const entry of zip.getEntries()) {\n${meio}\n  }\n});`;
  assert.equal(nivel({ "server.js": adm('    fs.writeFileSync(path.join("up", entry.entryName), entry.getData());') }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "server.js": adm('    if (entry.entryName.startsWith("__MACOSX")) continue;\n    const alvo = path.join("up", entry.entryName);\n    fs.writeFileSync(alvo, entry.getData());') }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "server.js": `${REQ}import unzipper from "unzipper";\nreq.pipe(unzipper.Parse()).on("entry", (entry) => { entry.pipe(fs.createWriteStream("up/" + entry.path)); });` }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "api/zip.ts": 'import { unzipSync } from "fflate";\nexport async function POST(req: Request) {\n  const files = unzipSync(new Uint8Array(await req.arrayBuffer()));\n  for (const [nome, dado] of Object.entries(files)) await fs.writeFile(path.join(PASTA, nome), dado);\n}' }, "pacote-fora"), "avisa");
  // Confere a pasta, usa só o nome final, sorteia o nome ou deixa a biblioteca cuidar.
  for (const meio of ['    const alvo = path.resolve("up", entry.entryName);\n    if (!alvo.startsWith(RAIZ + path.sep)) continue;\n    fs.writeFileSync(alvo, entry.getData());', '    fs.writeFileSync(path.join("up", path.basename(entry.entryName)), entry.getData());',
    '    if (entry.entryName.includes("..")) throw new Error("não");\n    fs.writeFileSync(path.join("up", entry.entryName), entry.getData());', '    fs.writeFileSync(path.join("up", crypto.randomUUID()), entry.getData());', '    guarda(entry.entryName, entry.getData());', '    fs.writeFileSync("lista.txt", String(entry.entryName));']) assert.equal(nivel({ "server.js": adm(meio) }, "pacote-fora"), undefined, meio);
  assert.equal(nivel({ "server.js": `${REQ}import JSZip from "jszip";\nconst z = await JSZip.loadAsync(req.file.buffer);\nz.forEach((nome, a) => fs.writeFileSync(path.join("up", nome), a));` }, "pacote-fora"), undefined);
  // Ferramenta do dono, que abre o próprio pacote.
  assert.equal(nivel({ "scripts/baixa.js": 'import AdmZip from "adm-zip";\nfor (const entry of new AdmZip("tema.zip").getEntries()) fs.writeFileSync(path.join("tema", entry.entryName), entry.getData());' }, "pacote-fora"), undefined);
});
test("zip e tar no Python, no PHP e no Go", () => {
  const py = (x) => `import tarfile\nfrom flask import request\n@app.post("/tar")\ndef sobe():\n    f = request.files["f"]\n${x}\n`;
  const TAR = '    with tarfile.open(fileobj=f.stream) as t:\n        t.extractall("up")';
  assert.equal(nivel({ "app.py": py(TAR) }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "app.py": py(TAR.replace('"up"', '"up", filter="data"')) }, "pacote-fora"), undefined);
  assert.equal(nivel({ "app.py": py(`    if zipfile.is_zipfile(f):\n        zipfile.ZipFile(f).extractall("up")\n    t = tarfile.open(fileobj=f)\n    t.extractall("up")`) }, "pacote-fora"), "avisa", "zip e tar no mesmo arquivo");
  assert.equal(nivel({ "app.py": py(`    with tarfile.open(fileobj=f) as t:\n        for m in t.getmembers():\n            if not is_within("up", m.name): abort(400)\n        t.extractall("up")`) }, "pacote-fora"), undefined);
  assert.equal(nivel({ "app.py": py(TAR), ".python-version": "3.14\n" }, "pacote-fora"), undefined);
  assert.equal(nivel({ "app.py": py(TAR), "pyproject.toml": '[project]\nrequires-python = ">=3.12"\n' }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "app.py": py('    zipfile.ZipFile(f).extractall("up")').replace("import tarfile", "import zipfile") }, "pacote-fora"), undefined);
  const zip = (alvo) => py(`    z = zipfile.ZipFile(f)\n    for name in z.namelist():\n        with open(os.path.join("up", ${alvo}), "wb") as s:\n            s.write(z.read(name))`).replace("import tarfile", "import zipfile, os");
  assert.equal(nivel({ "app.py": zip("name") }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "app.py": zip("os.path.basename(name)") }, "pacote-fora"), undefined);
  const php = (nome) => `<?php\n$zip->open($_FILES['z']['tmp_name']);\nfor ($i = 0; $i < $zip->numFiles; $i++) {\n  $nome = $zip->getNameIndex($i);\n  file_put_contents('up/' . ${nome}, $zip->getFromIndex($i));\n}`;
  assert.equal(nivel({ "sobe.php": php("$nome") }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "sobe.php": php("basename($nome)") }, "pacote-fora"), undefined);
  assert.equal(nivel({ "sobe.php": "<?php\n$zip->open($_FILES['z']['tmp_name']);\n$zip->extractTo('up');" }, "pacote-fora"), undefined);
  const go = (x) => `package main\nimport (\n\t"archive/zip"\n\t"net/http"\n)\nfunc sobe(w http.ResponseWriter, r *http.Request) {\n\tfor _, f := range z.File {\n\t\talvo := filepath.Join("up", f.Name)\n${x}\t\tos.Create(alvo)\n\t}\n}`;
  assert.equal(nivel({ "main.go": go("") }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "main.go": go("\t\tif !filepath.IsLocal(f.Name) { continue }\n") }, "pacote-fora"), undefined);
});

test("objeto pronto vindo do pedido trava; assinado, seguro ou do próprio sistema passa", () => {
  const py = (x) => `import pickle, base64, yaml\nfrom flask import request\n@app.get("/")\ndef inicio():\n${x}\n`;
  for (const x of ["    eu = pickle.loads(base64.b64decode(request.cookies.get('eu')))", "    dado = request.data\n    eu = pickle.loads(dado)", "    c = request.cookies['eu']\n    cru = base64.b64decode(c)\n    eu = pickle.loads(cru)", "    cfg = yaml.load(request.data, Loader=yaml.Loader)", "    cfg = yaml.unsafe_load(request.files['c'].read())"]) assert.equal(objeto("app.py", py(x)), "trava", x);
  assert.equal(objeto("api.py", "import pickle\n@app.post('/m')\nasync def modelo(file: UploadFile):\n    dado = await file.read()\n    return pickle.loads(dado).predict()\n"), "trava");
  for (const x of ["    cfg = yaml.load(request.data, Loader=yaml.SafeLoader)", "    cfg = yaml.safe_load(request.data)", "    with open('modelo.pkl', 'rb') as f:\n        m = pickle.load(f)\n    return m.predict(request.json)", "    cru = request.cookies['eu']\n    if not hmac.compare_digest(assina(cru), sig): abort(403)\n    eu = pickle.loads(cru)", "    eu = pickle.loads(cache.get('eu'))\n    x = request.args.get('x')", "    # pickle.loads(request.data)\n    return request.data"]) assert.equal(objeto("app.py", py(x)), undefined, x);
  // A variável de outra função não é esta.
  assert.equal(objeto("app.py", "import pickle\ndef a():\n    dado = request.data\n    return dado\n\ndef b():\n    dado = redis.get('x')\n    return pickle.loads(dado)\n"), undefined);
  assert.equal(objeto("carrinho.php", "<?php\n$c = base64_decode($_COOKIE['carrinho']);\n$itens = unserialize($c);"), "trava");
  assert.equal(objeto("carrinho.php", "<?php\n$itens = unserialize($_COOKIE['c'], ['allowed_classes' => false]);"), undefined);
  assert.equal(objeto("opcao.php", "<?php\n$id = $_GET['id'];\n$o = unserialize($linha['valor']);"), undefined);
  assert.equal(objeto("a.rb", "def show\n  eu = Marshal.load(Base64.decode64(cookies[:eu]))\nend"), "trava");
  assert.equal(objeto("a.js", 'const s = require("node-serialize");\napp.get("/", (req, res) => { const eu = s.unserialize(req.cookies.eu); });'), "trava");
  assert.equal(objeto("a.js", 'import { unserialize } from "php-serialize";\napp.get("/", (req, res) => { const eu = unserialize(req.cookies.eu); });'), undefined);
});

test("o .env dentro da imagem Docker: só acusa quando a imagem final leva a pasta inteira e nada tira o .env", () => {
  const D = "FROM node:24\nWORKDIR /app\nCOPY . .\nCMD node server.js\n", EX = { ".env.example": "CHAVE=" };
  assert.equal(nivel({ Dockerfile: D, ...EX }, "docker-env"), "avisa");
  assert.equal(nivel({ Dockerfile: D }, "docker-env", {}, { ".env": 40 }), "avisa");
  assert.equal(nivel({ Dockerfile: D }, "docker-env"), undefined, "sem sinal de .env");
  assert.equal(nivel({ Dockerfile: D, ...EX, ".dockerignore": "node_modules\n" }, "docker-env"), "avisa");
  for (const lista of [".env\n", ".env*\n", "**/.env*\n", "*\n!src\n", "node_modules\r\n.env\r\n"]) assert.equal(nivel({ Dockerfile: D, ...EX, ".dockerignore": lista }, "docker-env"), undefined, lista);
  assert.equal(nivel({ Dockerfile: D, ...EX }, "docker-env", {}, { ".dockerignore": 30 }), undefined, "existe e não foi lido");
  assert.equal(nivel({ Dockerfile: 'FROM node:24\nCOPY --chown=node:node [".", "."]\n', ...EX }, "docker-env"), "avisa");
  // A etapa de montagem fica para trás; a que continua dela, não.
  assert.equal(nivel({ Dockerfile: "FROM node:24 AS monta\nCOPY . .\nRUN npm run build\nFROM nginx\nCOPY --from=monta /app/dist /usr/share/nginx/html\n", ...EX }, "docker-env"), undefined);
  assert.equal(nivel({ Dockerfile: "FROM node:24 AS base\nCOPY . .\nFROM base AS final\nCMD node a.js\n", ...EX }, "docker-env"), "avisa");
  assert.equal(nivel({ Dockerfile: "FROM node:24\nCOPY package.json ./\nCOPY src ./src\n", ...EX }, "docker-env"), undefined);
  assert.equal(nivel({ "apps/api/Dockerfile": D, "apps/api/.env.example": "A=", ".dockerignore": ".env\n" }, "docker-env"), undefined);
  assert.equal(nivel({ ".devcontainer/Dockerfile": D, ...EX }, "docker-env"), undefined);
});

const donos = { dominioDe, mesmoDono };
const erro = (code) => async () => { throw Object.assign(new Error("x"), { code }); };
test("no ar: script de domínio que não existe mais só trava com as duas respostas iguais", async () => {
  const home = '<script async src="https://widget.sumiu.com/w.js"></script><script src="/a.js"></script><script src="https://cdn.ze.com.br/b.js"></script><a href="https://outro-sumido.com/x.js">x</a>';
  const ar = async (o = {}, cfg = {}) => { const rel = new Relatorio(); await scriptsNoAr({ base: "https://www.ze.com.br", home, local: false, scripts: [], donos, dns: { resolveNs: erro("ENOTFOUND") }, confirma: async () => true, ...o }, cfg, rel, "Site"); return rel.itens.find((i) => i.id === "script-sem-dono"); };
  assert.equal((await ar()).nivel, "trava"); assert.equal((await ar()).detalhe, "widget.sumiu.com");
  assert.equal(await ar({ confirma: async () => false }), undefined, "bloqueador de anúncio no DNS da pessoa");
  for (const c of ["ETIMEOUT", "ESERVFAIL", "ENODATA", "EREFUSED"]) assert.equal(await ar({ dns: { resolveNs: erro(c) } }), undefined, c);
  assert.equal(await ar({ dns: { resolveNs: async () => ["ns1.a.com"] } }), undefined);
  assert.equal(await ar({ dns: {} }), undefined); assert.equal(await ar({ local: true }), undefined);
  assert.equal(await ar({}, { aceitos: { "script-sem-dono:widget.sumiu.com": "sai na sexta" } }), undefined);
  assert.deepEqual([...deOndePuxa('<!-- <script src="https://a.com/x.js"></script> --><link rel="icon" href="https://b.com/i.png"><link href="https://fonts.c.com/x.css" rel="stylesheet">', "https://ze.com.br", donos)], [["c.com", "fonts.c.com"]]);
});
test("no ar: o endereço tomado aparece na página e dentro do código que ela baixa", async () => {
  const ar = async (home, scripts = [], local = true) => { const rel = new Relatorio(); await scriptsNoAr({ base: "https://ze.com.br", home, local, scripts, donos, dns: {} }, {}, rel, "Site"); return rel.itens.find((i) => i.id === "script-tomado")?.detalhe; };
  assert.equal(await ar('<script src="https://polyfill.io/v3/polyfill.min.js"></script>'), "polyfill.io");
  assert.equal(await ar("", ['e.src="https://cdn.bootcss.com/jquery/3.4.1/jquery.min.js"']), "cdn.bootcss.com");
  assert.equal(await ar("<p>O polyfill.io foi vendido.</p>"), undefined);
});

test("cada problema novo tem nome, risco e as duas línguas", () => {
  for (const id of ["script-tomado", "script-sem-dono", "pacote-fora", "docker-env"]) { assert.equal(FALHA[id]?.length, 2, id); assert.equal(risco(id)?.length, 2, id); }
  assert.equal(risco("inj:objeto")?.length, 2);
});
test("texto feito para travar é lido em pouco tempo", () => {
  for (const p of ["//polyfill.io/", "//a.a.a.", "&lt;script ", 'pickle.loads(request.data', "unserialize($_COOKIE", "x = x\n", "COPY . .\n", "FROM a AS a\n", "<script a", "entry.path,", 'require("adm-zip");writeFile(', "tarfile.open(", "const a = b;"]) {
    const s = `import "adm-zip"; request.files UploadFile $_FILES\n${p.repeat(200_000 / p.length)}`, ini = performance.now();
    roda({ "a.js": s, "b.py": s, "c.php": s, "d.go": s, "e.html": s, Dockerfile: s, ".env.example": "A=" }); tomados(s); deOndePuxa(s, "https://a.com", donos);
    assert.ok(performance.now() - ini < 5000, `${JSON.stringify(p)}: ${Math.round(performance.now() - ini)} ms`);
  }
});
