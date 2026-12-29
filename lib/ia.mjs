// O app que usa IA paga: quem gasta, quanto gasta e de quem são os textos que ela lê. A rota sem login nenhum é outra regra (`ia-aberta`).
// Cada uma tem o par certo, que não pode ser acusado, em testes/ia.test.mjs.
import { CHAMA_IA, chamada, chamadas, corpo, foge, NO_SERVIDOR } from "./acesso.mjs";
import { DE_TESTE, semAula, semComentario, t } from "./base.mjs";
import { IA_PY, rotasPy } from "./rotas-python.mjs";

const JS = /\.[mc]?[jt]sx?$/, PY = /\.py$/, MAX = 1_000_000;
const CONTA = () => t("Contas e pagamento", "Accounts & payments");

/** O trecho entre chaves que começa em `i`. */
function bloco(s, i, max = 12_000) {
  let nivel = 0;
  const de = s.indexOf("{", i), fim = Math.min(s.length, i + max);
  if (de < 0 || de - i > 40) return "";
  for (let j = de; j < fim; j++) if (s[j] === "{") nivel++; else if (s[j] === "}" && !--nivel) return s.slice(de, j + 1);
  return s.slice(de, fim);
}

// ---- Quem tem conta gasta à vontade ----
/** Qualquer sinal de que alguém conta o uso, em qualquer arquivo do projeto. Na dúvida, não acusa. */
const CONTA_O_USO = /rate[\s_-]?limit|limiter|throttle(?:r|:|_class)|@throttle|slow_?down|\bquotas?\b|\bcotas?\b|\bcredits?\b(?!\s*card)|credito|saldo|\b429\b|too many requests|arcjet|captcha|turnstile|max_?(?:requests|messages|mensagens|chats|generations|perguntas)|(?:messages?|requests?|chats?|mensagens|perguntas)_?(?:per|por)_?|(?:daily|monthly|usage|message|token|free|uso|plano?|diario|mensal)s?_?(?:limits?|counts?|usage|used|cap|budget)\b|limite(?![dr])|tokens?_?(?:used|usage|gast)|usage_?(?:records?|logs?|events?)|\bused_?tokens|budget(?!_?tokens)|orcamento/i;
/** Cada pessoa põe a própria chave: a conta é dela. */
const CHAVE_DELA = /user_?(?:openai_?|provider_?)?(?:api_?)?key|x-(?:openai|api|user|anthropic)-(?:api-)?key|api_?keys?["']?\s*[:=]\s*(?:req|request|body|data|input|settings|profile|user|await)\b|(?:headers|localStorage)[^\n]{0,40}api_?key|(?:getItem|cookies?(?:\(\))?\)?\.get)\([^)\n]{0,40}key/i;
const rotaDeIa = (s, f) => !/webhook|cron|admin|worker|internal|script|seed/i.test(f) && (PY.test(f) ? IA_PY.test(s) && rotasPy(s).length > 0 : JS.test(f) && CHAMA_IA.test(s) && NO_SERVIDOR(s, f) && /\b(?:req|request|c\.req)\.(?:json|body|text|formData)\b/.test(s));
export function semCota(arquivos) {
  const rotas = arquivos.filter(([f, s]) => rotaDeIa(s, f)).map(([f]) => f);
  return rotas.length && !arquivos.some(([, s]) => CONTA_O_USO.test(s) || CHAVE_DELA.test(s)) ? rotas : [];
}

// ---- A IA chama a si mesma sem parar ----
/** Um contador, um prazo ou uma pessoa digitando a cada volta seguram o laço. `max_tokens` limita a resposta, não as voltas. */
const FREIO = /\+\+|\+=\s*1\b|--|-=\s*1\b|\bmax(?!_?(?:output_?|completion_?|new_?)?tokens)\w*|limit|\bn?_?steps?\b|step_?count|passos?\b|tentativ|attempt|\brounds?\b|\bturns?\b|iterations?\b|\bdepth\b|budget|orcamento|Date\.now|time\.(?:time|monotonic)|deadline|timeout|aborted|cancel|question\(|readline|prompt\(|input\(|stdin/i;
const FERRAMENTA = /tool_?calls?|tool_?use|tool_?results?|function_?calls?/i, PELA_IA = /stop_?reason|finish_?reason|tool_?calls?|tool_?use/i;
const semFim = (cond) => /^\(?\s*(?:true|True|1)\s*\)?$/.test(cond) || (PELA_IA.test(cond) && !FREIO.test(cond) && !/<(?!=?\s*0)/.test(cond));
export function laco(s, f) {
  const solto = (miolo, ia) => ia.test(miolo) && FERRAMENTA.test(miolo) && !FREIO.test(miolo);
  if (PY.test(f)) {
    if (!IA_PY.test(s)) return false;
    const l = s.split("\n");
    return l.some((x, i) => {
      const m = /^([ \t]*)while\s+(.{1,300}?):\s*$/.exec(x);
      if (!m || !semFim(m[2].trim())) return false;
      let f2 = i + 1; while (f2 < l.length && f2 - i < 200 && (!l[f2].trim() || l[f2].search(/\S/) > m[1].length)) f2++;
      return solto(l.slice(i + 1, f2).join("\n"), IA_PY);
    });
  }
  if (!JS.test(f) || !CHAMA_IA.test(s)) return false;
  return [...s.matchAll(/\bwhile\s*\(|\bfor\s*\(\s*;\s*;\s*\)|\bdo\s*\{/g)].slice(0, 40).some((m) => {
    if (m[0][0] === "f") return solto(bloco(s, m.index + m[0].length), CHAMA_IA);
    if (m[0][0] === "d") { const b = bloco(s, m.index), resto = s.slice(m.index + b.length, m.index + b.length + 400), i = resto.search(/\bwhile\s*\(/); return i >= 0 && semFim(chamada(resto, i, 300).replace(/^\w+\s*/, "")) && solto(b, CHAMA_IA); }
    const c = chamada(s, m.index, 400);
    return semFim(c.replace(/^\w+\s*/, "")) && solto(bloco(s, m.index + c.length), CHAMA_IA);
  });
}

// ---- O visitante escolhe o modelo, a instrução ou o tamanho ----
const MANDA = /^(?:model|modelo|model_?(?:id|name)|system|system_?(?:prompt|message)|instructions|max_?(?:output_?|completion_?)?tokens)$/i;
export function visitanteManda(s, f) {
  if (!JS.test(f) || /admin|playground|eval/i.test(f) || !CHAMA_IA.test(s) || !NO_SERVIDOR(s, f) || CHAVE_DELA.test(s)) return false;
  const { inteiro, campos } = corpo(s);
  if (campos.some((n) => /api_?key/i.test(n))) return false;
  const nomes = [...campos.filter((n) => MANDA.test(n)).map(foge), ...inteiro.slice(0, 5).flatMap((b) => [...s.matchAll(new RegExp(`\\b${foge(b)}\\.(\\w{1,30})\\b`, "g"))].slice(0, 50).map((m) => m[1]).filter((n) => MANDA.test(n)).map((n) => `${foge(b)}\\.${n}`))];
  const pedidos = chamadas(s, /\.(?:chat\.completions|messages|responses)\.(?:create|stream)\s*\(|\b(?:generateText|streamText|generateObject|streamObject)\s*\(|\bJSON\.stringify\s*\(/g).filter((c) => /\bmessages\b|\bprompt\b|\binput\b/.test(c));
  return [...new Set(nomes)].some((n) => !new RegExp(`(?:includes|has|hasOwn|indexOf|test|get\\w*|resolve\\w*|valid\\w*|is\\w*|check\\w*|pick\\w*|choose\\w*|find\\w*)\\(\\s*(?:[\\w.]+\\s*,\\s*)?${n}\\b|\\[\\s*${n}\\s*\\]|\\b${n}\\s*(?:[!=]==?|in\\b|[<>])|switch\\s*\\(\\s*${n}\\b`).test(s)
    && pedidos.some((c) => new RegExp(`\\b(?:model|system|instructions|max_?\\w*tokens)\\s*:\\s*(?:\\w+(?:\\.\\w+)?\\(\\s*)?${n}\\s*(?:\\)|,|\\}|\\|\\||\\?\\?|\\n)${n.includes(".") ? "" : `|[{,]\\s*${n}\\s*[,}]`}`, "i").test(c)));
}

// ---- A busca da IA lê os textos de todo mundo ----
const DONO = "(?:user|owner|tenant|org|organi[sz]ation|workspace|team|account|customer|company|empresa|cliente|usuario)_?id", TEM_DONO = new RegExp(`\\b${DONO}\\b`, "i");
/** Função de busca por parecença que passa por cima da RLS, numa tabela que tem dono, sem olhar o dono. Devolve os nomes. */
export function buscaNoBanco(sql, codigo = []) {
  if (!/<=>|<->|<#>/.test(sql)) return [];
  const comDono = new Set([...sql.matchAll(/\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(?:"?\w+"?\.)?"?(\w+)"?\s*\(([^;]{1,6000})/gi)].filter((m) => new RegExp(`(?:^|[,(\\n])\\s*"?${DONO}"?\\s+\\w`, "i").test(m[2])).map((m) => m[1].toLowerCase()));
  for (const m of sql.matchAll(/\balter\s+table\s+(?:only\s+)?(?:if\s+exists\s+)?(?:"?\w+"?\.)?"?(\w+)"?\s+add\s+column\s+(?:if\s+not\s+exists\s+)?"?(\w+)/gi)) if (new RegExp(`^${DONO}$`, "i").test(m[2])) comDono.add(m[1].toLowerCase());
  const funcoes = new Map();
  for (const m of [...sql.matchAll(/\bcreate\s+(?:or\s+replace\s+)?function\s+(?:"?public"?\.)?"?(\w+)"?\s*\(/gi)].slice(0, 500)) {
    const perto = sql.slice(m.index, m.index + 3000), a = /\bas\s+(\$\w*\$)/i.exec(perto);
    if (!a) continue;
    const de = m.index + a.index + a[0].length, ate = sql.indexOf(a[1], de);
    if (ate > 0 && ate - de < 20_000) funcoes.set(m[1].toLowerCase(), { fora: perto.slice(0, a.index) + sql.slice(ate, ate + 200).split(";")[0], miolo: sql.slice(de, ate) }); // recriada, vale a última
  }
  return [...funcoes].filter(([n, { fora, miolo }]) => {
    if (!/<=>|<->|<#>/.test(miolo) || TEM_DONO.test(fora + miolo) || /\bauth\s*\.|current_setting|filter|\bmetadata\b/i.test(fora + miolo) || /\bwhere\b[^;]{0,600}\b\w+_ids?\b/i.test(miolo)) return false; // quem chama já escolhe de quais arquivos
    if (![...miolo.matchAll(/\b(?:from|join)\s+(?:"?public"?\.)?"?(\w+)/gi)].some((m) => comDono.has(m[1].toLowerCase()))) return false;
    if (/\bsecurity\s+definer\b/i.test(fora)) return !new RegExp(`\\brevoke\\b[^;]{0,200}\\bfunction\\b[^;]{0,80}\\b${n}\\b`, "i").test(sql);
    // Sem isso a RLS vale. A não ser que o código chame com a chave que passa por cima dela.
    return codigo.some(([f, s]) => !/admin|cron|script|seed/i.test(f) && /SERVICE_ROLE|SUPABASE_SECRET/.test(s) && [...s.matchAll(new RegExp(`\\.rpc\\(\\s*["'\`]${n}["'\`]`, "gi"))].some((m) => !TEM_DONO.test(s.slice(m.index, m.index + 600))));
  }).map(([n]) => n);
}

const VETOR = /pinecone|chroma|qdrant|weaviate|milvus|turbopuffer|upstash\/vector|VectorStore/i;
const GUARDA_DONO = new RegExp(`\\b(?:metadatas?|payload|attributes)["']?\\s*[:=]\\s*\\[?\\s*\\{[^{}]{0,400}\\b${DONO}\\b`, "i");
/** O texto é guardado com o dono ao lado, e na hora de buscar ninguém usa isso. Devolve os arquivos da busca. */
export function buscaNoVetor(arquivos) {
  const seus = arquivos.filter(([f, s]) => (JS.test(f) || PY.test(f)) && VETOR.test(s));
  // Um espaço por cliente (`namespace`, `collection` com o id no nome) também separa.
  if (!seus.some(([, s]) => GUARDA_DONO.test(s)) || seus.some(([, s]) => /namespace|partition|with_?tenant|tenant\s*[:=(]/i.test(s))) return [];
  return seus.filter(([f, s]) => !/admin|script|seed|eval/i.test(f) && !/\bfilters?\b|\bwhere\b|\bexpr\b/i.test(s)
    && chamadas(s, /\.(?:query|search|query_points|similarity_?[sS]earch\w*)\s*\(/g).some((c) => /top_?k\b|n_results|query_?embeddings?|query_?vector|\bvector\s*[:=]|similarity/i.test(c) && !TEM_DONO.test(c))).map(([f]) => f);
}

export function ia(proj, cfg, rel) {
  const aceito = cfg.aceitos ?? {}, vale = proj.arquivos.filter((f) => !DE_TESTE.test(f) && !/\.min\.js$/.test(f)), limpo = (f) => { const s = proj.le(f); return s && s.length <= MAX ? semComentario(semAula(s, f), f) : ""; };
  const codigo = vale.filter((f) => JS.test(f) || PY.test(f)).map((f) => [f, limpo(f)]);
  if (!codigo.some(([, s]) => CHAMA_IA.test(s) || IA_PY.test(s) || VETOR.test(s) || /embedding/i.test(s))) return;
  // Quem conta o uso pode estar no banco, na lista de pacotes ou no arquivo do servidor.
  const resto = vale.filter((f) => /\.(?:sql|prisma|toml|ya?ml|php|rb|go|vue|svelte)$|(^|\/)(?:package\.json|requirements[\w-]*\.txt|vercel\.json|wrangler\.jsonc?)$/.test(f)).map((f) => [f, limpo(f)]);
  const nota = (id, maus, item, conserto) => { const l = maus.filter((f) => !aceito[`${id}:${f}`]); if (l.length) rel.nota(CONTA(), id, t(...item), "avisa", `${l.slice(0, 5).join(", ")}${l.length > 5 ? "…" : ""}`, t(...conserto)).em(l); return l.length; };
  const jaAberta = rel.itens.some((i) => i.id === "ia-aberta" && i.nivel !== "ok");
  const sql = resto.filter(([f]) => f.endsWith(".sql")).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, s]) => s).join("\n;\n");
  const achou = [
    !jaAberta && nota("ia-sem-cota", semCota([...codigo, ...resto]), ["Cada pessoa tem um limite de uso da IA", "Each person has an AI usage limit"], ["Não vi limite em nenhum arquivo do projeto. Conte os pedidos de cada pessoa por dia e responda 429 acima disso. E ponha um teto de gasto no painel do serviço de IA.", "No limit seen in any project file. Count each person's daily requests and answer 429 above it. And set a spending cap in the AI provider's dashboard."]),
    nota("ia-sem-fim", codigo.filter(([f, s]) => laco(s, f)).map(([f]) => f), ["A IA tem um número máximo de voltas", "The AI has a maximum number of rounds"], ["Quem decide parar é a própria IA. Conte as voltas e saia em 10 ou 20: `for (let volta = 0; volta < 10; volta++)`.", "Only the AI decides when to stop. Count the rounds and leave at 10 or 20: `for (let round = 0; round < 10; round++)`."]),
    nota("ia-do-visitante", codigo.filter(([f, s]) => visitanteManda(s, f)).map(([f]) => f), ["Você escolhe o modelo e a instrução da IA", "You choose the AI's model and instructions"], ["Deixe o modelo, a instrução e o tamanho da resposta fixos no servidor. Se a pessoa pode escolher, aceite só os nomes de uma lista.", "Keep the model, the instructions and the reply size fixed on the server. If people may choose, accept only names from a list."]),
    nota("busca-de-todos", [...buscaNoVetor(codigo), ...buscaNoBanco(sql, codigo).map((n) => `${n}()`)], ["A busca da IA só lê os textos de quem perguntou", "The AI search only reads the asker's own texts"], ["Filtre a busca pelo dono, com o id de quem está logado: `filter: { userId }`, ou `where user_id = auth.uid()` na função do banco. Se os textos são de todos, aceite este item.", "Filter the search by owner, using the signed-in id: `filter: { userId }`, or `where user_id = auth.uid()` in the database function. If the texts belong to everyone, accept this item."]),
  ].some(Boolean);
  if (!achou && !jaAberta && codigo.some(([f, s]) => rotaDeIa(s, f))) rel.nota(CONTA(), "ia-gasto", t("Erros conhecidos de quem usa IA paga: 4 conferidos sem achar", "Known mistakes in paid AI use: 4 checked, none found"), "ok");
}
