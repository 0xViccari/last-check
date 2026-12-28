// Um servidor atende todo mundo com a mesma memória e a mesma rede de cache. Aqui, o que é de uma pessoa e fica guardado num lugar que é de todas.
// Mesma lei de lib/acesso.mjs: só acusa o que está escrito no arquivo, e cada um tem o par certo em testes/divide.test.mjs.
import { chamadas, foge, NO_SERVIDOR } from "./acesso.mjs";

// No singular: `sessions` e `usuarios` costumam ser listas com uma chave por pessoa, que é o jeito certo.
const PESSOA = /(?:user|usuario|session|sessao|cliente|customer|account|conta|profile|perfil|tenant|empresa|cart|carrinho|visitante)(?:_?(?:id|data|info|email|atual|logad[oa]))?$/i;
const DA_CASA = /^_?(?:system|sistema|service|servico|default|padrao|admin|root|bot|demo|test|guest|anon|platform|plataforma|stripe|db|database|owner|dono|merchant|loja|store)/i;
const dePessoa = (n) => PESSOA.test(n) && !DA_CASA.test(n);

/** `getUser(request)` diz quem está logado; `getUser(params.nome)` busca o perfil de alguém. */
const PEGA_USUARIO = String.raw`\bgetUser\s*\(\s*(?:\)|(?:req|request|event|ctx|context|c|cookies|headers|session|jwt|\w*[tT]oken)\b(?!\.params))`;
/** O valor veio de quem está pedindo agora. Busca no banco só conta quando a chave da busca veio do pedido: a conta do próprio sistema também se busca. */
const DE_QUEM_PEDE = new RegExp(String.raw`${PEGA_USUARIO}|\b(?:req|request)\b(?:\.|\s*[,)])|\bcookies\s*\(|\bheaders\s*\(|\bgetClaims\s*\(|\bgetServerSession\s*\(|\bgetSession\s*\(|\bgetUserSession\s*\(|\bcurrentUser\s*\(|(?<![.\w])auth\s*\(\s*\)|\bjwt\.verify\s*\(|\bjwtVerify\s*\(|\bverify\w*(?:Token|Session|Jwt)\s*\(|\blocals\.|\bc\.(?:get|req)\b|\b(?:decoded|payload|session|sessao)\??\.(?:user|usuario|sub|email|id)\b|\bdata\??\.user\b|^\s*(?:decoded|payload)\s*;?\s*$|\bfind(?:Unique|First|One|ById)\s*\([^\n]{0,120}\b(?:payload|decoded|session|sessao|token|userId|usuarioId|req|request)\b`);
/** Servidor num arquivo solto na raiz, o jeito mais comum em projeto pequeno: o nome da pasta não diz nada, o código diz. */
const LIGA_SERVIDOR = /\bexpress\s*\(\s*\)|\bnew\s+(?:Hono|Elysia|Koa)\b|\b[fF]astify\s*\(|\bcreateServer\s*\(\s*(?:async\b|\(|function\b)|\bBun\.serve\s*\(|\bexport\s+default\s*\{\s*(?:async\s+)?fetch\s*[(:]/;
const NA_FRENTE = (s, f) => LIGA_SERVIDOR.test(s) || /(^|\/)(?:hooks\.server|middleware|proxy|\+(?:page|layout)\.server)\.[mc]?[jt]s$/.test(f) || /["']next\/headers["']/.test(s) || NO_SERVIDOR(s, f);
/** `src/api/` e `src/routes/` também existem no navegador, onde há uma pessoa só. No servidor, algum pedido chega: como parâmetro, por `cookies()` ou por `headers()`. */
const CHEGA_PEDIDO = /[(,{]\s*(?:_?req|_?request|event|ctx|context|c|locals)\b\s*[:,)}=]|\b(?:cookies|headers)\s*\(\s*\)|["']next\/headers["']|["']use server["']/;
const NAVEGADOR = /\buse(?:Effect|LayoutEffect|State|Ref|Reducer)\s*\(|\bwindow\.|\blocalStorage\b/;

/** Cada nome uma vez, com teto: arquivo feito para travar repete a mesma linha milhares de vezes, e cada nome relê o arquivo. */
const nomes = (achados) => { const r = new Set(); for (const [, n] of achados) { if (dePessoa(n)) r.add(n); if (r.size >= 40) break; } return r; };
/** `atual = await getUser(req)`, ou `atual = user` com o `user` lido do pedido uma linha antes. */
function veioDoPedido(s, valor) {
  if (DE_QUEM_PEDE.test(valor)) return true;
  const n = /^\s*([\w$]{2,40})\s*;?\s*\}?\s*$/.exec(valor)?.[1];
  const de = n && new RegExp(`^[ \\t]+(?:const|let|var)[ \\t]+(?:${foge(n)}|\\{[^=\\n]{0,80}\\b${foge(n)}\\b[^=\\n]{0,40}\\})[ \\t]*(?::[^=\\n]{1,60})?=(?!=)[ \\t]*([^\\n]{1,240})`, "m").exec(s);
  return !!de && DE_QUEM_PEDE.test(de[1]);
}

function memoriaJs(s, f) {
  if (!/\.[mc]?[jt]sx?$/.test(f) || !NA_FRENTE(s, f) || !CHEGA_PEDIDO.test(s) || NAVEGADOR.test(s)) return false;
  // `let usuario = null` na margem do arquivo: uma só para o servidor inteiro.
  for (const n of nomes(s.matchAll(/^(?:export[ \t]+)?(?:let|var)[ \t]+([\w$]{2,40})\b[^\n]{0,120}$/gm))) {
    const x = foge(n);
    // O mesmo nome declarado dentro de uma função, ou recebido por ela, é outra variável.
    if (new RegExp(`^[ \\t]+(?:let|const|var)[ \\t]+(?:\\{[^}\\n]{0,200}\\b)?${x}\\b|\\bfunction\\b[^()\\n]{0,60}\\([^()\\n]{0,200}\\b${x}\\b|\\([^()\\n]{0,200}\\b${x}\\b[^()\\n]{0,100}\\)\\s*(?::[^=\\n]{1,60})?=>`, "m").test(s)) continue;
    if ([...s.matchAll(new RegExp(`(?:^[ \\t]+|[;{)]\\s*)${x}[ \\t]*(?:=(?!=)|\\?\\?=|\\|\\|=)[ \\t]*([^\\n]{1,240})`, "gm"))].slice(0, 50).some((m) => veioDoPedido(s, m[1]))) return true;
  }
  // `estado.usuario = ...`, com `const estado = {}` na margem, e o mesmo em `globalThis`.
  const caixas = new Set([...s.matchAll(/^(?:export[ \t]+)?(?:const|let|var)[ \t]+([\w$]{1,40})[ \t]*(?::[^=\n]{1,80})?=[ \t]*\{/gm)].slice(0, 40).map((m) => m[1]).concat("globalThis", "global"));
  return [...caixas].some((c) => !new RegExp(`^[ \\t]+(?:let|const|var)[ \\t]+${foge(c)}\\b|\\([^()\\n]{0,200}\\b${foge(c)}\\b[^()\\n]{0,100}\\)\\s*(?:=>|\\{)`, "m").test(s)
    && [...s.matchAll(new RegExp(`(?:^[ \\t]+|[;{)]\\s*)${foge(c)}\\.([\\w$]{2,40})[ \\t]*=(?!=)[ \\t]*([^\\n]{1,240})`, "gm"))].slice(0, 50).some((m) => dePessoa(m[1]) && veioDoPedido(s, m[2])));
}

const WEB_PY = /^[ \t]*(?:from|import)[ \t]+(?:flask|fastapi|django|starlette|sanic|quart|bottle)\b/m;
const PEDIDO_PY = /\brequest\b|\bsession\b|\bform\b|\bpayload\b|\bdecoded?\b|\bverify_|\bget_current|\bauthenticate\s*\(/, BUSCA_PY = /\.first\s*\(|\.get\s*\(|\bfetchone\s*\(/;
/** Python: `global usuario` dentro de uma função, ou `estado["user"]` num dicionário do arquivo, é o mesmo lugar para todos os pedidos. */
function memoriaPy(s) {
  if (!WEB_PY.test(s)) return false;
  if ([...s.matchAll(/^([ \t]+)global[ \t]+([\w, \t]{1,200})$/gm)].slice(0, 200).some((g) => {
    const resto = s.slice(g.index + g[0].length, g.index + g[0].length + 4000), fim = resto.search(/^(?:@|def |async def |class )/m), miolo = fim < 0 ? resto : resto.slice(0, fim);
    const naRota = /\brequest\b/.test(miolo) || /^@\w+\.(?:route|get|post|put|patch|delete|before_request|middleware)\b/m.test(s.slice(Math.max(0, g.index - 400), g.index));
    return g[2].split(",").map((n) => n.trim()).filter(dePessoa).some((n) => [...miolo.matchAll(new RegExp(`^[ \\t]+${n}[ \\t]*=(?!=)[ \\t]*([^\\n]{1,240})`, "gm"))]
      .some((m) => !/\benviron\b|\bgetenv\b|\bsettings\b|\bconfig\b/.test(m[1]) && (PEDIDO_PY.test(m[1]) || (naRota && BUSCA_PY.test(m[1])))));
  })) return true;
  const caixas = [...s.matchAll(/^(\w{1,40})[ \t]*(?::[^=\n]{1,40})?=[ \t]*(?:\{|dict\()/gm)].slice(0, 40).map((m) => m[1]);
  return [...new Set(caixas)].some((c) => [...s.matchAll(new RegExp(`^[ \\t]+${c}\\[["'](\\w{2,40})["']\\][ \\t]*=(?!=)[ \\t]*([^\\n]{1,240})`, "gm"))].slice(0, 50).some((m) => dePessoa(m[1]) && PEDIDO_PY.test(m[2])));
}

/** Quem está logado fica numa variável do servidor: dois pedidos juntos, e um recebe a conta do outro. */
export const pessoaNaMemoria = (s, f) => (f.endsWith(".py") ? memoriaPy(s) : memoriaJs(s, f));

const LOGADO = new RegExp(String.raw`${PEGA_USUARIO}|\bgetClaims\s*\(|\bgetServerSession\s*\(|\bgetSession\s*\(|\b(?:get|require)UserSession\s*\(|\bcurrentUser\s*\(|(?<![.\w])auth\s*\(\s*\)|\breq(?:uest)?\.(?:user|session)\b|\blocals\.(?:user|session)\b|\bc\.get\(\s*["'](?:user|session|jwtPayload)["']`);
const PARA_TODOS = /["'`](?:[\w-]*CDN-)?Cache-Control["'`]\s*\]?\s*[,:=]\s*["'`](?=[^"'`\n]*(?:\bpublic\b|\bs-maxage\s*=\s*[1-9]))(?![^"'`\n]*(?:private|no-store|no-cache))/i;
/** `Vary: Cookie` separa por pessoa. `private` só vale no cabeçalho: `visibility: "private"` numa consulta não protege nada. */
const SEPARADO = /\bvary\b["'`]?\s*\]?\s*[,:=(]\s*["'`][^"'`\n]*(?:cookie|authorization)|cache-control["'`]?\s*\]?\s*[,:=(][^\n]{0,80}\bprivate\b|["'`]private\s*,|\bno-store\b/i;
/** Cada função do arquivo, para o GET público não responder pelo POST de quem está logado. */
function funcoes(s) {
  const c = [...s.matchAll(/^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\b|^export\s+default\b|^(?:export\s+)?const\s+[\w$]+\s*(?::[^=\n]{1,80})?=|^[ \t]{0,4}[\w$]+\.(?:get|post|put|patch|delete|all|use)\s*\(/gm)].map((m) => m.index);
  return c.map((i, k) => s.slice(i, c[k + 1] ?? s.length));
}
/** O cabeçalho mandado num envio (`fetch` para o armazenamento, `upload`) é do arquivo, não da resposta. */
const semEnvios = (p) => chamadas(p, /\bfetch\s*\(|\.upload\s*\(|\bPutObjectCommand\s*\(/g).reduce((x, c) => x.replace(c, () => ""), p);
/** A resposta depende de quem está logado e sai marcada para a rede guardar: o próximo visitante recebe a dela. */
export function contaNoCache(s, f) {
  if (!/\.[mc]?[jt]sx?$/.test(f) || !NA_FRENTE(s, f) || !LOGADO.test(s) || !(PARA_TODOS.test(s) || /\b(?:defineCachedEventHandler|cachedEventHandler)\s*\(/.test(s))) return false;
  return funcoes(s).some((p) => { if (!LOGADO.test(p)) return false; const r = semEnvios(p); return (PARA_TODOS.test(r) && !SEPARADO.test(r))
    // Nuxt: a resposta inteira fica guardada; `getKey` e `varies` são os jeitos de separar por pessoa, e `shouldBypassCache` o de não guardar.
    || (/\b(?:defineCachedEventHandler|cachedEventHandler)\s*\(/.test(p) && !/\bgetKey\b|\bvaries\b|\bshouldBypassCache\b/.test(p)); });
}
