// A prova pedida pelo dono da ferramenta: o mesmo projeto como repositório, zip, pasta, terminal e site no ar dá a mesma resposta.
// Dividido em partes (portas-1 a portas-6) para rodarem ao mesmo tempo: cada projeto entra por seis portas.
import assert from "node:assert/strict";
import { test } from "node:test";
import { CODIGO, SITE_CERTO, SITES } from "./cenarios.mjs";
import { noSite, portas } from "./portas.mjs";

/** O que uma porta enxerga e a outra não tem como ver. Nada fora daqui pode ser diferente. */
export const SO_ALI = {
  terminal: ["segredo-historico"], // o histórico do git só existe na pasta de quem tem o projeto
  terminalSemGit: ["sem-git"], // e só ali dá para saber que o projeto não usa git
};
/** Lido do endereço: resposta do servidor, certificado, domínio e o que o navegador baixa. */
export const SO_NO_AR = ["https", "certificado", "hsts", "nosniff", "moldura", "referencia", "csp", "cors", "cookie", "navegador", "og-imagem", "email-falso", "script-sem-dono", "erro-404", "erro-404-saida", "js-pesado", "resposta-lenta", "fone-solto", "dado-aberto", "vazia", "link-quebrado"];
/** Lido dos arquivos: código, chaves e banco, que o visitante não recebe. */
export const SO_NOS_ARQUIVOS = ["segredo-arquivos", "env-no-git", "gitignore", "nome-publico", "arquivo-de-chave", "tls", "codigo", "injecao", "imagem-pesada", "aparencia:fontes", "lgpd:dado"];
export const TOTAL = CODIGO.length * 2 + SITES.length + 1;

const casa = (id, q) => (q instanceof RegExp ? q.test(id) : id === q), resumo = (itens, fora = []) => itens.filter((i) => !fora.includes(i.id)).map((i) => `${i.nivel} ${i.id} ${i.detalhe}`).sort();
const acusa = (itens, q) => itens.some((i) => i.nivel !== "ok" && casa(i.id, q));

export function parte(qual, de) {
  const todos = [...CODIGO.flatMap(([nome, q, ruim, bom]) => [[nome, q, ruim, true], [`${nome}, corrigido`, q, bom, false]]), ...SITES.map(([nome, q, a]) => [`site ${nome}`, q, a, true]), ["site em ordem", null, SITE_CERTO, false]];
  todos.forEach(([nome, quer, arquivos, tem], k) => k % de === qual && test(nome, async () => {
    const p = await portas(arquivos), base = resumo(p.link);
    for (const [porta, itens] of Object.entries(p)) {
      if (quer) assert.equal(acusa(itens, quer), tem, `${porta} ${tem ? "não achou" : "acusou à toa"}: ${quer}`);
      assert.deepEqual(resumo(itens, SO_ALI[porta]), base, `${porta} respondeu diferente do link`);
    }
    if (!nome.startsWith("site ")) return;
    const s = await noSite(arquivos), nivel = (itens, id) => itens.find((i) => i.id === id)?.nivel ?? "não está";
    if (quer) assert.ok(acusa(s, quer), `no ar não achou: ${quer}`);
    const difere = [...new Set([...s, ...p.link].map((i) => i.id))].filter((id) => !SO_NO_AR.includes(id) && !SO_NOS_ARQUIVOS.includes(id) && nivel(s, id) !== nivel(p.link, id));
    assert.deepEqual(difere.map((id) => `${id}: no ar ${nivel(s, id)}, nos arquivos ${nivel(p.link, id)}`), []);
  }));
}
