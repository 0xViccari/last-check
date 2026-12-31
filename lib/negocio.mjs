/**
 * Regra do negócio que o próprio projeto escreveu num lugar e esqueceu em outro: prazo, limite, estorno, convite, indicação, ordem.
 * Mesmas condições de logica.mjs: compara, avisa e nunca trava.
 */
import { assunto, ate, blocos, CARGO, CODIGO, comChamadas, consultas, decide, doRegistro, EFEITO, foge, GENTE, jeitos, JS, ligacoes, PHP, singular, SQL, tabelas, temCampo, VE_DONO, VERBO } from "./trechos.mjs";

const PUBLICO = /login|signin|sign-in|signup|register|cadastro|entrar|webhook|health|public|\/auth|static|docs|ping|status|assets|favicon/i;

/** Prazo, limite ou bloqueio gravado no banco que nenhum lugar compara. */
function regraSemUso(p) {
  const r = [], CAMPO = "expires_?at|expires_?on|valid_?until|valido_?ate|expira_?em|max_?uses|usage_?limit|max_?redemptions|limite_?usos|max_?(?:uses_?)?per_?(?:user|customer)|per_?user_?limit|min(?:imum)?_?(?:amount|purchase|order|total|value|subtotal|order_?value|spend)(?:_?cents)?|valor_?minimo|compra_?minima|is_?active|active|ativo|revoked(?:_?at)?|is_?banned|banned(?:_?at)?|is_?blocked|blocked(?:_?at)?|suspended(?:_?at)?|is_?suspended|disabled(?:_?at)?|deactivated_?at|(?:encerrad|revogad|desativad|suspens|bloquead)[oa](?:_?em)?";
  /** O arquivo sem "_" e em minúscula: share_links e ShareLink viram o mesmo nome. */
  const junto = (f) => { p.memo.baixo ??= new Map(); if (!p.memo.baixo.has(f)) p.memo.baixo.set(f, p.le(f).replace(/_/g, "").toLowerCase()); return p.memo.baixo.get(f); };
  for (const [k, t] of tabelas(p)) {
    if (!new RegExp(`(?:^|[\\s{(,"'])(?:${CAMPO})["']?\\s*[:=)\\s,]`, "im").test(t.txt)) continue;
    const usa = p.de(CODIGO).filter((f) => f !== t.f && junto(f).includes(k)); if (!usa.length) continue;
    const busca = usa.some((f) => blocos(f, p).some((x) => consultas(x.corpo).some((q) => q.tab === k && /^(?:find|get|where|query|first)/i.test(q.met)))); if (!busca) continue;
    const vistos = new Set();
    for (const m of t.txt.matchAll(new RegExp(`(?:^|[\\s{(,"'])(${CAMPO})["']?\\s*(?=[:=)\\s,])`, "gim"))) {
      const c = m[1], n = singular(c); if (vistos.has(n)) continue; vistos.add(n);
      const re = decide(c); if ([...usa, ...(SQL.test(t.f) || /migrations\//.test(t.f) ? [] : [t.f]), ...p.de(SQL)].some((f) => re.test(p.le(f)) && (!SQL.test(f) || /policy|function|view/i.test(p.le(f)) && new RegExp(`(?:policy|function|view)[\\s\\S]{0,1500}\\b(?:${jeitos(c)})\\b`, "i").test(p.le(f))))) continue;
      const s = p.le(t.f), pos = s.slice(t.i).search(new RegExp(`\\b${foge(c)}\\b`)); r.push([t.f, t.i + Math.max(0, pos), `${t.nome}.${c}`]);
    }
  }
  return r;
}

/** Supabase: a pessoa pode mudar a própria linha inteira, e nela mora o cargo, o plano ou o saldo. */
function linhaLivre({ de, le, memo }) {
  const r = [], tudo = de(SQL).map(le).join("\n"), PODE = "role|cargo|is_?admin|is_?staff|plan|plano|credits?|credit_?balance|balance(?:_?cents)?|saldo|subscription_?status|verified|is_?verified|commission_?rate|points|pontos";
  for (const f of de(SQL)) { const s = le(f); for (const m of s.matchAll(/create\s+policy\s+(?:"[^"]*"|\w+)\s+on\s+(?:public\.)?["]?(\w+)["]?([^;]{0,4000});/gi)) {
    if (!/for\s+(?:update|all)\b/i.test(m[2]) && /\bfor\s+\w+/i.test(m[2])) continue;
    if (!/auth\.uid\(\)/i.test(m[2]) || /admin|role|cargo/i.test(m[2])) continue;
    const t = tabelas({ de, le, memo }).get(singular(m[1])), c = t && temCampo(t.txt, PODE); if (!c) continue;
    if (new RegExp(`(?:before|after)\\s+(?:insert\\s+or\\s+)?update[^;]*\\bon\\s+(?:public\\.)?"?${foge(m[1])}\\b|revoke\\s+(?:all|update)[^;]*\\b${foge(m[1])}\\b|grant\\s+update\\s*\\([^;]*\\b${foge(m[1])}\\b`, "i").test(tudo)) continue;
    r.push([f, m.index, `${m[1]}.${c}`]);
  } }
  return r;
}

const ESTADO = /(?:\bif\b|\bwhere\b|\bunless\b|\bfilter\b|\belif\b|&&|\|\||\?|assert|abort)[\s\S]{0,200}?(?:status|state\b|situacao|refund|reembols|estorn|cancel|used|usado|redeem|resgat|claimed|paid|pago|processed|processad|complet|conclu|accept|aceit|already|ja_|jaFoi|_at\b|[a-z]At\b)|\bwhere\s*:\s*\{[^{}]*\b(?:status|state)\b|\.(?:eq|in|is|neq)\(\s*["'](?:status|state)|idempot|(?<!find)unique|onConflict|on conflict|P2002|IntegrityError|get_or_create|firstOrCreate|updateOrCreate|already/i;
/** Estornar, resgatar ou aprovar mexe em dinheiro ou ponto e não pergunta se já foi feito. */
function passoRepetido(p) {
  const r = [];
  for (const f of p.de(CODIGO)) for (const x of blocos(f, p)) {
    if (/\.[jt]sx$|(^|\/)scripts?\//.test(f)) break; if (!/refund|estorn|reembols|devolv|cancel|redeem|resgat|claim|withdraw|saque|payout|approve|aprova|complete|conclui|finaliza|accept|aceita|checkin|check_in/i.test(assunto(x)) || x.corpo.length < 60) continue;
    if (!EFEITO.test(x.corpo) || ESTADO.test(x.corpo.replace(/(?<=\bdata\s*:\s*\{[^{}]*)\b(?:status|state)\s*:\s*["'][^"']*["']|->?(?:status|state)\s*=\s*["'][^"']*["']|\.(?:status|state)\s*=\s*["'][^"']*["']/g, ""))) continue;
    r.push([f, x.i, x.url ?? x.nome]);
  }
  return r;
}
/** Aviso de pagamento que soma saldo, dias ou ponto e não guarda qual aviso já chegou. */
function avisoRepetido(p) {
  const r = [];
  for (const f of p.de(CODIGO)) { const s = p.le(f); if (!/webhook|callback|ipn|notifica/i.test(f) && !/webhook/i.test(s)) continue;
    for (const x of blocos(f, p)) {
      if (!/webhook|callback|ipn/i.test(`${assunto(x)} ${f}`)) continue;
      const junto = comChamadas(x, p);
      if (!EFEITO.test(junto) || /\.[jt]sx$/.test(f) || !/paid|succeeded|approved|completed|pago|aprovad|confirmed|received|checkout/i.test(junto)) continue;
      if (/event_?id|evt|eventId|idempot|already|(?<!find)unique|onConflict|on conflict|P2002|get_or_create|firstOrCreate|updateOrCreate|processed|processad|(?:if|where|filter)[^\n]{0,120}(?:status|paid_?at|paidAt|state)|status\s*:\s*(?:\{|["'](?:pending|awaiting|pendente))|jaPro/i.test(junto)) continue;
      r.push([f, x.i, x.url ?? x.nome]);
    } }
  return r;
}

/** A tela de "pagamento concluído" soma o crédito e não guarda qual pagamento já contou. */
function voltaDoPagamento(p) {
  return p.de(CODIGO).flatMap((f) => /\.[jt]sx$/.test(f) ? [] : blocos(f, p).filter((x) => /(?:retrieve|buscar?|get|fetch|consulta|find)\w*(?:Session|Sessao|Payment|Pagamento|Checkout|Charge|Cobranca|_session|_payment|_pagamento)\w*\(|sessions\.retrieve\(|paymentIntents\.retrieve\(/.test(x.corpo) && /\bpaga\b|\.paid\b|payment_status|["'](?:paid|succeeded|approved|pago|aprovado)["']/.test(x.corpo) && !/webhook|refund|estorn|reembols/i.test(`${f} ${assunto(x)}`) && EFEITO.test(comChamadas(x, p)) && !/idempot|(?<!find)unique|onConflict|on conflict|P2002|23505|already|processed|processad|\bja[A-Z_]|get_or_create|firstOrCreate|status["']?\s*[:,]\s*["'](?:pending|pendente|open|aberto|awaiting)/i.test(comChamadas(x, p)) && !consultas(x.corpo).some((q) => /^(?:find|count|where|get|query)/i.test(q.met) && /sess|payment|pagament|checkout/i.test(q.txt))).map((x) => [f, x.i, x.url ?? x.nome]));
}

/** Pagar soma ou desconta alguma coisa; cancelar ou estornar existe e não devolve. */
function desfazPelaMetade(p) {
  const r = [], faz = new Map(), desfaz = [];
  const campos = (c) => [...c.matchAll(/\b(\w+)\s*:\s*\{\s*(increment|decrement)\s*:/g)].map((m) => [m[1], m[2]]).concat([...c.matchAll(/->(increment|decrement)\(\s*["'](\w+)["']/g)].map((m) => [m[2], m[1]]), [...c.matchAll(/\b(\w+)\s*=\s*F\(\s*["']\w+["']\s*\)\s*([+-])/g)].map((m) => [m[1], m[2] === "+" ? "increment" : "decrement"]), [...c.matchAll(/\b(?:\w+\.)(\w+)\s*([+-])=\s*/g)].map((m) => [m[1], m[2] === "+" ? "increment" : "decrement"]), [...c.matchAll(/\bset\s+(\w+)\s*=\s*\1\s*([+-])/gi)].map((m) => [m[1], m[2] === "+" ? "increment" : "decrement"]));
  for (const f of p.de(CODIGO)) for (const x of blocos(f, p)) {
    const n = assunto(x);
    if (/refund|estorn|reembols|cancel|chargeback|devolu/i.test(n) && !/subscription|assinatura|membership|invite|convite/i.test(`${n} ${x.f}`)) desfaz.push(x);
    else if (/checkout|create|cria|place|order|pedido|pay|paga|complete|conclui|confirm|purchase|compra|book|reserva|webhook|finaliza/i.test(n)) for (const [c, d] of campos(x.corpo)) if (/stock|estoque|inventory|quantity|used|uses|usos|points|pontos|credits?|credito|balance|saldo|commission|comissao|earn|seats?|vagas|spots|sold|vendid/i.test(c) && !faz.has(c)) faz.set(c, [x, d]);
  }
  for (const x of desfaz) {
    if (!/status|state|refund|cancel|delete/i.test(x.corpo) || x.corpo.length < 80) continue;
    const junto = comChamadas(x, p);
    for (const [c, [de, d]] of faz) if (de.corpo !== x.corpo && !x.corpo.includes(de.corpo) && !new RegExp(`\\b(?:${jeitos(c)})\\b`, "i").test(junto) && consultas(de.corpo).some((q) => consultas(junto).some((w) => w.tab === q.tab))) { r.push([x.f, x.i, `${c}${d === "increment" ? " (+)" : " (-)"}`]); break; }
  }
  return r;
}

/** Desconto em valor fixo, tirado do total sem piso: a conta fica negativa. */
function semPiso(p) {
  const r = [], RE = /\b\$?(\w*(?:total|amount|valor|price|preco|due|final)\w*)\s*(?::\s*\w+\s*)?[:=]\s*\(?\s*[\w.$>-]*(?:sub_?total|total|price|preco|amount|valor|gross)\w*\s*-\s*[\w.$>-]*(?:discount|desconto|coupon|cupom|credit|credito|cashback|voucher)\w*/gi, LIMITA = /Math\.(?:max|min)\(|\b(?:max|min)\(|greatest\(|least\(|clamp|(?:total|amount|valor|final|due)\w*\s*<=?\s*0|(?:discount|desconto|credit|cupom|coupon)\w*\s*>=?\s*[\w.$>-]*(?:total|price|amount|valor)/i;
  const algum = p.de(CODIGO).filter((f) => /discount|desconto|cupom|coupon|credit|cashback|voucher/i.test(p.le(f)));
  if (algum.some((f) => p.le(f).split("\n").some((l) => LIMITA.test(l) && /discount|desconto|cupom|coupon|total|amount|valor|credit|price|preco/i.test(l)))) return r;
  if (!algum.some((f) => /fixed|fixo|amount_?off|valor_?fixo|flat|cashback|credit|discount_?cents|desconto_?centavos/i.test(p.le(f))) && ![...tabelas(p).values()].some((t) => /fixed|fixo|amount_?off|flat|discount_?cents/i.test(t.txt))) return r;
  const FIXO = /fixed|fixo|amount_?off|flat|cashback|credit|voucher/i; if (!algum.some((f) => FIXO.test(p.le(f))) && algum.some((f) => /percent|porcent/i.test(p.le(f)))) return r;
  for (const f of algum) for (const m of p.le(f).matchAll(RE)) r.push([f, m.index, m[1]]);
  return r;
}

/** Indicação que dá prêmio e não confere se a pessoa indicou a si mesma. */
function indicaASi(p) {
  const r = [], IND = "af|afil\\w*|padrinh\\w*|quem_?indic\\w*|referr\\w*|referral\\w*|indicador\\w*|indicou\\w*|padrinho\\w*|affiliate\\w*|afiliad\\w*|inviter\\w*|promotor\\w*|promoter\\w*|divulgador\\w*|embaixador\\w*|ambassador\\w*";
  for (const f of p.de(CODIGO)) for (const x of blocos(f, p)) {
    const c = x.corpo; if (!new RegExp(`\\b(?:${IND})`, "i").test(c) || !/(?:ref|referral|invite|affiliate|indicacao|afiliado)_?code|codigo_?(?:indicacao|afiliado)|\bref\b|refCode|(?:codigo|code)["']?\s*(?:,|:|=>?)[^\n]{0,40}(?:promot|divulgador|embaixador|ambassador)/i.test(c)) continue;
    if (!/referred_?by|referredBy|referrer_?id|indicado_?por|affiliate_?id|afiliado_?id|(?:promotor|promoter|divulgador|embaixador|ambassador)_?id/i.test(c) && !EFEITO.test(c)) continue; if (!consultas(c).some((q) => !/^find|^count/i.test(q.met))) continue;
    if (/sign_?up|register|cadastr|criaConta|create_?Account|create_?User|webhook/i.test(`${assunto(x)} ${/webhook/i.test(f) ? "webhook" : ""}`) || new RegExp(`\\b(?:${IND})(?:(?:\\.|->|\\?\\.)\\w+(?:\\(\\))?)*\\s*[!=]==?|[!=]==?\\s*\\$?(?:${IND})|not\\s*:|exclude\\(|\\bne\\(|self_?refer|propri[oa]|itself|<>`, "i").test(c)) continue;
    r.push([f, x.i, x.url ?? x.nome]);
  }
  return r;
}

/** O que é de uma pessoa vai para a memória rápida com um nome que serve para todas. */
function cacheSemDono(p) {
  const r = [], DELE = new RegExp(`\\b(?:user|usuario|session|tenant|org|team|account|company|member|clinic|store)\\w*(?:\\.|->|\\?\\.)?(?:id|_id|Id)\\b|\\b(?:userId|user_id|orgId|org_id|teamId|team_id|tenantId|tenant_id|storeId|clinicId)\\b|request\\.user|auth\\(\\)|\\$request->user`, "i");
  for (const f of p.de(CODIGO)) for (const x of blocos(f, p)) for (const m of x.corpo.matchAll(/\b(?:\w*[cC]ache|redis|kv|\w*KV|Cache|memo)(?:\.|::)(get|remember|wrap|fetch|getOrSet|get_or_set)\(\s*(?:(["'`])((?:(?!\2).)*)\2|(\w+))/g)) {
    let chave = m[3]; if (m[4]) chave = new RegExp(`\\b${m[4]}\\s*(?::[^=\\n]+)?=\\s*([^\\n;]+)`).exec(x.corpo)?.[1]; if (!chave || /user|session|tenant|org|team|account|member|clinic|store|conta|equipe|empresa|\bid\b|\(/i.test(chave)) continue;
    const resto = x.corpo.slice(m.index); if (!consultas(resto).some((q) => DELE.test(q.txt))) continue;
    r.push([f, x.i + Math.max(0, p.le(f).slice(x.i).indexOf(m[0])), chave.slice(0, 40)]);
  }
  return r;
}

/** Convite feito para um e-mail e aceito por quem tiver o link. */
function conviteDeOutro(p) {
  const t = [...tabelas(p)].find(([k]) => /invit|convite/.test(k))?.[1]; if (!t || !temCampo(t.txt, "email|e_?mail|invited_?email|invitee_?email")) return [];
  return p.de(CODIGO).flatMap((f) => blocos(f, p).filter((x) => /accept|aceit|join|entra/i.test(assunto(x)) && /invit|convite/i.test(x.corpo) && /token|code|codigo/i.test(x.corpo) && consultas(x.corpo).some((q) => /^(?:create|insert|upsert|update)/i.test(q.met)) && !/(?:invit|convite)\w*(?:\.|->)e?mail/i.test(x.corpo) && !/email/i.test(x.corpo.split("\n").filter((l) => /[!=]==?|where|findFirst|eq\(|strcasecmp|toLowerCase|lower\(|filter\(/i.test(l)).join("\n")) && /user|session|auth/i.test(x.corpo) && !/password|senha/i.test(x.corpo)).map((x) => [f, x.i, x.url ?? x.nome]));
}

/** Quem muda o cargo dos outros escolhe qualquer cargo, até um acima do próprio. */
function cargoAcima(p) {
  const r = [], TOPO = /["'](owner|super_?admin|dono|root)["']/i; if (!p.tudo.some((f) => TOPO.test(p.le(f)))) return r;
  for (const f of p.de(CODIGO)) for (const x of blocos(f, p)) {
    if (/invit|convi/i.test(assunto(x)) && /["'](?:role|cargo)["']\s*=>[^\n]*in:[^"'\n]*\b(?:owner|dono|super_?admin)\b/i.test(x.corpo) && !/[rR]ole\(\)|->role\b[^\n]*[!=]==|=== ?['"](?:owner|dono)/.test(x.corpo)) { r.push([f, x.i, x.nome]); continue; }
    const m = /\b(?:role|cargo|papel)["']?\s*(?::|=>|=)\s*(?:\$?(?:body|input|data|payload|parsed|values|validated|dto|request|req|form)\w*(?:\.|->|\[["'])(?:\w+(?:\.|->))?(?:role|cargo|papel)\b)|\{[^{}\n]*\b(role|cargo|papel)\b[^{}\n]*\}\s*=\s*(?:await\s+)?[\w.]*(?:body|input|parse|json|data|corpo|valid)/i.exec(x.corpo); if (!m || !/member|membro|invite|convite|team|equipe|user|role|cargo/i.test(`${assunto(x)} ${f}`)) continue;
    if (!consultas(x.corpo).some((q) => /^(?:update|create|insert|upsert)/i.test(q.met)) || !/role|cargo|papel|admin/i.test(x.corpo)) continue;
    const alvo = "(?:body|input|data|payload|parsed|values|validated|dto|request|req|new_?|target_?|novo_?)?\\w*(?:\\.|->)?(?:\\w+\\.)?(?:role|cargo|papel)"; if (new RegExp(`\\b(?:body|input|data|payload|parsed|values|validated|dto|request|req|newRole|new_role)[\\w.>-]*(?:role|cargo|papel)?\\s*[!=]==?\\s*["'](?:owner|super|dono|admin)|(?:^|[^.\\w])(?:role|papel|cargo)\\s*[!=]==?\\s*["'](?:owner|super|dono)|["'](?:owner|dono)["']\\s*[!=]==?\\s*${alvo}|rank|nivel|level|hierarch|canAssign|podeDar|assignable`, "i").test(x.corpo)) continue;
    const esq = /(\w+)\.(?:parse|safeParse|parseAsync|validate)\(/.exec(x.corpo)?.[1], def = esq && p.tudo.map((g) => new RegExp(`\\b${foge(esq)}\\s*=\\s*[^;]{0,1500}`).exec(p.le(g))?.[0]).find(Boolean), lista = /\b(?:role|cargo)\s*:[^\n]*/i.exec(def ?? "")?.[0]; if (lista && /enum|oneOf|literal/.test(lista) && !TOPO.test(lista) && !/enum\(\s*\w+\s*\)|nativeEnum/.test(lista)) continue;
    if (/in\s*:\s*[\w,]*|Rule::in|"in:|'in:/.test(x.corpo) && /in:(?![^"']*(?:owner|dono|super))/i.test(x.corpo)) continue;
    r.push([f, x.i + m.index, x.url ?? x.nome]);
  }
  return r;
}

/** Código de trocar a senha ou de entrar que continua valendo depois de usado. */
function codigoQueFica(p) {
  return p.de(CODIGO).flatMap((f) => blocos(f, p).filter((x) => {
    const c = x.corpo, n = `${assunto(x)} ${VERBO.test(x.nome) ? f : ""}`; if (!/reset|redefin|recover|recuper|magic|verify|verific|otp|confirm|troca/i.test(n) || !/token|code|codigo|otp/i.test(c)) return false;
    const q = consultas(c); if (!q.some((y) => /^(?:find|where|get|query)/i.test(y.met) && /token|code|codigo|otp/i.test(y.txt)) || !/password|senha|session|sessao|jwt|signIn|login\(/i.test(c) || !q.some((y) => /^(?:update|create|insert)/i.test(y.met)) && !/\.save\(/.test(c)) return false;
    return !/delete|destroy|used|usado|consum|invalidat|revoke|(?:token|code|codigo|otp)\w*["']?\s*(?::|=>|=)\s*(?:null|None|undefined|["']{2})|jwt\.verify|verifyOtp|exchangeCode/i.test(c);
  }).map((x) => [f, x.i, x.url ?? x.nome]));
}

/** A conferência responde sim ou não, e quem chama não olha a resposta. */
function respostaIgnorada(p) {
  const r = [], secas = new Map(), PERG = /^(?:is|can|has|check|verify|valid|confere|verifica|checa|valida|pode|tem|within|under|over)(?=[A-Z_]|$)/;
  for (const f of p.de(CODIGO)) for (const x of blocos(f, p)) if (PERG.test(x.nome) && !/password|senha/i.test(x.nome) && !/:\s*void/.test(x.volta ?? "") && /\breturn\b[^;}]*;?\s*\}?\s*$/.test(x.corpo) && !/addIssue|(?:errors?|erros|issues|faltas|problems)\.push|console\.|print\(|function\s*\([^)]*\)\s*use/.test(x.corpo)) { const limpa = /\breturn\s+(?:true|false|True|False|!|[^;\n]*(?:[<>]=?|===?|!==?|&&)|\{\s*(?:ok|allowed|success|valid|permitido))/.test(x.corpo) && !/\bthrow\b|\braise\b|abort\(|redirect\(|notFound\(|res\.status|->abort|new Response|NextResponse/.test(x.corpo); secas.set(x.nome, (secas.get(x.nome) ?? true) && limpa); }
  for (const f of p.de(CODIGO)) for (const m of p.le(f).matchAll(/^[ \t]*(?:await\s+)?(?:(?:this|self|\$this|\w+)(?:\.|->|::))?(\w+)\(/gm)) {
    if (!secas.get(m[1])) continue; const s = p.le(f), todo = ate(s, m.index + m[0].length - 1), fim = s.slice(m.index + m[0].length - 1 + todo.length); if (!/^\s*(?:;|\r?\n)/.test(fim) || /^\s*\r?\n\s*[.&|?+<>=)\]]/.test(fim) || !/[;{}:\n]\s*$/.test(s.slice(0, m.index)) || /(?:=>|return|=|\(|&&|\|\||\?|,)\s*$/.test(s.slice(0, m.index))) continue;
    r.push([f, m.index + (/^\s*/.exec(m[0])?.[0].length ?? 0), m[1]]);
  }
  return r;
}

/** Quando a conferência dá erro, a resposta é "pode passar". */
function falhaAberta(p) {
  const r = [], GUARDA = /auth|permiss|access|acesso|allow|limit|limite|verify|valid|signature|assinatura|quota|cota|can[A-Z_]|is[A-Z_]\w*(?:Admin|Owner|Pro|Active|Subscri)|has[A-Z_]|has_|can_|check|confere|guard|captcha|entitle|subscri|assin/i;
  for (const f of p.de(CODIGO)) for (const x of blocos(f, p)) {
    if (/rate|captcha|human|turnstile|bot|cache|transcri/i.test(x.nome) || !GUARDA.test(`${x.nome} ${/middleware|guard/i.test(f) ? "auth" : ""}`) || /^(?:get|list|load|send|log|show|render|use[A-Z])/.test(x.nome)) continue;
    const m = /\bcatch\s*(?:\([^)]*\))?\s*(?=\{)/.exec(x.corpo), c = m ? ate(x.corpo, m.index + m[0].length) : /\bexcept\b[^\n]*:\s*\n((?:[ \t]+[^\n]*\n?){1,6})/.exec(x.corpo)?.[1]; if (!c) continue;
    if (/\breturn\s+(?:true|True|next\(\)|NextResponse\.next|\{\s*(?:ok|allowed|success|valid|permitido)\s*:\s*true|await\s+next)|^\s*\{[^}]*\bnext\(\)\s*;?\s*\}\s*$/.test(c)) r.push([f, x.i, x.nome]);
  }
  return r;
}

/** `a !== "x" || a !== "y"` é sempre verdade. */
function condicaoSempre({ de, le }) {
  return de(CODIGO).flatMap((f) => [...le(f).matchAll(/([\w.$>?[\]"'-]{2,60})\s*!==?\s*(["'][\w-]+["'])\s*(?:\|\||\bor\b)\s*([\w.$>?[\]"'-]{2,60})\s*!==?\s*(["'][\w-]+["'])/g)].filter((m) => m[1].replace(/^\W+/, "") === m[3] && m[2] !== m[4]).map((m) => [f, m.index, m[3]]));
}

const PORTEIRO = /\b(?:require|ensure|check|verify|exige|confere)?_?(?:auth\w*|jwt\w*|session\w*|isAuthenticated|isLoggedIn|protect\w*|bearerAuth|logged\w*|requireUser|requireLogin|requireAdmin|adminOnly|exigeLogin|entrou|autentic\w*)\b/i;
/** O porteiro só vale para as rotas escritas depois dele. */
function porteiroDepois({ de, le }) {
  const r = [];
  for (const f of de(/\.[mc]?[jt]s$/)) { const s = le(f); if (!/express|hono|fastify|koa|Router\(/i.test(s)) continue;
    for (const m of s.matchAll(/^[ \t]*(\w+)\.use\(\s*(?:["'`]([^"'`]*)["'`]\s*,\s*)?([^\n]*)\)\s*;?\s*$/gm)) {
      if (!PORTEIRO.test(m[3]) || /Routes?\b|Router\b|routes\(/.test(m[3].replace(/requireAuth|authMiddleware/g, "")) || /cors|session\(\{|passport\.initialize/i.test(m[3])) continue;
      const base = (m[2] ?? "").replace(/\/?\*+$/, "").replace(/\/$/, "");
      for (const a of s.slice(0, m.index).matchAll(new RegExp(`^[ \\t]*${m[1]}\\.(get|post|put|patch|delete|route|use)\\(\\s*["'\`](/[^"'\`]*)["'\`]([^\\n]*)`, "gm"))) { if (!a[2].startsWith(base || "/") || a[2] === base && a[1] === "use" || PUBLICO.test(a[2]) || PORTEIRO.test(a[3].replace(/\w*Routes?\w*|\w*Router\w*/g, "")) || a[1] === "get" && !/admin|user|account|me\b|order|report/i.test(a[2]) || /html|static|sendFile|page/i.test(a[3]) || a[1] === "use" && /static|cors|json|limit|log/i.test(a[3])) continue;
        const rot = /,\s*(\w+)\s*\)/.exec(a[3])?.[1]; if (rot && /use|route/.test(a[1])) { const casa = new RegExp(`import\\s+[^;]*\\b${rot}\\b[^;]*from\\s+["']([^"']+)["']`).exec(s)?.[1]?.split("/").pop().replace(/\.[mc]?[jt]s$/, ""), arq = casa && de(JS).find((g) => new RegExp(`(?:^|/)${foge(casa)}(?:/index)?\\.[mc]?[jt]s$`).test(g)); if (arq && PORTEIRO.test(le(arq))) continue; }
        r.push([f, a.index + (/^\s*/.exec(a[0])?.[0].length ?? 0), a[2]]); }
    } }
  return r;
}

/** `usados > limite` barra só depois de passar um. */
function passaUm(p) {
  const r = [];
  for (const f of p.de(CODIGO)) for (const x of blocos(f, p)) for (const m of x.corpo.matchAll(/\bif\s*\(?\s*[\w.$>?-]*?(\w*(?:count|total|used|uses|usos|usad[oa]s|qtd|members|seats|attempts|tentativas|redemptions|bookings|inscritos)\w*(?:\(\))?)\s*>\s*[\w.$>?\[\]-]*(?:max|limit|limite|capacity|capacidade|vagas|quota|cota|seats|allowed)\w*\s*\)?\s*[:{]?/gi)) {
    const depois = x.corpo.slice(m.index + m[0].length), barra = /^\s*\{?\s*(?:throw|return|raise|abort)/.test(depois); const antes = x.corpo.slice(0, m.index); if (!barra || !/count|sum|aggregate|find|select|length/i.test(antes) || /upsert|increment|incr\(|\+\+|\+=|insert|\+\s*1/i.test(antes) || !consultas(depois).some((q) => /^(?:create|insert|update|upsert)/i.test(q.met)) && !EFEITO.test(depois)) continue;
    if (/\+\s*(?:1|\w+)\s*$/.test(m[0].split(">")[0])) continue; r.push([f, x.i + Math.max(0, p.le(f).slice(x.i).indexOf(m[0])), m[1]]);
  }
  return r;
}

/** Dias grátis que recomeçam: grava a data nova sem olhar se a pessoa já usou. */
function testeDeNovo(p) {
  const r = [], T = "trial_?ends?_?at|trial_?end|trial_?until|trial_?expires_?at|teste_?ate|fim_?do_?teste";
  for (const f of p.de(CODIGO)) for (const x of blocos(f, p)) {
    const m = new RegExp(`\\b(${T})["']?\\s*(?::|=>|=(?!=))\\s*(?!null|None|undefined)`, "i").exec(x.corpo); if (!m || /sign_?up|register|cadastr|create_?(?:user|account|team|org|tenant|workspace)|cria_?conta|seed|factory/i.test(assunto(x))) continue;
    if (!consultas(x.corpo).some((q) => /^(?:update|upsert)/i.test(q.met)) && !/\.save\(/.test(x.corpo) || /webhook/i.test(f) || decide(m[1]).test(x.corpo.replace(m[0], "")) || /had_?trial|trial_?used|used_?trial|already|usou_?teste/i.test(x.corpo)) continue;
    r.push([f, x.i + m.index, m[1]]);
  }
  return r;
}

/** O que a tabela não conhece vale como liberado. */
function naDuvidaSim({ de, le }) {
  const RE = /\b(?:role|cargo)\w*\s*(?:\?\?|\|\||\bor\b)\s*["'](admin|owner|dono|super_?admin)["']|\b\w*(?:PERMISS|LIMIT|LIMITE|QUOTA|COTA|FEATURE|ACCESS|ACESSO|permiss|limit|limite|quota|feature|access)\w*\[[^\]\n]+\](?:\??\.\w+)?\s*(?:\?\?|\|\|)\s*(true|Infinity|Number\.MAX_SAFE_INTEGER|999\d*)|\.get\([^()\n]+,\s*(True|float\(["']inf["']\)|999\d*)\)/g;
  return de(CODIGO).flatMap((f) => [...le(f).matchAll(RE)].filter((m) => !m[3] || /limit|quota|permiss|access|feature|allow|plan/i.test(le(f).slice(Math.max(0, m.index - 60), m.index))).map((m) => [f, m.index, m[1] ?? m[2] ?? m[3]]));
}

/** "termina com empresa.com" também aceita outraempresa.com. */
function dominioParecido({ de, le }) {
  return de(CODIGO).flatMap((f) => [...le(f).matchAll(/\b\w*(?:email|mail)\w*(?:\([^)]*\))?(?:\.\w+\(\))*\.(?:endsWith|endswith)\(\s*["'](?![@.])([\w-]+\.[\w.]+)["']|str_ends_with\(\s*\$?[\w>-]*mail\w*\s*,\s*["'](?![@.])([\w-]+\.[\w.]+)["']|\b\w*(?:email|mail)\w*(?:\.\w+\(\))*\.includes\(\s*["'](@[\w-]+\.[\w.]+)["']/gi)].map((m) => [f, m.index, m[1] ?? m[2] ?? m[3]]));
}

/** Vê se o horário, a vaga ou o voto está livre e grava depois, sem o banco garantir que é um só. */
function checaEGrava(p) {
  const r = [], UM = /appointment|agendamento|booking|reserva|slot|horario|seat|assento|vote|voto|like|review|avaliacao|claim|redemption|resgate|enrollment|matricula|inscricao|checkin|participa/i;
  for (const f of p.de(CODIGO)) for (const x of blocos(f, p)) {
    const q = consultas(x.corpo), grava = q.find((y) => /^(?:create|insert)/i.test(y.met) && UM.test(y.tab)); if (!grava) continue;
    const ve = q.find((y) => y.tab === grava.tab && y.i < grava.i && /^(?:find|count|where|exists|query|filter|get)/i.test(y.met)); if (!ve || !/\bif\b[^\n]*[\s\S]{0,60}(?:throw|return|raise|abort)/.test(x.corpo.slice(ve.i, grava.i))) continue;
    if (/Serializable|for\s+update|lockForUpdate|select_for_update|advisory|\block\b|redlock|mutex|P2002|IntegrityError|23505|23P01|onConflict|on\s+conflict|duplicate|11000/i.test(x.corpo)) continue;
    const t = tabelas(p).get(grava.tab); if (!t) continue; const nomeT = foge(t.nome);
    if (/@@unique|\bunique\b|uniqueIndex|exclude\s+using|unique_together|UniqueConstraint|\.unique\(/i.test(t.txt.replace(/\b(?:id|token|code|slug)\b[^\n]*(?:unique|@unique)[^\n]*/gi, "")) || p.tudo.some((g) => new RegExp(`unique\\s+index[^;]*\\bon\\s+(?:public\\.)?"?${nomeT}\\b|alter\\s+table[^;]*\\b${nomeT}\\b[^;]*(?:unique|exclude)|${nomeT}Schema\\.index\\([^;]*unique`, "i").test(p.le(g)))) continue;
    r.push([f, x.i + grava.i, t.nome]);
  }
  return r;
}

/** Outros pedaços abrem a mesma tabela conferindo o dono; este abre pelo número e não confere. */
function tabelaSemDono(p) {
  const r = [], por = new Map(), blk = [], lig = ligacoes(p);
  for (const f of p.de(CODIGO)) if (!/(^|\/)(?:scripts?|seeds?|seeders|jobs?|cron|workers?|commands?|factories|migrations)\//i.test(f)) for (const x of blocos(f, p)) blk.push([x, consultas(x.corpo)]);
  const dono = (x) => VE_DONO.test(x.corpo) || CARGO.test(x.corpo);
  for (const [x, qs] of blk) for (const q of qs) { const v = por.get(q.tab) ?? { com: 0 }; if (VE_DONO.test(x.corpo) && new RegExp(`\\b(?:${GENTE})`, "i").test(q.txt)) v.com++; por.set(q.tab, v); }
  const rls = p.de(SQL).map(p.le).join("\n");
  for (const [x, qs] of blk) {
    if (/\.param\(\s*["']/.test(p.le(x.f)) || dono(x) || /admin|backoffice|webhook|cron|internal|public|login|signup|register|reset/i.test(`${x.f} ${assunto(x)}`)) continue;
    const q = qs.map((y) => ({ ...y, txt: y.txt.replace(/\bselect\s*:\s*\{[^{}]*\}/g, "") })).find((y) => (por.get(y.tab)?.com ?? 0) >= 1 && !doRegistro(y.txt) && !/^(?:create|insert|count)/i.test(y.met) && /\b(?:id|pk)\b\s*(?::|=|,|=>|\))|["']id["']\s*,|findById|findOrFail\(|::find\(|get_object_or_404|\.id\s*,/i.test(y.txt) && !/slug|token|code|\breq\.(?!params|body|query)\w+\.id\b|\bcurrent\w*\.id\b/i.test(y.txt) && !new RegExp(`\\b(?:${GENTE})_?[iI]d\\b\\s*(?:=|:|,|\\))`).test(y.txt) && !/["']\w+_id["']\s*,|\b(?!id\b)\w+(?:_id|Id)\s*:\s*[\w$]/.test(y.txt.replace(/data\s*:\s*\{[\s\S]*/, ""))); if (!q) continue;
    if (!/params|_id\b|\bid\b|Id\b/.test(`${x.args} ${x.corpo.slice(0, 600)}`)) continue;
    const t = tabelas(p).get(q.tab); if (t && !new RegExp(`\\b(?:${GENTE})(?:_?id|Id)?\\b`, "i").test(t.txt)) continue;
    const mod = p.de(PHP).find((g) => new RegExp(`(?:^|/)Models/${foge(q.tab)}\\.php$`, "i").test(g)); if (mod && /GlobalScope|BelongsTo(?:Team|Tenant|Company)|booted/.test(p.le(mod))) continue;
    if (t && /from\(\s*["']/.test(q.txt) && new RegExp(`policy[^;]*\\bon\\s+(?:public\\.)?"?${foge(t.nome)}\\b[^;]*auth\\.uid`, "i").test(rls) && !/SERVICE_ROLE|service|admin/i.test(q.antes)) continue;
    const usos = VERBO.test(x.nome) || x.url ? [] : (lig.chamam.get(x.nome) ?? []).filter((y) => y !== x && y.corpo !== x.corpo && !x.corpo.includes(y.corpo));
    if (!VERBO.test(x.nome) && lig.rotas.some((l) => l.has(x.nome))) continue;
    if (usos.some((y) => /webhook|cron|jobs?\//i.test(`${y.f} ${assunto(y)}`))) continue;
    const entrada = VERBO.test(x.nome) || x.url || /"use server"|'use server'/.test(p.le(x.f)) && /export\s+async\s+function/.test(p.le(x.f).slice(x.i - 10, x.i + 40)) || /Controllers\//.test(x.f) || /\brequest\b/.test(x.args) || x.enfeite;
    const porta = (y) => VERBO.test(y.nome) || y.url || /Controllers\//.test(y.f) || /\brequest\b/.test(y.args) || y.enfeite;
    if (!entrada && (!usos.length || usos.some((y) => dono(y) || [...p.le(y.f).matchAll(/\.param\(\s*["'](\w+)/g)].some((m) => q.txt.includes(m[1]))) || !usos.some((y) => porta(y) && /params|_id\b|\bid\b|Id\b/.test(y.corpo)))) continue; if (entrada && usos.length && usos.every(dono)) continue;
    r.push([x.f, x.i + q.i, `${x.url ?? x.nome} (${t?.nome ?? q.tab})`]);
  }
  return r;
}

export const NEGOCIO = [
  ["regra-sem-uso", regraSemUso, ["Todo prazo, limite e bloqueio gravado é conferido", "Every stored deadline, limit and block is checked"], (x) => [`\`${x}\` é gravado e nenhum lugar compara: vencido, esgotado ou bloqueado continua valendo. Confira antes de aceitar.`, `\`${x}\` is stored and nothing compares it: expired, used up or blocked still works. Check it before accepting.`]],
  ["linha-livre", linhaLivre, ["A regra do banco não deixa mudar o próprio cargo, plano ou saldo", "The database rule does not let people change their own role, plan or balance"], (x) => [`A regra deixa a pessoa mudar a própria linha inteira, e nela está \`${x}\`. Tire o campo com \`revoke update\` e \`grant update (colunas)\`, ou mova para outra tabela.`, `The rule lets people change their whole row, and \`${x}\` is in it. Take the field out with \`revoke update\` and \`grant update (columns)\`, or move it to another table.`]],
  ["passo-repetido", passoRepetido, ["Estornar, resgatar e aprovar só funcionam uma vez", "Refund, redeem and approve only work once"], (x) => [`\`${x}\` mexe em dinheiro, ponto ou estoque e não pergunta se já foi feito. Mude o estado e o valor no mesmo passo, com o estado antigo na condição.`, `\`${x}\` moves money, points or stock and never asks whether it was already done. Change the state and the value in the same step, with the old state in the condition.`]],
  ["aviso-repetido", (p) => [...avisoRepetido(p), ...voltaDoPagamento(p)], ["O mesmo aviso de pagamento só conta uma vez", "The same payment notice only counts once"], (x) => [`\`${x}\` soma a cada aviso, e quem cobra manda o mesmo aviso mais de uma vez. Guarde o número do aviso com índice único e saia se já existir.`, `\`${x}\` adds on every notice, and payment providers send the same one more than once. Store the event id with a unique index and stop if it exists.`]],
  ["desfaz-pela-metade", desfazPelaMetade, ["Cancelar devolve tudo que a compra mexeu", "Cancelling undoes everything the purchase changed"], (x) => [`A compra muda \`${x}\` e o cancelamento não devolve. Desfaça tudo na mesma transação.`, `The purchase changes \`${x}\` and the cancellation does not undo it. Undo everything in the same transaction.`]],
  ["sem-piso", semPiso, ["O desconto não passa do total", "The discount never exceeds the total"], (x) => [`\`${x}\` pode ficar negativo quando o desconto é maior que a compra. Use \`Math.max(0, …)\` e limite o desconto ao subtotal.`, `\`${x}\` can go negative when the discount is larger than the purchase. Use \`Math.max(0, …)\` and cap the discount at the subtotal.`]],
  ["indica-a-si", indicaASi, ["Ninguém ganha indicando a si mesmo", "Nobody earns by referring themselves"], (x) => [`\`${x}\` dá prêmio por indicação e não compara quem indicou com quem foi indicado. Recuse quando for a mesma pessoa.`, `\`${x}\` rewards a referral and never compares the referrer with the referred. Refuse when they are the same person.`]],
  ["cache-sem-dono", cacheSemDono, ["O que fica guardado na memória rápida é separado por pessoa", "What is cached is kept separate per person"], (x) => [`A chave \`${x}\` é igual para todos, e o que ela guarda é de uma pessoa. Ponha o id dela na chave.`, `The key \`${x}\` is the same for everyone, and what it stores belongs to one person. Put their id in the key.`]],
  ["convite-de-outro", conviteDeOutro, ["O convite só vale para o e-mail convidado", "The invite only works for the invited email"], (x) => [`O convite guarda o e-mail, e \`${x}\` aceita quem tiver o link. Compare com o e-mail de quem entrou.`, `The invite stores the email, and \`${x}\` accepts whoever has the link. Compare it with the signed-in email.`]],
  ["cargo-acima", cargoAcima, ["Ninguém dá um cargo maior que o próprio", "Nobody grants a role above their own"], (x) => [`\`${x}\` grava o cargo que veio no pedido, até o de dono. Recuse cargo igual ou acima do de quem pede.`, `\`${x}\` saves whatever role the request brings, even owner. Refuse a role equal to or above the requester's.`]],
  ["codigo-que-fica", codigoQueFica, ["O código usado deixa de valer", "A used code stops working"], (x) => [`\`${x}\` usa o código e não apaga nem marca: quem achar a mensagem depois entra de novo. Apague na mesma transação.`, `\`${x}\` uses the code and neither deletes nor marks it: whoever finds the message later gets in again. Delete it in the same transaction.`]],
  ["resposta-ignorada", respostaIgnorada, ["Quem pergunta se pode olha a resposta", "Whoever asks for permission reads the answer"], (x) => [`\`${x}\` responde sim ou não, e aqui ninguém lê a resposta: o código segue de qualquer jeito. Use \`if (!…)\` e pare.`, `\`${x}\` answers yes or no, and nobody reads the answer here: the code goes on either way. Use \`if (!…)\` and stop.`]],
  ["falha-aberta", falhaAberta, ["Se a conferência falha, a resposta é não", "If the check fails, the answer is no"], (x) => [`Quando \`${x}\` dá erro, ela libera. Quem derruba a conferência passa. Recuse no erro.`, `When \`${x}\` errors, it lets people through. Whoever breaks the check gets in. Refuse on error.`]],
  ["condicao-sempre", condicaoSempre, ["A condição pode dar os dois resultados", "The condition can go both ways"], (x) => [`\`${x}\` é diferente de um ou diferente do outro: isso é sempre verdade. Troque \`||\` por \`&&\`.`, `\`${x}\` differs from one or differs from the other: that is always true. Change \`||\` to \`&&\`.`]],
  ["porteiro-depois", porteiroDepois, ["O porteiro vem antes das rotas", "The gatekeeper comes before the routes"], (x) => [`\`${x}\` foi escrita antes da conferência de login, e por isso não passa por ela. Suba a conferência.`, `\`${x}\` was written before the sign-in check, so it does not go through it. Move the check up.`]],
  ["passa-um", passaUm, ["O limite barra no número certo", "The limit stops at the right number"], (x) => [`\`${x} > limite\` só barra depois de passar um. Use \`>=\`.`, `\`${x} > limit\` only stops after one too many. Use \`>=\`.`]],
  ["teste-de-novo", testeDeNovo, ["Os dias grátis não recomeçam", "The free trial does not restart"], (x) => [`\`${x}\` é gravado sem olhar se a pessoa já usou o teste. Recuse quando já houver data.`, `\`${x}\` is saved without checking whether the person already used the trial. Refuse when a date exists.`]],
  ["na-duvida-sim", naDuvidaSim, ["O que o sistema não conhece fica fechado", "What the system does not know stays closed"], (x) => [`Quando o nome não existe na tabela, vale \`${x}\`. O padrão tem de ser o mais fechado.`, `When the name is not in the table, it becomes \`${x}\`. The default must be the most closed one.`]],
  ["dominio-parecido", dominioParecido, ["O e-mail é da empresa mesmo", "The email really belongs to the company"], (x) => [`Terminar com \`${x}\` também vale para um domínio parecido, que qualquer um registra. Compare o que vem depois do \`@\` inteiro.`, `Ending with \`${x}\` also matches a lookalike domain anyone can register. Compare everything after the \`@\`.`]],
  ["checa-e-grava", checaEGrava, ["Dois pedidos juntos não pegam a mesma vaga", "Two requests at once cannot take the same spot"], (x) => [`Vê se está livre e grava depois em \`${x}\`, sem trava no banco: dois pedidos juntos passam. Crie um índice único (ou \`exclude\`) e trate o erro.`, `Checks if it is free and writes later to \`${x}\`, with no database lock: two requests at once both pass. Create a unique index (or \`exclude\`) and handle the error.`]],
  ["tabela-sem-dono", tabelaSemDono, ["Toda parte que abre o registro confere o dono", "Every part that opens the record checks the owner"], (x) => [`${x} abre pelo número e não confere de quem é, e outras partes do projeto conferem. Filtre também pelo dono.`, `${x} opens by id and does not check whose it is, and other parts of the project do. Filter by owner too.`]],
];
