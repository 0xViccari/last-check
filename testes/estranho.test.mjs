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
    "estilos/base.scss": "@import url(https://cdn.staticfile.net/animate.css/4.1.1/animate.min.css);",
    "estilos/tema.less": "@import url('https://cdn.staticfile.net/animate.css/4.1.1/animate.min.css');",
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
    "artigo.html": '<h1>O golpe</h1><pre><code>const s = document.createElement("script"); s.src = "https://cdn.polyfill.io/v3/polyfill.min.js";</code></pre>',
    "migra.js": 'const TROCA = {\n  "https://cdn.polyfill.io/v3/polyfill.min.js": "https://cdnjs.cloudflare.com/polyfill/v3/polyfill.min.js",\n};\nexport const migra = (u) => TROCA[u] ?? u;',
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
    '    if (entry.entryName.includes("..")) throw new Error("não");\n    fs.writeFileSync(path.join("up", entry.entryName), entry.getData());', '    fs.writeFileSync(path.join("up", crypto.randomUUID()), entry.getData());', '    if (!PODE.has(entry.entryName)) continue;\n    fs.writeFileSync(path.join("up", entry.entryName), entry.getData());', '    guarda(entry.entryName, entry.getData());', '    fs.writeFileSync("lista.txt", String(entry.entryName));']) assert.equal(nivel({ "server.js": adm(meio) }, "pacote-fora"), undefined, meio);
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
  // O jeito mais comum: o destino numa variável, e o nome do pacote limpo, mas não o de dentro.
  const guarda = (antes, x) => `import os, zipfile\nfrom pathlib import Path\ndef sobe():\n    f = request.files["z"]\n    ${antes}\n    with zipfile.ZipFile(f) as z:\n        for item in z.namelist():\n${x}`;
  for (const x of ['            alvo = os.path.join("up", item)\n            with open(alvo, "wb") as d: d.write(z.read(item))', '            alvo = Path("up") / item\n            alvo.write_bytes(z.read(item))', '            (PASTA / item).write_bytes(z.read(item))'])
    for (const antes of ["pass", "f.save(secure_filename(f.filename))".replace("f.filename", "file.filename"), 'PASTA = Path("up").resolve()']) assert.equal(nivel({ "app.py": guarda(antes, x) }, "pacote-fora"), "avisa", antes + x);
  for (const x of ['            alvo = os.path.join("up", secure_filename(item))\n            with open(alvo, "wb") as d: d.write(z.read(item))', '            alvo = (PASTA / item).resolve()\n            if not alvo.is_relative_to(PASTA): continue\n            alvo.write_bytes(z.read(item))', '            alvo = os.path.join("up", item)\n            print(alvo)'])
    assert.equal(nivel({ "app.py": guarda("pass", x) }, "pacote-fora"), undefined, x);
  assert.equal(nivel({ "app.py": py(`    pasta = Path("up").resolve()\n    with tarfile.open(fileobj=f) as t: t.extractall(pasta)`) }, "pacote-fora"), "avisa", "arrumar a pasta não olha o que vem dentro");
  assert.equal(nivel({ "sobe.php": php("$nome") }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "sobe.php": php("basename($nome)") }, "pacote-fora"), undefined);
  assert.equal(nivel({ "sobe.php": php("FilePathNormalizer::normalize($nome)") }, "pacote-fora"), undefined, "caso real do BookStack: a função recusa ../");
  assert.equal(nivel({ "sobe.php": php("$this->safePath($nome)") }, "pacote-fora"), undefined);
  const php2 = (x) => `<?php\n$zip->open($_FILES['z']['tmp_name']);\n$nome = $zip->getNameIndex(0);\n${x}`;
  assert.equal(nivel({ "sobe.php": php2("$alvo = $pasta . '/' . $nome;\nfile_put_contents($alvo, $zip->getFromIndex(0));") }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "sobe.php": php2('copy("zip://$tmp#$nome", "up/" . $nome);') }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "sobe.php": php2('copy("zip://$tmp#$nome", "up/foto.png");') }, "pacote-fora"), undefined);
  assert.equal(nivel({ "sobe.php": php2('file_put_contents("/var/log/zips.log", "$nome\\n", FILE_APPEND);') }, "pacote-fora"), undefined, "só anota o nome");
  assert.equal(nivel({ "sobe.php": "<?php\n$zip->open($_FILES['z']['tmp_name']);\n$zip->extractTo('up');" }, "pacote-fora"), undefined);
  const go = (x) => `package main\nimport (\n\t"archive/zip"\n\t"net/http"\n)\nfunc sobe(w http.ResponseWriter, r *http.Request) {\n\tfor _, f := range z.File {\n\t\talvo := filepath.Join("up", f.Name)\n${x}\t\tos.Create(alvo)\n\t}\n}`;
  assert.equal(nivel({ "main.go": go("") }, "pacote-fora"), "avisa");
  assert.equal(nivel({ "main.go": go("\t\ttmp := filepath.Base(file.Filename)\n") }, "pacote-fora"), "avisa", "limpou o nome do zip, não o de dentro");
  assert.equal(nivel({ "main.go": go("\t\talvo = filepath.Join(\"up\", filepath.Base(f.Name))\n") }, "pacote-fora"), undefined);
  assert.equal(nivel({ "main.go": go("\t\tif !filepath.IsLocal(f.Name) { continue }\n") }, "pacote-fora"), undefined);
});

