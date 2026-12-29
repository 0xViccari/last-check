// Selos do README, desenhados aqui: o serviço de fora falhava de vez em quando, e o GitHub guardava a imagem com "invalid".
//   node docs/selos.mjs          escreve docs/selos/*.svg com a versão do package.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url)), { version } = JSON.parse(fs.readFileSync(path.join(AQUI, "../package.json"), "utf8"));
export const SELOS = {
  "versao.svg": ["versão", version], "version.svg": ["version", version],
  "licenca.svg": ["licença", "MIT"], "license.svg": ["license", "MIT"],
  "dependencias.svg": ["dependências", "zero"], "dependencies.svg": ["dependencies", "zero"],
  "conferido.svg": ["conferido com", "0xViccari Last Check"], "checked.svg": ["checked with", "0xViccari Last Check"],
};
const larga = (s) => Math.round([...s].reduce((t, c) => t + (/[il.1]/.test(c) ? 4 : /[mMT]/.test(c) ? 9 : 6.7), 0)) + 14;
export function selo([nome, valor]) {
  const a = larga(nome), b = larga(valor), w = a + b;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${nome}: ${valor}"><title>${nome}: ${valor}</title><clipPath id="r"><rect width="${w}" height="20" rx="3"/></clipPath><g clip-path="url(#r)"><rect width="${a}" height="20" fill="#24292f"/><rect x="${a}" width="${b}" height="20" fill="#84ff2d"/></g><g font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" text-anchor="middle"><text x="${a / 2}" y="14" fill="#fff" textLength="${a - 12}">${nome}</text><text x="${a + b / 2}" y="14" fill="#0b0c0a" font-weight="700" textLength="${b - 12}">${valor}</text></g></svg>\n`;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(path.join(AQUI, "selos"), { recursive: true });
  for (const [f, s] of Object.entries(SELOS)) fs.writeFileSync(path.join(AQUI, "selos", f), selo(s));
  console.log(`${Object.keys(SELOS).length} selos, versão ${version}`);
}
