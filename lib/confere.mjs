// A conferência do projeto, na ordem. O terminal, o exemplo e o navegador passam todos por aqui: uma regra nova vale nos três.
import { achavel } from "./achavel.mjs";
import { aparencia } from "./aparencia.mjs";
import { acoesComFalha, automacao } from "./automacao.mjs";
import { codigo } from "./codigo.mjs";
import { dependencias } from "./dependencias.mjs";
import { estranho } from "./estranho.mjs";
import { ia } from "./ia.mjs";
import { injecoes } from "./injecoes.mjs";
import { instrucoes } from "./instrucoes.mjs";
import { vizinhas } from "./mapa.mjs";
import { pacotes } from "./pacotes.mjs";
import { pagina } from "./pagina.mjs";
import { privacidade } from "./privacidade.mjs";
import { provas } from "./provas.mjs";
import { regras, tipos } from "./regras.mjs";
import { segredos } from "./segredos.mjs";

/** passo(n, total) avisa o andamento; no navegador é o que move a barra. semLoja: não pergunta à loja de pacotes (a página do navegador só fala com a osv.dev e o GitHub). */
export async function confere(proj, cfg, rel, { semHistorico = false, semRede = false, rodar = false, semProvas = false, soSeguranca = false, semLoja = false, passo = () => {} } = {}) {
  const quem = tipos(proj);
  const partes = [
    () => segredos(proj, cfg, rel, { semHistorico }),
    async () => { await dependencias(proj, cfg, rel, { semRede }); if (!semLoja) await pacotes(proj, cfg, rel, { semRede }); await acoesComFalha(proj, cfg, rel, { semRede }); },
    () => { regras(proj, cfg, rel); automacao(proj, cfg, rel); },
    () => injecoes(proj, cfg, rel),
    () => { codigo(proj, cfg, rel); ia(proj, cfg, rel); estranho(proj, cfg, rel); },
    () => vizinhas(proj, cfg, rel),
    () => instrucoes(proj, cfg, rel),
    ...(soSeguranca ? [] : [
    () => achavel(proj, cfg, rel, quem),
    () => aparencia(proj, cfg, rel, quem),
    () => pagina(proj, cfg, rel),
    () => privacidade(proj, cfg, rel, quem),
    ]),
    () => semProvas || provas(proj, cfg, rel, { rodar, quem }),
  ];
  const extras = soSeguranca ? [] : partes.slice(7, 11); // busca, aparência, página e lei: conferidos, mas não são alerta de segurança
  for (let i = 0; i < partes.length; i++) { const de = rel.itens.length; await partes[i](); if (extras.includes(partes[i])) for (const x of rel.itens.slice(de)) x.extra = true; await passo(i + 1, partes.length); }
  return quem;
}

/** O mesmo problema em oito lugares é uma linha com oito endereços, não oito linhas. */
export function agrupa(itens, mostra = 5) {
  const saida = [], vistos = new Map();
  for (const i of itens) {
    const k = i.nivel === "ok" || !i.id.startsWith("inj:") ? null : `${i.grupo}|${i.item}|${i.nivel}`;
    if (k && vistos.has(k)) { vistos.get(k).onde.push(i.detalhe); continue; }
    const novo = { ...i, onde: [i.detalhe] };
    saida.push(novo); if (k) vistos.set(k, novo);
  }
  return saida.map(({ onde, ...i }) => (onde.length < 2 ? i : { ...i, detalhe: `${onde.slice(0, mostra).join(", ")}${onde.length > mostra ? ` +${onde.length - mostra}` : ""}`, vezes: onde.length }));
}
