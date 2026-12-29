// O app que usa IA paga: quem gasta, quanto gasta e de quem são os textos que ela lê. A rota sem login nenhum é outra regra (`ia-aberta`).
// Cada uma tem o par certo, que não pode ser acusado, em testes/ia.test.mjs.
import { CHAMA_IA, chamada, chamadas, corpo, foge } from "./acesso.mjs";
import { DE_TESTE, semAula, semComentario, t } from "./base.mjs";
import { IA_PY, rotasPy } from "./rotas-python.mjs";

const JS = /\.[mc]?[jt]sx?$/, PY = /\.py$/, MAX = 1_000_000, NOSSO = /webhook|cron|admin|worker|internal|script|seed/i;
const CONTA = () => t("Contas e pagamento", "Accounts & payments");

/** O trecho entre chaves que começa em `i`. */
function bloco(s, i, max = 12_000) {
  let nivel = 0;
  const de = s.indexOf("{", i), fim = Math.min(s.length, i + max);
  if (de < 0 || de - i > 40) return "";
  for (let j = de; j < fim; j++) if (s[j] === "{") nivel++; else if (s[j] === "}" && !--nivel) return s.slice(de, j + 1);
  return s.slice(de, fim);
}
/** Python: as linhas de baixo com recuo maior que o da linha `i`. */
function recuado(l, i) {
  const r = l[i].search(/\S/); let f = i + 1;
  while (f < l.length && f - i < 200 && (!l[f].trim() || l[f].search(/\S/) > r)) f++;
  return l.slice(i + 1, f).join("\n");
}

