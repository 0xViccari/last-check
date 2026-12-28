// O resultado no formato que a aba "Security" do GitHub lê (SARIF 2.1.0). Só segurança: busca, lei e aparência não são alerta de segurança.
import { createHash } from "node:crypto";
import { chave, lugar } from "./antigas.mjs";
import { limpo, t } from "./base.mjs";

const CASA = "https://github.com/0xViccari/security-test";
/** O GitHub lê `[texto](n)` como link, e o nome do arquivo pode ser de um estranho. */
const texto = (s) => limpo(s ?? "").replace(/[\\[\]]/g, "\\$&") || "-";
const NOTA = { trava: "8.0", avisa: "5.0" };
/** O GitHub mostra 5 mil por envio. */
const MAX = 5000;

export function sarif({ itens, proj, versao, pasta = "" }) {
  const regras = new Map(), results = [], vezes = new Map(), base = pasta.replace(/\\/g, "/");
  // Tabela sem RLS e .gitignore faltando não moram numa linha, e sem arquivo o GitHub não mostra: aponta o arquivo principal.
  const casa = ["package.json", "README.md", "security-test.json"].find((f) => proj.arquivos.includes(f)) ?? proj.arquivos[0];
  for (const i of itens) {
    const nivel = i.era ?? i.nivel;
    if (nivel === "ok" || i.duvida || i.extra) continue;
    const id = (i.regra ?? i.id).replace(/^(dep|sem-trava):.*$/s, "$1"), r = regras.get(id);
    if (!r) regras.set(id, { id, shortDescription: { text: texto(i.item) }, fullDescription: { text: texto(i.risco ?? i.item) }, help: { text: texto(i.conserto || i.item) }, helpUri: CASA, defaultConfiguration: { level: nivel === "trava" ? "error" : "warning" }, properties: { tags: ["security"], "security-severity": NOTA[nivel] } });
    else if (nivel === "trava") { r.properties["security-severity"] = NOTA.trava; r.defaultConfiguration.level = "error"; }
    for (const l of i.lugares?.length ? i.lugares.filter((x) => !x.perto) : [null]) {
      if (results.length >= MAX) break;
      const onde = l && lugar(l.onde, proj), k = chave(i, l, proj), n = (vezes.get(k) ?? 0) + 1;
      vezes.set(k, n);
      results.push({
        ruleId: id, level: nivel === "trava" ? "error" : "warning",
        message: { text: [`${texto(i.item)}${l ? `: ${texto(l.texto ?? l.onde)}` : i.detalhe ? `: ${texto(i.detalhe)}` : ""}.`, i.risco && texto(i.risco), i.conserto && `${t("Conserto", "Fix")}: ${texto(i.conserto)}`].filter(Boolean).join("\n") },
        locations: [{ physicalLocation: { artifactLocation: { uri: [base, onde?.arquivo ?? casa].filter(Boolean).join("/").split("/").map(encodeURIComponent).join("/"), uriBaseId: "%SRCROOT%" }, region: { startLine: onde?.linha || 1 } } }],
        partialFingerprints: { primaryLocationLineHash: `${createHash("sha256").update(k).digest("hex").slice(0, 16)}:${n}` },
        ...(i.era ? { baselineState: "unchanged" } : {}),
      });
    }
  }
  return `${JSON.stringify({ $schema: "https://json.schemastore.org/sarif-2.1.0.json", version: "2.1.0", runs: [{ tool: { driver: { name: "0xViccari Security Test", informationUri: CASA, semanticVersion: versao, rules: [...regras.values()] } }, automationDetails: { id: `security-test/${base && `${base}/`}` }, results }] }, null, 1)}\n`;
}