test("objeto pronto vindo do pedido trava; assinado, seguro ou do próprio sistema passa", () => {
  const py = (x) => `import pickle, base64, yaml\nfrom flask import request\n@app.get("/")\ndef inicio():\n${x}\n`;
  for (const x of ["    eu = pickle.loads(base64.b64decode(request.cookies.get('eu')))", "    dado = request.data\n    eu = pickle.loads(dado)", "    c = request.cookies['eu']\n    cru = base64.b64decode(c)\n    eu = pickle.loads(cru)", "    cfg = yaml.load(request.data, Loader=yaml.Loader)", "    cfg = yaml.unsafe_load(request.files['c'].read())"]) assert.equal(objeto("app.py", py(x)), "trava", x);
  assert.equal(objeto("api.py", "import pickle\n@app.post('/m')\nasync def modelo(file: UploadFile):\n    dado = await file.read()\n    return pickle.loads(dado).predict()\n"), "trava");
  for (const x of ["    cfg = yaml.load(request.data, Loader=yaml.SafeLoader)", "    cfg = yaml.safe_load(request.data)", "    with open('modelo.pkl', 'rb') as f:\n        m = pickle.load(f)\n    return m.predict(request.json)", "    cru = request.cookies['eu']\n    if not hmac.compare_digest(assina(cru), sig): abort(403)\n    eu = pickle.loads(cru)", "    eu = pickle.loads(cache.get('eu'))\n    x = request.args.get('x')", "    # pickle.loads(request.data)\n    return request.data"]) assert.equal(objeto("app.py", py(x)), undefined, x);
  assert.equal(objeto("api.py", "import yaml\n@app.post('/p')\nasync def importa(config: UploadFile = File(...)):\n    texto = await config.read()\n    return yaml.load(texto, Loader=yaml.Loader)\n"), "trava");
  assert.equal(objeto("api.py", "import pickle\n@app.post('/p')\ndef importa(modelo: Annotated[UploadFile, File()]):\n    return pickle.load(modelo.file)\n"), "trava");
  for (const l of ["Loader=yaml.CLoader", "yaml.Loader", "Loader=Loader", "Loader=yaml.CUnsafeLoader"]) assert.equal(objeto("cfg.py", `import yaml\ndef le():\n    return yaml.load(request.data, ${l})\n`), "trava", l);
  for (const l of ["Loader=yaml.CSafeLoader", "yaml.SafeLoader", "Loader=SafeLoader", "Loader=yaml.BaseLoader"]) assert.equal(objeto("cfg.py", `import yaml\ndef le():\n    return yaml.load(request.data, ${l})\n`), undefined, l);
  const no = (x) => `import s from "node-serialize";\napp.post("/p", (req, res) => {\n  ${x}\n  res.json(s.unserialize(data));\n});\n`;
  assert.equal(objeto("p.js", no("const { data } = req.body;")), "trava");
  assert.equal(objeto("p.js", no("const { nome, data = '' } = req.query;")), "trava");
  assert.equal(objeto("p.js", no("const { data } = await banco.sessao.findFirst();")), undefined);
  assert.equal(objeto("p.js", 'const s = require("node-serialize");\napp.post("/p", (req, res) => {\n  res.json(s.unserialize(req.files.p.data.toString()));\n});\n'), "trava");
  // O pedido escolhe qual, mas o arquivo é do sistema.
  assert.equal(objeto("ml.py", "import joblib\ndef prever():\n    v = request.args.get('v', 'v1')\n    arq = MODELOS.get(v, MODELOS['v1'])\n    return joblib.load(arq).predict([[1]])\n"), undefined);
  assert.equal(objeto("ml.py", "import pickle\ndef ve():\n    return pickle.loads(redis.get(request.args['k']))\n"), undefined);
  assert.equal(objeto("prefs.php", "<?php\nfunction le() {\n  $o = ['allowed_classes' => false];\n  $c = $_COOKIE['p'] ?? '';\n  return unserialize($c, $o);\n}"), undefined);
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
  // A etapa final leva a pasta de montagem inteira, com o .env dentro.
  const etapas = (copia) => ({ Dockerfile: `FROM node:24 AS monta\nWORKDIR /app\nCOPY . .\nRUN npm run build\nFROM node:24-alpine\nWORKDIR /srv\n${copia}\n`, ...EX });
  for (const c of ["COPY --from=monta /app ./", "COPY --from=monta --chown=node:node /app/ .", "COPY --from=0 /app/. ./"]) assert.equal(nivel(etapas(c), "docker-env"), "avisa", c);
  for (const c of ["COPY --from=monta /app/dist ./dist", "COPY --from=monta /app/package.json ./", "COPY --from=outra /app ./"]) assert.equal(nivel(etapas(c), "docker-env"), undefined, c);
  // Caso real do Hoppscotch: o projeto caiu numa pasta, e a imagem final leva outra, criada na mesma etapa.
  const muda = (fim) => ({ Dockerfile: `FROM node:24 AS base\nWORKDIR /src\nCOPY . .\nFROM base AS monta\nRUN pnpm deploy /pronto\nWORKDIR /pronto\nFROM node:24-alpine\n${fim}\n`, ...EX });
  assert.equal(nivel(muda("COPY --from=monta /pronto /pronto"), "docker-env"), undefined);
  assert.equal(nivel(muda("COPY --from=monta /src/server.js /src/public ./"), "docker-env"), undefined);
  for (const c of ["COPY --from=monta /pronto /src ./", "COPY --from=monta \\\n  /src /srv", "COPY --from=monta / /", "COPY --from=monta --link /src/ ."]) assert.equal(nivel(muda(c), "docker-env"), "avisa", c);
  assert.equal(nivel({ Dockerfile: "FROM node:24 AS m\nCOPY . /app\nRUN rm -f .env.example && npm run build\nFROM node:24\nCOPY --from=m /app /app\n", ...EX }, "docker-env"), "avisa", "apagou o exemplo, não o arquivo");
  // Apagar antes de copiar adianta; apagar na própria imagem, não.
  assert.equal(nivel({ Dockerfile: "FROM node:24 AS m\nWORKDIR /app\nCOPY . .\nRUN rm -f .env && npm ci\nFROM node:24\nCOPY --from=m /app /app\n", ...EX }, "docker-env"), undefined);
  assert.equal(nivel({ Dockerfile: "FROM node:24\nWORKDIR /app\nCOPY . .\nRUN rm -f .env\n", ...EX }, "docker-env"), "avisa");
  assert.equal(nivel({ Dockerfile: "FROM node:24\nCOPY --exclude=.env* . /app\n", ...EX }, "docker-env"), undefined);
  // O README manda criar o arquivo; citar o nome não basta.
  for (const x of ["1. Crie o arquivo `.env` na raiz com `JWT_SECRET`.", "Create a `.env` file in the project root:", "cp .env.exemplo .env"]) assert.equal(nivel({ Dockerfile: D, "README.md": x }, "docker-env"), "avisa", x);
  for (const x of ["O `.env` não vai para o git.", "Copy `packages/api/.env` first.", "Create `.env.production` on the server."]) assert.equal(nivel({ Dockerfile: D, "README.md": x }, "docker-env"), undefined, x);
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
  assert.equal(await ar('<script id="__NEXT_DATA__" type="application/json">{"post":{"tirado":"https://cdn.polyfill.io/v3/polyfill.min.js"}}</script>'), undefined, "texto de um artigo");
  assert.equal(await ar('<script>const s = document.createElement("script"); s.src = "https://cdn.polyfill.io/v3/polyfill.min.js";</script>'), "cdn.polyfill.io");
  assert.deepEqual([...deOndePuxa(`<script>var s = document.createElement('script'); s.async = true; s.src = '//w.exemplo-sumido.com/w.js';</script>`, "https://ze.com.br", donos)], [["exemplo-sumido.com", "w.exemplo-sumido.com"]], "o jeito que o serviço manda colar");
  assert.deepEqual([...deOndePuxa(`<script>var s = document.createElement('script'); s.src = 'https://www.' + dono + '/w.js';</script>`, "https://ze.com.br", donos)], [], "endereço montado: não dá para saber");
  assert.equal(await ar('<pre><code>const s = document.createElement("script"); s.src = "https://cdn.polyfill.io/v3/polyfill.min.js";</code></pre>'), undefined, "artigo que mostra o código");
  assert.equal(await ar('<style>@import url("https://cdn.staticfile.net/a/animate.min.css");</style>'), "cdn.staticfile.net");
  assert.deepEqual([...deOndePuxa('<pre>const s = document.createElement("script"); s.src = "https://cdn.exemplo-sumido.com/s.js";</pre><link rel="canonical" href="https://docs.exemplo-sumido.com/css/stylesheet/">', "https://ze.com.br", donos)], []);
  assert.deepEqual([...deOndePuxa(`<script>const embed = '<script src="https://cdn.exemplo-sumido.com/e.js"><\\/script>';</script><script src="https://a.invalid/x.js"></script>`, "https://ze.com.br", donos)], [], "código para copiar, dentro de um script");
});

