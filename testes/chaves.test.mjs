import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { test } from "node:test";
import { PADROES, segredosEm } from "../lib/segredos.mjs";
import { segredoEscrito } from "../lib/esquecidos.mjs";

const HEX = "0123456789abcdef", LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const sorteia = (n, de = LETRAS) => Array.from({ length: n }, () => de[randomInt(de.length)]).join("");
const h = (n) => { for (;;) { const k = sorteia(n, HEX); if (n < 24 || (new Set(k).size >= 10 && !/0{6}|123456|abcdef/.test(k))) return k; } }, a = (n) => sorteia(n), uuid = () => [8, 4, 4, 4, 12].map(h).join("-");
/** As chaves nascem na hora: nenhuma fica escrita no repositório. */
const CHAVES = {
  notion: () => "ntn" + "_" + sorteia(11, "123456789") + a(35), linear: () => "lin_api" + "_" + a(40), perplexity: () => "pplx" + "-" + a(48), brevo: () => "xkeysib" + "-" + h(64) + "-" + a(16),
  airtable: () => "pat" + a(14) + "." + h(64), square: () => "sq0atp" + "-" + a(22), postman: () => "PMAK" + "-" + h(24) + "-" + h(34), sentry: () => "sntryu" + "_" + h(64), planetscale: () => "pscale_pw" + "_" + a(43),
  grafana: () => "glsa" + "_" + a(32) + "_" + h(8), meta: () => "EAA" + "C" + a(160), cloudflareorigem: () => "v1.0" + "-" + h(24) + "-" + h(146), onepassword: () => "ops_eyJ" + a(300), doppler: () => "dp.pt" + "." + a(43),
  databricks: () => "dapi" + h(32), heroku: () => "HRKU-AA" + a(58), fly: () => "fo1" + "_" + a(43), rubygems: () => "rubygems" + "_" + h(48), vault: () => "hvs" + "." + a(95), pulumi: () => "pul" + "-" + h(40),
  terraform: () => a(14) + ".atlasv1." + a(64), teams: () => "https://loja.webhook.office.com/webhookb2/" + uuid() + "@" + uuid() + "/IncomingWebhook/" + h(32) + "/" + uuid(), bedrock: () => "ABSK" + a(128),
  age: () => "AGE-SECRET-KEY-1" + sorteia(58, "QPZRY9X8GF2TVDW0S3JN54KHCE6MUA7L"), shippo: () => "shippo_live" + "_" + h(40), easypost: () => "EZAK" + a(54), azure: () => a(3) + "8Q~" + a(33), artifactory: () => "AKCp" + a(69),
  adobe: () => "p8e" + "-" + a(32), alibaba: () => "LTAI" + a(20), onepasswordcofre: () => "A3-" + [6, 11, 5, 5, 5].map((n) => sorteia(n, "ABCDEFGHJKLMNPQRSTVWXYZ23456789")).join("-"), authress: () => "sc_" + h(10) + "." + h(5) + ".acc_" + h(12) + "." + a(50),
  clickhouse: () => "4b1d" + a(38), clojars: () => "CLOJARS" + "_" + h(60), definednetworking: () => "dnkey" + "-" + h(26) + "-" + h(52), duffel: () => "duffel_live" + "_" + a(43), dynatrace: () => "dt0c01" + "." + a(24) + "." + a(64),
  flutterwave: () => "FLWSECK" + "-" + h(32) + "-X", frameio: () => "fio-u" + "-" + a(64), harness: () => "pat" + "." + a(22) + "." + a(24) + "." + a(20), infracost: () => "ico" + "-" + a(32), intra42: () => "s-s4t2ud" + "-" + h(64),
  mailchimp: () => h(32) + "-us" + "21", mailgun: () => "key" + "-" + h(32), maxmind: () => a(6) + "_" + a(29) + "_mmk", newrelic: () => "NRAK" + "-" + sorteia(27, "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"), octopus: () => "API" + "-" + sorteia(26, "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"),
  openshift: () => "sha256" + "~" + a(43), plaid: () => "access-production" + "-" + uuid(), prefect: () => "pnu" + "_" + a(36), readme: () => "rdme" + "_" + h(70), scalingo: () => "tk-us" + "-" + a(48), settlemint: () => "sm_pat" + "_" + a(16),
  sourcegraph: () => "sgp" + "_" + h(40), twilio: () => "SK" + h(32), typeform: () => "tfp" + "_" + a(59), yandex: () => "AQVN" + a(36), slack: () => "xapp-1-" + sorteia(11, "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789") + "-" + sorteia(13, "123456789") + "-" + h(64), huggingface: () => "api_org" + "_" + a(34),
  elevenlabs: () => "sk" + "_" + h(48), woocommerce: () => "cs" + "_" + h(40), mapbox: () => "sk" + ".eyJ" + a(60) + "." + a(22), fcm: () => "AAAA" + a(7) + ":" + a(140), cloudinary: () => "cloudinary" + "://" + sorteia(15, "123456789") + ":" + a(27) + "@loja",
  gmailapp: () => { const g = () => sorteia(4, "bcdfgjkmnqrz"); return `pass: "${g()} ${g()} ${g()} ${g()}"`; }, pagbank: () => uuid() + h(64), zapi: () => "https://api.z-api.io/instances/" + h(32).toUpperCase() + "/token/" + h(24).toUpperCase(),
  discordbot: () => "M" + a(25) + "." + a(6) + "." + a(38), hubspot: () => "pat-na1" + "-" + uuid(), azurearmazem: () => "AccountKey" + "=" + a(86) + "==", gitlab: () => "glrt" + "-" + a(20),
};
/** Uma chave sorteada pode trazer "aaaaaaaa" por acaso, e aí conta como enfeite: três tentativas bastam. */
const pega = (id, monta) => [1, 2, 3].some(() => segredosEm(monta(CHAVES[id]())).includes(id));

