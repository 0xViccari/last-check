// Gera docs/exemplo.svg e docs/example.svg (e as versões de celular, só com o que decide) com a saída verdadeira da ferramenta numa loja feita com defeitos de propósito.
//   node docs/figura.mjs
import fs from "node:fs";
import { chave, projeto } from "../testes/ajuda.mjs";

const loja = {
  "package.json": { dependencies: { next: "16.5.3", stripe: "20.0.0", "@supabase/supabase-js": "2.90.0" } },
  "package-lock.json": { packages: { "node_modules/domutils": { version: "3.2.2" } } },
  "app/pagar.ts": 'fetch("https://api.stripe.com/v1/charges", { headers: { authorization: `Bearer ${process.env.STRIPE_KEY}` } })',
  "supabase/migrations/001.sql": "create table produtos (id int);\nalter table produtos enable row level security;\ncreate table pedidos (id int, email text);",
  "testes/pagar.test.js": 'it.skip("o mesmo aviso duas vezes credita uma vez", () => {})',
  "testes/dono.test.js": 'it("B não abre o pedido de A", () => {})',
  "security-test.json": { nome: "minha-loja", provas: { dono: { arquivo: "testes/dono.test.js", trecho: "B não abre o pedido de A" }, webhook: { arquivo: "testes/pagar.test.js", trecho: "o mesmo aviso duas vezes" }, equipe: { naoSeAplica: "um dono só" }, freio: { naoSeAplica: "login do Supabase" }, cupom: { naoSeAplica: "sem cupom" }, dados: { naoSeAplica: "exemplo" } } },
};
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const p = projeto({ ...loja, "app/pagar.ts": `const chave = "${chave.stripe}"` });
p.poe({ "app/pagar.ts": loja["app/pagar.ts"] }); p.grava("tirei a chave do código");

const saidas = { pt: null, en: null };
for (const [lang, arq, cmd, larg, cabe] of [["pt", "exemplo.svg", "npx github:0xViccari/security-test --so=seguranca", 840, 92], ["en", "example.svg", "npx github:0xViccari/security-test --only=security", 840, 92], ["pt", "exemplo-celular.svg", "npx github:0xViccari/security-test", 420, 44], ["en", "example-mobile.svg", "npx github:0xViccari/security-test", 420, 44]]) {
  const pequena = larg < 600;
  saidas[lang] ??= p.roda(`--lang=${lang}`, "--so=seguranca", "--com-rede").texto.trimEnd().split("\n");
  const texto = saidas[lang].filter((l) => !pequena || !/^ {6}|^0xViccari/.test(l));
  // Só o que acusa e o cabeçalho de cada grupo: a lista inteira não cabe numa imagem
  const linhas = [`$ ${cmd}`, ...texto].filter((l) => !/^ {2}✓/.test(l) || l.includes("dono.test")).filter((l, i, t) => !(/^\S/.test(l) && !/^(Ainda não|Not yet)/.test(l) && t[i - 1] === "" && t[i + 1] === "")).filter((l, i, t) => l || t[i - 1]).flatMap((l) => { const r = []; for (let s = l; s.length;) { if (s.length <= cabe) { r.push(s); break; } const c = s.lastIndexOf(" ", cabe); r.push(s.slice(0, c)); s = `${" ".repeat(pequena ? 4 : 6)}${s.slice(c + 1)}`; } return r.length ? r : [""]; });
  const cor = (l) => (l.startsWith("$") ? "#fff" : /^ {2}✕|^(Ainda não|Not yet)/.test(l) ? "#ff7b72" : /^ {2}!/.test(l) ? "#f2cc60" : /^ {2}✓/.test(l) ? "#7ee787" : /^ {4,6}|^(Achei|Found|Passar|Passing|0xViccari)/.test(l) ? "#9aa4b2" : "#fff");
  const A = 21, alto = 58 + linhas.length * A + 14;
  const corpo = linhas.map((l, i) => (l ? `<text x="24" y="${64 + i * A}" fill="${cor(l)}"${/^\S/.test(l) && !/^(Achei|Found|Passar|Passing|0xV|\$)/.test(l) ? ' font-weight="700"' : ""} style="animation-delay:${(i ? 0.7 + i * 0.09 : 0).toFixed(2)}s">${esc(l)}</text>` : "")).join("\n");
  fs.writeFileSync(new URL(arq, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${larg} ${alto}" width="${larg}" height="${alto}" role="img" aria-label="${lang === "pt" ? "Resultado da ferramenta numa loja com defeitos de propósito" : "The tool's output on a shop with deliberate flaws"}">
<style>text{font:14px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre;animation:a .25s both}@keyframes a{from{opacity:0}}@media(prefers-reduced-motion:reduce){text{animation:none}}</style>
<rect width="${larg}" height="${alto}" rx="10" fill="#0d1117"/><circle cx="26" cy="22" r="6" fill="#ff5f57"/><circle cx="46" cy="22" r="6" fill="#febc2e"/><circle cx="66" cy="22" r="6" fill="#28c840"/>
${corpo}
</svg>
`);
  console.log(arq, linhas.length, "linhas");
}
p.fim();