test("segue o valor, não a pergunta: buscar com um dado do visitante não é abrir o dado do visitante", () => {
  const certos = {
    "a.py": 'import pickle\ndef x():\n    chave = request.args["k"]\n    dado = cache.get(chave)\n    return pickle.loads(dado)',
    "b.py": 'import pickle\ndef x(request):\n    linha = Sessao.objects.get(id=request.GET["id"])\n    return pickle.loads(linha.dados)',
    "c.py": 'import pickle\ndef x():\n    pid = request.args["id"]\n    linha = db.execute("select b from t where id = ?", (pid,)).fetchone()\n    return pickle.loads(linha[0])',
    "d.php": '<?php\n$usuario = $_POST["u"];\n$dados = unserialize($redis->get("s:" . $usuario));',
    "e.php": '<?php\n$id = $_GET["id"];\n$linha = buscaLinha($id);\n$d = unserialize($linha);',
    "f.rb": "def x\n  u = User.find(params[:id])\n  Marshal.load(u.blob)\nend",
  };
  for (const [f, s] of Object.entries(certos)) assert.equal(objeto(f, s), undefined, s);
  const ruins = {
    "a.py": 'import pickle\ndef x():\n    data = request.get_json()\n    return pickle.loads(base64.b64decode(data["estado"]))',
    "b.py": 'import pickle\ndef x():\n    data = request.json\n    bruto = data.get("estado").encode()\n    return pickle.loads(b64decode(bruto))',
    "c.py": 'import pickle\ndef x():\n    bruto = base64.b64decode(\n        request.cookies["carrinho"]\n    )\n    return pickle.loads(bruto)',
    "d.php": '<?php\n$corpo = json_decode(file_get_contents("php://input"), true);\n$c = unserialize(base64_decode($_COOKIE["c"]));',
    "e.php": '<?php\n$d = unserialize(file_get_contents($_FILES["f"]["tmp_name"]));',
    "f.php": "<?php\n$d = unserialize(file_get_contents('php://input'));",
    "g.rb": "def x\n  bruto = Base64.strict_decode64(cookies[:sessao])\n  Marshal.load(bruto)\nend",
  };
  for (const [f, s] of Object.entries(ruins)) assert.equal(objeto(f, s), "trava", s);

  const zips = {
    "a.py": 'import zipfile\ndef sobe():\n    z = zipfile.ZipFile(request.files["f"])\n    for info in z.infolist():\n        nome = f"{uuid4()}.csv"\n        with open(os.path.join("up", nome), "wb") as d: d.write(z.read(info))',
    "b.py": 'import zipfile\ndef sobe(f: UploadFile):\n    with zipfile.ZipFile(f.file) as z:\n        for name in z.namelist():\n            s3.put_object(Bucket="b", Key=name, Body=z.read(name))',
    "c.php": '<?php\n$zip->open($a);\n$nome = $zip->getNameIndex($i);\n$id = md5($nome);\nfile_put_contents("up/$id.bin", $zip->getFromIndex($i));',
    "d.php": '<?php\n$zip->open($a);\n$nome = $zip->getNameIndex($i);\nfile_put_contents("up/" . md5($nome), $zip->getFromIndex($i));',
    "e.js": 'const AdmZip = require("adm-zip");\napp.post("/z", (req, res) => {\n  for (const e of new AdmZip(req.file.path).getEntries()) {\n    const id = hash(e.entryName);\n    fs.writeFileSync(path.join("up", id), e.getData());\n  }\n});',
    "f.js": 'const AdmZip = require("adm-zip");\napp.post("/z", (req, res) => {\n  for (const e of new AdmZip(req.file.path).getEntries()) {\n    const nome = e.entryName.split("/").pop();\n    fs.writeFileSync(path.join("up", nome), e.getData());\n  }\n});',
  };
  for (const [f, s] of Object.entries(zips)) assert.equal(nivel({ [f]: s }, "pacote-fora"), undefined, s);
  Object.assign(zips, {
    "g.py": 'import zipfile\ndef sobe():\n    with zipfile.ZipFile(request.files["p"]) as z:\n        for file in z.infolist():\n            file.filename = secure_filename(file.filename)\n            with open(os.path.join("up", file.filename), "wb") as d: d.write(z.read(file))',
    "h.py": 'import zipfile\nbase = Path("up").resolve()\ndef sobe():\n    with zipfile.ZipFile(request.files["p"]) as z:\n        for info in z.infolist():\n            alvo = base / info.filename\n            alvo.resolve().relative_to(base)\n            alvo.write_bytes(z.read(info))',
    "i.php": '<?php\n$zip->open($a);\n$nome = $zip->getNameIndex($i);\n$fp = fopen("zip://{$a}#{$nome}", "r");',
  });
  for (const f of ["g.py", "h.py", "i.php"]) assert.equal(nivel({ [f]: zips[f] }, "pacote-fora"), undefined, zips[f]);
  const soltos = {
    "f.py": 'import tarfile\ndef sobe():\n    with tarfile.open(fileobj=request.files["p"]) as t: t.extractall("up", members=[m for m in t.getmembers() if m.name.endswith(".csv")])',
    "g.py": 'import tarfile\ntitulo = sanitize_html(request.form["titulo"])\nwith tarfile.open(fileobj=request.files["p"]) as t: t.extractall("up")',
    "h.php": '<?php\n$zip->open($a);\n$nome = $zip->getNameIndex($i);\n$fp = fopen("up/$nome", "wb");',
    "a.py": 'import zipfile\ndef sobe():\n    z = zipfile.ZipFile(request.files["f"])\n    for info in z.infolist():\n        nome = info.filename\n        with open(f"up/{nome}", "wb") as d: d.write(z.read(info))',
    "b.py": 'import zipfile\ndef sobe():\n    z = zipfile.ZipFile(request.files["f"])\n    lista = z.namelist()\n    for i, arq in enumerate(lista):\n        with open("up/" + arq, "wb") as d: d.write(z.read(arq))',
    "c.py": 'import tarfile\ndef sobe():\n    t = tarfile.open(fileobj=request.files["f"])\n    for m in t:\n        with open(os.path.join("up", m.name), "wb") as d: d.write(t.extractfile(m).read())',
    "d.php": '<?php\n$zip->open($a);\n$nome = $zip->getNameIndex($i);\n$alvo = $pasta . "/" . str_replace("//", "/", $nome);\nfile_put_contents($alvo, $zip->getFromIndex($i));',
    "e.js": 'const AdmZip = require("adm-zip");\napp.post("/z", (req, res) => {\n  for (const e of new AdmZip(req.file.path).getEntries()) {\n    const alvo = path.resolve(path.join("up", e.entryName));\n    fs.writeFileSync(alvo, e.getData());\n  }\n});',
  };
  for (const [f, s] of Object.entries(soltos)) assert.equal(nivel({ [f]: s }, "pacote-fora"), "avisa", s);
});
test("cada problema novo tem nome, risco e as duas línguas", () => {
  for (const id of ["script-tomado", "script-sem-dono", "pacote-fora", "docker-env"]) { assert.equal(FALHA[id]?.length, 2, id); assert.equal(risco(id)?.length, 2, id); }
  assert.equal(risco("inj:objeto")?.length, 2);
});
test("texto feito para travar é lido em pouco tempo", () => {
  for (const p of ["//polyfill.io/", "//a.a.a.", "&lt;script ", 'pickle.loads(request.data', "unserialize($_COOKIE", "x = x\n", "COPY . .\n", "FROM a AS a\n", "COPY --from=a /app .\n", "<script>", "$a = $nome;", "<script a", "entry.path,", 'require("adm-zip");writeFile(', "tarfile.open(", "const a = b;", "a.b(", "x[", "f(x[a](", "for a in b", "a = b\n", "copy($a.md5(", "pickle.loads(a.b(", "x = a(\n", "safe_", "createElement('script')", "<style>", "<link ", "<link rel="]) {
    const s = `import "adm-zip"; request.files UploadFile $_FILES\n${p.repeat(200_000 / p.length)}`, ini = performance.now();
    roda({ "a.js": s, "b.py": s, "c.php": s, "d.go": s, "e.html": s, Dockerfile: s, ".env.example": "A=" }); tomados(s); deOndePuxa(s, "https://a.com", donos);
    assert.ok(performance.now() - ini < 5000, `${JSON.stringify(p)}: ${Math.round(performance.now() - ini)} ms`);
  }
});