test("cada formato novo é pego em código, em variável e dentro de endereço", () => {
  for (const id of Object.keys(CHAVES)) for (const monta of [(k) => `const t = "${k}";`, (k) => `CHAVE=${k}`, (k) => `{"k":"${k}"}`]) assert.ok(pega(id, monta), id);
});
test("cada padrão da lista tem nome próprio e não se repete", () => {
  assert.equal(new Set(PADROES.map(([id]) => id)).size, PADROES.length);
  for (const id of Object.keys(CHAVES)) assert.ok(PADROES.some(([i]) => i === id), id);
});
test("nome de variável, chave cortada, versão e endereço comum não contam", () => {
  for (const s of ["ntn_seu_token_aqui", "lin_api_key", "pplx-7b-online", "pplx-70b-chat", "xkeysib-", "patAbc.def", "sq0atp-", "PMAK-", "glsa_token", "v1.0-beta", "dp.pt.br", "dapiVersion", "hvs.exemplo", "pul-request", "app.atlasv1.x", "https://loja.webhook.office.com/ajuda", "easypost", "EZAKI", "shippo_test_" + "ab12".repeat(10), "fm2_curto", "x8Q~y"]) assert.deepEqual(segredosEm(`const t = "${s}";`), [], s);
});
test("foto e fonte escritas em base64 não viram chave", () => {
  const B64 = LETRAS + "+/";
  for (let i = 0; i < 40; i++) assert.deepEqual(segredosEm(`url(data:image/jpeg;base64,/9j/${sorteia(50_000, B64)}=)`), []);
});

