// O mapa das entradas: cada endereço, ação e aviso por onde alguém de fora fala com o sistema, e o que está escrito ali para conferir quem é.
// Não diz que está protegido: diz o que viu. O valor está em guardar o mapa. Na rodada seguinte, entrada que a IA abriu aparece pelo nome,
// e entrada que perdeu a conferência é avisada até alguém olhar. Só entra na conta quem já pediu o mapa uma vez.
import path from "node:path";
import { DE_TESTE, limpo, semAula, semComentario, t } from "./base.mjs";
import { rotasPy } from "./rotas-python.mjs";

export const MAPA = "security-test-mapa.json";
const JS = /\.[mc]?[jt]sx?$/, MAX = 400_000, METODOS = "GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS";

const LOGIN = new RegExp([
  // `db.getUser(id)` busca uma pessoa; `auth.getUser()` e `getUser(req)` perguntam quem está chamando.
  /(?<!\b(?:db|prisma|repo\w*|banco|store|storage|users?|model\w*|knex|kysely|sql|service|stripe)\.)\bget(?:User|Session|Token)\s*\(\s*(?:\)|\{|req|request|ctx|c\b|event|cookies|headers|token|jwt|auth)/,
  /\bauth\.get(?:User|Session)\s*\(|\bgetAuth\s*\(\s*(?:req|request|event|ctx|c)\b|\bauth(?:\(\))?\.protect\s*\(/,
  /\b(?:auth|getServerSession|getClaims|(?:get)?current(?:User|Actor|Session|Member|Account|Viewer|Customer)|validateRequest|validateSession|authenticate|isAuthenticated|verifyToken|verifyIdToken|verifyJwt|jwtVerify|withAuth|unstable_getServerSession)\s*\(/,
  /\bjwt\.verify\s*\(|\bpassport\.authenticate\b|\bauthenticateToken\b/,
  /\b(?:require|ensure|assert|check|must|exig[ei]r?|requer|precisa|only|so)_?(?:auth|user|login|logged|signed|session|admin|role|owner|staff|member|dono|equipe|usuario|logado|conta|sessao)(?!\w*(?:Exist|Email|Name|Input|Limit|Quota|Data|Phone|Cpf|Existe|Nome|Limite))\w*/i,
  /\b(?:req|request|ctx|c\.var|event|locals|context)\.(?:user|session|auth|locals\.(?:user|session))\b|\bctx\.state\.user\b|\bc\.get\(\s*["'](?:user|session|usuario|jwtPayload)["']/,
  /\bis_?(?:admin|staff|owner|logged|signed|auth\w*|dono|equipe)\w*\s*\(/,
].map((r) => r.source).join("|"), "i");
// Quem recusa com 401 ou 403 está conferindo alguma coisa: é o sinal que vale em qualquer jeito de escrever.
const RECUSA = /\bstatus(?:Code)?\s*[:=(]\s*40[13]\b|\.(?:sendStatus|code|status|writeHead)\(\s*40[13]\b|[,(]\s*40[13]\s*[,)]|\bunauthorized\b\s*\(|\bforbidden\b\s*\(|\bcode\s*:\s*["'](?:UNAUTHORIZED|FORBIDDEN)["']|\bredirect\([^\n]{0,80}\/(?:login|entrar|sign-?in|signin|auth)\b/i;
const ASSINATURA = /\bconstructEvent(?:Async)?\s*\(|\bcreateHmac\s*\([\s\S]{0,600}?(?:[!=]==?|\bequals?\w*\(|compare)|\btimingSafeEqual\s*\(|\bcrypto\.subtle\.verify\s*\(|\bverify\w*(?:Signature|Webhook|Hmac|Assinatura)\w*\s*\(|\bhash_equals\s*\(|\bcompare_digest\s*\(|\b(?:safe|constant_?time|timing_?safe)_?(?:equals?|compare)\w*\s*\(/i;
// Só o cabeçalho lido conta. Escrito numa lista de CORS ou mandado para outro serviço, não confere ninguém.
const CHAVE = /(?:\bheaders?(?:\.get\(\s*|\[\s*)|\.header\(\s*)["'](?:authorization|x-api-key|x-[\w-]*(?:key|secret|token|signature|chave|senha|assinatura))["']\s*[\])](?!\s*=[^=])|\bheaders\??\.authorization\b(?!\s*=[^=])|\b(?:authorization|x_api_key)\s*(?:!==?|===?)|(?:!==?|===?)[^\n]{0,80}(?:env\.\w*(?:SECRET|KEY|TOKEN|SENHA)|CRON_SECRET)|env\.\w*(?:SECRET|TOKEN|SENHA)\w*\s*(?:!==?|===?)/i;
const sinal = (s) => (LOGIN.test(s) ? "login" : ASSINATURA.test(s) ? "assinatura" : CHAVE.test(s) ? "chave" : RECUSA.test(s) ? "recusa" : "");

/** Do `{` em `i` até o `}` que o fecha, pulando texto entre aspas. */
function bloco(s, i, max = 20_000) {
  let n = 0, aspas = "";
  for (let j = i; j < Math.min(s.length, i + max); j++) {
    const c = s[j];
    if (aspas) { if (c === "\\") j++; else if (c === aspas || (c === "\n" && aspas !== "`")) aspas = ""; continue; }
    if (c === '"' || c === "'" || c === "`") aspas = c;
    else if (c === "{" || c === "(") n++;
    else if ((c === "}" || c === ")") && !--n) return s.slice(i, j + 1);
  }
  return s.slice(i, i + max);
}
/** O corpo da função que começa em `i`: parâmetros e bloco, ou a expressão da seta curta. */
function corpoDe(s, i) {
  const p = s.indexOf("(", i);
  if (p < 0 || p > i + 400) return s.slice(i, i + 400);
  const params = bloco(s, p, 3000), depois = p + params.length, perto = s.slice(depois, depois + 500).split(/;[ \t]*\n/)[0], fimDeLinha = perto.search(/\{[ \t]*\r?\n/), ch = fimDeLinha >= 0 ? fimDeLinha : perto.search(/\{(?!\s*\w+\s*:)/);
  return ch < 0 ? s.slice(i, depois + 300).split(/;\s*\n/)[0] : s.slice(i, depois + ch) + bloco(s, depois + ch);
}

const DEFINE = /(?:^|\n)[ \t]*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*(\w{3,60})\s*[(<]|(?:^|\n)[ \t]*(?:export\s+)?(?:const|let)\s+(\w{3,60})\s*(?::[^=\n]{1,120})?=\s*(?:\w+\(\s*)?(?:async\s*)?(?:<[^()\n]{1,120}>\s*)?(?:\([^()]{0,400}(?:\([^()]{0,300}\)[^()]{0,300})?\)|\w+)\s*(?::[^=\n]{1,80})?=>/g;
const COMUM = /^(?:GET|POST|PUT|PATCH|DELETE|handler|handle|main|init|run|get|set|post|load|save|send|fetch|query|update|create|remove|render|default|Page|Layout|setup|start|json|then|map|filter|find|push)$/;
const LE_SESSAO = /sess|actor|user|usuario|viewer|account|conta|logad|auth|membro|member/i, MEXE = /^(?:set|clear|create|cria|grava|limpa|delete|apaga|remove|encerra|end|destroy|save|update|sign|log(?:in|out)|entra|sai)/i;
// Ler o idioma num cookie não é conferir: quem confere procura a sessão, decifra ou recusa.
const PROCURA = /verif|jwt|hmac|decrypt|decifra|unseal|\bthrow\b|\bfind\w*\s*\(|\bselect\b|\bquery\w*\b|\bwhere\b|hash|sha\d|timingSafe/i;
/** Quais funções do projeto conferem quem chama, direto ou por meio de outra. */
function porteiros(textos) {
  const defs = new Map();
  for (const [f, s] of textos) {
    if (!JS.test(f)) continue;
    for (const m of [...s.matchAll(DEFINE)].slice(0, 300)) { const n = m[1] ?? m[2]; if (!COMUM.test(n)) defs.set(n, [...(defs.get(n) ?? []), { f, c: corpoDe(s, m.index + m[0].length - 1 - (m[1] ? 1 : 0) < 0 ? 0 : m.index) }]); }
  }
  const sabe = new Map();
  sabe.corpo = (n) => (defs.get(n) ?? []).map((x) => x.c).join("\n");
  for (const [n, l] of defs) { const v = l.map((x) => sinal(x.c) || (LE_SESSAO.test(n) && !MEXE.test(n) && /\bcookies?\b/i.test(x.c) && PROCURA.test(x.c) ? "login" : "")); if (v.every(Boolean)) sabe.set(n, v[0]); }
  for (let volta = 0; volta < 2; volta++) {
    const novos = [];
    for (const [n, l] of defs) if (!sabe.has(n)) { const v = l.map((x) => chamaPorteiro(x.c, sabe, n)); if (v.every(Boolean)) novos.push([n, v[0]]); }
    for (const [n, v] of novos) sabe.set(n, v);
  }
  return sabe;
}
function chamaPorteiro(c, sabe, menos) {
  for (const [, n] of c.matchAll(/(?<![.\w$])(\w{3,60})\s*\(/g)) if (n !== menos && sabe.has(n)) return sabe.get(n);
  return "";
}
const vista = (c, sabe) => sinal(c) || chamaPorteiro(c, sabe);
/** Conferência passada como argumento, sem parênteses: `router.post("/x", exigeLogin, criar)`. */
const passada = (c, sabe) => { for (const [n] of c.matchAll(/(?<![.\w$"'`/-])\w{3,60}\b/g)) if (sabe.has(n)) return sabe.get(n); return ""; };

const linhaDe = (s, i) => s.slice(0, i).split("\n").length;
/** `app/(loja)/api/pedido/[id]/route.ts` → `/api/pedido/[id]` */
const daPasta = (p) => `/${p.split("/").filter((x) => x && !/^\(.*\)$|^@/.test(x)).join("/")}`.replace(/\/index$/, "") || "/";

/** Corpo de uma função pelo nome, neste arquivo. */
const corpoDoNome = (s, n) => { const m = new RegExp(`\\bfunction\\s*\\*?\\s*${n}\\s*[(<]|\\b(?:const|let)\\s+${n}\\s*[=:]`).exec(s); return !m ? "" : /^function/.test(m[0]) ? corpoDe(s, m.index) : s.slice(m.index, m.index + 200) + corpoDe(s, m.index); };

const BARRA = /\bredirect\s*\(|\brewrite\s*\(|\bthrow\b|\.protect\s*\(|\bwithAuth\s*\(/;
const comeca = (u, l) => l.some((x) => u === x || (x !== "/" && u.startsWith(x.endsWith("/") ? x : `${x}/`)));
/** O que o middleware barra: só alguns caminhos, ou tudo menos alguns. `null` quando ele lê a sessão e deixa todo mundo passar. */
function alcance(s) {
  if (!RECUSA.test(s) && !BARRA.test(s)) return null;
  const so = [], livre = [], limpa = (x) => x.replace(/\/?(?:\(\.\*\)|:\w+\*?|\*+).*$/, "") || "/";
  for (const m of s.matchAll(/\b(?:const|let)\s+(\w+)\s*(?::[^=\n]{1,60})?=\s*(?:\w+\(\s*)?\[([^\]]{0,2000})\]/g)) {
    const alvo = /protect|private|protegid|privad|restrit/i.test(m[1]) ? so : /public|livre|open|aberta/i.test(m[1]) ? livre : null;
    if (alvo) for (const [, x] of m[2].matchAll(/["'`](\/[^"'`\n]*)["'`]/g)) alvo.push(limpa(x));
  }
  for (const m of s.matchAll(/(!\s*)?(?:\b\w+\.)*(?:pathname|path|caminho)\s*(?:\.startsWith\(\s*|([!=])==?\s*)["'`](\/[^"'`\n]*)["'`]/g)) {
    const v = /\b(?:const|let)\s+(\w+)\s*=[^;\n]*$/.exec(s.slice(Math.max(0, m.index - 200), m.index))?.[1], depois = s.slice(m.index, m.index + 400);
    const passa = /\bnext\s*\(|\breturn\s*;/.exec(depois)?.index ?? 1e9, para = Math.min(...[RECUSA, BARRA].map((r) => r.exec(depois)?.index ?? 1e9));
    (m[1] || m[2] === "!" || (v ? new RegExp(`!\\s*${v}\\b`).test(s) : passa < para) ? livre : so).push(limpa(m[3]));
  }
  return { so, livre };
}

/** Quais endereços o middleware do Next cobre. Sem `matcher`, todos. */
function coberturaNext(textos, sabe) {
  const m = textos.find(([f]) => /^(?:[^/]+\/){0,3}(?:src\/)?(?:middleware|proxy)\.[mc]?[jt]s$/.test(f));
  if (!m || !vista(m[1], sabe)) return () => false;
  // O modelo do Supabase deixa a conferência em outra função, chamada daqui
  const fora = [...new Set([...m[1].matchAll(/(?<![.\w$])(\w{3,60})\s*\(/g)].map((x) => x[1]))].filter((n) => sabe.has(n)).map(sabe.corpo), lim = alcance([m[1], ...fora].join("\n"));
  if (!lim) return () => false;
  const vale = (u) => !comeca(u, lim.livre) && (!lim.so.length || comeca(u, lim.so));
  const lista = /\bmatcher\s*:\s*(\[[\s\S]{0,2000}?\]\s*[,}\n]|["'`][^"'`\n]+["'`])/.exec(m[1])?.[1];
  if (!lista) return vale;
  const regras = [...lista.matchAll(/["'`]([^"'`\n]+)["'`]/g)].map(([, x]) => x);
  return (u) => vale(u) && regras.some((x) => { const fora = /\(\?!([^)]*)/.exec(x)?.[1]; if (fora) return !fora.split("|").some((p) => p && u.slice(1).startsWith(p.replace(/\\/g, ""))); const base = x.replace(/\/?:\w+\*?.*$|\/?\(.*$/, ""); return u === base || u.startsWith(`${base}/`) || base === ""; });
}

const RECEBE = /\b(?:express|fastify|Hono|koa|Router|itty|polka|restify|elysia)\b/i;
const NAO_ROTA = /^(?:axios|http|https|client|cliente|fetcher|request|supertest|agent|cache|map|params|headers|searchParams|cookies|store|redis|kv|localStorage|page|test|it|describe|nock|mock\w*|\w*(?:Client|Api|Map|Cache))$/i;
/** Função escrita ali mesmo só vale se puder parar o pedido: a que anota `req.user` no registro e segue não confere ninguém. */
const confere = (c, sabe) => !/=>|\bfunction\b/.test(c) || RECUSA.test(c) || BARRA.test(c) || /\bnext\(\s*[^)\s]|\bauthenticate\b/.test(c) || Boolean(chamaPorteiro(c, sabe));
/** As chamadas encadeadas depois de `i`: `new Hono().use(login).get("/a", ...).post("/b", ...)`. */
function corrente(s, i) {
  const r = [];
  for (let m; r.length < 300 && (m = /^\s*\.\s*(\w+)\s*\(/.exec(s.slice(i, i + 200)));) { const a = i + m[0].length - 1, c = bloco(s, a); r.push({ met: m[1], i: i + m[0].indexOf("."), c }); i = a + c.length; }
  return r;
}
/** Express, Fastify, Hono e parecidos, com o prefixo e a conferência de quem monta o roteador em outro arquivo. */
function rotasExpress(textos, sabe) {
  const monta = new Map(), r = [];
  for (const [f, s] of textos) {
    if (!JS.test(f) || !RECEBE.test(s)) continue;
    const importa = new Map([...s.matchAll(/\bimport\s+(?:\*\s+as\s+)?(?:\{\s*)?(\w+)[^"'\n]{0,80}?from\s*["'](\.[^"'\n]+)["']|\b(?:const|var|let)\s+\{?\s*(\w+)[^=\n]{0,60}=\s*require\(\s*["'](\.[^"'\n]+)["']/g)].map((m) => [m[1] ?? m[3], path.posix.join(path.posix.dirname(f), m[2] ?? m[4]).replace(/\.[mc]?[jt]s$/, "")]));
    for (const m of s.matchAll(/\b\w+\.(?:use|register|route)\s*\(/g)) {
      const c = bloco(s, m.index + m[0].length - 1, 2000), prefixo = /^\(\s*["'`]([^"'`\n]*)["'`]/.exec(c)?.[1] ?? /prefix\s*:\s*["']([^"']+)["']/.exec(c)?.[1] ?? "";
      for (const [, n, arq] of [...c.matchAll(/\b(\w+)\b|require\(\s*["'](\.[^"'\n]+)["']/g)].map((x) => [0, x[1], x[2]])) {
        const alvo = arq ? path.posix.join(path.posix.dirname(f), arq).replace(/\.[mc]?[jt]s$/, "") : importa.get(n);
        if (alvo && !sabe.has(n)) monta.set(alvo, { prefixo, sinal: passada(c.replace(new RegExp(`\\b${n}\\b`), ""), sabe) || sinal(c) });
      }
    }
  }
  for (const [f, s] of textos) {
    if (!JS.test(f) || !RECEBE.test(s)) continue;
    const base = f.replace(/\.[mc]?[jt]s$/, ""), m0 = monta.get(base) ?? monta.get(base.replace(/\/index$/, "")) ?? { prefixo: "", sinal: "" };
    const geral = [...s.matchAll(/\b(\w+)\.(?:use|addHook|all)\s*\(/g)].map((m) => { const c = bloco(s, m.index + m[0].length - 1, 3000), pre = /^\(\s*["'`]([^"'`\n]*)["'`]/.exec(c)?.[1] ?? ""; return { de: m[1], i: m.index, pre: pre.startsWith("/") ? pre.replace(/\/?\*.*$/, "") : "", v: vista(c, sabe) || passada(c, sabe), monta: /\b\w*(?:rout|rota)\w*\b/i.test(c) && pre, conf: confere(c, sabe) }; }).filter((x) => x.v && !x.monta && x.conf);
    for (const m of s.matchAll(/(?<![\w$])(\w+)\s*\.\s*(get|post|put|patch|delete|all)\s*\(\s*["'`](\/[^"'`\n]*|\*)["'`]\s*,/g)) {
      if (NAO_ROTA.test(m[1])) continue;
      const c = bloco(s, m.index + m[0].indexOf("("), 20_000), url = (m0.prefixo.replace(/\/$/, "") + (m[3] === "/" && m0.prefixo ? "" : m[3])) || "/";
      const nomes = c.slice(0, 600).split(/=>|\bfunction\b/)[0];
      r.push({ chave: `${m[2] === "all" ? "*" : m[2].toUpperCase()} ${url}`, arquivo: f, linha: linhaDe(s, m.index), ve: vista(c, sabe) || passada(nomes, sabe) || m0.sinal || (geral.find((g) => g.de === m[1] && g.i < m.index && (!g.pre || m[3].startsWith(g.pre)))?.v ?? "") });
    }
    for (const m of s.matchAll(/\bnew\s+(?:Hono|OpenAPIHono|Elysia)\s*(?:<[^()]{0,200}>)?\s*\(|\b(\w+)\s*\.\s*(?:get|post|put|patch|delete|all|use|route)\s*\(/g)) {
      if (m[1] && NAO_ROTA.test(m[1])) continue;
      const a = m.index + m[0].length - 1, c0 = bloco(s, a), rota = /\broute\s*\($/.test(m[0]) ? /^\(\s*["'`](\/[^"'`\n]*)/.exec(c0)?.[1] : "";
      let antes = geral.find((g) => g.de === m[1] && g.i < m.index && !g.pre)?.v ?? "";
      for (const { met, i, c } of corrente(s, a + c0.length)) {
        if (met === "use") { if (!/^\(\s*["'`]/.test(c) && confere(c, sabe)) antes ||= vista(c, sabe) || passada(c, sabe); continue; }
        const u = rota || /^\(\s*["'`](\/[^"'`\n]*|\*)["'`]\s*,/.exec(c)?.[1];
        if (!u || !/^(?:get|post|put|patch|delete|all)$/.test(met)) continue;
        r.push({ chave: `${met === "all" ? "*" : met.toUpperCase()} ${m0.prefixo.replace(/\/$/, "") + (u === "/" && m0.prefixo ? "" : u) || "/"}`, arquivo: f, linha: linhaDe(s, i), ve: vista(c, sabe) || passada(c.slice(0, 600).split(/=>|\bfunction\b/)[0], sabe) || m0.sinal || antes });
      }
    }
  }
  return r;
}

/** Rotas do Laravel, com o middleware do grupo em volta. */
function rotasLaravel(f, s) {
  if (!/(^|\/)routes\/\w+\.php$/.test(f)) return [];
  const protege = (x) => /\bmiddleware\s*\(\s*(?:\[[^\]]{0,200})?["'](?:auth|can:|role|admin|verified|permission|sanctum|jwt)/i.test(x);
  const grupos = [...s.matchAll(/Route::([^;{}]{0,400}?)->group\s*\(\s*function\s*\([^)]*\)\s*(?::\s*void\s*)?\{/g)].map((m) => { const i = m.index + m[0].length - 1; return { de: i, ate: i + bloco(s, i, 100_000).length, v: protege(m[0]), pre: /prefix\s*\(\s*["']([^"']+)["']/.exec(m[0])?.[1] ?? "" }; });
  return [...s.matchAll(/Route::((?:(?!Route::)[^;{}]){0,300}?->)?\s*(get|post|put|patch|delete|any)\s*\(\s*["']([^"'\n]*)["']/g)].map((m) => {
    const fim = s.indexOf(";", m.index), eu = s.slice(m.index, fim < 0 ? m.index + 600 : fim), em = grupos.filter((g) => m.index > g.de && m.index < g.ate);
    const url = [/api\.php$/.test(f) ? "api" : "", ...em.map((g) => g.pre), m[3]].join("/").replace(/\/{2,}/g, "/").replace(/^\/?/, "/").replace(/(.)\/$/, "$1");
    return { chave: `${m[2] === "any" ? "*" : m[2].toUpperCase()} ${url}`, arquivo: f, linha: linhaDe(s, m.index), ve: !/\bwithoutMiddleware\s*\(\s*(?:\[[^\]]{0,200})?["'](?:auth|sanctum|jwt)/i.test(eu) && (protege(eu) || em.some((g) => g.v)) ? "login" : "" };
  });
}

/** Todas as entradas que dá para ler no código, cada uma com o que se vê escrito nela. */
export function entradas(proj) {
  const textos = [];
  for (const f of proj.arquivos) {
    if (!/\.(?:[mc]?[jt]sx?|py|php)$/.test(f) || DE_TESTE.test(f) || /\.min\.js$|\.d\.ts$|\.config\.\w+$/.test(f) || (/(^|\/)(?:scripts?|tools?|ferramentas|bin|docs?|migrations)\//.test(f) && !/(^|\/)(?:app|pages|routes|functions)\/(?:.*\/)?(?:scripts?|tools?|ferramentas|bin|docs?|migrations)\//.test(f))) continue;
    const cru = proj.le(f);
    if (cru && cru.length <= MAX) textos.push([f, semComentario(semAula(cru, f), f)]);
  }
  const sabe = porteiros(textos), cobre = coberturaNext(textos, sabe), r = rotasExpress(textos, sabe);
  const poe = (chave, arquivo, linha, ve) => r.push({ chave, arquivo, linha, ve });
  for (const [f, s] of textos) {
    if (f.endsWith(".py")) {
      for (const x of rotasPy(s)) {
        const met = /@\w+\.(get|post|put|patch|delete)\b/.exec(x.porta)?.[1] ?? /methods\s*=\s*\[\s*["'](\w+)["']/.exec(x.porta)?.[1] ?? "*", nome = /def\s+(\w+)\s*\($/.exec("")?.[1];
        const i = s.indexOf(x.miolo), dono = x.django ? /(?:async )?def (\w+)\([^)]*$/.exec(s.slice(Math.max(0, i - 400), i).replace(/\)[^)]*$/, ""))?.[1] ?? nome : "";
        if (x.django && !dono) continue;
        const v = x.logado || /permission_classes\s*\(\s*\[(?!\s*AllowAny)|user_passes_test|permission_required|staff_member_required|Depends\(\s*(?!get_(?:\w+_)?session\b)\w*(?:auth|user|admin|login|sess|token|logad|usuario|exige|require)/i.test(x.porta) || /request\.user\.is_|\bcurrent_user\b|session(?:\[|\.get\()\s*["']/.test(x.miolo) ? "login" : sinal(x.miolo);
        poe(x.django ? `* ${dono} (${f})` : `${met === "*" ? "*" : met.toUpperCase()} ${x.caminho || "/"} (${f})`, f, linhaDe(s, Math.max(0, i)), v);
      }
      continue;
    }
    if (f.endsWith(".php")) { r.push(...rotasLaravel(f, s)); continue; }
    if (/^\s*["']use client["']/.test(s)) continue;
    const next = /^(?:.*\/)?(?:src\/)?app\/(.*?)\/?route\.[mc]?[jt]sx?$/.exec(f), svelte = /(?:^|\/)src\/routes\/(.*?)\/?\+server\.[jt]s$/.exec(f);
    if (next || svelte) {
      const url = daPasta((next ?? svelte)[1]), vistos = new Set();
      const nome = [...s.matchAll(new RegExp(`\\bexport\\s+(?:async\\s+function|function|const)\\s+(${METODOS})\\b`, "g"))];
      const juntos = [...s.matchAll(/\bexport\s*(?:const\s*)?\{([^{}]{1,300})\}/g)].flatMap((m) => [...m[1].matchAll(new RegExp(`\\b(${METODOS})\\b`, "g"))].map((x) => ({ 1: x[1], index: m.index, 0: "", todo: true, c: /^export\s*\{/.test(m[0]) ? corpoDoNome(s, new RegExp(`(\\w+)\\s+as\\s+${x[1]}\\b`).exec(m[1])?.[1] ?? x[1]) : "" })));
      for (const m of [...nome, ...juntos]) {
        if (vistos.has(m[1])) continue; vistos.add(m[1]);
        const prox = nome.map((x) => x.index).filter((i) => i > m.index).sort((a, b) => a - b)[0] ?? s.length, c = m.todo ? m.c || s : s.slice(m.index, prox);
        poe(`${m[1]} ${url}`, f, linhaDe(s, m.index), vista(c, sabe) || passada(c.split("\n")[0], sabe) || (next && cobre(url) ? "login" : ""));
      }
      continue;
    }
    const pages = /^(?:.*\/)?(?:src\/)?pages\/(api\/.*)\.[mc]?[jt]sx?$/.exec(f), nuxt = /^(?:.*\/)?server\/(api|routes)\/(.*?)(?:\.(get|post|put|patch|delete))?\.[mc]?[jt]s$/.exec(f);
    if (pages && /\bexport\b|module\.exports/.test(s)) { const u = daPasta(pages[1]); r.push({ chave: `* ${u}`, arquivo: f, linha: 1, ve: vista(s, sabe) || (cobre(u) ? "login" : ""), le: /\bmethod\s*!==?\s*["']GET["']/.test(s) && !/["'](?:POST|PUT|PATCH|DELETE)["']/.test(s) }); continue; }
    if (nuxt && /\bdefineEventHandler\b|\beventHandler\b/.test(s)) { poe(`${(nuxt[3] ?? "*").toUpperCase()} ${daPasta(`${nuxt[1] === "api" ? "api/" : ""}${nuxt[2]}`)}`, f, 1, vista(s, sabe)); continue; }
    const supa = /(?:^|\/)supabase\/functions\/([\w-]+)\/index\.[jt]s$/.exec(f);
    if (supa) { poe(`* /functions/${supa[1]}`, f, 1, vista(s, sabe)); continue; }
    const vercel = /^api\/((?!_)[^.]+)\.[mc]?[jt]s$/.exec(f);
    if (vercel && /\bexport\s+default\b|\bmodule\.exports\s*=|\bexport\s+(?:async\s+)?function\s+(?:GET|POST)\b/.test(s)) { poe(`* ${daPasta(`api/${vercel[1]}`)}`, f, 1, vista(s, sabe)); continue; }
    const cloud = /^(?:[^/]+\/)?functions\/((?:(?!_middleware)[^.])+)\.[mc]?[jt]sx?$/.exec(f), pedidos = cloud && [...s.matchAll(/\bexport\s+(?:async\s+function|function|const)\s+onRequest(Get|Post|Put|Patch|Delete)?\b/g)];
    if (pedidos?.length) { for (const m of pedidos) { const c = pedidos.length > 1 ? s.slice(m.index, pedidos.find((x) => x.index > m.index)?.index ?? s.length) : s; poe(`${(m[1] ?? "*").toUpperCase()} ${daPasta(cloud[1])}`, f, linhaDe(s, m.index), vista(c, sabe)); } continue; }
    // Ação escrita dentro da página, com "use server" na primeira linha da função
    let semNome = 0;
    for (const m of s.matchAll(/\{\s*["']use server["']/g)) {
      const ant = s.slice(Math.max(0, m.index - 500), m.index), d = [...ant.matchAll(/\bfunction\s+(\w+)\s*\(|\b(?:const|let)\s+(\w+)\s*=\s*(?:\w+\(\s*)?async\b/g)].pop(), n = d && !/;|\breturn\b|<\w+[\s>]/.test(ant.slice(d.index)) ? d[1] ?? d[2] : `sem nome ${++semNome}`;
      poe(`ação ${n} (${f})`, f, linhaDe(s, m.index), vista(bloco(s, m.index), sabe));
    }
    // Ação do Next: função exportada de um arquivo "use server". Qualquer pessoa consegue chamar, mesmo sem ver o botão.
    if (/^\s*["']use server["']/.test(s)) {
      for (const m of s.matchAll(/\bexport\s+(?:(?:default\s+)?async\s+function\s+(\w+)|const\s+(\w+)\s*=)/g)) { const n = m[1] ?? m[2], c = m[1] ? corpoDe(s, m.index) : s.slice(m.index, m.index + 200) + corpoDe(s, m.index); poe(`ação ${n} (${f})`, f, linhaDe(s, m.index), vista(c, sabe) || passada(c.split("\n")[0], sabe)); }
      for (const m of s.matchAll(/\bexport\s*\{([^{}]{1,600})\}(?!\s*from)/g)) for (const [, n] of m[1].matchAll(/(?:^|,)\s*(\w+)/g)) { const c = corpoDoNome(s, n); if (c) poe(`ação ${n} (${f})`, f, linhaDe(s, s.indexOf(c.slice(0, 60))), vista(c, sabe)); }
      continue;
    }
    // Servidor escrito à mão (Cloudflare Workers, Node puro): compara o endereço com um texto.
    if (/\bfetch\s*(?:\(|:)\s*(?:async\s*)?\(?\s*(?:request|req)\b|\basync\s+fetch\s*\(|\bcreateServer\s*\(|\bonRequest\w*\b/.test(s)) for (const m of s.matchAll(/(?:\bpathname|\bcaminho|\bpath|\brota|\bp)\s*(?:===\s*|\.startsWith\(\s*)["'](\/[^"'\n]*)["']/g)) {
      const fim = s.slice(m.index, m.index + 4000), prox = fim.slice(5).search(/(?:\bpathname|\bcaminho|\bpath|\brota|\bp)\s*===\s*["']\//), uma = /^[^\n]*?\)\s*return\b[^\n]*/.exec(fim)?.[0], c = uma ?? fim.slice(0, prox < 0 ? 1500 : prox + 5), met = new RegExp(`method\\s*===\\s*["'](${METODOS})["']`).exec(s.slice(s.lastIndexOf("\n", m.index) + 1, m.index) + fim.split("\n")[0])?.[1] ?? "*";
      const varias = /^\S*\.startsWith/.test(m[0]); if ((varias && !uma) || /^[^\n{]*\)\s*\w+\s*=[^=]/.test(fim)) continue; // só o prefixo entregue inteiro a alguém é entrada, e `if (...) x = ...` só prepara
      poe(`${met} ${m[1]}${varias ? "*" : ""}`, f, linhaDe(s, m.index), vista(c, sabe));
    }
  }
  // A mesma entrada lida em dois lugares conta uma vez, com a conferência que apareceu em algum deles.
  const unicas = new Map();
  for (const x of r) { const a = unicas.get(x.chave); if (!a) unicas.set(x.chave, { ...x }); else if (!a.ve) a.ve = x.ve; }
  return [...unicas.values()].sort((a, b) => (a.chave < b.chave ? -1 : 1));
}

// Porta que costuma ser aberta de propósito: entrar, cadastrar, recuperar senha, aviso de outro sistema, contato, contagem, busca.
const PUBLICA = /log_?-?(?:in|out)|sign|entra|\bsair|sai\b|auth|sess|regist|cadastr|senha|password|passwd|reset|forgot|recover|recupera|verif|confirm|activat|ativa|webhook|hook|callback|parear|pareamento|emparelh|\bpair(?:ing)?\b|link-?_?device|health|saude|ping|status|contat|contact|suporte|support|feedback|newsletter|boletim|lead|waitlist|espera|public|publi|track|metric|analytic|evento?s?\b|log\b|cron|csrf|refresh|token|oauth|sso|invit|convite|unsub|descadastr|search|busca|view|click|visit|preview|demo|test|exempl|locale|idioma|lang|theme|tema|cookie|consent|checkout|cart|carrinho|cotacao|quote|frete|calc|simula|share|compartilh|not_?found|error|erro/i;
const LE = /^(?:GET|HEAD|OPTIONS) /, ACAO_LE = /^ação (?:get|list|find|fetch|load|read|le|lista|busca|ver|pega|carrega|conta|calcula|format|valida|check)/i;
/** De quem ela é vizinha: do mesmo arquivo; no Next e parecidos, da mesma pasta de endereço. */
const bairro = (x, conta) => (conta.get(x.arquivo) >= 4 ? x.arquivo : / \/.+\//.test(x.chave) && !x.chave.includes("(") ? x.chave.replace(/^\S+ /, "").split("/").slice(0, x.chave.includes(" /api/") ? 3 : 2).join("/") : x.arquivo);

/** Entrada que muda dado e não tem a conferência que quase todas as vizinhas têm. Nenhuma linha dela parece errada: só a comparação mostra. */
export function destoam(lista) {
  const conta = new Map(), bairros = new Map(), r = [];
  for (const x of lista) conta.set(x.arquivo, (conta.get(x.arquivo) ?? 0) + 1);
  for (const x of lista) { const b = bairro(x, conta); bairros.set(b, [...(bairros.get(b) ?? []), x]); }
  for (const v of bairros.values()) {
    const com = v.filter((x) => x.ve === "login" || x.ve === "recusa").length, sem = v.filter((x) => !x.ve);
    if (com < 4 || !sem.length || sem.length > 2 || com < sem.length * 4) continue;
    for (const x of sem) if (!x.le && !LE.test(x.chave) && !ACAO_LE.test(x.chave) && !PUBLICA.test(x.chave.replace(/\([^)]*\)$/, ""))) r.push({ ...x, com, total: v.length });
  }
  return r;
}
/** O dono já respondeu, no comentário colado à entrada: "aberta de propósito, porque…". */
const DE_PROPOSITO = /(?:\/\/|\/\*|^\s*\*|#).*(?:de prop[oó]sito|abert[oa] (?:a|para) (?:todos|qualquer)|sem login porque|on purpose|intentionally|public by design)/im;
const respondida = (proj, x) => DE_PROPOSITO.test((proj.le(x.arquivo) ?? "").split("\n").slice(Math.max(0, x.linha - 4), x.linha + 1).join("\n"));
export function vizinhas(proj, cfg, rel) {
  const aceito = cfg.aceitos ?? {};
  for (const x of destoam(entradas(proj)).filter((x) => !aceito.vizinha && !aceito[`vizinha:${x.arquivo}`] && !respondida(proj, x)).slice(0, 50)) rel.nota(t("Código", "Code"), "vizinha", t("Entrada sem a conferência que as vizinhas têm", "Entry without the check its neighbours have"), "avisa", `${x.arquivo}:${x.linha}`, t(`${limpo(x.chave)}: ${x.com} das ${x.total} entradas do mesmo lugar conferem quem chama, e esta não. Se é aberta de propósito, escreva logo acima dela um comentário com "de propósito" e o motivo; se não é, ponha a mesma conferência.`, `${limpo(x.chave)}: ${x.com} of the ${x.total} entries in the same place check who is calling, and this one does not. If it is open on purpose, write a comment right above it with "on purpose" and the reason; if not, add the same check.`)).em([`${x.arquivo}:${x.linha}`]);
}

export const NOME = () => ({ login: t("vi login", "login seen"), assinatura: t("vi assinatura", "signature seen"), chave: t("vi chave secreta", "secret key seen"), recusa: t("vi recusa", "refusal seen"), "": t("não vi conferência", "no check seen") });
/** O que vai para o arquivo: uma linha por entrada, em ordem, para a mudança aparecer clara no Git. */
export const guarda = (lista) => `${JSON.stringify({ entradas: Object.fromEntries(lista.map((x) => [x.chave, x.ve || "aberta"])) }, null, 2)}\n`;

export function compara(lista, texto) {
  let de; try { de = JSON.parse(texto).entradas; } catch { /* arquivo quebrado */ }
  if (!de || typeof de !== "object" || Array.isArray(de)) return null;
  const antes = (k) => (Object.hasOwn(de, k) ? de[k] : undefined), agora = new Set(lista.map((x) => x.chave));
  return { novas: lista.filter((x) => antes(x.chave) === undefined), perdeu: lista.filter((x) => !x.ve && antes(x.chave) !== undefined && antes(x.chave) !== "aberta"), sumiram: Object.keys(de).filter((k) => !agora.has(k)) };
}

/** Só confere quem já guardou o mapa. Avisa e nunca trava: ler o código mostra o que está escrito, não prova que falta. */
export function confereMapa(proj, cfg, rel, texto) {
  const g = t("Entradas do sistema", "Ways into the system"), lista = entradas(proj), c = compara(lista, texto), onde = (x) => `${limpo(x.chave)} · ${x.arquivo}:${x.linha}`;
  if (!c) return rel.nota(g, "mapa", t("O mapa das entradas dá para ler", "The entry map can be read"), "avisa", MAPA, t("Gere de novo com `--mapa`.", "Generate it again with `--map`."));
  const aceita = t("Se é de propósito, rode com `--mapa` para guardar.", "If it is on purpose, run with `--map` to save it.");
  if (c.perdeu.length) rel.nota(g, "mapa:perdeu", t("Entrada que conferia quem chama e não confere mais", "An entry that used to check who is calling and no longer does"), "avisa", c.perdeu.slice(0, 5).map(onde).join(", ") + (c.perdeu.length > 5 ? ` (+${c.perdeu.length - 5})` : ""), `${t("Volte a conferência, ou confira onde ela foi parar.", "Bring the check back, or find where it went.")} ${aceita}`);
  const abertas = c.novas.filter((x) => !x.ve), fechadas = c.novas.length - abertas.length;
  if (abertas.length) rel.nota(g, "mapa:nova", t("Entrada nova, sem conferência à vista", "New entry with no check in sight"), "avisa", abertas.slice(0, 5).map(onde).join(", ") + (abertas.length > 5 ? ` (+${abertas.length - 5})` : ""), `${t("Abra cada uma e veja se um estranho pode chamar.", "Open each one and see whether a stranger may call it.")} ${aceita}`);
  if (!c.perdeu.length && !abertas.length) rel.nota(g, "mapa", fechadas ? t(`${lista.length} entradas; ${fechadas} nova${fechadas === 1 ? "" : "s"}, com conferência à vista`, `${lista.length} entries; ${fechadas} new, with a check in sight`) : t(`${lista.length} entradas, iguais ao mapa guardado`, `${lista.length} entries, same as the saved map`), "ok");
}
