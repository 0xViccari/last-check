import { achavel, eSite, NAO_PAGINA, paginasDoSite } from "./achavel.mjs";
import { aparencia } from "./aparencia.mjs";
import { acoesComFalha, automacao } from "./automacao.mjs";
import { codigo } from "./codigo.mjs";
import { dependencias } from "./dependencias.mjs";
import { estranho } from "./estranho.mjs";
import { ia } from "./ia.mjs";
import { injecoes } from "./injecoes.mjs";
import { instrucoes } from "./instrucoes.mjs";
import { logica } from "./logica.mjs";
import { vizinhas } from "./mapa.mjs";
import { pacotes } from "./pacotes.mjs";
import { pagina } from "./pagina.mjs";
import { privacidade } from "./privacidade.mjs";
import { provas } from "./provas.mjs";
import { regras, tipos } from "./regras.mjs";
import { DE_TESTE, t } from "./base.mjs";
import { segredos } from "./segredos.mjs";
import { sobrasDaPasta } from "./sobras.mjs";
import { pareceInterno, ultima } from "./ultima.mjs";

const DADOS = /(^|\/)(?:migrations?|supabase|prisma)\/|\.sql$|schema\.prisma$|firestore\.rules$/i, BANCO = /["'\s](?:pg|postgres|mysql2?|mongoose|mongodb|@prisma\/client|drizzle-orm|better-sqlite3|sqlite3|knex|typeorm|sequelize|sqlalchemy|psycopg\w*|pymongo|django)["'\s=<>~\[]/i;
const LISTA = /(^|\/)(?:package\.json|requirements[\w.-]*\.txt|pyproject\.toml)$/;
/** Página de site, e não o molde que mora dentro de uma skill. */
const temPagina = (proj) => { const pastas = proj.arquivos.filter((f) => /\/SKILL\.md$/i.test(f)).map((f) => f.slice(0, -8)), raiz = proj.arquivos.some((f) => /^SKILL\.md$/i.test(f));
  return proj.arquivos.some((f) => /\.html?$/i.test(f) && !DE_TESTE.test(f) && !NAO_PAGINA.test(f) && !pastas.some((p) => f.startsWith(p)) && (!raiz || /^(?:(?:docs|public|site|www|web)\/)?[^/]+$/i.test(f)) && /<html/i.test(proj.le(f))); };
/** Todo `listen` diz 127.0.0.1 e nada no projeto fala de publicar. Atrás de um nginx o site também escuta assim: por isso a ferramenta pergunta em vez de decidir. */
const PUBLICA = /(^|\/)(?:vercel\.json|netlify\.toml|wrangler\.(?:toml|jsonc?)|fly\.toml|render\.ya?ml|Procfile|Dockerfile|docker-compose\.ya?ml|nginx[^/]*|Caddyfile|sitemap\.xml|CNAME)$|(^|\/)nginx\//i;
export function soNesteComputador(proj, quem) {
  if (quem.lista.some((x) => /Next|Nuxt|Astro|SvelteKit|WordPress|Laravel|Django|Rails/.test(x)) || proj.arquivos.some((f) => PUBLICA.test(f) && !DE_TESTE.test(f))) return false;
  let local = 0;
  for (const f of proj.arquivos) {
    if (!/\.(?:[mc]?[jt]s|py)$/.test(f) || DE_TESTE.test(f)) continue;
    const s = proj.le(f); if (!s || s.length > 2_000_000) continue;
    for (const m of s.matchAll(/\b(?:app|server|servidor|http|fastify)\w*\.(?:listen|run)\s*\(([^\n]{0,200})|\buvicorn\.run\s*\(([^\n]{0,200})/g)) { if (/["'`](?:127\.0\.0\.1|localhost|::1)["'`]/.test(m[1] ?? m[2])) local++; else return false; }
  }
  return local > 0;
}
/** O que o projeto é e o que ele não tem. Poucas linhas num projeto pequeno são o certo, mas quem lê precisa saber por quê. */
export function oQueE(proj, quem) {
  const nome = quem.skill ? t(`Skill para IA: ${quem.skill.textos} texto${quem.skill.textos === 1 ? "" : "s"}${quem.skill.programas ? ` e ${quem.skill.programas} programa${quem.skill.programas === 1 ? "" : "s"}` : ""}`, `AI skill: ${quem.skill.textos} text${quem.skill.textos === 1 ? "" : "s"}${quem.skill.programas ? ` and ${quem.skill.programas} program${quem.skill.programas === 1 ? "" : "s"}` : ""}`) : "";
  const banco = quem.lista.some((x) => /Supabase|Firebase/.test(x)) || proj.arquivos.some((f) => !DE_TESTE.test(f) && (DADOS.test(f) || (LISTA.test(f) && BANCO.test(proj.le(f)))));
  const falta = [!(quem.skill ? temPagina(proj) : eSite(quem, temPagina(proj))) && t("site", "website"), !banco && t("banco de dados", "database"), !quem.login && "login", !quem.pagamento && t("pagamento", "payments")].filter(Boolean);
  const semIsso = falta.length > 2 ? t(`Não achei ${falta.slice(0, -1).join(", ")} nem ${falta.at(-1)}: essas partes ficaram de fora.`, `Found no ${falta.slice(0, -1).join(", ")} or ${falta.at(-1)}: those parts were left out.`) : "";
  return [nome && `${nome}.`, semIsso].filter(Boolean).join(" ");
}

/** passo(n, total) avisa o andamento; no navegador é o que move a barra. semLoja: não pergunta à loja de pacotes (a página do navegador só fala com a osv.dev e o GitHub). */
export async function confere(proj, cfg, rel, { semHistorico = false, semRede = false, rodar = false, semProvas = false, soSeguranca = false, semLoja = false, passo = () => {} } = {}) {
  const quem = tipos(proj);
  if (cfg.interno && !soSeguranca) { soSeguranca = true; rel.nota(t("Segurança", "Security"), "interno-do-dono", t("Projeto de uso interno: só a segurança conta", "Internal project: only security counts"), "ok", String(cfg.interno).slice(0, 200)); }
  if (!soSeguranca && !cfg.site && !cfg.aceitos?.["servidor-local"] && soNesteComputador(proj, quem)) {
    soSeguranca = true;
    rel.nota(t("Segurança", "Security"), "servidor-local", t("É um site ou um programa que roda só no seu computador?", "Is this a website or a program that runs only on your computer?"), "avisa", t("o servidor só escuta em 127.0.0.1: busca, termos e aparência não foram conferidos", "the server only listens on 127.0.0.1: search, terms and looks were not checked"), t("Se é só seu, escreva `\"interno\": \"o motivo\"` no security-test.json. Se é um site publicado atrás de um proxy, escreva `\"site\": \"https://seu-endereco\"`, e a parte de site entra.", "If it is only yours, write `\"internal\": \"the reason\"` in security-test.json. If it is a website published behind a proxy, write `\"site\": \"https://your-address\"`, and the website part comes in."), true);
  }
  if (!soSeguranca && !cfg.site && !cfg.aceitos?.["parece-interno"] && pareceInterno(proj, quem)) {
    soSeguranca = true;
    rel.nota(t("Segurança", "Security"), "parece-interno", t("É um sistema só para quem tem login?", "Is this a system only for people with a login?"), "avisa", t("o site inteiro pede para ficar fora da busca e a entrada leva para dentro: busca, termos e aparência não foram conferidos", "the whole site asks to stay out of search and the front page leads inside: search, terms and looks were not checked"), t("Se é, escreva `\"interno\": \"o motivo\"` no security-test.json. Se é um site para o público, tire o `noindex`, porque ele some do Google, e escreva `\"site\": \"https://seu-endereco\"`.", "If so, write `\"internal\": \"the reason\"` in security-test.json. If it is a public website, remove the `noindex`, because it disappears from Google, and write `\"site\": \"https://your-address\"`."), true);
  }
  const partes = [
    () => segredos(proj, cfg, rel, { semHistorico }),
    async () => { await dependencias(proj, cfg, rel, { semRede }); if (!semLoja) await pacotes(proj, cfg, rel, { semRede }); await acoesComFalha(proj, cfg, rel, { semRede }); },
    () => { regras(proj, cfg, rel); automacao(proj, cfg, rel); ultima(proj, cfg, rel, { soSeguranca: soSeguranca || !!quem.skill, paginas: soSeguranca ? [] : paginasDoSite(proj) }); },
    () => injecoes(proj, cfg, rel),
    () => { codigo(proj, cfg, rel); ia(proj, cfg, rel); estranho(proj, cfg, rel); },
    () => { vizinhas(proj, cfg, rel); logica(proj, cfg, rel); },
    () => instrucoes(proj, cfg, rel, quem),
    ...(soSeguranca ? [] : [
    () => achavel(proj, cfg, rel, quem),
    () => aparencia(proj, cfg, rel, quem),
    () => pagina(proj, cfg, rel),
    () => privacidade(proj, cfg, rel, quem),
    () => sobrasDaPasta(proj, cfg, rel),
    ]),
    () => semProvas || provas(proj, cfg, rel, { rodar, quem }),
  ];
  const extras = soSeguranca ? [] : partes.slice(7, 12);
  for (let i = 0; i < partes.length; i++) { const de = rel.itens.length; if (!(quem.skill && i > 6 && i < 12 && !soSeguranca && !temPagina(proj))) await partes[i](); if (extras.includes(partes[i])) for (const x of rel.itens.slice(de)) x.extra = true; await passo(i + 1, partes.length); }
  quem.oQueE = oQueE(proj, quem);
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
