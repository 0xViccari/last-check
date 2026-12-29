// A mesma conferência do terminal, dentro do navegador, num trabalhador à parte: a página não trava enquanto ele lê.
// Entra: { tipo: "pasta" | "zip" | "link" | "site" | "exemplo", ... }. Sai: { passo } durante, e { pronto } ou { erro } no fim.
import { opcoes, Relatorio } from "../lib/base.mjs";
import { cartao, legenda, podeMostrar, seloReadme, seloSite } from "../lib/cartao.mjs";
import { agrupa, confere } from "../lib/confere.mjs";
import { DEFEITOS, loja } from "../lib/exemplo.mjs";
import { emPortugues } from "../lib/argumentos.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { acao, golpe, paraIa, prioridades, relatorioHtml } from "../lib/relatorio-html.mjs";
import { site } from "../lib/site.mjs";
import { daPastaSolta, doGitHub, doZip, Recusa } from "./entrada.mjs";
import { dnsPublico, enderecoDoSite, janela } from "./janela.mjs";

/** O que vai para a tela, igual para projeto e para site. */
function entrega(rel, nome, mais) {
  const itens = agrupa(rel.itens), [trava, avisa, ok] = ["trava", "avisa", "ok"].map((n) => itens.filter((i) => i.nivel === n).length);
  return {
    nome, trava, avisa, ok, golpe: golpe(rel.itens), ...mais,
    primeiro: prioridades(rel.itens).map((i) => ({ id: i.id, nivel: i.nivel, item: i.item, acao: acao(i), detalhe: i.detalhe })),
    itens: itens.map(({ grupo, id, item, nivel, detalhe, conserto, risco, voce }) => ({ grupo, id, item, nivel, detalhe, conserto, risco, voce })),
    mostrar: podeMostrar(rel.itens) && !mais.exemplo ? { cartao: cartao({ itens }), selo: seloSite(), readme: seloReadme(), legenda: legenda() } : null,
    ia: paraIa(nome, rel.itens, { site: !!mais.site }), html: relatorioHtml({ nome, itens, trava, avisa, ok, noAr: !!mais.deFora, site: !!mais.site, versao: typeof LC_VERSAO === "string" ? LC_VERSAO : "", exemplo: !!mais.exemplo }),
  };
}
/** Site no ar: a página não alcança o site de outra pessoa sozinha, então o servidor dela (`p.janela`) abre e o motor confere aqui. */
async function noAr(p, passo, busca) {
  const u = enderecoDoSite(p.url);
  if (!u) throw new Recusa("endereco");
  const porta = janela(p.janela, { busca, passo: (n) => passo({ fase: "abrindo", n }) }), rel = new Relatorio();
  // Quem digita só o nome não sabe se tem cadeado: tenta com ele e, sem resposta, sem ele.
  let casa = u;
  if (!(await porta.responde(u.href)) && !porta.recusado) {
    casa = new URL(u); casa.protocol = "http:";
    if (u.protocol === "http:" || !(await porta.responde(casa.href))) throw new Recusa("site-fora");
  }
  await site(casa.href, {}, rel, { abrir: porta.abrir, dns: dnsPublico(busca), confirma: async () => true, certificado: async () => (porta.recusado ? { erro: "RECUSADO" } : null), estranho: true, teto: 24 });
  // Só a primeira linha saiu: a entrada não deixou ver o resto. "Nada trava" com um aviso só pareceria resultado, e não é.
  const [so, ...resto] = rel.itens;
  if (so?.id === "site" && so.nivel === "avisa" && !resto.length) throw new Recusa(/\d{3}/.test(so.detalhe) ? "site-recusou" : "site-outro");
  return entrega(rel, casa.hostname.replace(/^www\./, ""), { achei: [], arquivos: porta.abertos, total: porta.abertos, faltou: 0, deFora: true, site: true, perdoados: 0 });
}

export async function trabalha(p, passo = () => {}, busca) {
  opcoes.en = !!p.en;
  if (p.tipo === "site") return noAr(p, passo, busca);
  const lendo = (n, total) => passo({ fase: "lendo", n, total });
  const e = p.tipo === "exemplo" ? { ...loja(p.consertados), tamanhos: {}, veioDoGit: true, total: 0 }
    : p.tipo === "zip" ? await doZip(p.arquivo, lendo) : p.tipo === "link" ? await doGitHub(p.link, lendo, busca) : await daPastaSolta(p.arquivos, lendo);
  const proj = new ProjetoMemoria(e.textos, e);
  if (!proj.arquivos.length) throw new Recusa("vazio");
  // Projeto dos outros não traz a própria absolvição: a configuração dele não vale.
  let cfg = e.cfg ?? {};
  if (!e.deFora && !e.cfg && e.textos["security-test.json"]) try { cfg = emPortugues(JSON.parse(e.textos["security-test.json"])); } catch { cfg = {}; }
  // Aqui não dá para saber de quem é o zip. Golpe contra a IA não se perdoa sozinho, e o que o projeto manda ignorar fica à vista.
  const perdao = cfg.aceitos && typeof cfg.aceitos === "object" && !Array.isArray(cfg.aceitos) ? cfg.aceitos : {};
  cfg.aceitos = Object.fromEntries(Object.entries(perdao).filter(([k]) => !/^ia-/.test(k)));
  const perdoados = Object.keys(cfg.aceitos).length + Object.keys(cfg.dependenciasAceitas ?? {}).length;
  const rel = new Relatorio(), nome = String(cfg.nome || e.nome).slice(0, 80);
  // Devolver a vez entre as partes deixa a barra andar.
  const quem = await confere(proj, cfg, rel, { semProvas: !!e.deFora, semRede: p.tipo === "exemplo" || !!p.semRede, semLoja: true, passo: (n, total) => { passo({ fase: "conferindo", n, total }); return new Promise((ok) => setTimeout(ok)); } });
  return entrega(rel, nome, { achei: quem.lista, arquivos: Object.keys(e.textos).length, total: e.total, faltou: e.faltou ?? 0, deFora: !!e.deFora, perdoados, ...(p.tipo === "exemplo" ? { exemplo: true } : {}) });
}
export { DEFEITOS };

if (typeof WorkerGlobalScope !== "undefined" && globalThis instanceof WorkerGlobalScope) {
  globalThis.onmessage = async ({ data }) => {
    try { postMessage({ vez: data.vez, pronto: await trabalha(data, (x) => postMessage({ vez: data.vez, passo: x })) }); }
    catch (x) { postMessage({ vez: data.vez, erro: x instanceof Recusa ? x.motivo : "defeito" }); }
  };
}
