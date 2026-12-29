// Junta o motor num arquivo só, para o navegador:
//   node web/monta.mjs pasta/de/saida
// Precisa do esbuild só para montar (npm i --no-save esbuild, ou ESBUILD=caminho/do/pacote). Quem usa a ferramenta não precisa dele.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url)), saida = path.resolve(process.argv[2] ?? "web/pronto"), v = JSON.parse(fs.readFileSync(path.join(AQUI, "../package.json"), "utf8")).version;
const { build } = await import(process.env.ESBUILD ? pathToFileURL(path.join(process.env.ESBUILD, "lib/main.js")) : "esbuild");
const semNode = path.join(AQUI, "sem-node.mjs");
await build({
  entryPoints: [path.join(AQUI, "motor.mjs")], outfile: path.join(saida, "security-test.web.js"), bundle: true, minify: true, format: "iife", target: "es2022", charset: "utf8", legalComments: "none",
  define: { LC_VERSAO: JSON.stringify(v) },
  alias: Object.fromEntries(["fs", "path", "child_process", "dns/promises", "tls"].map((m) => [`node:${m}`, semNode])),
  banner: { js: `// 0xViccari Last Check ${v} (MIT) - github.com/0xViccari/last-check - roda inteiro neste aparelho` },
});
console.log(`${path.join(saida, "security-test.web.js")}: ${Math.round(fs.statSync(path.join(saida, "security-test.web.js")).size / 1000)} KB`);
