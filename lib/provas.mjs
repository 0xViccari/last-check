import { spawnSync } from "node:child_process";
import path from "node:path";
import { regraEmIngles } from "./argumentos.mjs";
import { t } from "./base.mjs";

/** id → [título, o que o teste tem de provar, quando sugerir] */
export const REGRAS = {
  dono: [["Cada um só vê o que é seu", "People only see what is theirs"], ["Com duas contas, B usa o id de A para ler, mudar e apagar, e recebe não.", "With two accounts, B uses A's id to read, change and delete, and is refused."], (q) => q.login],
  equipe: [["Conta comum não faz ação de administrador", "A regular account cannot act as admin"], ["Uma conta comum chama cada ação de administração direto no servidor e recebe não.", "A regular account calls each admin action straight on the server and is refused."], (q) => q.login],
  freio: [["Senha e código param depois de algumas tentativas", "Passwords and codes stop after a few tries"], ["Depois de N erros, a tentativa seguinte é recusada, por conta e por endereço.", "After N failures the next try is refused, per account and per address."], (q) => q.login],
  webhook: [["Aviso de pagamento conta uma vez, e só se for verdadeiro", "A payment event counts once, and only if genuine"], ["Assinatura errada é recusada. O mesmo aviso duas vezes tem um efeito só. Sem o segredo configurado, fecha.", "A bad signature is refused. The same event twice has one effect. With no secret configured, it stays closed."], (q) => q.avisoPago ?? q.pagamento],
  preco: [["O preço vem do servidor", "The price comes from the server"], ["Valor mandado pelo navegador é ignorado. Pagamento pendente não libera nada.", "An amount sent by the browser is ignored. A pending payment unlocks nothing."], (q) => q.pagamento],
  cupom: [["Cupom e comissão não dão dinheiro de graça", "Coupons and commissions give no free money"], ["Indicar a si mesmo, duas compras juntas no limite e reembolso parcial.", "Self-referral, two purchases racing for the limit, and a partial refund."], (q) => q.cupom ?? q.pagamento],
  arquivo: [["Arquivo enviado é conferido pelo conteúdo", "Uploads are checked by content"], ["Página ou SVG disfarçado de foto é recusado, mesmo com nome .jpg.", "A page or SVG posing as a photo is refused, even when named .jpg."], (q) => q.envio],
  ia: [["O que a pessoa escreve não manda na IA", "What people type does not control the AI"], ["Texto malicioso não muda preço nem regra, e não mostra instrução ou dado de outra pessoa.", "Hostile text cannot change a price or a rule, nor reveal instructions or someone else's data."], (q) => q.ia],
  dados: [["A pessoa consegue levar e apagar os dados dela", "People can export and delete their data"], ["Exportar traz tudo o que é dela; apagar some de verdade.", "Export returns everything of theirs; delete really deletes."], (q) => q.login],
};

/** Teste pulado passa sempre: é o jeito mais comum de uma regra deixar de valer sem ninguém notar. */
export function pulado(texto, trecho) {
  const linhas = texto.split(/\r?\n/), i = trecho ? linhas.findIndex((l) => l.includes(trecho)) : -1;
  if (trecho && i < 0) return false;
  const PULA = /\b(?:it|test|describe|suite|context)\s*\.\s*(?:skip|todo|fixme)\b|\b(?:xit|xtest|xdescribe)\s*\(|@(?:pytest\.mark\.skip|unittest\.skip|Disabled|Ignore)\b|\bt\.Skip(?:Now)?\(|->markTestSkipped\(|\bskip:\s*(?:true|["'])/;
  if (trecho) return PULA.test(linhas.slice(Math.max(0, i - 2), i + 2).join("\n"));
  const casos = texto.match(/\b(?:it|test)\s*(?:\.\w+)?\s*\(|\bdef test_|\bfunc Test|function test/g)?.length ?? 0, fora = texto.match(new RegExp(PULA.source, "g"))?.length ?? 0;
  return casos > 0 && fora >= casos;
}

export function provas(proj, cfg, rel, { rodar = false, quem = {} } = {}) {
  const g = t("Regras do seu negócio", "Your business rules"), dadas = cfg.provas ?? {};
  const ids = [...new Set([...Object.keys(REGRAS).filter((id) => REGRAS[id][2](quem)), ...Object.keys(dadas)])];
  for (const id of ids) {
    const p = dadas[id] ?? {}, [titulo, prova] = REGRAS[id] ?? [[p.titulo ?? id, p.titulo ?? id], ["", ""]], item = p.titulo ?? t(...titulo);
    if (p.naoSeAplica) { rel.nota(g, `prova:${id}`, item, "ok", `${t("não se aplica", "does not apply")}: ${p.naoSeAplica}`); continue; }
    if (!p.arquivo) { rel.nota(g, `prova:${id}`, item, p.exigir ? "trava" : "avisa", t("nenhum teste indicado", "no test pointed to"), `${t(...prova)} ${t(`Escreva o teste e aponte em security-test.json, dentro de "provas": "${id}": { "arquivo": "testes/seu.test.js", "trecho": "nome do teste" }. Não cabe aqui? "${id}": { "naoSeAplica": "o motivo" }.`, `Write the test and point to it in security-test.json, inside "proofs": "${regraEmIngles(id)}": { "file": "tests/your.test.js", "snippet": "test name" }. Not your case? "${regraEmIngles(id)}": { "notApplicable": "the reason" }.`)}`.trim()); continue; }
    const arq = path.posix.normalize(String(p.arquivo).replaceAll("\\", "/"));
    if (/^(?:\.\.(?:\/|$)|\/|[a-z]:)/i.test(arq)) { rel.nota(g, `prova:${id}`, item, "trava", t("o caminho sai da pasta do projeto", "the path leaves the project folder")); continue; }
    const texto = proj.texto(arq);
    const falta = texto === null ? t(`sumiu o arquivo ${p.arquivo}`, `${p.arquivo} is gone`) : p.trecho && !texto.includes(p.trecho) ? t(`sumiu o teste "${p.trecho}" de ${p.arquivo}`, `the test "${p.trecho}" is gone from ${p.arquivo}`) : pulado(texto, p.trecho) ? t(`o teste está pulado em ${p.arquivo}`, `the test is skipped in ${p.arquivo}`) : "";
    if (falta) { rel.nota(g, `prova:${id}`, item, "trava", falta, t("Traga o teste de volta. Se a regra mudou, escreva o novo e atualize o security-test.json.", "Bring the test back. If the rule changed, write the new one and update security-test.json.")); continue; }
    if (rodar && p.comando) {
      const r = spawnSync(p.comando, { cwd: proj.raiz, shell: true, encoding: "utf8", timeout: 300_000, maxBuffer: 1 << 26 });
      rel.nota(g, `prova:${id}`, item, r.status === 0 ? "ok" : "trava", r.status === 0 ? t(`rodou e passou: ${p.arquivo}`, `ran and passed: ${p.arquivo}`) : `${t("o teste falhou", "the test failed")}: ${p.arquivo}`, t("Rode o comando sozinho para ver o erro inteiro.", "Run the command alone to see the whole error."));
    } else rel.nota(g, `prova:${id}`, item, "ok", p.arquivo);
  }
}
/** Modelo do security-test.json para quem está começando. */
export const modelo = (nome, site, quem) => ({
  nome, site: site ?? "", publicas: ["/"], privadas: [],
  provas: Object.fromEntries(Object.entries(REGRAS).filter(([, r]) => r[2](quem)).map(([id]) => [id, { arquivo: "", trecho: "", comando: "" }])),
  aceitos: {}, dependenciasAceitas: {},
});