/** Sorteada, com letra dos dois tipos e número: a de um serviço que nenhuma lista conhece. */
const qualquer = (n = 32) => { for (;;) { const k = a(n); if (/\d.*\d.*\d/.test(k) && /[a-z]/.test(k) && /[A-Z]/.test(k) && !/test|xxx|aqui|your|0{6}/i.test(k)) return k; } };
const passe = (j) => ["eyJhbGciOiJIUzI1NiJ9", Buffer.from(JSON.stringify(j)).toString("base64url"), a(43)].join(".");
test("chave de serviço desconhecido: o nome da variável denuncia, no código e na configuração", () => {
  const casos = [["src/pag.ts", (k) => `const apiKey = "${k}";`], ["app/pix.py", (k) => `ACCESS_TOKEN = '${k}'`], ["Pag.java", (k) => `private static final String AUTH_TOKEN = "${k}";`], ["Pag.cs", (k) => `public string ApiKey = "${k}";`],
    ["lib/api.dart", (k) => `const apiToken = '${k}';`], ["config.yml", (k) => `loja:\n  api_key: ${k}`], ["app.properties", (k) => `loja.api.token=${k}`], [".env.example", (k) => `ERP_API_KEY=${k}`], ["main.tf", (k) => `  auth_token = "${k}"`], ["config.php", (k) => `return ['api_key' => '${k}'];`],
    ["nfe.java", (k) => `.header("Authorization", "Token ${k}")`], ["erp.php", (k) => `$h = ['Authorization: Bearer ${k}'];`], ["crm.py", (k) => `url = BASE + "?limit=5&api_token=${k}"`], ["pag.go", (k) => `const k = "sk_${k.slice(0, 20)}Q7m"`], ["auth.go", (k) => `var segredoSessao = []byte("${k}")`],
    ["erp.js", (k) => `const TINY = "${k}";\nfetch(u, { params: { token: TINY } });`], ["n.py", (k) => `CF = "${k}"\nh = {"Authorization": f"Bearer {CF}"}`], ["m.ts", (k) => `const frase = "${k}";\nreturn jwt.sign({ sub }, frase);`], ["f.ts", (k) => `const x1 = "${k}";\nheaders: { "X-Frota-Key": x1 }`],
    ["r.ps1", (k) => `curl.exe -u "loja:${k}" $u`], ["d.sh", (k) => `sshpass -p '${k}' rsync -a dist/ $S`], ["f.sh", (k) => `curl $U \\\n  -H "Authorization: Bearer ${k}"`], ["e.dart", (k) => `'x-chave-integracao': '${k}',`], ["S.java", (k) => `String senhaTwilio = "${k}";`], ["omie.json", (k) => `{ "app_secret": "${k}" }`],
    ["criar.sql", (k) => `CREATE USER 'app'@'%' IDENTIFIED BY '${k.slice(0, 20)}Q7m4';`], ["cam.py", (k) => `url = "rtsp://admin:${k.slice(0, 12)}Q7m4@192.0.2.10:554/1"`], ["u.xml", (k) => `<senha>${k}</senha>`], ["Makefile", (k) => `\tcurl -s -u "${k}:" $(URL)`], ["f.ino", (k) => `const char* mqtt_pw = "${k}";`],
    ["fluxo.json", (k) => `[{ "name": "apikey", "value": "${k}" }]`], ["s.rb", (k) => `tok = ENV["SMS_AUTH_TOKEN"] || "${k}"`], ["n.sh", (k) => `curl $U -H "x-loja-key: ${k}"`], ["l.gs", () => `var tk = '${h(24)}7a1';\nUrlFetchApp.fetch('https://crm.example.org/v1?token=' + tk);`], ["p.pl", (k) => `my $c = "${k}";\n$ua->default_header('X-Chave-Integracao' => $c);`],
    ["w.ts", () => `const pk = "0x${h(64)}";\nconst c = new ethers.Wallet(pk, provider);`], ["h.yaml", () => `token: "${passe({ iss: "casa", exp: 2e9 })}"`], ["j.js", () => `const t = "${passe({ sub: "87", exp: 2e9 })}";\nheaders: { Authorization: \`Bearer ${"$"}{t}\` }`],
    ["e.js", () => `host: "smtp.gmail.com", auth: { user, pass: "${sorteia(16, "bcdfgjkmnqrz")}" }`], ["s.py", () => `auth = "${h(29)}7a1"`], ["z.php", (k) => `$h = ['Client-Token: ${k}'];`], ["R.cs", (k) => `string STEAM = "${k}";\nvar u = $"https://api.example.org/?key={STEAM}";`],
    ["A.java", (k) => `String AUTH = "Basic ${Buffer.from("clinica:" + k).toString("base64")}";`],
    ["w.rb", (k) => `CHAVE_ASSINATURA = '${k}'`], ["inter.py", () => `segredo_cliente = "${uuid()}"`], ["docker-compose.yml", (k) => `  DATABASE_URL: postgres://app:${k}@db:5432/pedidos`]];
  for (const [f, monta] of casos) assert.equal(segredoEscrito(monta(qualquer()), f), true, f);
  const senha = "Tr0" + "v&o" + "-Azul9k"; for (const [f, s] of [["db.js", `const db = { user: "loja", password: "${senha}" }`], ["config.ini", `db_senha = ${senha}`], ["docker-compose.yml", `      MYSQL_PASSWORD: ${senha}`]]) assert.equal(segredoEscrito(s, f), true, f);
});
test("o que é público, o que é nome e o que é lugar vazio não viram chave", () => {
  const k = qualquer();
  for (const [f, s] of [["a.ts", `const publicKey = "${k}"`], ["a.ts", `const siteKey = "${k}"`], ["a.ts", `const cacheKey = "${k}"`], ["a.ts", `const csrfToken = "${k}"`], ["a.ts", `const apiKey = process.env.API_KEY`], ["a.ts", 'const apiKey = "pk_live_' + k + '"'], ["a.ts", 'const token = "user.settings.token.label"'],
    ["a.ts", 'const password = "Mínimo de 8 letras"'], ["a.ts", 'password: "form.password.min-8"'], ["a.yml", "password: ${{ secrets.DB_PASSWORD }}"], ["a.yml", "api_key: ${API_KEY}"], [".env.example", "API_KEY=sua-chave-aqui-123456789"], [".env.example", "API_KEY="], ["a.ts", `const etag = "${k}"`], ["a.js", 'const h = "Basic dXN1YXJpbzpzZW5oYQ=="'], ["a.js", `// gmail\nconst senha = "digiteasuasenhaj"`], ["a.ts", `const supabaseKey = "${passe({ role: "anon", exp: 2e9 })}"`], ["a.ts", `const txHash = "0x${h(64)}"`], ["a.sql", "CREATE USER app IDENTIFIED BY 'senha_do_app'"], ["a.sh", 'curl -u "usuario:senha" $U'], ["a.ts", 'const u = "https://usuario:senha@exemplo.com.br"'], ["a.xml", "<password>your-password-here</password>"], ["a.js", `t("SENHA", "Sua senha nova aqui")`], ["a.ts", `const x1 = "${k}";\nif (etag === x1) return;`], ["a.ts", `const TOKEN = "0x${h(39)}F";`], ["a.js", `const p = { token: "${k.slice(0, 9)}" };\nfetch(\`/v?token=${"$"}{token}\`)`], ["a.ts", `const k = "${k}";\nheaders["x-csrf-token"] = k;`], ["a.html", `const chave = "pk_${k}";\ninit({ token: chave })`], ["a.ts", `const chavePix = "${uuid()}"`], ["a.ts", 'headers: { Authorization: "Bearer " + token }'], ["a.ts", "fetch(`/x?token=${token}`)"], ["a.yml", "url: postgres://app:senha@db:5432/loja"], ["a.ts", `const pedidoId = "${uuid()}"`], ["a.ts", `// solana\nconst TOKEN = "${sorteia(43, "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz")}"`]]) assert.equal(segredoEscrito(s, f), false, s.replace(k, "<sorteada>"));
});
