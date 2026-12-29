import assert from "node:assert/strict";
import { test } from "node:test";
import { chave, projeto } from "./ajuda.mjs";

/** Cada linha: id da regra, nível esperado, projeto com o defeito e o mesmo projeto certo. */
const PARES = [
  ["android-debug", "trava", { "app/src/main/AndroidManifest.xml": '<application android:debuggable="true"/>' }, { "app/src/main/AndroidManifest.xml": '<!-- android:debuggable="true" --><application android:label="x"/>' }],
  ["android-http", "avisa", { "app/AndroidManifest.xml": '<application android:usesCleartextTraffic="true"/>' }, { "app/AndroidManifest.xml": '<application android:usesCleartextTraffic="false"/>' }],
  ["ios-http", "avisa", { "ios/App/Info.plist": "<dict><key>NSAllowsArbitraryLoads</key>\n<true/></dict>" }, { "ios/App/Info.plist": "<dict><key>NSAllowsArbitraryLoads</key>\n<false/></dict>" }],
  ["flutter-env", "trava", { "pubspec.yaml": "name: x\nflutter:\n  assets:\n    - .env\n    - img/\n" }, { "pubspec.yaml": "name: x\nflutter:\n  assets:\n    - img/\n" }],
  ["electron-node", "trava", { "package.json": { devDependencies: { electron: "39.0.0" } }, "main.js": "new BrowserWindow({ webPreferences: { nodeIntegration: true } })" }, { "package.json": { devDependencies: { electron: "39.0.0" } }, "main.js": "// nodeIntegration: true abriria o computador\nnew BrowserWindow({ webPreferences: { nodeIntegration: false } })" }],
  ["tauri-csp", "avisa", { "src-tauri/tauri.conf.json": '{"app":{"security":{"csp": null}}}' }, { "src-tauri/tauri.conf.json": '{"app":{"security":{"csp": "default-src \'self\'"}}}' }],
  ["ext-tudo", "avisa", { "manifest.json": { manifest_version: 3, host_permissions: ["<all_urls>"] } }, { "manifest.json": { manifest_version: 3, host_permissions: ["https://loja.com/*"] } }],
  ["ext-eval", "trava", { "manifest.json": { manifest_version: 3, content_security_policy: { extension_pages: "script-src 'self' 'unsafe-eval'" } } }, { "manifest.json": { manifest_version: 3, content_security_policy: { extension_pages: "script-src 'self' 'wasm-unsafe-eval'" } } }],
  ["tls", "avisa", { "api.py": "requests.get(u, verify=False)" }, { "api.py": "requests.get(u)  # nunca verify=False" }],
  ["tls", "avisa", { "main.go": "tls.Config{InsecureSkipVerify: true}" }, { "main.go": "tls.Config{MinVersion: tls.VersionTLS12}" }],
  ["tls", "avisa", { "pagar.php": "<?php curl_setopt($c, CURLOPT_SSL_VERIFYPEER, false);" }, { "pagar.php": "<?php curl_setopt($c, CURLOPT_SSL_VERIFYPEER, true);" }],
  ["django-debug", "trava", { "loja/settings.py": "DEBUG = True\n" }, { "loja/settings.py": "DEBUG = os.environ.get('DEBUG') == '1'\n" }],
  ["django-host", "avisa", { "loja/settings.py": "ALLOWED_HOSTS = ['*']\n" }, { "loja/settings.py": "ALLOWED_HOSTS = ['loja.com']\n" }],
  ["docker-chave", "trava", { Dockerfile: "FROM node:26\nCOPY .env /app/.env \n" }, { Dockerfile: "FROM node:26\nCOPY .env.example /app/\nENV API_KEY=$API_KEY\n" }],
  ["docker-porta", "avisa", { "docker-compose.yml": 'services:\n  db:\n    ports:\n      - "5432:5432"\n' }, { "docker-compose.yml": 'services:\n  db:\n    ports:\n      - "127.0.0.1:5432:5432"\n' }],
  ["firebase", "trava", { "firestore.rules": "match /x/{d} { allow read, write: if true; }" }, { "firestore.rules": "match /x/{d} { allow read, write: if request.auth.uid == d; }" }],
  ["firebase-prazo", "trava", { "firestore.rules": "allow read: if request.time < timestamp.date(2027, 1, 1);" }, { "firestore.rules": "allow read: if request.auth != null;" }],
  ["firebase-rt", "trava", { "database.rules.json": '{"rules":{".read": true}}' }, { "database.rules.json": '{"rules":{".read": "auth != null"}}' }],
  ["ci-alvo", "trava", { ".github/workflows/a.yml": "on: pull_request_target\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@v4.2.2\n        with:\n          ref: ${{ github.event.pull_request.head.sha }}\n" }, { ".github/workflows/a.yml": "on: pull_request\njobs: {}\n" }],
  ["ci-texto", "trava", { ".github/workflows/a.yml": 'jobs:\n  a:\n    steps:\n      - run: |\n          date\n          echo "${{ github.event.issue.title }}"\n' }, { ".github/workflows/a.yml": 'jobs:\n  a:\n    steps:\n      - run: echo "$TITULO"\n        env:\n          TITULO: ${{ github.event.issue.title }}\n' }],
  ["rls", "trava", { "supabase/migrations/1.sql": "create table public.pedidos (id int);\n-- alter table pedidos enable row level security;" }, { "supabase/migrations/1.sql": 'create table if not exists "pedidos" (id int);\nalter table public.pedidos enable row level security;' }],
  ["politica", "avisa", { "supabase/migrations/1.sql": "create table p (id int); alter table p enable row level security; create policy x on p for insert with check (true);" }, { "supabase/migrations/1.sql": "create table p (id int); alter table p enable row level security; create policy x on p for select using (true);" }],
  ["nome-publico", "trava", { "a.ts": "const k = process.env.NEXT_PUBLIC_STRIPE_SECRET_KEY" }, { "a.ts": "const k = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY" }],
  ["arquivo-de-chave", "trava", { "android/loja.keystore": "x" }, { "android/debug.keystore": "x" }],
  ["segredo-arquivos", "trava", { "pagar.ts": `const k = "${chave.stripe}"` }, { "pagar.ts": 'const k = "sk_live_exemplo_xxxxxxxxxxxxxxxx"' }],
  ["segredo-arquivos", "trava", { "b.ts": `// ex.: sk_live_exemplo_xxxxxxxxxxxxxxxx\nconst k = "${chave.stripe}"` }, { "b.ts": "const k = env.K" }],
  ["segredo-arquivos", "trava", { "banco.rb": `URL = "${chave.banco}"` }, { "banco.rb": 'URL = "postgres://postgres:postgres@localhost/loja"' }],
];
for (const [id, nivel, ruim, bom] of PARES) test(`${id}: acusa ${Object.keys(ruim).at(-1)} e deixa passar o certo`, () => {
  const a = projeto(ruim, { git: false }), b = projeto(bom, { git: false });
  try {
    const x = a.roda(), y = b.roda();
    assert.equal(x.nivel(id), nivel, x.texto);
    assert.ok(x.item(id).conserto, "todo aviso diz como resolver");
    assert.notEqual(y.nivel(id), "trava", y.texto); assert.notEqual(y.nivel(id), "avisa", y.texto);
    assert.equal(x.codigo, x.trava ? 1 : 0);
  } finally { a.fim(); b.fim(); }
});