// ---- Uso sem limite por pessoa ----
/** Qualquer sinal de que alguém conta o uso, em qualquer arquivo do projeto. Na dúvida, não acusa. */
const CONTA_O_USO = /rate[\s_-]?limit|limiter|throttle(?:r|:|_class)|@throttle|slow_?down|\bquotas?\b|\bcotas?\b|\bcredits\b|credit_?balance|creditos\b|saldo|(?:status(?:_code)?\s*[:=(]\s*|HTTPException\(\s*|abort\(\s*)429\b|TOO_MANY_REQUESTS|arcjet|captcha|turnstile|max_?(?:requests|messages|mensagens|chats|generations|perguntas)|(?:messages?|requests?|chats?|mensagens|perguntas)_?(?:per|por)_?|(?:daily|monthly|usage|message|token|free|uso|plano?|diario|mensal)s?_?(?:limits?|counts?|usage|used|cap|budget)\b|limite(?![dr])(?!\s+de\s+(?:caracteres|tamanho))|tokens?_?(?:used|usage|gast)|usage_?(?:records?|logs?|events?)|\bused_?tokens|budget(?!_?tokens)|orcamento/i;
/** Cada pessoa põe a própria chave: a conta é dela. */
const CHAVE_DELA = /\buser_?(?:openai_?|provider_?)?api_?key|(?:headers(?:\(\))?\)?\s*(?:\.get\(|\[)|getItem\(|cookies?(?:\(\))?\)?\.get\()[^)\]\n]{0,40}(?:api[-_]?key|openai|anthropic)|\bapi_?keys?["']?\s*[:=]\s*(?:req|request|body|data|input|settings|profile|user|await)\b/i;
const chamaIa = (s, f) => (PY.test(f) ? IA_PY : CHAMA_IA).test(s);
/** Quem lê o corpo de um pedido é o servidor, more o arquivo onde morar. */
const noServidor = (s) => /\b(?:req|request|c\.req)\.(?:json|body|text|formData)\b|\breadBody\b/.test(s) && !/^\s*["']use client["']/m.test(s.slice(0, 2000));
const recebe = (s, f) => !NOSSO.test(f) && (PY.test(f) ? rotasPy(s).length > 0 : JS.test(f) && noServidor(s));
/** Acha quem importa um destes arquivos, pelo nome. */
const importa = (arqs) => { const n = [...new Set(arqs.map((f) => f.split("/").pop().replace(/\.\w+$/, "")).filter((x) => x !== "index" && x !== "route" && x.length > 1))].slice(0, 40).map(foge).join("|");
  return n ? new RegExp(`(?:\\bfrom\\s*["'][^"'\\n]{0,200}/|\\brequire\\(["'][^"'\\n]{0,200}/|^from\\s+[\\w.]*?|^from\\s+[\\w.]{1,100}\\s+import\\s+)(?:${n})(?:\\.\\w+)?(?:["']|\\s|$)`, "m") : null; };
/** As rotas que chamam a IA, direto ou por uma função guardada em outro arquivo. */
function rotasDeIa(arquivos) {
  const traz = importa(arquivos.filter(([f, s]) => (JS.test(f) || PY.test(f)) && !NOSSO.test(f) && chamaIa(s, f)).map(([f]) => f));
  return arquivos.filter(([f, s]) => recebe(s, f) && (chamaIa(s, f) || !!traz?.test(s))).map(([f]) => f);
}
export function semCota(arquivos) {
  const rotas = rotasDeIa(arquivos);
  return rotas.length && !arquivos.some(([, s]) => CONTA_O_USO.test(s) || CHAVE_DELA.test(s)) ? rotas : [];
}

// ---- A IA chama a si mesma sem parar ----
/** Um contador, um prazo ou uma pessoa digitando a cada volta seguram o laço. `max_tokens` limita a resposta, não as voltas. */
const FREIO = /\+\+|\+=\s*1\b|--|-=\s*1\b|\bmax(?!_?(?:output_?|completion_?|new_?)?tokens)\w*|limit|\bn?_?steps?\b|step_?count|passos?\b|tentativ|attempt|\brounds?\b|\bturns?\b|iterations?\b|\bdepth\b|profundidade|voltas?\b|budget|orcamento|Date\.now|time\.(?:time|monotonic)|deadline|aborted|cancel|question\(|readline|prompt\(|input\(|stdin/i;
const FERRAMENTA = /tool_?calls?|tool_?use|tool_?results?|function_?calls?/i, PELA_IA = /stop_?reason|finish_?reason|tool_?calls?|tool_?use/i;
/** O resultado volta para a mesma conversa. Fila de trabalho não faz isso: cada volta dela é um pedido novo. */
const VOLTA = /(?:messages?|mensagens|history|historico|input|conversa|contents?)\w*\.(?:push|append|extend|add\w*)\(|\b\w*(?:messages|mensagens|history|historico|input|contents)\s*(?:\+=|=\s*(?:\[\s*(?:\.\.\.|\*)|\w+\.concat\())/i;
const semFim = (cond) => { const c = cond.replace(/^\((.*)\)$/s, "$1").trim(); return /^(?:true|True|1)$/.test(c) || /^(?:!\s*|not\s+)(?:is_?)?(?:done|finished|complete[d]?|acabou|pronto|terminou|fim)$/i.test(c) || (PELA_IA.test(c) && !FREIO.test(c) && !/<(?!=?\s*0)/.test(c)); };
/** O contador do `for` de dentro e o `.limit(10)` de uma consulta não contam as voltas de fora. */
const solto = (miolo, ia) => ia.test(miolo) && FERRAMENTA.test(miolo) && VOLTA.test(miolo) && !FREIO.test(miolo.replace(/\bfor\s*\([^{}\n]{0,200}\)\s*\{?/g, "").replace(/\.limit\(/g, "("));
export function laco(s, f) {
  if (PY.test(f)) {
    if (!IA_PY.test(s)) return false;
    const l = s.split("\n");
    return l.some((x, i) => {
      const m = /^[ \t]*while\s+(.{1,300}?):\s*$/.exec(x);
      if (m) return semFim(m[1].trim()) && solto(recuado(l, i), IA_PY);
      const d = /^[ \t]*(?:async\s+)?def\s+(\w+)\s*\((.{0,300})\)[^()]{0,80}:\s*$/.exec(x);
      if (!d || FREIO.test(d[2])) return false;
      const miolo = recuado(l, i); return new RegExp(`(?:return|await)\\s+(?:self\\.)?${d[1]}\\(`).test(miolo) && solto(miolo, IA_PY);
    });
  }
  if (!JS.test(f) || !CHAMA_IA.test(s)) return false;
  return [...s.matchAll(/\bwhile\s*\(|\bfor\s*\(\s*;\s*;\s*\)|\bdo\s*\{/g)].slice(0, 40).some((m) => {
    if (m[0][0] === "f") return solto(bloco(s, m.index + m[0].length), CHAMA_IA);
    if (m[0][0] === "d") { const b = bloco(s, m.index), resto = s.slice(m.index + b.length, m.index + b.length + 400), i = resto.search(/\bwhile\s*\(/); return i >= 0 && semFim(chamada(resto, i, 300).replace(/^\w+\s*/, "")) && solto(b, CHAMA_IA); }
    const c = chamada(s, m.index, 400);
    return semFim(c.replace(/^\w+\s*/, "")) && solto(bloco(s, m.index + c.length), CHAMA_IA);
  }) || [...s.matchAll(/\bfunction\s+(\w{1,60})\s*\(([^()]{0,300})\)[^{};]{0,80}(?=\{)|\bconst\s+(\w{1,60})\s*=\s*async\s*\(([^()]{0,300})\)[^{};]{0,80}=>\s*(?=\{)/g)].slice(0, 200).some((m) => {
    if (FREIO.test(m[2] ?? m[4])) return false;
    const b = bloco(s, m.index + m[0].length); return CHAMA_IA.test(b) && new RegExp(`(?:return|await)\\s+${m[1] ?? m[3]}\\(`).test(b) && solto(b, CHAMA_IA);
  });
}

// ---- O visitante escolhe o modelo, a instrução ou o tamanho ----
const CAMPO = "(?:model|modelo|model_?(?:id|name)|system|system_?(?:prompt|message)|instructions|max_?(?:output_?|completion_?)?tokens)", MANDA = new RegExp(`^${CAMPO}$`, "i");
const PASSA_POR = "(?:includes|has|hasOwn|indexOf|test|min|max|clamp|get\\w*|resolve\\w*|valid\\w*|is\\w*|check\\w*|pick\\w*|choose\\w*|find\\w*|escolh\\w*)";
const olhado = (n, s) => new RegExp(`${PASSA_POR}\\(\\s*(?:[\\w.]+\\s*,\\s*)?${n}\\b|\\[\\s*${n}\\s*\\]|\\b${n}\\s*(?:[!=]==?|(?:not\\s+)?in\\b|[<>])|switch\\s*\\(\\s*${n}\\b`).test(s);
export function visitanteManda(s, f) {
  if (/admin|playground|eval/i.test(f) || !chamaIa(s, f) || CHAVE_DELA.test(s)) return false;
  // FastAPI: `Literal[...]` ou `Enum` no formato do pedido já é a lista do que vale.
  if (PY.test(f)) return !/\bLiteral\[|\bEnum\b|validator/.test(s) && rotasPy(s).some((r) => r.corpo.some(({ nome }) => [...r.miolo.matchAll(new RegExp(`\\b(?:model|system|max_tokens)\\s*=\\s*(${foge(nome)}\\.${CAMPO})\\s*[,)\\n]`, "gi"))].some((m) => !olhado(foge(m[1]), s))));
  if (!JS.test(f) || !noServidor(s)) return false;
  const { inteiro, campos } = corpo(s);
  if (new RegExp(`(?<!\\bJSON)\\.(?:safeParse|parse|parseAsync|safeParseAsync|validate\\w*)\\(\\s*(?:await\\s+)?(?:${[...inteiro.map(foge), "req", "request", "c\\.req"].join("|")})\\b`).test(s)) return false; // o formato do pedido é conferido
  if (campos.some((n) => /api_?key/i.test(n))) return false;
  const nomes = [...campos.filter((n) => MANDA.test(n)).map(foge), ...[...inteiro.slice(0, 5), "req.body"].flatMap((b) => [...s.matchAll(new RegExp(`\\b${foge(b).replace(".", "\\.")}\\.(\\w{1,30})\\b`, "g"))].slice(0, 50).map((m) => m[1]).filter((n) => MANDA.test(n)).map((n) => `${foge(b).replace(".", "\\.")}\\.${n}`))];
  const pedidos = chamadas(s, /\.(?:chat\.completions|messages|responses)\.(?:create|stream)\s*\(|\b(?:generateText|streamText|generateObject|streamObject)\s*\(|\bJSON\.stringify\s*\(/g).filter((c) => /\bmessages\b|\bprompt\b|\binput\b/.test(c));
  return [...new Set(nomes)].some((n) => !olhado(n, s) && pedidos.some((c) => new RegExp(`\\b(?:model|system|instructions|max_?\\w*tokens)\\s*:\\s*(?:\\w+(?:\\.\\w+)?\\(\\s*)?${n}\\s*(?:\\)|,|\\}|\\|\\||\\?\\?|\\n)${n.includes(".") ? "" : `|[{,]\\s*${n}\\s*[,}]`}`, "i").test(c)));
}

// ---- A busca da IA lê os textos de todo mundo ----
const DONO = "(?:user|owner|tenant|org|organi[sz]ation|workspace|team|account|customer|company|empresa|cliente|usuario)_?id", TEM_DONO = new RegExp(`\\b${DONO}\\b`, "i"), PERTO = /<=>|<->|<#>/;
/** As tabelas que guardam de quem é cada linha: nas migrações, no Drizzle e no Prisma. */
function comDono(sql, codigo) {
  const tem = new Set(), linha = new RegExp(`(?:^|[,(\\n])\\s*"?${DONO}"?\\s+\\w`, "i"), chave = new RegExp(`\\b${DONO}\\s*:`, "i");
  for (const m of sql.matchAll(/\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(?:"?\w+"?\.)?"?(\w+)"?\s*\(([^;]{1,6000})/gi)) if (linha.test(m[2])) tem.add(m[1].toLowerCase());
  for (const m of sql.matchAll(/\balter\s+table\s+(?:only\s+)?(?:if\s+exists\s+)?(?:"?\w+"?\.)?"?(\w+)"?\s+add\s+column\s+(?:if\s+not\s+exists\s+)?"?(\w+)/gi)) if (new RegExp(`^${DONO}$`, "i").test(m[2])) tem.add(m[1].toLowerCase());
  for (const [f, s] of codigo) if (JS.test(f) && s.includes("pgTable")) for (const m of [...s.matchAll(/\bconst\s+(\w{1,60})\s*=\s*pgTable\(\s*["'`](\w{1,60})["'`]\s*,\s*(?=\{|\()/g)].slice(0, 100)) if (chave.test(bloco(s, m.index + m[0].length, 4000))) { tem.add(m[1].toLowerCase()); tem.add(m[2].toLowerCase()); }
  return tem;
}
/** Função de busca por parecença que passa por cima da RLS, numa tabela que tem dono, sem olhar o dono. Devolve os nomes. */
export function buscaNoBanco(sql, codigo = [], tabelas = comDono(sql, codigo)) {
  if (!PERTO.test(sql)) return [];
  const funcoes = new Map();
  for (const m of [...sql.matchAll(/\bcreate\s+(?:or\s+replace\s+)?function\s+(?:"?public"?\.)?"?(\w+)"?\s*\(/gi)].slice(0, 500)) {
    const perto = sql.slice(m.index, m.index + 3000), a = /\bas\s+(\$\w*\$)/i.exec(perto);
    if (!a) continue;
    const de = m.index + a.index + a[0].length, ate = sql.indexOf(a[1], de);
    if (ate > 0 && ate - de < 20_000) funcoes.set(m[1].toLowerCase(), { fora: perto.slice(0, a.index) + sql.slice(ate, ate + 200).split(";")[0], miolo: sql.slice(de, ate) }); // recriada, vale a última
  }
  return [...funcoes].filter(([n, { fora, miolo }]) => {
    if (!PERTO.test(miolo) || TEM_DONO.test(fora + miolo) || /\bauth\s*\.|current_setting|filter|\bmetadata\s*(?:@>|->)/i.test(fora + miolo)) return false;
    if (/\bwhere\b[^;]{0,600}\b\w+_ids?\b/i.test(miolo)) return false; // quem chama já escolhe de quais arquivos
    if (![...miolo.matchAll(/\b(?:from|join)\s+(?:"?public"?\.)?"?(\w+)/gi)].some((m) => tabelas.has(m[1].toLowerCase()))) return false;
    if (/\bsecurity\s+definer\b/i.test(fora)) return !new RegExp(`\\brevoke\\b[^;]{0,200}\\bfunction\\b[^;]{0,80}\\b${n}\\b`, "i").test(sql);
    // Sem isso a RLS vale. A não ser que o próprio cliente que chama tenha sido criado com a chave que passa por cima dela.
    return codigo.some(([f, s]) => !NOSSO.test(f) && /SERVICE_ROLE|SUPABASE_SECRET/.test(s) && [...s.matchAll(new RegExp(`\\b(\\w{1,40})\\s*\\.rpc\\(\\s*["'\`]${n}["'\`]`, "gi"))].some((m) => !TEM_DONO.test(s.slice(m.index, m.index + 600))
      && new RegExp(`\\b${m[1]}\\s*(?::[^=\\n]{1,80})?=\\s*createClient\\w*(?:<[^<>]{1,60}>)?\\([^;]{0,300}(?:SERVICE_ROLE|SUPABASE_SECRET)`).test(s)));
  }).map(([n]) => n);
}
/** A mesma busca escrita no código, com SQL ou com o Drizzle: aqui não há RLS que segure. */
export const buscaNoCodigo = (s, f, tabelas) => (JS.test(f) || PY.test(f)) && !NOSSO.test(f) && tabelas.size > 0 && (PERTO.test(s) || /\b(?:cosine|l2|innerProduct)(?:Distance)?\(/.test(s)) && ([
  ...[...s.matchAll(/\bselect\b[^`;]{1,1500}?(?:<=>|<->|<#>)[^`;]{0,300}/gi)].slice(0, 40).map((m) => [m[0], /\bfrom\s+(?:"?public"?\.)?"?(\w+)/i.exec(m[0])?.[1]]),
  ...(/\b(?:cosine|l2)Distance\(|\binnerProduct\(/.test(s) ? [...s.matchAll(/\.select\(/g)].slice(0, 40).map((m) => s.slice(m.index, m.index + 1200).split(/;|\n\s*\n/)[0]).filter((x) => /orderBy\(/.test(x)).map((x) => [x, /\.from\(\s*(\w+)/.exec(x)?.[1]]) : []),
].some(([consulta, tabela]) => tabela && tabelas.has(tabela.toLowerCase()) && !TEM_DONO.test(consulta) && !/\bwhere\b[^;]{0,600}(?:\b\w+_ids?\b|\w+Ids?\b)|\bfilters?\b|\$\{\s*(?:where|filtro|cond)/i.test(consulta)));

const VETOR = /pinecone|chroma|qdrant|weaviate|milvus|turbopuffer|upstash\/vector|VectorStore/i;
const GUARDA_DONO = new RegExp(`\\b(?:metadatas?|payload|attributes)["']?\\s*[:=]\\s*\\[?\\s*\\{[^{}]{0,400}\\b${DONO}\\b`, "i");
const BUSCA = /\.(?:query|search|query_points|similarity_?[sS]earch\w*)\s*\(/g;
/** Há filtro de dono, mas o dono é o que veio escrito no pedido. */
export function donoNoPedido(s, f) {
  if (NOSSO.test(f) || !VETOR.test(s)) return false;
  if (PY.test(f)) return rotasPy(s).some((r) => r.corpo.some(({ nome }) => { const x = `${foge(nome)}\\.${DONO}\\b`; return new RegExp(x, "i").test(chamadas(r.miolo, BUSCA).join("\n")) && !new RegExp(`${x}\\s*(?:[!=]=|(?:not\\s+)?in\\b)|[!=]=\\s*${x}|\\w+\\([^()\\n]{0,80}${x}\\s*[,)]`, "i").test(r.miolo.replace(BUSCA, ".")); }));
  if (!JS.test(f)) return false;
  const { inteiro, campos } = corpo(s), nomes = [...campos.filter((n) => new RegExp(`^${DONO}$`, "i").test(n)).map(foge), ...[...inteiro.slice(0, 5).map(foge), "req\\.body"].map((b) => `${b}\\.${DONO}`)], buscas = chamadas(s, BUSCA).join("\n");
  return nomes.some((n) => new RegExp(`\\bfilter\\b[^;]{0,200}\\b${n}\\b`, "i").test(buscas) && !new RegExp(`\\b${n}\\s*[!=]==?|[!=]==?\\s*${n}\\b|\\w+\\(\\s*(?:[\\w.]+\\s*,\\s*)?${n}\\s*[,)]`, "i").test(s));
}
/** Um espaço por cliente (`namespace`, ou a coleção com o id no nome) também separa. */
const SEPARA = new RegExp(`namespace|partition|with_?tenant|tenant\\s*[:=(]|collection\\w*\\s*[(:=][^;\\n]{0,120}${DONO}`, "i");
/** O texto é guardado com o dono ao lado, e na hora de buscar ninguém usa isso. Devolve os arquivos da busca. */
export function buscaNoVetor(arquivos) {
  const seus = arquivos.filter(([f, s]) => (JS.test(f) || PY.test(f)) && VETOR.test(s));
  if (!seus.some(([, s]) => GUARDA_DONO.test(s)) || seus.some(([, s]) => SEPARA.test(s))) return [];
  return seus.filter(([f, s]) => !NOSSO.test(f) && !/eval/i.test(f) && !/\b\w*filters?\s*[:=,})]|\bwhere\s*[:=,})]|\bexpr\s*[:=]|Filter\(/.test(s)
    && chamadas(s, BUSCA).some((c) => /top_?k\b|n_results|query_?embeddings?|query_?vector|\bvector\s*[:=]|similarity/i.test(c) && !TEM_DONO.test(c))).map(([f]) => f);
}

// ---- Uma conversa lida por outra pessoa ----
/** A lista da conversa mora na margem do arquivo do servidor: é uma só, e todo mundo escreve e lê nela. */
export function memoriaDeTodos(arquivos) {
  const listas = arquivos.filter(([f, s]) => !NOSSO.test(f) && (JS.test(f) || PY.test(f)) && chamaIa(s, f) && !/readline|question\(|\binput\(|stdin|["']use client["']|streamlit|gradio|chainlit/i.test(s)
    && [...s.matchAll(PY.test(f) ? /^(\w{2,40})[ \t]*(?::[^=\n]{1,60})?=[ \t]*(?:\[|list\()/gm : /^(?:export[ \t]+)?(?:const|let|var)[ \t]+(\w{2,40})[ \t]*(?::[^=\n]{1,120})?=[ \t]*\[/gm)].slice(0, 40).some(([, n]) =>
      new RegExp(`^[ \\t]+${n}\\.(?:push|append)\\(\\s*\\{\\s*["']?role\\b`, "m").test(s) && new RegExp(`\\b(?:messages|input|contents)["']?\\s*[:=]\\s*(?:\\[[^;]{0,600}?(?:\\.\\.\\.|\\*)\\s*)?${n}\\b`).test(s)
      // Recebida pela função ou criada de novo dentro dela, é outra lista.
      && !new RegExp(`^[ \\t]+(?:const[ \\t]+|let[ \\t]+)?${n}[ \\t]*(?::[^=\\n]{1,60})?=[ \\t]*(?:\\[|list)|(?:\\(|,[ \\t]*)${n}[ \\t]*(?::[^,()\\n]{1,60})?[,)][^\\n]{0,80}(?:=>|\\{|:)[ \\t]*$`, "m").test(s))).map(([f]) => f);
  if (!listas.length) return [];
  return listas.filter((f) => { const s = arquivos.find(([x]) => x === f)[1], traz = importa([f]); return recebe(s, f) || (!!traz && arquivos.some(([x, y]) => x !== f && recebe(y, x) && traz.test(y))); });
}
const CONVERSA = "(?:conversation|conversa|chat|thread)_?id";
/** O número da conversa vem no pedido e abre as mensagens, sem ninguém perguntar de quem ela é. */
export function conversaDoOutro(s, f) {
  if (!JS.test(f) || NOSSO.test(f) || /public|share/i.test(f) || !CHAMA_IA.test(s) || !noServidor(s)) return false;
  const { inteiro, campos } = corpo(s), nomes = [...campos.filter((n) => new RegExp(`^${CONVERSA}$`, "i").test(n)).map(foge), ...[...inteiro.slice(0, 5).map(foge), "req\\.body", "req\\.params"].map((b) => `${b}\\.${CONVERSA}`)];
  return nomes.some((n) => {
    const le = chamadas(s, /\.(?:messages?|mensagens|mensagem|chatMessages?)\.findMany\s*\(/gi).filter((c) => new RegExp(`\\bwhere\\s*:\\s*\\{\\s*(?:\\w+\\s*:\\s*)?${n}\\s*,?\\s*\\}`, "i").test(c));
    // Procurar a conversa, comparar ou passar o número a uma função pode ser a conferência: cala.
    return le.length > 0 && !new RegExp(`\\.(?:conversations?|conversas?|chats?|threads?)\\.find|\\b\\w+\\(\\s*(?:[\\w.?]+\\s*,\\s*){0,3}${n}\\s*[,)]|\\bid\\s*:\\s*${n}\\b`, "i").test(s);
  });
}

export function ia(proj, cfg, rel) {
  const aceito = cfg.aceitos ?? {}, vale = proj.arquivos.filter((f) => !DE_TESTE.test(f) && !/\.min\.js$/.test(f)), limpo = (f) => { const s = proj.le(f); return s && s.length <= MAX ? semComentario(semAula(s, f), f) : ""; };
  const codigo = vale.filter((f) => JS.test(f) || PY.test(f)).map((f) => [f, limpo(f)]);
  if (!codigo.some(([, s]) => CHAMA_IA.test(s) || IA_PY.test(s) || VETOR.test(s) || /embedding/i.test(s))) return;
  // Quem conta o uso pode estar no banco, na lista de pacotes ou no arquivo do servidor.
  const resto = vale.filter((f) => /\.(?:sql|prisma|toml|ya?ml|php|rb|go|vue|svelte)$|(^|\/)(?:package\.json|requirements[\w-]*\.txt|vercel\.json|wrangler\.jsonc?)$/.test(f)).map((f) => [f, limpo(f)]);
  const nota = (id, maus, item, conserto) => { const l = maus.filter((f) => !aceito[`${id}:${f}`]); if (l.length) rel.nota(CONTA(), id, t(...item), "avisa", `${l.slice(0, 5).join(", ")}${l.length > 5 ? "…" : ""}`, t(...conserto)).em(l); return l.length; };
  const jaAberta = rel.itens.some((i) => i.id === "ia-aberta" && i.nivel !== "ok");
  const sql = resto.filter(([f]) => f.endsWith(".sql")).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, s]) => s).join("\n;\n"), tabelas = comDono(sql, codigo);
  const achou = [
    !jaAberta && nota("ia-sem-cota", semCota([...codigo, ...resto]), ["Cada pessoa tem um limite de uso da IA", "Each person has an AI usage limit"], ["Não vi limite em nenhum arquivo do projeto. Conte os pedidos de cada pessoa por dia e recuse acima disso (código 429). E ponha um teto de gasto no painel do serviço de IA.", "No limit seen in any project file. Count each person's daily requests and refuse above it (code 429). And set a spending cap in the AI provider's dashboard."]),
    nota("ia-sem-fim", codigo.filter(([f, s]) => laco(s, f)).map(([f]) => f), ["A IA tem um número máximo de voltas", "The AI has a maximum number of rounds"], ["Quem decide parar é a própria IA. Conte as voltas e saia em 10 ou 20: `for (let volta = 0; volta < 10; volta++)`.", "Only the AI decides when to stop. Count the rounds and leave at 10 or 20: `for (let round = 0; round < 10; round++)`."]),
    nota("ia-do-visitante", codigo.filter(([f, s]) => visitanteManda(s, f)).map(([f]) => f), ["Você escolhe o modelo e a instrução da IA", "You choose the AI's model and instructions"], ["Deixe o modelo, a instrução e o tamanho da resposta fixos no servidor. Se a pessoa pode escolher, aceite só os nomes de uma lista.", "Keep the model, the instructions and the reply size fixed on the server. If people may choose, accept only names from a list."]),
    nota("busca-de-todos", [...buscaNoVetor(codigo), ...codigo.filter(([f, s]) => donoNoPedido(s, f)).map(([f]) => f), ...codigo.filter(([f, s]) => buscaNoCodigo(s, f, tabelas)).map(([f]) => f), ...buscaNoBanco(sql, codigo, tabelas).map((n) => `${n}()`)], ["A busca da IA só lê os textos de quem perguntou", "The AI search only reads the asker's own texts"], ["A busca precisa trazer só os textos da conta que está logada: `filter: { userId }` na busca, ou `where user_id = auth.uid()` na função do banco. Se os textos são de todos, como ajuda ou catálogo, marque como aceito.", "The search must bring only the signed-in account's texts: `filter: { userId }` in the search, or `where user_id = auth.uid()` in the database function. If the texts belong to everyone, such as help or a catalog, mark it as accepted."]),
    nota("conversa-de-todos", [...memoriaDeTodos(codigo), ...codigo.filter(([f, s]) => conversaDoOutro(s, f)).map(([f]) => f)], ["Cada pessoa só vê a própria conversa com a IA", "People only see their own AI conversation"], ["Guarde a conversa no banco, com o id de quem está logado, e busque pelos dois: `where: { conversationId, userId }`. Lista criada no topo do arquivo é uma só para o servidor inteiro.", "Keep the conversation in the database with the signed-in person's id, and look it up by both: `where: { conversationId, userId }`. A list created at the top of the file is one for the whole server."]),
  ].some(Boolean);
  if (!achou && !jaAberta && rotasDeIa(codigo).length) rel.nota(CONTA(), "ia-gasto", t("Erros conhecidos de quem usa IA paga: 5 conferidos sem achar", "Known mistakes in paid AI use: 5 checked, none found"), "ok");
}
