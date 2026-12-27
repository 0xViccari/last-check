// Quinta prova às cegas. Mesma lei: só acusa o que está no arquivo, e cada um tem o par certo em testes/prova-cega.test.mjs.
import { NO_SERVIDOR, chamadas, corpo, foge } from "./acesso.mjs";
import { nomesDeFora } from "./comuns.mjs";
import { rotasPy } from "./rotas-python.mjs";

const linhaDe = (s, i) => s.slice(0, i).split("\n").length;

/** `whereRaw`, `orderByRaw`, `DB::raw`: o pedaço cru da consulta leva o texto do visitante. */
export function pedacoCru(s, f) {
  const php = f.endsWith(".php");
  if (!(php || /\.[mc]?[jt]s$/.test(f)) || !/(?:\.|->|::)\w{0,12}[rR]aw\s*\(/.test(s)) return [];
  const { todos } = nomesDeFora(s, f);
  if (!todos.length) return [];
  return [...s.matchAll(/(?:\.|->|::)(?:where|orWhere|orderBy|having|select|groupBy|from|join|update)?[rR]aw\s*\(/g)].slice(0, 60).filter((m) => {
    const arg = s.slice(m.index + m[0].length, m.index + m[0].length + 400);
    return todos.some((n) => new RegExp(php ? `^\\s*\\$${foge(n)}\\s*[,)]|^\\s*"[^"\\n]{0,300}\\{?\\$${foge(n)}\\b(?!->)|^\\s*(?:"[^"\\n]{0,300}"|'[^'\\n]{0,300}')\\s*\\.\\s*\\$${foge(n)}\\b(?!->)`
      : `^\\s*${foge(n)}\\s*[,)]|^\\s*\`[^\`]{0,300}\\$\\{\\s*${foge(n)}\\s*\\}|^\\s*(?:"[^"\\n]{0,300}"|'[^'\\n]{0,300}')\\s*\\+\\s*${foge(n)}\\b(?!\\s*[.(])`).test(arg));
  }).map((m) => ({ linha: linhaDe(s, m.index), certo: true }));
}

/** PHP: a página devolvida é montada em pedaços, com a busca do visitante no meio. */
export function paginaPhp(s, f) {
  if (!f.endsWith(".php") || f.endsWith(".blade.php") || !/\bresponse\(|\becho\b|\bprint\b/.test(s)) return [];
  const { todos } = nomesDeFora(s, f);
  return !todos.length ? [] : [...s.matchAll(/(["'])[^"'\n]{0,300}<\w[^"'\n]{0,300}>[^"'<>\n]{0,80}\1\s*\.\s*\$(\w{1,40})\b(?!->|\[)/g)].filter((m) => todos.includes(m[2])).map((m) => ({ linha: linhaDe(s, m.index), certo: false }));
}

/** O link de entrar vale para sempre: ninguém olha o prazo nem apaga depois do primeiro uso. */
export const linkEterno = (s, f) => NO_SERVIDOR(s, f) && !/expir|valid|delete|remove|\.update|\bused|usad[oa]|consum|\bttl\b|createdAt|criado|verif(?!ica(?:tion|cao)[Tt]oken)/i.test(s)
  && /\.\w*(?:magic|login|token|reset|convite|invite|verific)\w*\.(?:findUnique|findFirst|findOne)\s*\(\s*\{\s*(?:where\s*:\s*\{\s*)?\w*(?:token|codigo|code|hash)\b/i.test(s)
  && /\b\w*(?:sess|cookie|login|entrar|signIn|jwt\.sign)\w*\s*\(/i.test(s.replace(/^\s*import[^\n]*$/gm, "")) && /searchParams|\bquery\b|\bparams\b|\bbody\b|\.json\(/.test(s);

/** A pessoa está logada e a trava contra pedido de outro site foi desligada na mesma rota. */
export const csrfDesligado = (s) => /^@csrf_exempt[ \t]*\n(?:@[^\n]{1,200}\n){0,5}@(?:login_required|permission_required|staff_member_required)|^@(?:login_required|permission_required|staff_member_required)[^\n]{0,100}\n(?:@[^\n]{1,200}\n){0,5}@csrf_exempt/m.test(s) && !/Authorization|HTTP_X_|token_required|TokenAuth|api_?key/i.test(s);

/** O "código" de trocar a senha é o e-mail escrito em base64: qualquer um monta. */
export const senhaPorBase64 = (s, f) => NO_SERVIDOR(s, f) && !/hmac|verify|timingSafe|decipher|jwt|signature|unseal|createHash|find(?:Unique|First|One)\s*\([^;]{0,120}token/i.test(s) && /senha|password/i.test(s)
  && corpo(s).campos.concat([...s.matchAll(/\b(?:const|let)\s+(\w+)\s*=\s*[^;\n]{0,80}(?:searchParams\.get\(|req\.query\.|req\.params\.)/g)].map((m) => m[1])).some((n) => /token|codigo|code|chave|key/i.test(n)
    && new RegExp(`Buffer\\.from\\(\\s*${foge(n)}\\s*,\\s*["']base64(?:url)?["']\\s*\\)|\\batob\\(\\s*${foge(n)}\\s*\\)`).test(s))
  && /\bupdate\s+[\w".]{1,60}\s+set\s+[^;`"']{0,120}(?:senha|password)|\.update\w*\s*\([\s\S]{0,300}?(?:senha|password)\w*\s*:/i.test(s);

/** A lista de pessoas sai do banco inteira, com a senha cifrada e os códigos junto. */
export function senhaNaLista(s, f, { senhaNoModelo = false } = {}) {
  if (f.endsWith(".py")) return !/admin/i.test(f) && /from fastapi/.test(s) && rotasPy(s).some((r) => {
    if (r.django || /response_model|response_class/.test(r.porta)) return false;
    const q = /^[ \t]*(\w{1,40})\s*=\s*(?:await\s+)?\(?\s*\w{1,20}\.(?:query|exec|scalars|execute)\(\s*(?:select\(\s*)?(?:Usuario|User|Conta|Account|Membro|Member)\s*\)[^\n]{0,300}\.(?:all|first|one|one_or_none)\(\)\s*\)?\s*$/m.exec(r.miolo)?.[1];
    return q ? new RegExp(`\\breturn\\s+(?:\\{[^{}\\n]{0,80}:\\s*)?${q}\\s*(?:\\}|,|$)`, "m").test(r.miolo) : /\breturn\s+\w{1,20}\.query\(\s*(?:Usuario|User|Membro|Member)\s*\)[^\n]{0,300}\.all\(\)/.test(r.miolo);
  }) && !/^(?:async )?def [^\n]{0,400}->\s*\w/m.test(s);
  if (!senhaNoModelo || !/\.[mc]?[jt]s$/.test(f) || !NO_SERVIDOR(s, f)) return false;
  return [...s.matchAll(/\b(?:const|let)\s+(\w{1,40})\s*=\s*await\s+\w{1,20}\.(?:user|usuario)s?\.(?:findMany|findUnique|findFirst)\s*\(/gi)].slice(0, 50).some((m) => {
    // A mesma variável, criada de novo na rota de baixo, já é outra coisa: a leitura para ali.
    const resto = s.slice(m.index + m[0].length, m.index + 6000), outra = resto.search(new RegExp(`\\b(?:const|let)\\s+${foge(m[1])}\\s*=`)), trecho = m[0] + (outra < 0 ? resto : resto.slice(0, outra));
    const c = chamadas(trecho.slice(0, 3000), /\.(?:findMany|findUnique|findFirst)\s*\(/g)[0] ?? "";
    return !/\bselect\s*:|\bomit\s*:/.test(c) && new RegExp(`\\.json\\(\\s*(?:\\{\\s*(?:\\w+\\s*:\\s*)?)?${foge(m[1])}\\s*[,})]`).test(trecho);
  });
}

/** O cupom é achado pelo código e o desconto sai, sem contar usos nem olhar a validade. */
export const cupomSemLimite = (s, f) => NO_SERVIDOR(s, f) && !/admin/i.test(f) && /\.(?:cupom|cupons|coupon|coupons)\.(?:findUnique|findFirst|findOne)\s*\(|\bfrom\s+"?(?:cupons|coupons)"?\s+where\b/i.test(s) && /\.(?:update|create|insert)\s*\(|\b(?:update|insert\s+into)\s+(?:pedidos|orders|carrinhos|carts)\b/i.test(s)
  && /\b\w{1,30}\.\w*(?:desconto|discount|percent)\w*/i.test(s) && !/\b(?:usos?|used|usage|uses|usad[oa]s?)\b|\w(?:Usos|Uses|Used|Usado|Usage)\b|_(?:usos|uses|used|usage)\b|limit|\bmax_?(?:us|red)|redem|resgat|valid|expir|once|unic[oa]|increment|(?<!dis)count/i.test(s);

/** `isPremium: true` no pedido abre o que é pago. */
export const planoNoPedido = (s, f) => { if (!NO_SERVIDOR(s, f)) return false; const { campos, inteiro } = corpo(s);
  const nomes = [...campos.filter((n) => /^(?:is_?(?:premium|pro|paid|subscriber|vip|assinante)|premium|assinante|has_?(?:access|paid|premium)|tem_?acesso|pago|subscribed)$/i.test(n)).map(foge), ...inteiro.map((b) => `${foge(b)}\\.(?:is_?(?:premium|pro|paid|vip|assinante)|premium|assinante)`)];
  return nomes.length > 0 && new RegExp(`if\\s*\\(\\s*!?\\s*(?:${nomes.join("|")})\\s*(?:={2,3}\\s*(?:true|false)\\s*)?\\)\\s*(?:\\{\\s*)?(?:return|throw|res\\.|const|await)`, "i").test(s) && !/admin/i.test(f); };

/** O pedido diz "sou administrador" no cabeçalho, e a rota acredita. */
export const cargoNoPedido = (s, f, { porteiro = false } = {}) => !porteiro && /\.(?:[mc]?[jt]s|py|php)$/.test(f) && !/middleware|proxy|gateway/i.test(f)
  && /(?:headers(?:\(\))?\s*(?:\.get\(\s*|\[\s*)|\breq\.(?:get|header)\(\s*|->header\(\s*)["'](?:x-)?(?:user-?|usuario-?)?(?:role|cargo|is-?admin|admin)["']\s*[)\]]\s*(?:[!=]==?)\s*["'](?:admin|true|1|gerente|staff)["']/i.test(s) && !/hmac|signature|timingSafe|jwt|verify|getUser|getServerSession|\bauth\s*\(/i.test(s);

/** Django: o arquivo vai para a pasta com o nome que o visitante deu. */
export const nomeNoDjango = (s, f) => f.endsWith(".py") && /request\.FILES/.test(s) && !/uuid|token_hex|get_valid_filename|secure_filename|basename|splitext|\.storage|default_storage|is_relative_to|allowed|permitid|in_memory|imghdr|content_type/i.test(s)
  && [...s.matchAll(/^[ \t]*(\w{1,40})\s*=\s*request\.FILES(?:\.get\(|\[)/gm)].some((m) => new RegExp(`os\\.path\\.join\\([^()\\n]{1,120},\\s*${m[1]}\\.name\\s*\\)|/\\s*${m[1]}\\.name\\b|\\bopen\\(\\s*f["'][^"'\\n]{0,120}\\{\\s*${m[1]}\\.name\\s*\\}`).test(s));

/** Django: o perfil grava qualquer campo do JSON, inclusive `is_superuser`. */
export const tudoDoJson = (s) => [...s.matchAll(/^[ \t]*(\w{1,40})\s*=\s*json\.loads\(\s*request\.body[^\n]{0,40}\)\s*$/gm)].some((m) => {
  const l = new RegExp(`\\bfor\\s+(\\w+)\\s*,\\s*(\\w+)\\s+in\\s+${m[1]}\\.items\\(\\)\\s*:\\s*\\n((?:[^\\n]{0,200}(?:\\n|$)){1,3})`).exec(s);
  return !!l && new RegExp(`setattr\\(\\s*[\\w.]+\\s*,\\s*${l[1]}\\s*,\\s*${l[2]}\\s*\\)`).test(l[3]) && !new RegExp(`\\b${l[1]}\\s+(?:not\\s+)?in\\b|continue`).test(l[3]);
});

/** Django: o aviso de pagamento ativa a assinatura sem ninguém conferir de onde veio. */
export const pagoDjango = (s, f) => f.endsWith(".py") && rotasPy(s).some((r) => r.django && !r.logado && /json\.loads\(\s*request\.body|request\.data\b/.test(r.miolo)
  && !/signature|hmac|compare_digest|verif|valida|confere|headers|META|secret|segredo|token|requests\.|httpx|retrieve|stripe|gateway|consulta/i.test(r.miolo + r.porta) && /pix|pagament|payment|\bpaid\b|\bpago\b|invoice|assinatura|subscription/i.test(r.miolo)
  && (/\.update\(\s*[^()\n]{0,120}\b(?:status|pago|paid|ativ[ao]|active)\s*=\s*(?:True|["'](?:pago|paga|paid|ativ[ao]|active)["'])/.test(r.miolo) || /\.(?:status|pago|paid|ativ[ao]|active)\s*=\s*(?:True|["'](?:pago|paga|paid|ativ[ao]|active)["'])/.test(r.miolo)));

const COISA = "(?:pedidos?|orders?|agendamentos?|appointments?|reservas?|bookings?|faturas?|invoices?|clientes?|customers?|mensagens|messages|documentos?|documents?|enderecos?|address(?:es)?|contratos?|contracts?|assinaturas?|subscriptions?|cartoes|cards|exames|receitas)";
const LOGADO = /\b(?:requireAuth|requireLogin|ensureAuth\w*|isAuthenticated|authenticate\w*|autenticar|autenticado|verificarToken|verifyToken|authMiddleware|exigeLogin|protect)\b/;
/** Express: muda ou apaga pelo número do endereço, e quem entrou não aparece em lugar nenhum da rota. */
export function mudaSemDono(s, f) {
  if (!/\.[mc]?[jt]s$/.test(f) || !NO_SERVIDOR(s, f) || /admin|webhook|cron|internal|backoffice/i.test(f)) return false;
  const rotas = [...s.matchAll(/\b(?:router|app|rota|rotas|fastify)\.(?:put|patch|delete|post)\s*\(\s*["'`][^"'`\n]{0,120}:\w*id\w*["'`]([^\n]{0,200})/gi)];
  return rotas.some((m, i) => { const t = s.slice(m.index, rotas[i + 1]?.index ?? m.index + 3000).slice(0, 3000);
    return LOGADO.test(m[1]) && new RegExp(`\\b(?:update\\s+${COISA}\\s+set\\s[^;\`"']{1,300}|delete\\s+from\\s+${COISA}\\s+)where\\s+id\\s*=\\s*(?:\\$\\d|\\?)\\s*(?:returning\\s[^;\`"']{1,80})?;?\\s*["'\`]`, "i").test(t) && /req\.params/.test(t)
      && !/req\.(?:user|usuario|auth|session|cliente|conta)\b|res\.locals|\b(?:user|usuario|cliente|owner|dono|tenant|org|conta|account)_?id\b|role|cargo|admin|permiss|authorize|\bcan\s*\(|polic|scope/i.test(t.replace(/:\w*id\w*/i, "")); });
}