test("defeito dentro de teste e de exemplo não conta", () => {
  const p = projeto({ "tests/settings.py": "DEBUG = True\n", "examples/firestore.rules": "allow read: if true;", "tests/a.ts": "process.env.VITE_DB_PASSWORD" });
  try { assert.equal(p.roda().trava, 0); } finally { p.fim(); }
});

test("chave apagada continua no histórico, e o valor nunca aparece na saída", () => {
  const p = projeto({ "a.js": `const k = "${chave.github}"` });
  try {
    p.poe({ "a.js": "const k = process.env.K" }); p.grava("tirei");
    const r = p.roda();
    assert.equal(r.nivel("segredo-arquivos"), "ok"); assert.equal(r.nivel("segredo-historico"), "trava");
    assert.match(r.item("segredo-historico").detalhe, /GitHub em a\.js \([0-9a-f]{7,9}\)/);
    assert.ok(!JSON.stringify(r.itens).includes(chave.github) && !r.texto.includes(chave.github));
    p.poe({ "security-test.json": { aceitos: { "github:a.js": "trocada em 20/12" } } });
    assert.equal(p.roda().nivel("segredo-historico"), "ok");
  } finally { p.fim(); }
});

test(".env no git trava mesmo depois de apagado, e o conteúdo não é lido", () => {
  const p = projeto({ ".env": `K=${chave.stripe}` }, { ignora: "" });
  try {
    p.git("rm", "-q", "--cached", ".env"); p.poe({ ".gitignore": ".env*\n!.env.example\n" }); p.grava("tirei");
    const r = p.roda();
    assert.equal(r.nivel("env-no-git"), "trava"); assert.equal(r.nivel("gitignore"), "ok");
    assert.equal(r.nivel("segredo-historico"), "ok", "o .env é apontado pelo nome, nunca aberto");
  } finally { p.fim(); }
});

test("sem .gitignore para o .env, avisa enquanto não há .env; .env.example pode", () => {
  const p = projeto({ ".env.example": "K=\n" }, { ignora: "node_modules\n" });
  try { const r = p.roda(); assert.equal(r.nivel("gitignore"), "avisa"); assert.equal(r.nivel("env-no-git"), "ok"); p.poe({ ".env": "A=1" }); assert.equal(p.roda().nivel("gitignore"), "trava"); } finally { p.fim(); }
});

test("nome de arquivo com código de terminal sai limpo", { skip: process.platform === "win32" && "o Windows não aceita esse nome" }, () => {
  const p = projeto({ "\u001b[2Jx.ts": "const k = process.env.VITE_DB_PASSWORD; // x", "a.ts": `"${chave.stripe}"` });
  try { assert.ok(!p.roda().texto.includes("\u001b[2J")); } finally { p.fim(); }
});
