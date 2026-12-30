import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { test } from "node:test";
import { PADROES, segredosEm } from "../lib/segredos.mjs";

const HEX = "0123456789abcdef", LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const sorteia = (n, de = LETRAS) => Array.from({ length: n }, () => de[randomInt(de.length)]).join("");
const h = (n) => sorteia(n, HEX), a = (n) => sorteia(n), uuid = () => [8, 4, 4, 4, 12].map(h).join("-");
/** As chaves nascem na hora: nenhuma fica escrita no repositório. */
const CHAVES = {
  notion: () => "ntn" + "_" + sorteia(11, "123456789") + a(35), linear: () => "lin_api" + "_" + a(40), perplexity: () => "pplx" + "-" + a(48), brevo: () => "xkeysib" + "-" + h(64) + "-" + a(16),
  airtable: () => "pat" + a(14) + "." + h(64), square: () => "sq0atp" + "-" + a(22), postman: () => "PMAK" + "-" + h(24) + "-" + h(34), sentry: () => "sntryu" + "_" + h(64), planetscale: () => "pscale_pw" + "_" + a(43),
  grafana: () => "glsa" + "_" + a(32) + "_" + h(8), meta: () => "EAA" + "C" + a(160), cloudflareorigem: () => "v1.0" + "-" + h(24) + "-" + h(146), onepassword: () => "ops_eyJ" + a(300), doppler: () => "dp.pt" + "." + a(43),
  databricks: () => "dapi" + h(32), heroku: () => "HRKU-AA" + a(58), fly: () => "fo1" + "_" + a(43), rubygems: () => "rubygems" + "_" + h(48), vault: () => "hvs" + "." + a(95), pulumi: () => "pul" + "-" + h(40),
  terraform: () => a(14) + ".atlasv1." + a(64), teams: () => "https://loja.webhook.office.com/webhookb2/" + uuid() + "@" + uuid() + "/IncomingWebhook/" + h(32) + "/" + uuid(), bedrock: () => "ABSK" + a(128),
  age: () => "AGE-SECRET-KEY-1" + sorteia(58, "QPZRY9X8GF2TVDW0S3JN54KHCE6MUA7L"), shippo: () => "shippo_live" + "_" + h(40), easypost: () => "EZAK" + a(54), azure: () => a(3) + "8Q~" + a(33), artifactory: () => "AKCp" + a(69), gitlab: () => "glrt" + "-" + a(20),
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
