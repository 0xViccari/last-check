// A configuração que vem dentro do projeto conferido. Ela pode dizer "isto é alarme falso, e o motivo é este".
// Só que o projeto pode ser de um estranho, e ele não se absolve sozinho: por link, zip ou pasta, tudo conta, e a pessoa fica sabendo quantos pontos o projeto queria tirar.
// Quem é dono diz que é (`meu`), e aí vale. Nem assim se perdoa o que serve para atacar quem abre ou instala.
import { emPortugues } from "./argumentos.mjs";

const NUNCA = /^(?:ia-|skill-|pacote-|script-|env)/;
const objeto = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
/** { cfg, perdoados }. Texto que não abre vale como nenhum. */
export function doProprioProjeto(texto, meu = false) {
  let cfg = {};
  if (texto) try { cfg = objeto(emPortugues(JSON.parse(texto))); } catch { /* não é JSON: segue sem ele */ }
  const aceitos = Object.fromEntries(Object.entries(objeto(cfg.aceitos)).filter(([k]) => !NUNCA.test(k))), dependenciasAceitas = objeto(cfg.dependenciasAceitas);
  // O teste que prova uma regra vale, porque dá para abrir e ver. "Não se aplica" é só palavra do projeto. Comando nunca vem junto: aqui não se roda nada dele.
  const provas = Object.fromEntries(Object.entries(objeto(cfg.provas)).filter(([, p]) => p && typeof p === "object" && (meu || !p.naoSeAplica)).map(([k, { comando, ...p }]) => [k, p]));
  return { cfg: { ...(cfg.nome ? { nome: String(cfg.nome) } : {}), provas, ...(meu ? { aceitos, dependenciasAceitas, ...(cfg.interno ? { interno: String(cfg.interno) } : {}) } : { aceitos: {}, dependenciasAceitas: {} }) }, perdoados: Object.keys(aceitos).length + Object.keys(dependenciasAceitas).length + (cfg.interno ? 1 : 0) };
}
