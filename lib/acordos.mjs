/**
 * O que foi combinado num ponto e desfeito em outro: valor gravado que ninguém usa, trava que só uma parte pega, aprovação que sobrevive à mudança.
 * Mesmas condições de logica.mjs: compara, avisa e nunca trava.
 */
import { assunto, ate, blocos, CODIGO, comChamadas, consultas, decide, EFEITO, foge, funcoesSql, jeitos, PHP, singular, SQL, tabelas, temCampo, VERBO } from "./trechos.mjs";

const todos = (p) => p.memo.todos ??= p.de(CODIGO).filter((f) => !/\.[jt]sx$|(^|\/)(?:scripts?|seeds?|seeders|factories|migrations)\//.test(f)).flatMap((f) => blocos(f, p));
/** Só o pedaço de dentro: a função que mora em outra não conta duas vezes. */
const lugar = (x, p, re) => { const m = re.exec(x.corpo), s = p.le(x.f), i = m ? s.indexOf(m[0], x.i) : -1; return [x.f, i < 0 ? x.i : i]; };
const grava = (q) => /^(?:create|insert|upsert|update|delete)/i.test(q.met);

/** Taxa, preço ou pontos guardados na hora da compra, e ninguém lê: a conta usa o valor de hoje. */
function gravadoSemLer(p) {
  const r = [], VALOR = /^(?:\w*_)?(?:fee|rate|bps|percent|commission|comissao|taxa|discount|desconto)(?:_\w+)?$|^(?:points|pontos|price|preco|cost|custo|amount|valor)_(?:spent|paid|charged|used|gast\w+|pag\w+|cobrad\w+|at_\w+)|^(?:unit|locked|agreed|original)_(?:price|cost|rate)(?:_\w+)?$/;
  const cobra = p.de(CODIGO).map(p.le).join("\n"), sql = p.de(SQL).map(p.le).join("\n");
  for (const t of tabelas(p).values()) {
    if (!/order|pedido|purchase|compra|redemption|resgate|sale|venda|booking|reserva|invoice|fatura|charge|cobranca|payment|pagamento|subscription|assinatura|deal/i.test(t.nome)) continue;
    for (const m of t.txt.matchAll(/(?:^|[\n,{(]|["'])\s*["'`]?([a-zA-Z]\w{3,40})["'`]?\s*(?=[:=)\s,])/g)) {
      const s = m[1].replace(/([a-z\d])([A-Z])/g, "$1_$2").toLowerCase(); if (!VALOR.test(s) || /_id$/.test(s)) continue;
      const J = jeitos(m[1]), escreve = new RegExp(`\\b(?:${J})\\b\\s*(?::(?!\\s*(?:string|number|z\\.|int|float))|=(?!=))|insert\\s+into[^;]*\\b(?:${J})\\b`, "i").test(cobra); if (!escreve) continue;
      if (new RegExp(`(?:\\.|->|\\[["']|\\?\\.)(?:${J})\\b(?!\\s*=(?!=))|select[^;\`]*\\b(?:${J})\\b|\\{[^{}\\n]*\\b(?:${J})\\b[^{}\\n]*\\}\\s*=|(?:${J})\\b\\s*:\\s*true`, "i").test(cobra) || (sql.match(new RegExp(`\\b(?:${J})\\b`, "gi")) ?? []).length > 1) continue;
      const cru = p.le(t.f), i = cru.slice(t.i).search(new RegExp(`\\b${foge(m[1])}\\b`)); r.push([t.f, t.i + Math.max(0, i), `${t.nome}.${m[1]}`]);
    }
  }
  return r;
}

const TRAVA = /\block\w*\(|\btrava\w*\(|for\s+update|lockForUpdate|select_for_update|with_for_update|advisory_x?act?_?lock|advisory_xact_lock/i;
/** Quem mexe no saldo pega a trava antes, menos um. */
function travaEsquecida(p) {
  const r = [], com = [], sem = [];
  for (const x of todos(p)) { const qs = consultas(x.corpo); if (qs.some(grava)) (TRAVA.test(x.corpo) ? com : sem).push([x, qs]); }
  if (!com.length) return r;
  const guardadas = new Set(com.flatMap(([, qs]) => qs.filter((q) => /^(?:create|insert)/i.test(q.met)).map((q) => q.tab)));
  for (const [x, qs] of sem) {
    const g = qs.find((q) => /^(?:create|insert)/i.test(q.met) && guardadas.has(q.tab)); if (!g || com.some(([y]) => y.corpo.includes(x.corpo) || x.corpo.includes(y.corpo) || new RegExp(`\\b${foge(x.nome)}\\(`).test(y.corpo))) continue;
    const antes = x.corpo.slice(0, g.i); if (!/\bif\b[^\n]*(?:[<>]=?\s*[\w.$>-]*(?:balance|saldo|available|disponivel)|(?:balance|saldo|available|disponivel)\w*\s*(?:\)|\.\w+)?\s*[<>])/i.test(antes)) continue;
    r.push([x.f, x.i, x.url ?? x.nome]);
  }
  return r;
}

const ESCOPO = "visibleTo|visible_to|forUser|for_user|ownedBy|owned_by|accessibleBy|accessible_by|forTeam|for_team|forTenant|for_tenant|visivelPara|doUsuario";
/** A lista e a abertura usam o filtro de quem pode ver; outra parte da mesma tabela, não. */
function escopoEsquecido(p) {
  const r = [], por = new Map(), RE = new RegExp(`(?:->|\\.)(?:${ESCOPO})\\(`);
  for (const x of todos(p)) for (const q of consultas(x.corpo)) { const v = por.get(q.tab) ?? { com: [], sem: [] }; (RE.test(x.corpo) ? v.com : v.sem).push([x, q]); por.set(q.tab, v); }
  for (const [, v] of por) if (v.com.length) for (const [x, q] of v.sem) {
    if (/^(?:create|insert|upsert)/i.test(q.met) || /admin|webhook|cron|job|command|console|public/i.test(`${x.f} ${x.nome}`) || /function\s+scope|def\s+(?:visible|for_)/.test(x.corpo) || !/request|req\b|user|ctx|session/i.test(`${x.args} ${x.corpo}`) || /authorize|can\(|policy|abort_(?:if|unless)|403/i.test(x.corpo) || /Models?\//.test(x.f)) continue;
    if (/\b(?:user_id|owner_id|seller_id|assigned_to|userId|ownerId)\b/.test(q.txt)) continue; r.push([x.f, x.i + q.i, x.url ?? x.nome]);
  }
  return r;
}

/** O prazo conta da última alteração, e a própria pessoa altera quando quer. */
function prazoRenovavel({ de, le }) {
  const N = "(?:updated_?[aA]t|atualizado_?[eE]m|modified_?[aA]t|last_modified)", P = "days?|dias?|DAYS?|hours?|horas?|timedelta|diffIn|sub(?:Days|Hours)|add(?:Days|Hours)|interval|differenceIn|86_?400|24\\s*\\*\\s*60";
  return de(CODIGO).filter((f) => !/cron|jobs?\/|cache|sync|clean|limpa|\.[jt]sx$/i.test(f)).flatMap((f) => [...le(f).matchAll(new RegExp(`^[^\\n]*\\b${N}\\b[^\\n]*(?:${P})[^\\n]*|^[^\\n]*(?:${P})[^\\n]*\\b${N}\\b[^\\n]*`, "gm"))].filter((m) => /[<>]|return|if\b|assert|isPast|gte?\(|lte?\(|diffIn/.test(m[0]) && !/order\s+by|\bselect\b|interval\s*'/i.test(m[0]) && /refund|returns?_?(?:window|days|deadline|period)|devol|reembols|arrepend|warranty|garantia|dispute|contesta/i.test(le(f).slice(Math.max(0, m.index - 500), m.index + 300))).map((m) => [f, m.index + m[0].search(/\S/), /\b\w*(?:pdated|tualizado|odified)\w*/.exec(m[0])?.[0] ?? "updatedAt"]));
}

const PODE = /\b(?:ensure|require|assert|check|can|has|verify|confere|exige|pode)_?\w*(?:access|acesso|plan|plano|subscri|assin|owner|dono|member|membro|permission|open|view|read|allowed|entitle)\w*\s*\(/i;
const DELE = /user|usuario|session|tenant|org|team|account|member|conta|plan|\bme\b/i;
/** O resultado guardado inclui a conferência de acesso: o primeiro que pode abre para todos. */
function cacheAntesDaPorta(p) {
  const r = [];
  for (const f of p.de(CODIGO)) { const s = p.le(f);
    for (const m of s.matchAll(/^[ \t]*@(?:\w+\.)*(\w*cache\w*)\(([^\n]*)\)\s*\r?\n(?:[ \t]*@[^\n]*\r?\n)*[ \t]*(?:async\s+)?def\s+(\w+)/gim)) { const x = p.fn(f).find((y) => y.nome === m[3]); if (x && PODE.test(x.corpo) && !DELE.test(m[2])) r.push([f, m.index, m[3]]); }
    for (const m of s.matchAll(/\b(?:cached|withCache|remember|getOrSet|unstable_cache|cache\.wrap|wrapCache|memoize)\s*(?:<[^>]*>)?\(/g)) { const c = ate(s, m.index + m[0].length - 1), k = c.slice(1).split(/,\s*(?:async\b|\(|function|\d)/)[0]; if (PODE.test(c.slice(k.length)) && !DELE.test(k)) r.push([f, m.index, k.trim().slice(0, 40)]); }
  }
  return r;
}

/** A taxa é arredondada por unidade e só depois multiplicada: no item barato ela vira zero. */
function arredondaPorUnidade({ de, le }) {
  const T = "(?:rate|bps|percent|pct|fee|taxa|comissao|commission)", Q = "\\w*(?:quantity|qty|quantidade|units|items)", r = [];
  for (const f of de(CODIGO)) { const s = le(f);
    for (const m of s.matchAll(new RegExp(`(?:Math\\.(?:floor|trunc|round)|\\bfloor|\\bintdiv|\\bint|\\bround)\\([^\\n;]*${T}[^\\n;]*\\)\\s*\\*\\s*[\\w.$>-]*${Q}\\b`, "gi"))) r.push([f, m.index, "taxa"]);
    for (const m of s.matchAll(new RegExp(`\\b(\\w*(?:[fF]ee|[cC]ommission|[tT]axa|[cC]omissao)\\w*)\\(\\s*[\\w.$>-]*(?:unit|price|preco)\\w*[^()\\n]*\\)\\s*\\*\\s*[\\w.$>-]*${Q}\\b`, "g"))) r.push([f, m.index, m[1]]);
    for (const m of s.matchAll(new RegExp(`\\b(?:const|let|\\$)?\\s*\\$?(\\w*(?:[pP]er_?[uU]nit|[pP]or_?[uU]nidade)\\w*(?=\\s*=\\s*[^\\n;]*${T})|\\w*(?:unit|per)\\w*(?:[fF]ee|[cC]ommission|[tT]axa|[cC]omissao)\\w*|(?:fee|commission|taxa|comissao)\\w*(?:[uU]nit|[pP]er)\\w*)\\s*=\\s*[^\\n;]*(?:floor|trunc|round|int)\\(`, "g"))) if (new RegExp(`\\b${foge(m[1])}\\s*\\*\\s*[\\w.$>-]*${Q}|${Q}\\s*\\*\\s*\\$?${foge(m[1])}\\b`, "i").test(s)) r.push([f, m.index, m[1]]);
  }
  return r;
}

/** Aprovado uma vez, editado depois, e a aprovação continua. */
function aprovacaoQueFica(p) {
  const r = [], OK = "approved_?at|approved_?by|is_?approved|aprovado_?em|aprovado_?por|aprovado|approval_?status|verified_?at|reviewed_?at";
  for (const [k, t] of tabelas(p)) {
    const c = OK.split("|").map((o) => temCampo(t.txt, o)).find((o) => o && p.de(CODIGO).some((f) => decide(o).test(p.le(f)))); if (!c) continue;
    if (!/amount|valor|price|preco|discount|desconto|total|content|conteudo|body|title|titulo|percent/i.test(t.txt)) continue;
    for (const x of todos(p)) {
      if (!/update|edit|patch|put\b|altera|atualiza|change|save/i.test(`${x.nome} ${VERBO.test(x.nome) ? assunto(x) : ""}`) || /approv|aprov|review|status|webhook/i.test(x.nome) || /admin/i.test(x.f)) continue;
      const q = consultas(x.corpo).find((y) => y.tab === k && /^update/i.test(y.met)) ?? (new RegExp(`\\$?\\w*(?:->|\\.)(?:update|fill|save)\\(`).test(x.corpo) && new RegExp(`\\b${foge(t.nome.replace(/s$/i, ""))}\\b`, "i").test(`${x.args} ${x.corpo}`) ? { i: 0 } : null); if (!q || new RegExp(`\\b(?:${OK})\\b|approv|aprov`, "i").test(comChamadas(x, p))) continue;
      if (!/amount|valor|value|price|preco|discount|desconto|total|content|body|title|titulo|percent|validated|parsed|input|\.\.\./i.test(x.corpo)) continue;
      r.push([x.f, x.i, `${x.url ?? x.nome} (${c})`]);
    }
  }
  return r;
}

/** O aviso diz quanto foi pago, e o pedido é liberado sem comparar com o total. */
function valorNaoConfere(p) {
  return todos(p).filter((x) => {
    if (!/webhook|callback|ipn/i.test(`${x.f} ${assunto(x)}`) && !/["'](?:payment|pagamento|charge|cobranca|checkout|order|pedido)[\w.]*[._](?:approved|aprovado|succeeded|paid|pago|completed|confirmad[oa])["']/i.test(x.corpo)) return false; const c = comChamadas(x, p, 3);
    if (!/(?:status|paid|state|pago)\w*["']?\s*(?::|=>|=)\s*["'](?:paid|PAID|pago|PAGO|approved|completed)["']|paid_?at["']?\s*(?::|=>|=)|\bset\s+status\s*=\s*'paid'/i.test(c) || !consultas(c).some((q) => /order|pedido|booking|reserva|invoice|fatura|purchase|compra/.test(q.tab) && (grava(q) || /^find\w*update/i.test(q.met)))) return false;
    if (/subscription|assinatura/i.test(assunto(x))) return false;
    return !/\b\w*(?:amount|valor|total|value|price)\w*\b(?:\(\))?\s*(?:[<>]=?|[!=]==?)|(?:[<>]=?|[!=]==?)\s*[\w.$>\[\]"'-]*(?:amount|valor|total|value|price)|\b(?:eq|equals|filter|where)\([^()\n]*(?:amount|total|valor)|where\s*:\s*\{[^{}]*(?:amount|total|valor)\w*\s*:/i.test(c) && /amount|valor|total/i.test(p.tudo.filter((f) => /payment|pagament|schema|model|order|pedido|checkout/i.test(f)).map(p.le).join("\n"));
  }).filter((x, i, l) => !l.some((y, j) => j !== i && y.f === x.f && y.corpo.length < x.corpo.length && x.corpo.includes(y.corpo))).map((x) => [x.f, x.i, x.url ?? x.nome]);
}

/** Pagar libera o acesso; devolver o dinheiro não tira. */
function estornoComAcesso(p) {
  const ACESSO = /enrol|matricula|access|acesso|license|licenca|membership|entitlement|ticket|ingresso|download|commission|comissao/i, r = [], cria = new Map(), l = todos(p);
  for (const x of l) if (/\bpaid|_paid|pay|pago|pagar|webhook|confirm|approved|win|won|ganh|complete|purchase|compra/i.test(assunto(x)) && !/refund|estorn|cancel|reopen|reabr/i.test(assunto(x))) for (const q of consultas(comChamadas(x, p))) if (/^(?:create|insert|upsert)/i.test(q.met) && ACESSO.test(q.tab)) cria.set(q.tab, x);
  if (!cria.size) return r;
  for (const x of l) { if (!/refund|estorn|reembols|chargeback|dispute|reopen|reabr/i.test(assunto(x)) || x.corpo.length < 60 || /refunding|requested|solicitad|gateway|createRefund|refundCharge|refunds?\.create|enqueue|dispatch/i.test(comChamadas(x, p))) continue; const c = comChamadas(x, p).replace(/_/g, "").toLowerCase();
    for (const [tab, y] of cria) if (y.corpo !== x.corpo && !y.corpo.includes(x.corpo) && !c.includes(tab)) { r.push([x.f, x.i, `${x.url ?? x.nome} (${tab})`]); break; } }
  return r;
}

/** Só barra o teste grátis de quem tem assinatura viva agora: cancelou, começa de novo. */
function testeDeQuemCancelou(p) {
  const mudo = (c) => c.replace(/"[^"\n]*\s[^"\n]*"|'[^'\n]*\s[^'\n]*'/g, '""'), T = `["'](?:trial(?:ing)?|teste)["']`;
  return todos(p).filter((x) => (/trial|teste/i.test(`${x.nome} ${x.url ?? ""}`) && /start|begin|create|inicia|comeca|subscribe|assina|post/i.test(`${x.nome} ${x.url ?? ""}`) || /subscri|assina|plan/i.test(assunto(x)) && consultas(x.corpo).some((q) => /^(?:create|insert)/i.test(q.met) && new RegExp(`status["']?\\s*:\\s*${T}`, "i").test(q.txt)) && consultas(x.corpo).some((q) => /^find/i.test(q.met) && new RegExp(`status[^\\n]*${T}`, "i").test(q.txt))) && /trial(?:ing)?|teste/i.test(x.corpo) && (consultas(x.corpo).some((q) => /^(?:create|insert|upsert)/i.test(q.met)) || /\.add\(/.test(x.corpo)) && !/used|usou|had_|already|ja_|history|historico|(?<!find|\.)first|primeir|created_at|count\(|eligible|fingerprint/i.test(mudo(x.corpo))).map((x) => [x.f, x.i, x.url ?? x.nome]);
}

/** Tirar alguém da equipe apaga o vínculo e deixa a equipe atual apontando para ela. */
function saiuEFicou(p) {
  const t = [...tabelas(p).values()].map((x) => [x, temCampo(x.txt, "current_?(?:team|org|organization|tenant|workspace|company|account)_?id|equipe_?atual(?:_?id)?")]).find(([, c]) => c); if (!t) return [];
  return todos(p).filter((x) => /remove|delete|kick|leave|expuls|tira|sair|destroy/i.test(x.nome) && /member|membro|team|equipe|user/i.test(`${x.nome} ${x.corpo.slice(0, 400)}`) && /detach|delete|destroy|remove/i.test(x.corpo) && /member|membro|team_user|pivot|->users\(\)|members\(\)/i.test(x.corpo) && !new RegExp(`\\b(?:${jeitos(t[1])})\\b["']?\\s*(?:=>|:|=(?!=))|tokens?\\(\\)|session`, "i").test(comChamadas(x, p))).map((x) => [x.f, x.i, `${x.nome} (${t[1]})`]);
}

/** O dia é contado em UTC, e o próprio projeto guarda o fuso de quem usa. */
function diaEmUtc(p) {
  const temFuso = [...tabelas(p).values()].some((t) => temCampo(t.txt, "time_?zone|fuso|fuso_?horario|tz")); if (!temFuso) return [];
  return p.de(CODIGO).filter((f) => !/\.[jt]sx$/.test(f)).flatMap((f) => { const s = p.le(f); return blocos(f, p).flatMap((x) => { const m = /toISOString\(\)\s*\.\s*(?:slice\(\s*0\s*,\s*10|split\(\s*["']T)|getUTC(?:Date|Day|FullYear)\(|setUTCHours\(\s*0|datetime\.utcnow\(\)\.date\(|timezone\.utc\)\.date\(/.exec(x.corpo); return m && x.corpo.length < 1500 && !/utc|iso|format|file|chart|axis|month|parse|valid|real|export|name|stats|range|bucket/i.test(x.nome) && /refund|cancel|deadline|prazo|booking|agend|appointment|reserva|check_?in|streak|devol|sinal/i.test(s) && !/time_?zone|fuso|\btz\b/i.test(x.corpo) ? [[f, s.indexOf(m[0], x.i), x.url ?? x.nome]] : []; }); });
}
/** O limite por dia usa o fuso que a própria pessoa troca. */
function fusoDoCliente(p) {
  const T = /time_?zone|fuso|\btz\b/i, troca = todos(p).some((x) => /patch|put|update|profile|perfil|settings/i.test(`${x.nome} ${x.url ?? ""}`) && T.test(x.corpo) && consultas(x.corpo).some((q) => /^update/i.test(q.met))) || p.tudo.some((f) => /\b(?:time_?zone|fuso|tz)["']?\s*(?::\s*(?:z|Joi|yup|v)\.|=>\s*\[)/i.test(p.le(f))); if (!troca) return [];
  return todos(p).filter((x) => /check_?in|daily|diari|streak|today|hoje|spin|giro|claim/i.test(`${x.nome} ${x.url ?? ""} ${x.f}`) && T.test(x.corpo) && EFEITO_OU_GRAVA(x)).map((x) => [x.f, x.i, x.url ?? x.nome]);
}
const EFEITO_OU_GRAVA = (x) => EFEITO.test(x.corpo) || consultas(x.corpo).some((q) => /^(?:create|insert)/i.test(q.met)) || /points|pontos|credit|reward/i.test(x.corpo);

/** O preço combinado numa proposta vale para uma compra, e nada marca que já foi usada. */
function propostaReusada(p) {
  const r = [], D = "offer|proposta|quote|orcamento|gift_?card|vale";
  for (const x of todos(p)) {
    const qs = consultas(x.corpo), ped = qs.find((q) => /^(?:create|insert)/i.test(q.met) && /order|pedido|purchase|compra|booking|sale|venda/.test(q.tab)); if (!ped) continue;
    const m = new RegExp(`\\b((?:${D})_?[iI]d)\\b`).exec(x.corpo); if (!m) continue; const nome = m[1].replace(/_?[iI]d$/, ""), tab = singular(nome), t = [...tabelas(p)].find(([k]) => k === tab || k.endsWith(tab)); if (!t) continue;
    const c = comChamadas(x, p); if (consultas(c).some((q) => q.tab === t[0] && /^(?:update|delete)/i.test(q.met))) continue;
    const pt = tabelas(p).get(ped.tab), J = jeitos(m[1]); if (pt && new RegExp(`\\b(?:${J})\\b[^\\n]*unique|unique[^\\n]*\\b(?:${J})\\b`, "i").test(pt.txt) || p.de(SQL).some((f) => new RegExp(`unique[^;]*\\b(?:${J})\\b`, "i").test(p.le(f))) || consultas(c).some((q) => q.tab === ped.tab && /^(?:find|count|select)/i.test(q.met) && new RegExp(`\\b(?:${J})\\b`).test(q.txt))) continue;
    r.push([x.f, x.i + ped.i, `${m[1]}`]);
  }
  return r;
}

/** Soma tudo que entrou, e no extrato também entram estorno e transferência. */
function somaDeTudo(p) {
  const VOLTA = /["'](?:\w*_)?(?:cancel\w*|refund\w*|estorno\w*|transfer\w*|reversal|chargeback|devolucao)["']/i; if (!p.tudo.some((f) => VOLTA.test(p.le(f)) && /points|pontos|ledger|extrato|balance|saldo|credit/i.test(p.le(f)))) return [];
  return p.tudo.filter((f) => /\.(?:[mc]?[jt]s|py|php|sql)$/.test(f)).flatMap((f) => [...p.le(f).matchAll(/sum\(\s*(?:case\s+when\s+)?(\w+)[^)]*\)?[^;`]{0,160}?\b\1\s*>\s*0[^;`]{0,200}|greatest\(\s*(\w+)\s*,\s*0\s*\)/gi)].filter((m) => /points|pontos|amount|delta|valor|credit/i.test(m[1] ?? m[2]) && !/\b(?:kind|type|tipo|reason|motivo|source|origem)\b\s*(?:in|=|not|<>|!=)/i.test(p.le(f).slice(m.index, m.index + m[0].length + 200).split(/`|;/)[0])).map((m) => [f, m.index, m[1] ?? m[2]]));
}

/** Prêmio de indicação para "quem acabou de chegar", sem olhar se a conta é nova. */
function indicacaoVelha(p) {
  return todos(p).filter((x) => /referr?al|refer|indica/i.test(`${x.url ?? ""} ${x.nome} ${VERBO.test(x.nome) ? x.f : ""} ${x.f.split("/").pop()}`) && /code|codigo/i.test(x.corpo) && !/sign_?up|register|cadastr|webhook|createUser/i.test(assunto(x)) && /points|pontos|credit|bonus|reward|saldo|balance/i.test(x.corpo) && (consultas(x.corpo).some(grava) || EFEITO.test(x.corpo)) && !/created_?[aA]t|criad[oa]_?[eE]m|\bage\b|idade|is_?new|firstOrder|first_order|primeir[oa]_?compra|orders?_count|days_since/i.test(x.corpo)).map((x) => [x.f, x.i, x.url ?? x.nome]);
}

/** Devolve o preço cheio do item, e o pedido teve desconto. */
function estornoSemDesconto(p) {
  const t = [...tabelas(p)].filter(([k, x]) => /order|pedido|compra|purchase|sale|venda/.test(k) && temCampo(x.txt, "\\w*discount\\w*|\\w*desconto\\w*")); if (!t.length) return [];
  return todos(p).filter((x) => /refund|estorn|reembols|return|devol/i.test(`${x.nome} ${x.url ?? ""}`) && /\b\w*(?:unit_?price|unitPrice|preco_?unit|price|preco)\w*\s*\*|\*\s*[\w.$>-]*(?:unit_?price|unitPrice|preco|price)\w*/i.test(x.corpo) && !/discount|desconto|coupon|cupom/i.test(comChamadas(x, p))).map((x) => [x.f, x.i, x.url ?? x.nome]);
}

/** O cupom conta só os pedidos pagos: abrindo vários antes de pagar, todos levam o desconto. */
function cupomSoDosPagos(p) {
  return todos(p).flatMap((x) => { const q = consultas(x.corpo).find((y) => /^(?:count|find|where)/i.test(y.met) && /order|pedido|redemption|compra/.test(y.tab) && /coupon|cupom|voucher|promo/i.test(y.txt) && /status/i.test(y.txt) && /["'](?:paid|pago|completed|approved)["']/i.test(y.txt) && !/pending|pendente|aguard|\bnot\b|notIn|!=|<>/i.test(y.txt)); return q ? [[x.f, x.i + q.i, x.nome]] : []; });
}

/** Dois números vêm do pedido: um é conferido na mesma casa, o outro só existe. */
function outroSemConferir(p) {
  const r = [], CASA = "salon_?id|store_?id|shop_?id|clinic_?id|team_?id|tenant_?id|org(?:anization)?_?id|company_?id|workspace_?id|school_?id|event_?id|restaurant_?id|loja_?id|empresa_?id|clinica_?id|salao_?id";
  for (const x of funcoesSql(p)) {
    const qs = [...x.corpo.matchAll(/\bfrom\s+(?:public\.)?(\w+)([^;]*?where[^;]*)/gi)].map((m) => ({ tab: singular(m[1]), txt: m[2], i: m.index })).filter((q) => /\bid\s*=\s*(?:new|p|_|v)[._]?\w*/i.test(q.txt));
    compara(qs, x);
  }
  for (const x of todos(p)) compara(consultas(x.corpo).filter((q) => /^(?:find|where|get|query)/i.test(q.met) && /\bid\b["']?\s*(?::|,)\s*\$?(?:input|body|data|parsed|payload|dto|values|req|request)\b/.test(q.txt)), x);
  function compara(qs, x) {
    const com = qs.filter((q) => new RegExp(`\\b(?:${CASA})\\b`, "i").test(q.txt.replace(/select[\s\S]*?from/i, ""))); if (!com.length) return; const casa = new RegExp(`\\b(${CASA})\\b`, "i").exec(com[0].txt)[1];
    for (const q of qs) { if (com.includes(q) || com.some((y) => y.tab === q.tab)) continue; const t = tabelas(p).get(q.tab); if (!t || !new RegExp(`\\b(?:${jeitos(casa)})\\b`, "i").test(t.txt) || new RegExp(`\\b(?:${jeitos(casa)})\\b\\s*(?:<>|[!=]==?)|(?:<>|[!=]==?)\\s*[\\w.$>?-]*\\b(?:${jeitos(casa)})\\b`, "i").test(x.corpo.slice(q.i))) continue; r.push([x.f, x.i + q.i, `${t.nome} (${casa})`]); }
  }
  return r;
}

/** Conta linhas para dizer que terminou, e a mesma linha pode ser gravada várias vezes. */
function contaRepetido(p) {
  const r = [];
  for (const [k, t] of tabelas(p)) {
    if (!/^(?:\w*lesson|\w*course|\w*user)?(?:progress|progresso|completion|conclusao|step|etapa|attendance|presenca|stamp|selo|mission|missao|visit)/.test(k) || /unique|primary\s+key\s*\(|@@id/i.test(t.txt.replace(/\bid\b[^\n]*/g, "")) || p.de(SQL).some((f) => new RegExp(`unique[^;]*\\bon\\s+(?:public\\.)?"?${foge(t.nome)}\\b`, "i").test(p.le(f)))) continue;
    const l = todos(p), cria = l.find((x) => (consultas(x.corpo).some((q) => q.tab === k && /^(?:create|insert)/i.test(q.met)) || new RegExp(`\\badd\\(\\s*(?:models\\.)?${foge(t.nome)}\\(`).test(x.corpo)) && !/exists|first\(|scalar|findFirst|findUnique|get_or_create|firstOrCreate|on\s+conflict|onConflict/i.test(x.corpo)); if (!cria) continue;
    const conta = l.find((x) => /count/i.test(x.corpo) && (new RegExp(`\\b${foge(t.nome)}\\b`).test(x.corpo) || consultas(x.corpo).some((q) => q.tab === k && /^count/i.test(q.met))) && !/distinct/i.test(x.corpo) && /[<>]=?|===?/.test(x.corpo)); if (conta) r.push([...lugar(conta, p, /count/i), t.nome]);
  }
  return r;
}

/** Confirmar a entrega solta o dinheiro, e quem recebe também pode confirmar. */
function qualquerLado(p) {
  return todos(p).filter((x) => /confirm|receiv|receb|deliver|entreg|complete|conclui|release|libera/i.test(`${x.nome} ${x.url ?? ""}`) && /(?:buyer|comprador|customer|cliente|client)\w*(?:\)|\.\w+)?\s*!==?\s*[^&|\n]{1,60}&&\s*[\w.$>?-]*(?:seller|vendedor|provider|freelancer|store|loja)\w*(?:\.\w+)?\s*!==?|(?:seller|vendedor|provider|freelancer)\w*(?:\.\w+)?\s*!==?\s*[^&|\n]{1,60}&&\s*[\w.$>?-]*(?:buyer|comprador|customer|cliente|client)\w*(?:\.\w+)?\s*!==?|\[[^\]\n]*(?:buyer|comprador)\w*[^\]\n]*(?:seller|vendedor)\w*[^\]\n]*\]\s*\.includes/i.test(x.corpo) && /credit|release|payout|libera|wallet|saldo|balance|transfer|repass/i.test(x.corpo)).map((x) => [x.f, x.i, x.url ?? x.nome]);
}
function qualquerLadoNoBanco(p) {
  const A = "\\w*(?:cliente|comprador|buyer|customer|client|contratante)\\w*", B = "\\w*(?:freelancer|vendedor|seller|provider|prestador|profissional|loja|store)\\w*", N = `(?:\\w+\\.)?${A}`, M = `(?:\\w+\\.)?${B}`;
  const RE = new RegExp(`not\\s+in\\s*\\(\\s*(?:${N}\\s*,\\s*${M}|${M}\\s*,\\s*${N})\\s*\\)|(?:<>|!=)\\s*(?:${N}\\s+and\\b[^;]{0,60}(?:<>|!=)\\s*${M}|${M}\\s+and\\b[^;]{0,60}(?:<>|!=)\\s*${N})`, "i");
  return funcoesSql(p).filter((x) => /confirm|receiv|receb|deliver|entreg|complete|conclui|release|libera/i.test(x.nome) && /auth\.uid/i.test(x.corpo) && /\b\w*(?:saldo|balance|credit)\w*\s*=\s*[\w.]*(?:saldo|balance|credit)\w*\s*\+|insert\s+into\s+\w*(?:wallet|carteira|payout|repasse|ledger|extrato)/i.test(x.corpo)).flatMap((x) => { const m = RE.exec(x.corpo); return m ? [[x.f, x.i + m.index, x.nome]] : []; });
}
/** Compara os usos com o limite, e nada no projeto soma os usos. */
function limiteSemSoma(p) {
  const r = [], tudo = p.tudo.map(p.le).join("\n");
  for (const f of p.de(CODIGO)) for (const m of p.le(f).matchAll(/(?:\.|->|\["')(uses|usos|used|used_?count|times_?used|use_?count|usage_?count|redemptions?(?:_?count)?|redeemed_?count|usados|qtd_?usos|vezes_?usad[oa])\b["'\]]*\s*(?:>=|>|<=|<)\s*[\w.$>?!-]*(?:max|limit)\w*/gi)) {
    const J = jeitos(m[1]); if (new RegExp(`\\b(?:${J})\\b["'\\]]*\\s*(?::(?!\\s*(?:string|number|int|z\\.|\\{\\s*(?:lt|lte|type|gte?)\\b|Number\\b|0\\b))|=>|=(?![=]|\\s*(?:models\\.|Column|mapped_column|integer|0\\b))|\\+\\+|[+]=)|(?:in|de)crement\\(\\s*["'](?:${J})\\b|F\\(\\s*["'](?:${J})\\b|\\bcount\\([^)]*\\)\\s+as\\s+(?:${J})\\b|_count\\b`, "i").test(tudo)) continue;
    if (![...tabelas(p).values()].some((t) => temCampo(t.txt, J))) continue; r.push([f, m.index + 1, m[1]]);
  }
  return r;
}
/** O plano grátis tem limite só na rota, e a regra do banco deixa gravar direto. */
function limiteSoNaRota(p) {
  const r = [], sql = p.de(SQL).map(p.le).join("\n"); if (!/create\s+policy/i.test(sql)) return r;
  for (const x of todos(p)) { const qs = consultas(x.corpo), conta = qs.find((q) => /count\s*:\s*["']exact/.test(q.txt)); if (!conta) continue;
    const poe = qs.find((q) => q.tab === conta.tab && q.i > conta.i && /^insert/i.test(q.met)); if (!poe || !/\bif\b[^\n]*(?:>=?|<=?)\s*[\w.]*(?:limit|max|[A-Z_]{4,}|\d)/i.test(x.corpo.slice(conta.i, poe.i))) continue;
    const t = tabelas(p).get(conta.tab); if (!t) continue; const n = foge(t.nome), livre = [...sql.matchAll(new RegExp(`create\\s+policy\\s+(?:"[^"]*"|\\w+)\\s+on\\s+(?:public\\.)?"?${n}\\b"?([^;]{0,4000});`, "gi"))].find((m) => /for\s+(?:insert|all)\b/i.test(m[1]) || !/\bfor\s+\w/i.test(m[1]));
    if (!livre || !/auth\.uid/i.test(livre[1]) || /count\s*\(|limit|quota|cota|pode_|can_|service_role/i.test(livre[1]) || new RegExp(`trigger[^;]*\\binsert\\b[^;]*\\bon\\s+(?:public\\.)?"?${n}\\b|revoke\\s+(?:all|insert)[^;]*\\b${n}\\b`, "i").test(sql)) continue;
    r.push([x.f, x.i + conta.i, t.nome]);
  }
  return r;
}
/** O e-mail muda e a marca de "confirmado" continua: a pessoa vira dona do e-mail de outra. */
function emailSemConfirmar(p) {
  const r = [], C = "e?_?mail_?(?:verified|verificado|confirmed|confirmado|confirmad[oa]|valid[oa]do)(?:_?(?:at|em))?|is_?e?mail_?verified|verified_?e?mail";
  const t = [...tabelas(p).values()].map((x) => [x, temCampo(x.txt, C)]).find(([, c]) => c); if (!t) return r;
  const J = jeitos(t[1]), lido = p.de(CODIGO).some((f) => new RegExp(`(?:\\.|->|\\?\\.)(?:${J})\\b(?!\\s*=(?!=))`).test(p.le(f))); if (!lido) return r;
  const limpa = new RegExp(`\\b(?:${J})\\b`);
  for (const x of todos(p)) {
    if (/sign_?up|register|cadastr|create|webhook|admin|seed|oauth|callback|login|signin/i.test(`${assunto(x)} ${x.f}`) || !/patch|put|update|change|troca|muda|altera|atualiza|edit|save|salva|perfil|profile/i.test(`${x.nome} ${assunto(x)}`)) continue;
    const c = comChamadas(x, p), k = singular(t[0].nome); if (limpa.test(c) || /verif|confirm|token|pending|pendente|novo_?email|new_?email_?(?:pending|request)/i.test(c)) continue;
    const direto = consultas(x.corpo).some((q) => q.tab === k && /^update/i.test(q.met) && /\bemail\b/i.test(q.txt.replace(/where\s*:\s*\{[^{}]*\}/, ""))), porForm = p.de(/\.py$/).length && /\.save\(/.test(x.corpo) && /request\.user|self\.request/.test(x.corpo) && [...x.corpo.matchAll(/\b(\w+(?:Serializer|Form))\(/g)].some((m) => p.de(/\.py$/).some((f) => { const d = new RegExp(`class\\s+${m[1]}\\b[\\s\\S]{0,600}?fields\\s*=\\s*[\\[(]([^\\])]*)`).exec(p.le(f)); return d && /["']email["']/.test(d[1]) && !/read_only_fields[^\n]*email/.test(d[0]); }));
    if (direto || porForm) r.push([x.f, x.i, `${x.url ?? x.nome} (${t[1]})`]);
  }
  return r;
}
/** Trocar para o plano maior muda o acesso na hora e não cobra nada. */
function sobeSemCobrar(p) {
  return todos(p).filter((x) => /change_?plan|upgrade|troca\w*_?plano|muda\w*_?plano|switch_?plan|update_?plan/i.test(`${x.nome} ${x.url ?? ""} ${/\/upgrade\//.test(x.f) ? "upgrade" : ""}`) && /\bplan\w*["'\]]?\s*(?:=(?!=)|:|=>)|\bplano\w*["'\]]?\s*(?:=(?!=)|:|=>)/i.test(x.corpo) && !/admin/i.test(x.f) && !/charge|invoice|fatura|prorat|payment|pagamento|checkout|cobra|stripe|pending|pendente|scheduled|agendad|next_plan|proximo_plano|price_diff|diferenca/i.test(comChamadas(x, p))).map((x) => [x.f, x.i, x.url ?? x.nome]);
}
/** A mesma nota ou o mesmo código só é único por pessoa: passando adiante, todos ganham. */
function unicoPorPessoa({ de, le }) {
  const NOTA = "receipt_?(?:id|key|number|code)?|nota(?:_?fiscal)?(?:_?id|_?chave)?|nfe?_?(?:key|chave)|invoice_?(?:key|number)|chave_?acesso|serial(?:_?number)?|gift_?code|ticket_?code|coupon_?serial", G = "user_?id|member_?id|customer_?id|account_?id|cliente_?id|usuario_?id";
  return de(/\.(?:sql|prisma|[mc]?[jt]s|py|php)$/).flatMap((f) => [...le(f).matchAll(new RegExp(`(?:unique|@@unique|UniqueConstraint|uniqueIndex)[^\\n;]{0,60}?[([]\\s*["'\\w.$]*\\b(?:(?:${G})["']?\\s*,\\s*["'\\w.$]*\\b(${NOTA})|(${NOTA})["']?\\s*,\\s*["'\\w.$]*\\b(?:${G}))\\b`, "gi"))].map((m) => [f, m.index, m[1] ?? m[2]]));
}

export const ACORDOS = [
  ["gravado-sem-ler", gravadoSemLer, ["O valor combinado na compra é o que vale depois", "The value agreed at purchase is the one used later"], (x) => [`\`${x}\` é gravado na compra e ninguém lê: a conta usa o valor de hoje, que muda. Use o gravado para liberar, cancelar e devolver.`, `\`${x}\` is saved at purchase and nobody reads it: the math uses today's value, which changes. Use the saved one to release, cancel and refund.`]],
  ["trava-esquecida", travaEsquecida, ["Todos que mexem no saldo pegam a mesma trava", "Everyone who moves the balance takes the same lock"], (x) => [`As outras partes travam antes de mexer nessa tabela, e \`${x}\` lê o saldo e grava sem travar: vários pedidos juntos gastam o mesmo saldo. Use a mesma trava, na mesma transação.`, `The other parts lock before touching this table, and \`${x}\` reads the balance and writes without locking: requests at once spend the same balance. Use the same lock, in the same transaction.`]],
  ["escopo-esquecido", escopoEsquecido, ["O filtro de quem pode ver vale em toda parte", "The who-can-see filter applies everywhere"], (x) => [`Outras partes filtram essa tabela por quem pode ver, e \`${x}\` não. Use o mesmo filtro.`, `Other parts filter this table by who may see it, and \`${x}\` does not. Use the same filter.`]],
  ["prazo-renovavel", prazoRenovavel, ["O prazo conta de uma data que não muda", "The deadline counts from a date that does not change"], (x) => [`O prazo parte de \`${x}\`, que muda a cada alteração do registro: basta mexer nele para o prazo recomeçar. Grave a data do fato numa coluna própria.`, `The deadline starts at \`${x}\`, which changes on every edit: touching the record restarts it. Store the date of the event in its own column.`]],
  ["cache-antes-da-porta", cacheAntesDaPorta, ["A permissão é conferida antes do que está guardado", "Permission is checked before the cached copy"], (x) => [`A conferência de acesso está dentro do que \`${x}\` guarda: depois que uma pessoa autorizada abre, todas recebem a cópia. Confira fora, e guarde só o conteúdo.`, `The access check sits inside what \`${x}\` caches: once an allowed person opens it, everyone gets the copy. Check outside, and cache only the content.`]],
  ["arredonda-por-unidade", arredondaPorUnidade, ["A taxa é calculada no total e arredondada uma vez", "The fee is computed on the total and rounded once"], (x) => [`\`${x}\` é arredondada por unidade e depois multiplicada: em item barato vira zero. Calcule sobre o total e arredonde no fim.`, `\`${x}\` is rounded per unit and then multiplied: on cheap items it becomes zero. Compute on the total and round at the end.`]],
  ["aprovacao-que-fica", aprovacaoQueFica, ["Mudou depois de aprovado, precisa aprovar de novo", "Changed after approval needs approval again"], (x) => [`${x}: a edição muda o registro e não limpa a aprovação. Dá para aprovar um valor e gravar outro. Zere a aprovação quando o conteúdo mudar.`, `${x}: the edit changes the record and does not clear the approval. One value gets approved and another gets saved. Reset the approval when the content changes.`]],
  ["valor-nao-confere", valorNaoConfere, ["O valor pago é comparado com o total do pedido", "The amount paid is compared with the order total"], (x) => [`\`${x}\` marca como pago sem comparar o valor do aviso com o total do pedido: quem paga menos leva tudo. Compare e recuse a diferença.`, `\`${x}\` marks as paid without comparing the amount with the order total: whoever pays less gets everything. Compare and refuse the difference.`]],
  ["estorno-com-acesso", estornoComAcesso, ["Devolver o dinheiro tira o que a compra liberou", "Refunding removes what the purchase granted"], (x) => [`${x}: a compra libera e a devolução não tira. Desfaça na mesma transação.`, `${x}: the purchase grants it and the refund does not remove it. Undo it in the same transaction.`]],
  ["teste-de-quem-cancelou", testeDeQuemCancelou, ["O teste grátis é um por pessoa", "One free trial per person"], (x) => [`\`${x}\` só olha se há assinatura agora: quem cancela começa outro teste. Recuse quem já teve um, mesmo encerrado.`, `\`${x}\` only looks for a current subscription: whoever cancels starts another trial. Refuse anyone who already had one, even if ended.`]],
  ["saiu-e-ficou", saiuEFicou, ["Quem sai da equipe perde o acesso na hora", "Whoever leaves the team loses access right away"], (x) => [`${x}: o vínculo é apagado, mas a equipe atual da pessoa continua a mesma, e é ela que abre as portas. Limpe os dois, e confira o vínculo a cada pedido.`, `${x}: the link is deleted, but the person's current team stays, and that is what opens doors. Clear both, and check the link on every request.`]],
  ["dia-em-utc", diaEmUtc, ["O dia é contado no fuso de quem usa", "The day is counted in the user's time zone"], (x) => [`\`${x}\` separa os dias em UTC, e o projeto guarda um fuso: à noite, no Brasil, já é amanhã. Use o fuso guardado.`, `\`${x}\` splits days in UTC, and the project stores a time zone: in the evening it is already tomorrow. Use the stored zone.`]],
  ["fuso-do-cliente", fusoDoCliente, ["O limite por dia não depende do fuso que a pessoa escolhe", "The daily limit does not depend on a zone people choose"], (x) => [`\`${x}\` usa o fuso do perfil, que a própria pessoa troca: trocando, o dia recomeça. Use um fuso fixo ou um intervalo mínimo em horas.`, `\`${x}\` uses the profile zone, which people change themselves: changing it restarts the day. Use a fixed zone or a minimum interval in hours.`]],
  ["proposta-reusada", propostaReusada, ["A proposta aceita vale para uma compra só", "An accepted offer is good for one purchase"], (x) => [`O pedido usa \`${x}\` e nada marca que ela já foi usada: o preço combinado vale para quantas compras quiser. Marque na mesma transação, ou crie índice único em \`${x}\`.`, `The order uses \`${x}\` and nothing marks it as used: the agreed price works for any number of purchases. Mark it in the same transaction, or add a unique index on \`${x}\`.`]],
  ["soma-de-tudo", somaDeTudo, ["O que dá nível ou prêmio soma só o que foi ganho", "What grants a level or prize adds only what was earned"], (x) => [`Soma todo \`${x}\` positivo, e estorno e transferência também entram positivos: indo e voltando, o nível sobe sozinho. Some só os tipos que são ganho.`, `It adds every positive \`${x}\`, and refunds and transfers are positive too: going back and forth raises the level. Add only the kinds that are earnings.`]],
  ["indicacao-velha", indicacaoVelha, ["O prêmio de indicação é para conta nova", "The referral prize is for new accounts"], (x) => [`\`${x}\` dá o prêmio sem ver a idade da conta: gente antiga troca códigos entre si. Exija conta nova e sem compra.`, `\`${x}\` gives the prize without checking the account's age: old users swap codes. Require a new account with no purchases.`]],
  ["estorno-sem-desconto", estornoSemDesconto, ["A devolução considera o desconto", "The refund takes the discount into account"], (x) => [`\`${x}\` devolve o preço cheio do item, e o pedido pode ter tido desconto: devolve mais do que foi pago. Divida o desconto entre os itens.`, `\`${x}\` refunds the item's full price, and the order may have had a discount: it returns more than was paid. Spread the discount across items.`]],
  ["cupom-so-dos-pagos", cupomSoDosPagos, ["O pedido aberto também conta no limite do cupom", "Open orders also count toward the coupon limit"], (x) => [`\`${x}\` conta só os pedidos pagos: abrindo vários antes de pagar, todos levam o desconto. Conte também os pendentes.`, `\`${x}\` counts only paid orders: opening several before paying gets the discount on all. Count pending ones too.`]],
  ["outro-sem-conferir", outroSemConferir, ["Todo número que vem no pedido é da mesma casa", "Every id in the request belongs to the same place"], (x) => [`Outro número deste mesmo pedaço é conferido pela casa, e ${x} não: dá para misturar o barato de uma com o caro de outra. Confira os dois.`, `Another id in this same piece is checked against its owner, and ${x} is not: one can mix the cheap one from one place with the expensive one from another. Check both.`]],
  ["qualquer-lado", (p) => [...qualquerLado(p), ...qualquerLadoNoBanco(p)], ["Só quem comprou confirma que recebeu", "Only the buyer confirms delivery"], (x) => [`\`${x}\` solta o dinheiro e aceita qualquer um dos dois lados: quem vende confirma sozinho e saca. Aceite só quem comprou.`, `\`${x}\` releases the money and accepts either side: the seller confirms alone and cashes out. Accept only the buyer.`]],
  ["sobe-sem-cobrar", sobeSemCobrar, ["Subir de plano cobra a diferença antes de liberar", "Upgrading charges the difference before granting access"], (x) => [`\`${x}\` troca o plano na hora e não cobra: dá para subir, usar e voltar antes da renovação. Cobre a diferença antes, e deixe a descida para o fim do período.`, `\`${x}\` switches the plan right away and charges nothing: one can go up, use it and go back before renewal. Charge the difference first, and apply downgrades at the end of the period.`]],
  ["unico-por-pessoa", unicoPorPessoa, ["A mesma nota só vale uma vez, para uma pessoa", "The same receipt works once, for one person"], (x) => [`\`${x}\` só é único junto com a pessoa: passando adiante, cada um ganha com a mesma nota. Faça o índice único só em \`${x}\`.`, `\`${x}\` is unique only together with the person: passed around, everyone earns from the same receipt. Make the unique index on \`${x}\` alone.`]],
  ["limite-sem-soma", limiteSemSoma, ["O limite de usos é somado a cada uso", "The usage limit is counted on every use"], (x) => [`O limite é comparado com \`${x}\`, e nada no projeto soma \`${x}\`: ele fica no zero e nunca esgota. Some no mesmo passo em que usa, com o limite na condição.`, `The limit is compared with \`${x}\`, and nothing in the project adds to \`${x}\`: it stays at zero and never runs out. Add to it in the same step that uses it, with the limit in the condition.`]],
  ["limite-so-na-rota", limiteSoNaRota, ["O limite do plano vale também para quem fala direto com o banco", "The plan limit also applies to direct database calls"], (x) => [`A rota conta antes de gravar em \`${x}\`, e a regra do banco deixa a pessoa gravar direto, sem contar. Conte num gatilho do banco, ou tire a gravação direta.`, `The route counts before writing to \`${x}\`, and the database rule lets people write directly, with no count. Count in a database trigger, or remove direct writes.`]],
  ["email-sem-confirmar", emailSemConfirmar, ["Trocar o e-mail pede confirmação de novo", "Changing the email asks for confirmation again"], (x) => [`${x}: o e-mail muda e a marca de confirmado continua. Dá para pôr o e-mail de outra pessoa e passar por ela. Volte a marca para não, ou grave o e-mail só depois do código.`, `${x}: the email changes and the confirmed mark stays. One can set someone else's email and pass as them. Reset the mark, or save the email only after the code.`]],
  ["conta-repetido", contaRepetido, ["A mesma etapa só conta uma vez", "The same step counts only once"], (x) => [`Conta as linhas de \`${x}\`, e a mesma pode ser gravada várias vezes: repetindo uma, o total fecha. Crie índice único, ou conte distintos.`, `It counts rows in \`${x}\`, and the same one can be saved many times: repeating one reaches the total. Add a unique index, or count distinct.`]],
];
