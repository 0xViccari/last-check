/**
 * Erro de lógica: cada linha está certa sozinha, e o erro só aparece quando uma parte do projeto é comparada com a outra.
 * A regra compara e avisa, nunca trava. Os trechos chegam sem comentário e sem arquivo de teste.
 */
import { DE_TESTE, semAula, semComentario, t } from "./base.mjs";
import { ACORDOS } from "./acordos.mjs";
import { NEGOCIO } from "./negocio.mjs";
import { ate, atende, CARGO, foge, funcoes, JS, linhaDe, MAX, PHP, PY, SQL } from "./trechos.mjs";

const PODER = "role|roles|cargo|is_?admin|is_?staff|is_?superuser|permissions?|permissoes|(?:store_?)?credits?(?:_?cents)?|balance(?:_?cents)?|saldo(?:_?centavos)?|plan|plano|plan_?expires_?at|plano_?ate|subscription(?:_?status)?|tenant_?id|org(?:anization)?_?id|team_?id|empresa_?id|email_?verified|is_?verified|verified|verificado|commission(?:_?rate)?|comissao";

/** Pergunta que devolve uma promessa e ninguém esperou: a promessa sempre conta como "sim". */
function semEspera({ de, le, fn }) {
  const nomes = new Map(), secas = new Set(), r = [], PERGUNTA = /^(?:is|can|has|check|verify|valid|allow|user(?:Can|Has|Is|Owns)|owns|belongs|pode|tem|eh|confere|verifica|checa|valida|autoriz|require|assert|ensure|exige|garante)(?=[A-Z_]|$)/;
  for (const f of de(JS)) {
    for (const x of fn(f)) nomes.set(x.nome, (nomes.get(x.nome) ?? true) && x.espera);
    for (const m of le(f).matchAll(/(async\s+)?function\s+(\w+)\s*[(<][^\n]*/g)) if (!m[1] && !/Promise</.test(m[0])) secas.add(m[2]);
    /** Outro arquivo pode ter uma função de mesmo nome que responde na hora, com sim ou não. */
    for (const m of le(f).matchAll(/\b(?:const|let|var)\s+(\w+)\s*=\s*(?:\([^()\n]{0,200}\)|\w+)\s*=>\s*(?:!|\/[^/\s]|Boolean\()/g)) secas.add(m[1]);
  }
  const alvo = new Set([...nomes].filter(([n, e]) => e && !secas.has(n) && PERGUNTA.test(n)).map(([n]) => n));
  if (!alvo.size) return r;
  const re = /(?:\bif\s*\(\s*!?\s*|(?:&&|\|\|)\s*!?\s*)(\w+)\(|^[ \t]*((?:require|assert|ensure|exige|garante)\w*)\([^\n]*\);?[ \t]*$/gm;
  for (const f of de(JS)) { const s = le(f); for (const m of s.matchAll(re)) {
    if (!alvo.has(m[1] ?? m[2]) || (m[2] && !/[;{}]\s*$/.test(s.slice(Math.max(0, m.index - 300), m.index)))) continue;
    const l = s.slice(s.lastIndexOf("\n", m.index) + 1, m.index + m[0].length); if (!/\bawait\b|\breturn\b|\.then|function\b/.test(l)) r.push([f, m.index + (m[0].match(/^\s*/)?.[0].length ?? 0), m[1] ?? m[2]]);
  } }
  return r;
}

/** O porteiro do Next pula endereço com ponto, e existe uma rota com ponto no nome que confia nele. */
function pontoNoEndereco({ de, le, fn }) {
  const p = de(/(^|\/)(?:middleware|proxy)\.[mc]?[jt]s$/).find((f) => /\(\?!/.test(le(f)) && /\.\*\\{1,2}\.\.\*|\\{1,2}\.\w{0,4}(?:\*|\+|\))|\[\^\/?\]\*\\{1,2}\./.test(le(f)) && /auth|session|getUser|token/i.test(le(f)) && !/["'`]\/api\/?(?::path\*|\(\.\*\))/.test(le(f)));
  if (!p) return [];
  return de(/(^|\/)app\/(?:.*\/)?[^/]*\w\.\w+[^/]*\/route\.[mc]?[jt]sx?$/).filter((f) => !/auth|session|getUser|requireS|token|secret|signature/i.test(le(f)) && !/\/(?:robots|sitemap|manifest|feed|rss|ads|security|llms|favicon|opengraph)[^/]*\/route/i.test(f)).map((f) => [f, 0, p]);
}

/** O cargo sai do campo que a própria pessoa edita no cadastro dela (Supabase user_metadata). */
function cargoDoCadastro({ de, le, fn }) {
  const r = [];
  for (const f of de(SQL)) { const s = le(f); for (const m of s.matchAll(/user_metadata['"]?\s*\)?\s*->>?\s*'(role|cargo|is_admin|admin|plan|plano|tenant_id|org_id|team_id|clinic_id|company_id|empresa_id|permissions?)'/gi)) if (!/create\s+policy[^;]*$/i.test(s.slice(0, m.index)) && !/handle_new_user|after\s+insert/i.test(s.slice(Math.max(0, m.index - 600), m.index))) r.push([f, m.index, m[1]]); }
  for (const f of de(JS)) { const s = le(f); for (const m of s.matchAll(/(?<!raw_)\buser_metadata\??\.(role|cargo|is_?admin|plan|tenant_?id|org_?id|permissions?)\s*(?:===?|!==?|\?\?|\))/gi)) r.push([f, m.index, m[1]]); }
  return r;
}

/** A função que anota a falha, gasta o convite ou confere a assinatura existe, e ninguém chama. */
function guardaParada({ de, tudo, fn, conta }) {
  const r = [], QUE = /^(?:(?:record|register|registra|registrar|increment|incrementa|count|conta|save|log|grava|gravar|anota)_?\w*(?:fail|falha|attempt|tentativa|erro_?login)|(?:mark|marca|marcar|consume|consome|gasta|burn|invalidate|invalida|revoke|revoga)_?\w*(?:used|usad|token|invite|convite|coupon|cupom|voucher|session|sess|accepted|aceito|redeemed)|(?:verify|verifica|validate|valida|check|confere|checa|assert|ensure|require|exige|garante)_?\w*(?:signature|assinatura|webhook|owner|dono|admin|role|cargo|permission|permiss|rate_?limit|limite|quota|cota|tenant|csrf|subscription|assinante|plan\b|plano))/i;
  const cand = []; for (const f of de(/\.(?:[mc]?[jt]s|py|php|rb)$/)) for (const x of fn(f)) if (QUE.test(x.nome) && !x.enfeite && x.corpo.length >= 40) cand.push([f, x]);
  if (!cand.length) return r;
  const n = conta(cand.map(([, x]) => x.nome)), sos = cand.filter(([, x]) => n.get(x.nome) === 1); if (!sos.length) return r;
  /** Outra função viva com o mesmo assunto já faz o serviço: a parada é só sobra. */
  const todas = [...new Set(tudo.flatMap((f) => fn(f).map((x) => x.nome)))], vivas = conta(todas.filter((x) => /[A-Za-z_]\w{4,}/.test(x)));
  for (const [f, x] of sos) {
    const assunto = /signature|assinatura|webhook|owner|dono|admin|role|cargo|permiss|rate_?limit|limite|quota|cota|tenant|csrf|subscription|assinante|plano?|fail|falha|attempt|tentativa/i.exec(x.nome)?.[0], grava = /^(?:record|regist|increment|incrementa|count|conta|save|log|grava|anota|mark|marca|consum|gasta|burn)/i.test(x.nome);
    if (!grava && assunto && todas.some((y) => y !== x.nome && y.toLowerCase().includes(assunto.toLowerCase()) && (vivas.get(y) ?? 0) > 1)) continue;
    if (/^(?:save|log)/i.test(x.nome)) continue;
    r.push([f, x.i, x.nome]);
  }
  return r;
}

const GASTA = "used|used_?count|usedcount|uses|times_?used|use_?count|redeemed|redeemed_?at|redemptions|consumed|consumed_?at|accepted_?at|acceptedat|used_?at|usedat|revoked|revoked_?at|is_?used|is_?active|usado|usado_?em|usos|resgatado|resgates|aceito_?em|attempts|failed_?attempts|tentativas|confirmed_?at|verified_?at";
/** O convite é marcado como usado só na memória: nunca é salvo, e vale de novo na próxima vez. */
function soNaMemoria({ de, le, tudo, fn }) {
  const r = [];
  for (const f of de(PY)) { const s = le(f); if (!/\.objects\b|django/.test(s)) continue; for (const x of fn(f)) for (const m of x.corpo.matchAll(new RegExp(`\\b(\\w+)\\.(${GASTA})\\s*(?:\\+=|-=|=(?!=))`, "gi"))) {
    const o = foge(m[1]); if (m[1] === "self" ? /\bself\.save\(/.test(x.corpo) || tudo.some((g) => new RegExp(`\\.${foge(x.nome)}\\([^\\n]*\\)[\\s\\S]{0,200}?\\.save\\(`).test(le(g))) : !new RegExp(`\\b${o}\\b[^\\n]{0,80}=[^\\n]*\\.objects\\b|\\bget_object_or_404`).test(x.corpo) || new RegExp(`\\b${o}\\.save\\(|bulk_update|\\.commit\\(|save\\w*\\(\\s*${o}\\b|\\breturn\\s+${o}\\b`).test(x.corpo)) continue;
    if (m[1] === "self" && (x.nome === "__init__" || !/models\.Model/.test(s))) continue;
    r.push([f, s.indexOf(m[0], x.i), m[2]]);
  } }
  for (const f of de(PHP)) { const s = le(f); if (!/extends\s+(?:Model|Authenticatable|Pivot)\b/.test(s)) continue; for (const x of fn(f)) for (const m of x.corpo.matchAll(new RegExp(`\\$this->(${GASTA})\\s*(?:\\+=|=(?!=)|\\+\\+)`, "gi"))) {
    if (/->(?:save|saveQuietly|saveOrFail|update|push|increment|forceFill)\(/.test(x.corpo) || tudo.some((g) => new RegExp(`->${foge(x.nome)}\\([^;]*\\)(?:->save|;[\\s\\S]{0,300}?->(?:save|push)\\()`).test(le(g)))) continue;
    r.push([f, s.indexOf(m[0], x.i), m[1]]);
  } }
  for (const f of de(/\.[mc]?[jt]s$/)) { const s = le(f); if (!/mongoose|\.findOne\(|\.findById\(|getRepository|Repository\b/.test(s)) continue; for (const m of s.matchAll(new RegExp(`\\b(\\w+)\\.(${GASTA})\\s*(?:\\+=|=(?!=|>)|\\+\\+)`, "gi"))) {
    const antes = s.slice(Math.max(0, m.index - 1500), m.index), o = foge(m[1]), dono = [...antes.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${o}\\s*(?::[^=\\n]+)?=\\s*await\\s+[\\w.]+\\.(?:findOne|findById|findOneBy|findOneOrFail)\\b`, "g"))].at(-1);
    if (!dono || /\.lean\(/.test(antes.slice(dono.index)) || new RegExp(`\\b${o}\\.save\\(|save\\w*\\(\\s*\\[?\\s*${o}\\b|updateOne|updateMany|\\breturn\\s+${o}\\b`).test(s.slice(m.index, m.index + 1500))) continue;
    r.push([f, m.index, m[2]]);
  } }
  return r;
}

/** Confere se ainda há uso e soma depois, em dois passos: dois pedidos juntos passam os dois. */
function contaDepois({ de, le, fn }) {
  const r = [], campos = new Map();
  for (const f of de(/\.(?:[mc]?[jt]s|py|php)$/)) for (const m of le(f).matchAll(/[.>](\w*(?:used|uses|usos|usad[oa]s?|redem|redeem|resgat|claimed|sold|vendid)\w*)\s*(?:>=|<|===?)\s*[\w.$>-]*(?:max|limit|limite|total|cap|qtd|quant|allowed)\w*/gi)) campos.set(m[1], f);
  if (!campos.size) return r;
  for (const f of de(/\.[mc]?[jt]s$/)) { const s = le(f); for (const m of s.matchAll(/\.update\(\s*(?=\{)/g)) {
    const c = ate(s, m.index + m[0].length), campo = /\b(\w+)\s*:\s*\{\s*increment\s*:/.exec(c)?.[1]; if (!campo || !campos.has(campo) || new RegExp(`where\\s*:\\s*\\{[^{}]*\\b${campo}\\b`).test(c)) continue;
    if (/for\s+update|Serializable|\block\b|redlock|mutex/i.test(s) || de(SQL).some((g) => new RegExp(`check\\s*\\([^;]{0,80}\\b${campo}\\b|check\\s*\\([^;]{0,80}used_count`, "i").test(le(g)))) continue;
    r.push([f, m.index, campo]);
  } }
  return r;
}

/** Área da administração montada sem conferir o cargo, no mesmo arquivo em que as outras conferem. */
function areaSemCargo({ de, le, tudo, fn }) {
  const r = [];
  for (const f of de(/\.[mc]?[jt]s$/)) {
    const s = le(f), montas = [...s.matchAll(/\b\w+\.(?:use|route|register)\(\s*["'`](\/[^"'`]*)["'`]\s*,/g)].map((m) => ({ url: m[1], i: m.index, c: ate(s, m.index + m[0].indexOf("(")) })), adm = montas.filter((m) => /(?:^|\/)(?:admin|backoffice|staff|interno|painel-admin|administracao)(?:\/|$)/i.test(m.url));
    for (const m of adm) {
      if (CARGO.test(m.c) || montas.some((x) => x !== m && x.i < m.i && CARGO.test(x.c) && m.url.startsWith(`${x.url}/`)) || !/\.(?:use|register)\(/.test(s.slice(m.i, m.i + 40))) continue;
      const rot = /,\s*(\w+)\s*\)$/.exec(m.c)?.[1]; if (!rot) continue;
      const casa = new RegExp(`import\\s+[^;]*\\b${rot}\\b[^;]*from\\s+["']([^"']+)["']|\\b${rot}\\b[^;\\n]*=\\s*require\\(\\s*["']([^"']+)["']`).exec(s), nome = (casa?.[1] ?? casa?.[2] ?? "").replace(/\.[mc]?[jt]s$/, "").split("/").pop();
      const arq = nome && tudo.find((g) => new RegExp(`(?:^|/)${foge(nome)}(?:/index)?\\.[mc]?[jt]s$`).test(g)); if (!arq || CARGO.test(le(arq))) continue;
      r.push([f, m.i, m.url]);
    }
  }
  return r;
}

/** Laravel: criar pede cargo, mudar o mesmo recurso não. */
function rotaForaDoGrupo({ de, le, tudo, fn }) {
  const r = [];
  for (const f of de(/(^|\/)routes\/[^/]+\.php$/)) {
    const s = le(f), grupos = [...s.matchAll(/middleware\(([^;{}]*?)\)\s*(?:->\w+\([^)]*\)\s*)*->group\(\s*(?:static\s+)?function[^{]*(?=\{)/g)].filter((m) => /role|cargo|admin|owner|can:|permission|ability/i.test(m[1])).map((m) => [m.index, m.index + m[0].length + ate(s, m.index + m[0].length).length]);
    const rotas = [...s.matchAll(/Route::(post|put|patch|delete)\(\s*["']\/?([^"']+)["']\s*,\s*\[\s*(\w+)::class\s*,\s*["'](\w+)["']\s*\]([^;]*);/g)].map((m) => ({ met: m[1], url: m[2], raiz: m[2].split("/")[0], ctrl: m[3], acao: m[4], i: m.index, dentro: grupos.some(([a, b]) => m.index > a && m.index < b) || /role|can:|permission|ability|admin/i.test(m[5]) }));
    for (const x of rotas.filter((y) => !y.dentro && y.url.includes("{"))) {
      if (!rotas.some((y) => y.dentro && y.raiz === x.raiz && y.ctrl === x.ctrl)) continue;
      const g = tudo.find((h) => h.endsWith(`/${x.ctrl}.php`)), faz = g && fn(g).find((y) => y.nome === x.acao); if (!faz || CARGO.test(faz.corpo) || /authorize|->user_id|Policy|abort_(?:if|unless)/i.test(faz.corpo) || /Request\s+\$/.test(faz.args.replace(/(?<!\w)Request\s+\$/, ""))) continue;
      r.push([f, x.i, `${x.met.toUpperCase()} /${x.url}`]);
    }
  }
  return r;
}

/** O formulário do próprio cadastro aceita campo que dá poder ou dinheiro. */
function campoDePoder({ de, le, tudo, fn }) {
  const r = [], DE_OUTRO = /member|membro|team|equipe|organi|workspace|users|usuarios|contacts?|admin|webhook/i, DELA = /(?:update|edit|patch|atualiza|edita|altera|change|save|self|my|meu)\w*(?:profile|perfil|account|conta|user|usuario|self|settings|cadastro)|(?:profile|perfil|account|settings|user)_?(?:update|edit|patch|form|input|schema)/i, EU = /(?:update|edit|patch|atualiza)(?:_me|Me)(?![a-z])|^[mM]e(?:Update|Edit|Patch|Schema)/, tem = new RegExp(`(?:^|[\\s{,"'])(${PODER})["']?\\s*:`, "im"), usoAdmin = (n) => { const u = tudo.filter((g) => new RegExp(`\\b${foge(n)}\\b`).test(le(g))); return u.some((g) => /admin|backoffice/i.test(g)); };
  for (const f of de(/\.[mc]?[jt]s$/)) {
    const s = le(f); if (!/\bz\.|\bJoi\.|\byup\.|\bv\.object|\bt\.Object/.test(s)) continue;
    const esq = new Map([...s.matchAll(/\bconst\s+(\w+)\s*(?::[^=\n]+)?=\s*([^;]{1,4000}?)(?=;|\n(?:export|const|type|function|\n))/g)].map((m) => [m[1], { i: m.index, c: m[2] }]));
    const campos = (n, fundo = 0) => { const x = esq.get(n); if (!x || fundo > 4) return ""; let c = x.c, base = ""; for (const m of c.matchAll(/\b(\w+)\s*(?:\n\s*)?\.(?:partial|extend|merge|omit|strict|required|passthrough)\b|\.merge\(\s*(\w+)/g)) base += campos(m[1] ?? m[2], fundo + 1); const pick = /\.pick\(\s*(\{[^}]*\})/.exec(c)?.[1]; if (pick) return pick; const fora = /\.omit\(\s*(\{[^}]*\})/.exec(c)?.[1]; if (fora) { for (const [, k] of fora.matchAll(/(\w+)\s*:/g)) { base = base.replace(new RegExp(`\\b${k}\\s*:`, "g"), "fora_:"); c = c.replace(new RegExp(`\\b${k}\\s*:`, "g"), "fora_:"); } } return `${base}\n${c}`; };
    for (const [n, x] of esq) if ((DELA.test(n) || EU.test(n)) && !DE_OUTRO.test(n) && !DE_OUTRO.test(f.split("/").pop())) { const m = tem.exec(campos(n)); if (m && !usoAdmin(n) && tudo.some((g) => new RegExp(`\\b${foge(n)}\\s*\\.\\s*(?:parse|safeParse|validate|cast|parseAsync|safeParseAsync)\\b|(?:validat\\w*|input|body|json|schema|resolver)\\w*\\s*[(:][^\\n]{0,60}\\b${foge(n)}\\b`, "i").test(le(g)) && !CARGO.test(le(g).split("\n").filter((l) => new RegExp(`\\b${foge(n)}\\b`).test(l)).join()))) r.push([f, x.i, m[1]]); }
  }
  for (const f of de(PY)) { const s = le(f);
    for (const m of s.matchAll(/^class\s+(\w+)\s*\([^)]*(?:ModelForm|ModelSerializer)[^)]*\)\s*:([\s\S]*?)(?=^\S|(?![\s\S]))/gm)) {
      const mod = /\bmodel\s*=\s*([\w.]+)/.exec(m[2])?.[1]?.split(".").pop(); if (!mod || /admin/i.test(m[1]) || !/user|usuario|member|membro|profile|perfil|account|conta|customer|cliente/i.test(mod)) continue;
      const fora = /\bexclude\s*=\s*[[(]([\s\S]*?)[\])]/.exec(m[2])?.[1], tudoDele = /\bfields\s*=\s*["']__all__["']|\bfields\s*=\s*forms\.ALL_FIELDS/.test(m[2]), so = /\bread_only_fields\s*=\s*[[(]([\s\S]*?)[\])]/.exec(m[2])?.[1] ?? ""; if (fora == null && !tudoDele) continue;
      const g = tudo.find((h) => PY.test(h) && new RegExp(`^class\\s+${mod}\\s*\\(`, "m").test(le(h))); if (!g) continue;
      const cl = new RegExp(`^class\\s+${mod}\\s*\\([\\s\\S]*?(?=^\\S(?!\\s*$)(?<!c)|(?![\\s\\S]))`, "m").exec(le(g))?.[0] ?? "", solto = [...le(g).slice(le(g).indexOf(cl.slice(0, 40))).split(/^class\s/m)[1]?.matchAll(new RegExp(`^\\s+(${PODER})\\s*=\\s*models\\.`, "gim")) ?? []].map((x) => x[1]).find((c) => !new RegExp(`["']${c}["']`).test(`${fora ?? ""} ${so}`));
      if (solto) r.push([f, m.index, solto]);
    } }
  return r;
}

/** Num lugar o banco guarda o embaralhado; em outro, procura pelo valor cru e nunca acha. */
function embaralhadoCru({ de, le, fn }) {
  const r = [], com = new Set();
  const RE = /(?<![\w$.])["']?(\w*(?:[a-z]Hash|_hash|_digest|Digest))["']?\s*(?::|=>|=|,)\s*(?=[\w$])([\w$.>-]+)(\()?/g;
  const FAZ = /hash|digest|sha\d|hmac|bcrypt|argon|crypt|md5/i;
  for (const f of de(/\.(?:[mc]?[jt]s|py|php)$/)) for (const m of le(f).matchAll(RE)) if (m[3] && FAZ.test(m[2])) com.add(m[1]);
  if (!com.size) return r;
  for (const f of de(/\.(?:[mc]?[jt]s|py|php)$/)) { const s = le(f); for (const m of s.matchAll(RE)) {
    const v = m[2].replace(/^\$/, ""); if (!com.has(m[1]) || m[3] || FAZ.test(v) || !/token|code|codigo|secret|refresh|key|chave|otp|pin/i.test(v) || /^(?:string|text|varchar|str|String|null|None|undefined|true|false)$/.test(v)) continue;
    const linha = s.slice(s.lastIndexOf("\n", m.index) + 1, (s.indexOf("\n", m.index) + 1 || s.length + 1) - 1), ult = v.split(/\.|->/).pop();
    if (new RegExp(`\\b${foge(ult)}\\s*(?::[^=\\n]+)?=(?!=)[^\\n;]*(?:${FAZ.source})`, "i").test(s.slice(0, m.index)) || new RegExp(`(?:${FAZ.source})\\w*\\(`, "i").test(linha.slice(linha.indexOf(m[0].trim()) + m[0].trim().length)) || /interface|type\s|:\s*(?:string|str)\b|select|class\s/.test(linha) || !/where|find|filter|get\(|delete|update|=|first/i.test(s.slice(Math.max(0, m.index - 200), m.index))) continue;
    r.push([f, m.index, m[1]]);
  } }
  return r;
}

/** Duas funções abrem o mesmo registro pelo número do endereço: uma confere quem pode ver, a outra não. */
function irmaSemConferir({ de, le, fn }) {
  const r = [];
  const PODE = /\b(?:can|has|check|is|may|user_can|pode|tem|confere|verifica|checa|assert|ensure|require|authorize|autoriza)_?\w*(?:access|acesso|plan|plano|owner|dono|author|autor|member|membro|permission|permiss|view|ver|edit|read|manage|authorize)\w*\s*\(/i;
  for (const f of de(PY)) {
    const s = le(f), mapa = new Map();
    for (const x of fn(f)) { const m = /(\w+)\.objects\.(?:select_related\([^)]*\)\.)?get\(|get_object_or_404\(\s*(\w+)/.exec(x.corpo), nome = m?.[1] ?? m?.[2]; if (nome && /_id\b|\bpk\b|\bid\b/.test(x.args) && /request/.test(x.args)) mapa.set(nome, [...(mapa.get(nome) ?? []), x]); }
    for (const [nome, v] of mapa) { const com = v.filter((x) => PODE.test(x.corpo)), sem = v.filter((x) => !PODE.test(x.corpo) && !/request\.user\b[^\n]*(?:==|!=|in\b)|(?:user|owner|author|member|cliente|dono)\w*\s*=\s*request\.user|is_staff|403|PermissionDenied/.test(x.corpo)); if (com.length && sem.length && sem.length <= 2) for (const x of sem) r.push([f, x.i, `${x.nome} (${nome})`]); }
  }
  for (const f of de(/\.[mc]?[jt]s$/)) {
    const s = le(f), mapa = new Map();
    for (const x of atende(s)) { const nome = /\.(\w+)\.find(?:Unique|First)(?:OrThrow)?\(|\b([A-Z]\w+)\.find(?:ById|ByPk|One)\(/.exec(x.corpo); if (nome && /:\w*id\b/i.test(x.url)) { const n = nome[1] ?? nome[2]; mapa.set(n, [...(mapa.get(n) ?? []), x]); } }
    const VE = /\b(?:user|usuario|dono|owner|author|customer|cliente|member|account|conta|tenant|org|team|empresa|loja)_?(?:id)?\b[^\n]*(?:!==?|===?|:\s*(?:req|user|session|ctx|c|auth|me)\b)|\bfindFirst\([^)]*(?:userId|ownerId|tenantId|orgId)|403/i;
    for (const [nome, v] of mapa) { const com = v.filter((x) => VE.test(x.corpo) || PODE.test(x.corpo) || CARGO.test(x.corpo)), sem = v.filter((x) => !com.includes(x)); if (com.length >= 1 && sem.length === 1 && v.length >= 2) for (const x of sem) r.push([f, x.i, `${x.met.toUpperCase()} ${x.url} (${nome})`]); }
  }
  return r;
}

/** A tabela de níveis tem um nome que não existe, e falta um que existe: quem cai no buraco vale zero. */
function nivelSemPar({ de, le, tudo }) {
  const r = [], listas = [];
  for (const f of de(/\.(?:[mc]?[jt]sx?|py|prisma|sql|php)$/)) { const s = le(f);
    for (const m of s.matchAll(/=\s*[[(]\s*((?:[[(]\s*["']\w+["']\s*,\s*["'][^"']*["']\s*[\])]\s*,?\s*){2,12})[\])]/g)) listas.push([...m[1].matchAll(/[[(]\s*["'](\w+)["']/g)].map((x) => x[1]));
    for (const m of s.matchAll(/((?:["']\w+["']\s*\|\s*){1,12}["']\w+["'])/g)) listas.push([...m[1].matchAll(/["'](\w+)["']/g)].map((x) => x[1]));
    for (const m of s.matchAll(/\benum(?:\(|\s+\w+\s*\{)([^)}]{4,300})[)}]/g)) listas.push([...m[1].matchAll(/["']?(\b[A-Za-z]\w+)["']?/g)].map((x) => x[1]));
    for (const m of s.matchAll(/\bin\s*\(\s*((?:'\w+'\s*,\s*){1,12}'\w+')\s*\)/gi)) listas.push([...m[1].matchAll(/'(\w+)'/g)].map((x) => x[1])); }
  const nivel = listas.filter((l) => l.length >= 3 && l.length <= 12); if (!nivel.length) return r;
  for (const f of de(/\.(?:[mc]?[jt]sx?|py|php)$/)) for (const m of le(f).matchAll(/\b(\w*(?:RANK|LEVEL|NIVEL|NIVEIS|WEIGHT|PESO|HIERARCH|HIERARQUIA|TIER|rank|Rank|level|Level|nivel|Nivel|weight|Weight|peso|Peso|hierarchy|Hierarchy|hierarquia|tier|Tier)\w*)\s*(?::[^=\n]{1,60})?=\s*(?:\{|\[)([^{}[\]]{6,400})[}\]]/g)) {
    const ks = [...m[2].matchAll(/["']?(\b[A-Za-z]\w*)["']?\s*(?::|=>)\s*-?\d/g)].map((x) => x[1]); if (ks.length < 3) continue;
    const par = nivel.find((l) => { const iguais = l.filter((k) => ks.includes(k)).length; return iguais >= 2 && iguais === l.length - 1 && iguais < ks.length; });
    const n = foge(m[1]); if (par && !/Record</.test(m[0] + le(f).slice(m.index + m[0].length, m.index + m[0].length + 60)) && tudo.some((g) => new RegExp(`\\b${n}\\[[^\\]]+\\]\\s*\\)?\\s*(?:\\?\\?|\\|\\|)\\s*-?\\d|\\b${n}\\.get\\([^,\\n]+,\\s*-?\\d`).test(le(g)))) r.push([f, m.index, par.find((k) => !ks.includes(k))]);
  }
  return r;
}

/** A assinatura é comparada só no tamanho que o estranho mandou: mandando nada, vale. */
function assinaturaCortada({ de, le, fn }) {
  const r = [], SIG = "\\$?\\w*(?:sig|signature|assinatura|token|hash|hmac|digest|mac|provided|received|recebid)\\w*";
  const re = new RegExp(`\\[\\s*:\\s*len\\(\\s*(${SIG})\\s*\\)\\s*\\]|\\.(?:slice|substring|substr)\\(\\s*0\\s*,\\s*(${SIG})\\.length\\s*\\)|substr\\([^,;]{1,60},\\s*0\\s*,\\s*strlen\\(\\s*(${SIG})\\s*\\)|(?:expected|esperad|calculad|computed|digest|hmac)\\w*\\.starts_?[wW]ith\\(\\s*(${SIG})\\s*\\)`, "gi");
  for (const f of de(/\.(?:[mc]?[jt]s|py|php|rb)$/)) { const s = le(f); for (const m of s.matchAll(re)) if (/hmac|sha256|signature|assinatura|compare_digest|timingSafeEqual|hash_equals/i.test(s.slice(Math.max(0, m.index - 600), m.index + 300))) r.push([f, m.index, m[1] ?? m[2] ?? m[3] ?? m[4]]); }
  return r;
}

const CASA = "team_id|tenant_id|company_id|empresa_id|organization_id|org_id|workspace_id|account_id|loja_id|clinic_id|user_id";
/** O número do outro vem do formulário e só se confere que existe, não que é da mesma equipe. */
function existeNaoBasta({ de, le, fn }) {
  const r = [], donos = new Map();
  for (const f of de(/(^|\/)migrations\/.*\.php$/)) for (const m of le(f).matchAll(/Schema::create\(\s*["'](\w+)["'][^{]*(?=\{)/g)) { const c = new RegExp(`["'](${CASA})["']`).exec(ate(le(f), m.index + m[0].length))?.[1]; if (c) donos.set(m[1], c); }
  if (donos.size) for (const f of de(PHP)) { const s = le(f); for (const m of s.matchAll(/["']exists:(\w+)(?:,(\w+))?["']/g)) if (donos.has(m[1]) && !/admin/i.test(f) && !new RegExp(`Rule::exists|withValidator|after\\(|${donos.get(m[1])}`).test(s)) r.push([f, m.index, `${m[1]}.${donos.get(m[1])}`]); }
  for (const f of de(PY)) { const s = le(f); for (const m of s.matchAll(/PrimaryKeyRelatedField\(\s*queryset\s*=\s*(\w+)\.objects\.all\(\)/g)) { const g = de(PY).find((h) => new RegExp(`^class\\s+${m[1]}\\s*\\(`, "m").test(le(h))), c = g && (le(g).split(new RegExp(`^class\\s+${m[1]}\\s*\\(`, "m"))[1] ?? "").split(/^class\s/m)[0]; if (c && /^\s+(?:team|tenant|company|empresa|organization|org|workspace|account|owner|user|dono)\s*=\s*models\.ForeignKey/m.test(c) && !/def\s+(?:validate|get_queryset|__init__|get_fields)/.test(s)) r.push([f, m.index, m[1]]); } }
  return r;
}

/** O "antes de tudo" da permissão libera o administrador de uma equipe em todas as outras. */
const liberaAntes = ({ de, le, fn }) => de(/Policies\/.*\.php$/).flatMap((f) => {
  const s = le(f), x = fn(f).find((y) => y.nome === "before"), c = new RegExp(`->(${CASA.replace("|user_id", "")})\\s*===?`).exec(s)?.[1];
  return x && c && /return\s+true/.test(x.corpo) && /role|cargo|is_?admin/i.test(x.corpo) && !/super|platform|plataforma/i.test(x.corpo) && !x.corpo.includes(c) ? [[f, x.i, c]] : [];
});

/** Sabe quem está logado, usa a chave que passa por cima das travas do banco, abre pelo número do endereço e nunca compara os dois. */
function sabeENaoUsa({ de, le, tudo, fn }) {
  const r = [], deServico = new Set(["createAdminClient", "createServiceClient", "supabaseAdmin", "getServiceSupabase"]);
  for (const f of tudo.filter((x) => JS.test(x))) if (/SERVICE_ROLE|service_role|SUPABASE_SECRET/.test(le(f))) for (const x of fn(f)) if (/SERVICE_ROLE|service_role|SUPABASE_SECRET/.test(x.corpo) && /createClient\(/.test(x.corpo)) deServico.add(x.nome);
  for (const f of de(/(^|\/)(?:app|pages|api|server|functions|routes)\/.*\.[mc]?[jt]s$/)) for (const x of fn(f)) {
    if (![...deServico].some((n) => new RegExp(`\\b${n}\\b`).test(x.corpo))) continue;
    const m = /\bconst\s+(?:\{\s*data\s*:\s*\{\s*(\w+)\s*\}[^=]*\}|\{\s*(?:\w+\s*,\s*)*(user|session|userId|profile|usuario|sessao|perfil)\s*[,}][^=]*|(\w*(?:session|user|sessao|usuario|perfil|auth)\w*))\s*=\s*await\s+[\w.]*(?:session|user|auth|sessao|usuario|login)\w*\(/i.exec(x.corpo), v = m?.[1] ?? m?.[2] ?? m?.[3]; if (!v) continue;
    const resto = x.corpo.slice(m.index + m[0].length), usos = (resto.match(new RegExp(`(?<![\\w.])${foge(v)}(?!\\w)`, "g")) ?? []).length, nega = (resto.match(new RegExp(`!\\s*${foge(v)}(?!\\w)(?:\\?\\.\\w+)*`, "g")) ?? []).length;
    /* aberto com o cliente da própria pessoa, a trava do banco já confere */ const dela = new Set(/\{([^}]*)\}\s*=/.exec(m[0])?.[1].match(/\w+/g) ?? []), por = [...resto.matchAll(/\.eq\(\s*["'](?:id|\w+_id)["']\s*,\s*(?:(?:params|ctx\.params|body|input)\.)?(?:id|\w*Id|params\.\w+)\s*\)/g)].find((q) => !dela.has([...resto.slice(0, q.index).matchAll(/\b(\w+)(?:\(\))?\s*\.from\(/g)].at(-1)?.[1])); if (usos > nega || !por || CARGO.test(x.corpo)) continue;
    r.push([f, le(f).indexOf(por[0], x.i), v]);
  }
  return r;
}

/** O filtro do dono usa um campo que o próprio tipo diz que pode faltar. O Prisma ignora filtro vazio e devolve o registro de qualquer um. */
function filtroQueSome({ de, le, fn }) {
  const r = [], tipos = new Map();
  for (const f of de(/\.[mc]?tsx?$/)) for (const m of le(f).matchAll(/\b(?:interface|type)\s+([A-Z]\w+)[^{;]{0,80}\{[^}]*(?:userId|ownerId|tenantId|orgId|teamId|accountId|customerId|clinicId)\?\s*:/g)) if (!tipos.has(m[1])) tipos.set(m[1], f);
  if (!tipos.size) return r;
  for (const f of de(/\.[mc]?tsx?$/)) { const s = le(f); if (!/prisma/i.test(s)) continue;
    for (const x of fn(f)) for (const [, p, tipo] of x.args.matchAll(/(\w+)\s*:\s*([A-Z]\w+)/g)) {
      const g = tipos.get(tipo); if (!g) continue;
      const corpoTipo = le(g).slice(le(g).search(new RegExp(`\\b(?:interface|type)\\s+${tipo}\\b`))).slice(0, 1200).split(/\n\}/)[0];
      for (const [, k] of corpoTipo.matchAll(/^\s*(\w*(?:userId|ownerId|tenantId|orgId|teamId|accountId|customerId|clinicId))\?\s*:/gm)) { const u = new RegExp(`\\b(\\w+)\\s*:\\s*${foge(p)}\\.${k}\\b`).exec(x.corpo); if (u && !new RegExp(`(?:!|throw[^;]*|if\\s*\\(\\s*)${foge(p)}\\.${k}\\b|${foge(p)}\\.${k}\\s*(?:\\?\\?|===?|!==?)`).test(x.corpo)) r.push([f, s.indexOf(u[0], x.i), `${p}.${k}`]); }
    } }
  return r;
}

const REGRAS = [
  ["espera", semEspera, ["A conferência de permissão é esperada antes de decidir", "The permission check is awaited before deciding"], (x) => [`\`${x}\` responde depois (async) e aqui falta o \`await\`: a condição vale sempre "sim" e qualquer pessoa passa.`, `\`${x}\` answers later (async) and the \`await\` is missing here: the condition is always true and anyone gets through.`]],
  ["ponto-no-endereco", pontoNoEndereco, ["Rota com ponto no endereço também passa pelo porteiro", "A route with a dot in its address also goes through the gatekeeper"], (x) => [`O \`matcher\` de ${x} pula endereço com ponto, e esta rota tem um e não confere nada sozinha. Confira o login dentro dela ou inclua \`/api/:path*\` no matcher.`, `The \`matcher\` in ${x} skips addresses with a dot, and this route has one and checks nothing itself. Check sign-in inside it or add \`/api/:path*\` to the matcher.`]],
  ["cargo-do-cadastro", cargoDoCadastro, ["O cargo não vem do cadastro que a pessoa edita", "The role does not come from a profile people can edit"], (x) => [`\`user_metadata.${x}\` é editado pela própria pessoa. Guarde numa tabela que só o servidor muda, ou em \`app_metadata\`.`, `\`user_metadata.${x}\` can be edited by the person. Keep it in a table only the server changes, or in \`app_metadata\`.`]],
  ["guarda-parada", guardaParada, ["A proteção que você escreveu está ligada", "The protection you wrote is switched on"], (x) => [`\`${x}\` existe e ninguém chama. Chame no ponto certo, ou apague se outra parte já faz isso.`, `\`${x}\` exists and nothing calls it. Call it where it belongs, or delete it if something else already does the job.`]],
  ["so-na-memoria", soNaMemoria, ["O que foi usado fica marcado no banco", "What was used is marked in the database"], (x) => [`\`${x}\` muda aqui e nunca é salvo: na próxima vez, vale de novo. Salve na mesma transação.`, `\`${x}\` changes here and is never saved: next time it works again. Save it in the same transaction.`]],
  ["conta-depois", contaDepois, ["O limite de usos aguenta dois pedidos ao mesmo tempo", "The usage limit holds up to two requests at once"], (x) => [`\`${x}\` é conferido antes e somado depois. Some com a condição junto: \`updateMany({ where: { id, ${x}: { lt: maximo } } })\` e recuse se mudou zero linhas.`, `\`${x}\` is checked first and added later. Add with the condition in the same step: \`updateMany({ where: { id, ${x}: { lt: max } } })\` and refuse if zero rows changed.`]],
  ["area-sem-cargo", areaSemCargo, ["Toda área da administração confere o cargo", "Every admin area checks the role"], (x) => [`\`${x}\` pede login, mas não confere se a pessoa é da administração. Ponha a mesma conferência de cargo das outras.`, `\`${x}\` asks for sign-in but does not check the person is an admin. Add the same role check the others have.`]],
  ["rota-fora-do-grupo", rotaForaDoGrupo, ["Mudar pede o mesmo cargo que criar", "Changing asks for the same role as creating"], (x) => [`\`${x}\` ficou fora do grupo que confere o cargo, e outra rota do mesmo recurso está dentro. Mova para dentro ou confira no controller.`, `\`${x}\` was left outside the group that checks the role, while another route of the same resource is inside. Move it in or check in the controller.`]],
  ["campo-de-poder", campoDePoder, ["O próprio cadastro não muda cargo, plano nem saldo", "People cannot change their own role, plan or balance"], (x) => [`O formulário do cadastro aceita \`${x}\`. Liste só os campos que a pessoa pode mudar.`, `The profile form accepts \`${x}\`. List only the fields the person may change.`]],
  ["embaralhado-cru", embaralhadoCru, ["O código é embaralhado antes de procurar no banco", "The token is hashed before the lookup"], (x) => [`\`${x}\` guarda o valor embaralhado e aqui recebe o valor cru: nunca acha, e o que devia ser cancelado continua valendo.`, `\`${x}\` stores the hashed value and gets the raw one here: it never matches, and what should be cancelled keeps working.`]],
  ["irma-sem-conferir", irmaSemConferir, ["Quem abre o mesmo registro confere a mesma coisa", "Whoever opens the same record checks the same thing"], (x) => [`${x} abre o registro sem conferir se a pessoa pode, e outra função deste arquivo confere. Se é de propósito, aceite no arquivo de configuração.`, `${x} opens the record without checking the person may, and another function in this file does check. If on purpose, accept it in the config file.`]],
  ["nivel-sem-par", nivelSemPar, ["A tabela de níveis tem os nomes que existem", "The level table has the names that exist"], (x) => [`Falta \`${x}\` na tabela, e há nela um nome que não existe: a comparação cai no valor padrão. Use os mesmos nomes dos dois lados.`, `\`${x}\` is missing from the table, and it has a name that does not exist: the comparison falls back to the default. Use the same names on both sides.`]],
  ["assinatura-cortada", assinaturaCortada, ["A assinatura é comparada inteira", "The signature is compared in full"], (x) => [`O valor certo é cortado no tamanho de \`${x}\`, que vem de fora: vazio passa. Compare os dois inteiros e recuse tamanho diferente.`, `The right value is cut to the length of \`${x}\`, which comes from outside: empty passes. Compare both in full and refuse a different length.`]],
  ["existe-nao-basta", existeNaoBasta, ["O número que vem do formulário é da mesma equipe", "An id from the form belongs to the same team"], (x) => [`Só se confere que o registro existe (${x}). Filtre também pela equipe ou pelo dono: \`Rule::exists(...)->where(...)\`.`, `Only existence is checked (${x}). Filter by team or owner too: \`Rule::exists(...)->where(...)\`.`]],
  ["libera-antes", liberaAntes, ["O administrador de uma equipe não manda nas outras", "One team's admin has no power over the others"], (x) => [`\`before()\` responde sim antes de comparar \`${x}\`. Compare a equipe ali também.`, `\`before()\` says yes before comparing \`${x}\`. Compare the team there too.`]],
  ["sabe-e-nao-usa", sabeENaoUsa, ["Quem pede é comparado com o dono do registro", "The requester is compared with the record owner"], (x) => [`A função sabe quem é (\`${x}\`), abre o registro pelo número do endereço com a chave que ignora as travas do banco, e nunca compara os dois. Filtre também pelo dono.`, `The function knows who is asking (\`${x}\`), opens the record by the id in the address with the key that skips database locks, and never compares them. Filter by owner too.`]],
  ["filtro-que-some", filtroQueSome, ["O filtro do dono nunca fica vazio", "The owner filter is never empty"], (x) => [`\`${x}\` pode faltar, e o Prisma ignora filtro vazio: devolve o registro de qualquer pessoa. Torne obrigatório ou recuse quando faltar.`, `\`${x}\` may be missing, and Prisma ignores an empty filter: it returns anyone's record. Make it required or refuse when missing.`]],
];
const TODAS = [...REGRAS, ...NEGOCIO, ...ACORDOS];
export const LOGICA = TODAS.map(([id]) => id);

export function logica(proj, cfg, rel) {
  const aceito = cfg.aceitos ?? {}, vale = proj.arquivos.filter((f) => !DE_TESTE.test(f) && !/\.min\.js$|(^|\/)(?:vendor|third_party|generated|__generated__)\//.test(f) && /\.(?:[mc]?[jt]sx?|vue|svelte|astro|py|php|rb|sql|prisma)$/.test(f)), limpos = new Map(), listas = new Map();
  const le = (f) => { if (!limpos.has(f)) { const s = proj.le(f); limpos.set(f, s && s.length <= MAX ? semComentario(semAula(s, f), f) : ""); } return limpos.get(f); };
  const de = (re) => { const k = String(re); if (!listas.has(k)) listas.set(k, vale.filter((f) => re.test(f))); return listas.get(k); };
  const feitas = new Map(), fn = (f) => { if (!feitas.has(f)) feitas.set(f, funcoes(le(f), f)); return feitas.get(f); };
  /** Quantas vezes cada nome aparece no projeto inteiro, numa passada só. */
  const conta = (nomes) => { const n = new Map(nomes.map((x) => [x, 0])); for (const f of vale) for (const [w] of le(f).matchAll(/[A-Za-z_]\w{4,}/g)) if (n.has(w)) n.set(w, n.get(w) + 1); return n; };
  const guarda = new Map(), memo = {}; let certas = 0;
  for (const [id, acha, item, conserto] of vale.length ? TODAS : []) {
    let maus = []; try { maus = acha({ de, le, tudo: vale, fn, conta, guarda, memo }).filter(([f]) => !aceito[id] && !aceito[`${id}:${f}`]); } catch (e) { rel.nota(t("Lógica", "Logic"), id, t(...item), "avisa", t("não deu para conferir", "could not be checked"), t(`A regra parou no meio: ${String(e?.message ?? e).slice(0, 120)}. Conte para nós com um exemplo.`, `The rule stopped halfway: ${String(e?.message ?? e).slice(0, 120)}. Please report it with an example.`), true); continue; }
    if (!maus.length) { certas++; continue; }
    const vistos = new Set();
    for (const [f, i, x] of maus.slice(0, 20)) { const l = linhaDe(le(f), Math.max(0, i)); if (vistos.has(`${f}:${l}`)) continue; vistos.add(`${f}:${l}`); rel.nota(t("Lógica", "Logic"), id, t(...item), "avisa", `${f}:${l}`, t(...conserto(x))).em([f]); }
  }
  if (certas && vale.length) rel.nota(t("Lógica", "Logic"), "logica", t(`Partes do projeto que se contradizem: ${certas} conferências sem achar`, `Parts of the project that contradict each other: ${certas} checks, none found`), "ok");
}
