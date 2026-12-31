/** Lê pedaços do código para as regras que comparam uma parte com a outra. */
export const JS = /\.(?:[mc]?[jt]sx?|vue|svelte|astro)$/, PY = /\.py$/, PHP = /\.php$/, RB = /\.rb$/, SQL = /\.sql$/, MAX = 400_000;
export const linhaDe = (s, i) => s.slice(0, i).split("\n").length;
export const foge = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Do "{" ou "(" em i até o par dele, sem se perder em texto entre aspas. */
/** Bloco que não fecha faz a leitura ir longe à toa. Código de verdade tem um ou outro; com mais que isto no mesmo arquivo, ele nem compila e a leitura para. */
const SEM_FIM = 30;
let doTexto = "", semFim = 0;
export function ate(s, i, abertos) {
  if (s !== doTexto) { doTexto = s; semFim = 0; }
  const longe = i + (semFim > SEM_FIM ? 4000 : 60_000), abre = s[i], fecha = abre === "{" ? "}" : abre === "(" ? ")" : "]"; let n = 0, q = "";
  for (let k = i; k < s.length && k < longe; k++) {
    const c = s[k];
    if (q) { if (c === "\\") k++; else if (c === q || (c === "\n" && q !== "`")) q = ""; continue; }
    if (c === '"' || c === "'" || c === "`") q = c; else if (c === abre) n++; else if (c === fecha && !--n) return s.slice(i, k + 1);
  }
  semFim++; if (abertos) abertos.n++;
  return s.slice(i, i + 4000);
}
/** As funções do arquivo: nome, argumentos, corpo, onde começa e se espera (async). */
export function funcoes(s, f) {
  const r = [], abertos = { n: 0 };
  if (PY.test(f)) {
    for (const m of s.matchAll(/^([ \t]*)(async[ \t]+)?def[ \t]+(\w+)[ \t]*\(/gm)) {
      if (abertos.n > SEM_FIM) break;
      const abre = m.index + m[0].length - 1, args = ate(s, abre, abertos), resto = s.slice(abre + args.length), fim = new RegExp(`\\n${m[1].length ? `[ \\t]{0,${m[1].length}}` : ""}(?=[^\\s#)])`).exec(resto.slice(1));
      r.push({ nome: m[3], args, corpo: resto.slice(0, fim ? fim.index + 1 : undefined), i: m.index, espera: Boolean(m[2]), enfeite: /@[\w.]+(?:\([^\n]*\))?\s*$/.test(s.slice(Math.max(0, m.index - 300), m.index)) });
    }
    return r;
  }
  const re = PHP.test(f) ? /()\bfunction\s+(\w+)\s*(?=\()/g : /\b(async\s+)?function\s*\*?\s*(\w+)\s*(?:<[^>(]{1,80}>)?\s*(?=\()|\b(?:const|let|var)\s+(\w+)\s*(?::[^=\n]{1,80})?=\s*(async\s+)?(?:function\s*)?(?=\([^()]*(?:\([^()]*\)[^()]*)*\)\s*(?::[^=\n]{1,120})?(?:=>|\{))/g;
  for (const m of s.matchAll(re)) {
    if (abertos.n > SEM_FIM) break;
    const abre = m.index + m[0].length, args = ate(s, abre, abertos), depois = abre + args.length, ch = /^[^;]{0,200}?(?:\{(?=[ \t]*\r?\n)|=>\s*\{|\)\s*\{|\{)/.exec(s.slice(depois));
    if (!ch) continue;
    r.push({ nome: m[2] ?? m[3], args, corpo: ate(s, depois + ch[0].length - 1, abertos), volta: s.slice(depois, depois + ch[0].length), i: m.index, espera: Boolean(m[1] ?? m[4]) || /^\s*:\s*Promise</.test(ch[0]) });
  }
  return r;
}
/** Pedaços que atendem um pedido: `router.patch("/x", …, (req, res) => {…})`. */
export const atende = (s) => { const abertos = { n: 0 }; return [...s.matchAll(/\b\w+\.(get|post|put|patch|delete)\(\s*["'`](\/[^"'`]*)["'`]/g)].flatMap((m) => (abertos.n > SEM_FIM ? [] : [{ met: m[1], url: m[2], i: m.index, corpo: ate(s, m.index + m[0].indexOf("("), abertos) }])); };

export const CARGO = /requireRole|hasRole|isAdmin|is_admin|adminOnly|onlyAdmin|requireAdmin|ensureAdmin|checkRole|somenteAdmin|exigeAdmin|soAdmin|cargo|\brole|\broles\b|permission|permiss|authorize\(|->can\(|Gate::|\bpolicy|is_staff|is_superuser|staff_member/i;

export const CODIGO = /\.(?:[mc]?[jt]sx?|vue|svelte|astro|py|php|rb)$/;
export const VERBO = /^(?:GET|POST|PUT|PATCH|DELETE|handler|default|action|loader)$/;
export const singular = (x) => x.replace(/_/g, "").toLowerCase().replace(/ies$/, "y").replace(/oes$/, "ao").replace(/(?<!s)s$/, "");
/** expires_at, expiresAt e ExpiresAt são o mesmo campo. */
export const jeitos = (n) => { const p = n.replace(/([a-z\d])([A-Z])/g, "$1_$2").toLowerCase().split("_"); return [...new Set([p.join("_"), p.map((x, i) => (i ? x[0]?.toUpperCase() + x.slice(1) : x)).join("")])].map(foge).join("|"); };
/** O campo decide alguma coisa: é comparado, negado, filtra a busca ou está num "se". */
const feitos = new Map();
export const decide = (n) => { if (!feitos.has(n)) feitos.set(n, decideDe(n)); return feitos.get(n); };
const decideDe = (n) => { const N = `(?:${jeitos(n)})`; return new RegExp(`(?:[<>]=?|[!=]==?)\\s*[\\w.$>()-]*\\b${N}\\b|\\b${N}\\b["'\`]?\\)?!?\\s*(?:[<>]=?|[!=]==?)|!\\s*[\\w.$>?-]*\\b${N}\\b|\\b(?:if|elif|unless|when|and|where|filter|exclude)\\b[^\\n]*\\b${N}\\b|\\b${N}\\b["']?\\s*:\\s*(?:\\{\\s*\\$?(?:gt|lt|gte|lte|not|ne|equals|in)\\b|(?:Is|Not|More|Less|Equal)\\w*\\(|(?:true|false|null)\\b)|\\b(?:gt|lt|gte|lte|eq|ne|is|not|isNull|isNotNull|where\\w*)\\(\\s*[^()\\n]*\\b${N}\\b|\\b${N}__\\w+|\\b${N}\\b\\??\\s*(?:&&|\\|\\||\\?[^.:])|(?:&&|\\|\\|)\\s*[\\w.$>?-]*\\b${N}\\b|\\b${N}\\b\\??(?:\\.|->)(?:getTime|isPast|isFuture|isBefore|isAfter|lt|gt)`, "i"); };

/** Todo pedaço que roda sozinho: função com nome, método de classe e a função dentro de `router.get(…)`. */
export function blocos(f, { le, fn, guarda }) {
  if (guarda.has(f)) return guarda.get(f);
  const s = le(f), r = fn(f).map((x) => ({ ...x, f }));
  if (JS.test(f)) {
    for (const m of s.matchAll(/^[ \t]+(?:(?:public|private|protected|static|override|async)\s+)*(\w+)\s*(?=\([^;{}]*\)\s*(?::[^{=;]{1,120})?\{)/gm)) {
      if (/^(?:if|for|while|switch|catch|function|return|with|constructor|super|await|new)$/.test(m[1])) continue;
      const abre = m.index + m[0].length, args = ate(s, abre), chave = s.indexOf("{", abre + args.length); if (chave > 0) r.push({ nome: m[1], args, corpo: ate(s, chave), i: m.index, f });
    }
    for (const m of s.matchAll(/\b(?:const|let)\s+(\w+)\s*(?::[^=\n]{1,80})?=\s*(?:async\s+)?(\([^()\n]*\)|\w+)\s*(?::[^=\n]{1,60})?=>\s*(?![\s{(]*\{)([^;]{4,1500}?);/g)) r.push({ nome: m[1], args: m[2], corpo: m[3], i: m.index, f });
    for (const m of s.matchAll(/(?:\b(?:const|let)\s+(\w+)\s*(?::[^=\n]{1,80})?=\s*|^[ \t]*(\w+)\s*:\s*)(?!async\b|function\b|await\b|new\b)[\w.]+(?:\([^;]{0,1500}?\)\s*\.\w+)*\s*(?=\()/gm)) { const c = ate(s, m.index + m[0].length); if (/^\([^;]{0,1500}?\basync\s*(?:function\s*)?\(/.test(c) && c.length > 80) { const k = c.search(/\basync\s*(?:function\s*)?\(/); r.push({ nome: m[1] ?? m[2], args: ate(c, c.indexOf("(", k)), corpo: c.slice(k), i: m.index, f, embrulho: c.slice(0, k) + m[0], enfeite: /["']use server["']|procedure|mutation|query|action/i.test(m[0] + s.slice(0, 200)) }); } }
    for (const x of atende(s)) r.push({ nome: x.met.toUpperCase(), url: x.url, args: "", corpo: x.corpo, i: x.i, f });
  }
  guarda.set(f, r); return r;
}
/** Quem chama quem, montado numa passada só. */
export function ligacoes(p) {
  if (p.memo.lig) return p.memo.lig;
  const porNome = new Map(), chamam = new Map(), rotas = [];
  for (const f of p.de(CODIGO)) {
    for (const x of blocos(f, p)) { if (!porNome.has(x.nome)) porNome.set(x.nome, []); porNome.get(x.nome).push(x); for (const n of new Set([...x.corpo.matchAll(/\b(\w{4,})\(/g)].map((m) => m[1]))) { if (!chamam.has(n)) chamam.set(n, []); chamam.get(n).push(x); } }
    for (const l of p.le(f).split("\n")) if (l.length < 600 && /\.(?:get|post|put|patch|delete)\(|Route::|path\(/.test(l) && (CARGO.test(l) || VE_DONO.test(l))) rotas.push(new Set(l.match(/\w+/g)));
  }
  return (p.memo.lig = { porNome, chamam, rotas });
}
/** O pedaço e as funções do projeto que ele chama. */
export function comChamadas(x, p, fundo = 1) {
  const { porNome } = ligacoes(p), vistos = new Set([x.corpo]); let fila = [x.corpo];
  for (let n = 0; n < fundo && vistos.size < 40; n++) { const prox = []; for (const c of fila) for (const nome of new Set([...c.matchAll(/\b(\w{6,})\(/g)].map((m) => m[1]))) for (const y of (porNome.get(nome) ?? []).slice(0, 5)) if (!vistos.has(y.corpo)) { vistos.add(y.corpo); prox.push(y.corpo); } fila = prox; }
  return [...vistos].join("\n");
}
/** Funções escritas dentro do banco. */
export const funcoesSql = ({ de, le }) => de(SQL).flatMap((f) => [...le(f).matchAll(/create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?(\w+)[\s\S]*?(\$\w*\$)([\s\S]*?)\2/gi)].map((m) => ({ nome: m[1], corpo: m[3], i: m.index + m[0].indexOf(m[3]), f })));
/** O número vem de um registro que o próprio pedaço acabou de abrir, e não de quem chama. */
export const doRegistro = (txt) => /\b(?:id|pk|_id)\b["']?\s*(?::|=|,)\s*(?!(?:params|body|input|data|dados|req|request|query|parsed|payload|args|props|form|validated|corpo|entrada|values|dto|event|evento|c|ctx|self|this)\b)\$?\w+!?(?:\.|->|\?\.)(?:id|pk|_id|\w+Id|\w+_id)\b|\b(?:req|request|ctx|c)\.(?:user|usuario|auth|session|var)\.(?:id|sub|userId)\b/.test(txt);
/** Do que o pedaço trata: o nome dele, o endereço e, quando o nome é só GET ou POST, a pasta. */
export const assunto = (x) => (x.url ? (x.url.length < 4 ? `${x.f.split("/").pop()} ${x.url}` : `${x.url}`) : VERBO.test(x.nome) ? x.f.split("/").slice(-4).join("/") : x.nome);

/** Buscas e gravações do pedaço, com a tabela e o trecho inteiro. */
const lidas = new Map();
export function consultas(c) {
  const ja = lidas.get(c); if (ja) return ja; if (lidas.size > 20_000) lidas.clear();
  const r = []; lidas.set(c, r);
  const poe = (tab, met, i, txt) => tab?.length > 2 && !/^(?:set|select|where|values|the|a|o|now|only|this)$/i.test(tab) && r.push({ tab: singular(tab), met, i, txt, antes: c.slice(Math.max(0, i - 60), i) });
  const linha = (i) => c.slice(i, i + 900).split(/;|\n\s*\n/)[0];
  for (const m of c.matchAll(/\b(?:prisma|db|tx|trx|\w+\.prisma|\w+\.db|database|client)\.(?:query\.)?(\w+)\.(find\w*|update\w*|delete\w*|create\w*|upsert|count|aggregate)\s*\(/g)) poe(m[1], m[2], m.index, ate(c, m.index + m[0].length - 1));
  for (const m of c.matchAll(/\.from\(\s*["'](\w+)["']\s*\)/g)) { const l = linha(m.index); poe(m[1], /\.(insert|upsert|update|delete)\(/.exec(l)?.[1] ?? "find", m.index, l); }
  for (const m of c.matchAll(/\bDB::table\(\s*["'](\w+)["']/g)) { const l = linha(m.index); poe(m[1], /->(insert|upsert|update|delete)\w*\(/.exec(l)?.[1] ?? "find", m.index, l); }
  for (const m of c.matchAll(/\b(insert|delete|update)\(\s*(?:models\.)?([A-Z]\w+)\s*\)|\.add\(\s*(?:models\.)?([A-Z]\w+)\(/g)) poe(m[2] ?? m[3], m[1] ?? "create", m.index, linha(m.index));
  for (const m of c.matchAll(/\.(from|update|delete|insert)\(\s*(?:schema\.|s\.|t\.|tables\.)?([a-z]\w+)\s*\)/g)) if (!/^(?:data|values|body|input|payload|id|item)$/i.test(m[2])) poe(m[2], m[1] === "from" ? "find" : m[1], m.index, linha(m.index));
  for (const m of c.matchAll(/\b([A-Z]\w+)(?:\.|::)(find\w*|where\w*|update\w*|delete\w*|create\w*|insert\w*|query|count\w*|destroy|with|exists)\(/g)) if (!/^(?:Object|Array|Math|JSON|Date|Promise|Response|NextResponse|Number|String|Route|DB|Schema|Rule|Validator|Cache|Auth|Hash|Str|Carbon|Set|Map)$/.test(m[1])) poe(m[1], m[2], m.index, linha(m.index));
  for (const m of c.matchAll(/\b([A-Z]\w+)\.objects\b|get_object_or_404\(\s*([A-Z]\w+)|\b(?:select|query|get)\(\s*([A-Z]\w+)\b/g)) poe(m[1] ?? m[2] ?? m[3], /\.(create|update|delete)\(/.exec(linha(m.index))?.[1] ?? "find", m.index, linha(m.index));
  for (const m of c.matchAll(/["'`]\s*(?:[^"'`]*\s)?(delete\s+from|from|update|insert\s+into)\s+["]?(\w+)/gi)) { const q = c[m.index]; poe(m[2], /^from/i.test(m[1]) ? "find" : m[1].split(/\s/)[0].toLowerCase(), m.index, c.slice(m.index, c.indexOf(q, m.index + 1) + 1 || undefined)); }
  return r;
}
/** Tabelas com os campos: Prisma, Drizzle, Mongoose, SQL, Django, SQLAlchemy e migração do Laravel. */
export function tabelas({ de, le, memo }) {
  if (memo.tab) return memo.tab;
  const r = new Map(), abertos = new Map(), bloco = (f, i) => { const a = abertos.get(f) ?? abertos.set(f, { n: 0 }).get(f); return a.n > SEM_FIM ? "" : ate(le(f), i, a); }, poe = (n, txt, f, i) => { if (!txt) return; const k = singular(n); r.set(k, { nome: n, txt: `${r.get(k)?.txt ?? ""}\n${txt}`, f: r.get(k)?.f ?? f, i: r.get(k)?.i ?? i }); };
  for (const f of de(/\.prisma$/)) for (const m of le(f).matchAll(/^model\s+(\w+)\s*(?=\{)/gm)) poe(m[1], bloco(f, m.index + m[0].length), f, m.index);
  for (const f of de(SQL)) for (const m of le(f).matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?["`]?(\w+)["`]?\s*(?=\()/gi)) poe(m[1], bloco(f, m.index + m[0].length), f, m.index);
  for (const f of de(/\.[mc]?[jt]s$/)) { const s = le(f);
    for (const m of s.matchAll(/\b(\w+)\s*=\s*(?:pg|mysql|sqlite)Table\(/g)) poe(m[1], bloco(f, m.index + m[0].length - 1), f, m.index);
    for (const m of s.matchAll(/\b(\w+?)Schema\s*(?::[^=\n]+)?=\s*new\s+(?:mongoose\.)?Schema\s*(?:<[^>]*>)?\(/g)) poe(m[1], bloco(f, m.index + m[0].length - 1), f, m.index);
    for (const m of s.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?["]?(\w+)["]?\s*(?=\()/gi)) poe(m[1], bloco(f, m.index + m[0].length), f, m.index); }
  for (const f of de(PY)) for (const m of le(f).matchAll(/^class\s+(\w+)\s*\([^)]*(?:Model|Base|SQLModel|AbstractUser|AbstractBaseUser)\b[^)]*\)\s*:([\s\S]*?)(?=^\S|(?![\s\S]))/gm)) if (/=\s*(?:models\.|Column|mapped_column|Field\()/.test(m[2])) poe(m[1], m[2], f, m.index);
  for (const f of de(/(^|\/)migrations\/.*\.php$/)) for (const m of le(f).matchAll(/Schema::(?:create|table)\(\s*["'](\w+)["'][^{]*(?=\{)/g)) poe(m[1], bloco(f, m.index + m[0].length), f, m.index);
  return (memo.tab = r);
}
export const temCampo = (txt, re) => { const m = new RegExp(`(?:^|[\\s{(,"'])(${re})["']?\\s*(?=[:=)\\s,])`, "im").exec(txt); return m?.[1]; };

export const GENTE = "user|usuario|owner|dono|tenant|org|organization|team|equipe|company|empresa|clinic|clinica|account|conta|workspace|seller|vendedor|store|loja|shop|customer|cliente|client|member|membro|author|autor|patient|paciente|student|aluno|professional|profissional|provider|buyer|comprador|creator";
const EU = "seller|vendedor|customer|cliente|client|buyer|owner|member|student|patient|provider|professional|author|user|session|auth|me|ctx|actor|current|sub|viewer|sessao|usuario|membership|profile|account|tenant|org|team";
/** O pedaço compara quem pede com o dono, ou pergunta a alguém se pode. */
export const VE_DONO = new RegExp(`\\b(?:${GENTE})(?:_?id)?\\w*["']?\\]?\\s*(?::|=>|=|,|[!=]==?|\\))\\s*[^\\n]{0,60}\\b\\$?(?:${EU})\\w*|\\b(?:${EU})\\w*(?:\\.|->|\\?\\.)(?:\\w+(?:\\.|->))?(?:id|sub|\\w*[iI]d|\\w*_id)\\s*[!=]==?|request\\.user\\.\\w+_set|->user\\(\\)->\\w+\\(\\)|auth\\.uid|403|[fF]orbidden|PermissionDenied|authorize|Gate::|->can\\(|(?:assert|ensure|require|check|verify|can|is|exige|confere)\\w*(?:Owner|Access|Member|Permission|Acesso|Dono|_owner|_access|_member|_permission)`);

const VALE = "\\w*(?:balance|credit|saldo|point|ponto|stock|estoque|inventory|quantity|amount|valor|total|earn|commission|comissao|reward|bonus|usage|used|uses|usos|seat|vaga|spots|sold|vendid|minutes|days_?left|quota|cota|wallet|carteira|cashback)\\w*";
export const EFEITO = new RegExp(`\\b${VALE}["']?\\]?\\s*(?::|=>|=)\\s*\\{?\\s*(?:\\$?(?:in|de)crement|F\\(|sql\`|[\\w.$>-]*${VALE}\\s*[+-](?!>))|->(?:in|de)crement\\(\\s*["']${VALE}|\\b${VALE}["']?\\]?\\s*[+-]=|\\$inc\\b[^}]*${VALE}|\\bset\\s+(?:\\w+\\s*=[^,]*,\\s*)*${VALE}\\s*=\\s*[\\w.]*\\s*[+-]|\\brefunds?\\.create|\\btransfers?\\.create|payouts?\\.create`, "i");
