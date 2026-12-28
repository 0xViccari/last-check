// Descuidos de configuração na nuvem que a IA deixa para trás: Supabase, Cloudflare e Vercel. Cada um só acusa com a prova escrita
// no arquivo, e tem o par certo em testes/lote-do-relatorio.test.mjs.
import path from "node:path";
import { semComentario } from "./base.mjs";
import { segredosEm } from "./segredos.mjs";

/** Tira o corpo de função e de bloco (`$$ ... $$`): o ponto e vírgula de dentro não separa comando. */
function semCorpo(sql) {
  let saida = "", i = 0;
  for (const re = /\$\w{0,40}\$/g; ;) {
    re.lastIndex = i; const m = re.exec(sql); if (!m) break;
    const f = sql.indexOf(m[0], m.index + m[0].length); if (f < 0) break;
    saida += `${sql.slice(i, m.index)}''`; i = f + m[0].length;
  }
  return saida + sql.slice(i);
}
/** Nome de tabela ou visão em `public`. Com outro esquema na frente, não casa: ele não fica à mostra. */
const NOME = String.raw`(?:"?public"?\.)?"?([a-z_]\w{0,100})"?(?!\s*\.|\w)`;
const LIGA = /security_invoker\s*(?:=\s*'?(?:true|on|1|yes)\b|[,)]|$)/i;
const CRIA = new RegExp(String.raw`^create\s+(?:or\s+replace\s+)?(?:recursive\s+)?view\s+(?:if\s+not\s+exists\s+)?${NOME}([\s\S]*)$`, "i");
const MUDA_VISAO = new RegExp(String.raw`^alter\s+view\s+(?:if\s+exists\s+)?${NOME}([\s\S]{0,1000})$`, "i");
const ACESSO = new RegExp(String.raw`^(grant|revoke)\s+[\s\S]{1,200}?\son\s+(?:table\s+)?${NOME}\s+(?:to|from)\s+([\s\S]{1,300})$`, "i");
const POLITICA = new RegExp(String.raw`create\s+policy\s+(?:"[^"]{1,200}"|[^\s"]{1,200})\s+on\s+${NOME}([^;]{0,2000})`, "gi");
const LE_DE = new RegExp(String.raw`\b(?:from|join)\s+(?:only\s+)?${NOME}`, "gi");

/**
 * Visão em `public` sem `security_invoker` lê com o poder de quem a criou, e a RLS da tabela não vale para ela. É a "Security Definer View"
 * do supabase/splinter, aqui pela leitura das migrações. Só acusa quando ela lê direto uma tabela que o projeto fechou com RLS.
 * Devolve [[visão, [tabelas]]].
 */
export function visaoAberta(sql, comRls) {
  if (!/\bview\b/i.test(sql) || /execute[^;]{0,400}security_invoker/i.test(sql)) return []; // liga num laço: o nome não fica escrito
  const limpa = semCorpo(sql), visoes = new Map(), dada = new Set(); let fechado = false;
  // Tabela que qualquer um já pode ler não perde nada com a visão aberta.
  const livres = new Set([...limpa.matchAll(POLITICA)].filter((m) => /using\s*\(\s*true\s*\)/i.test(m[2]) && !/for\s+(?:insert|update|delete)/i.test(m[2]) && !/to\s+"?service_role/i.test(m[2])).map((m) => m[1].toLowerCase()));
  for (const bruto of limpa.split(";")) {
    const c = bruto.trim(); let m;
    if ((m = CRIA.exec(c))) {
      const as = m[2].search(/\bas\b/i);
      if (as >= 0) visoes.set(m[1].toLowerCase(), { trava: LIGA.test(m[2].slice(0, as)), corpo: m[2].slice(as + 2) }); // recriar sem dizer de novo apaga a opção
    } else if ((m = MUDA_VISAO.exec(c))) {
      const n = m[1].toLowerCase(), v = visoes.get(n); if (!v) continue;
      if (/security_invoker/i.test(m[2])) v.trava = /\bset\s*\(/i.test(m[2]) && LIGA.test(m[2]);
      const novo = /\brename\s+to\s+"?(\w+)/i.exec(m[2])?.[1].toLowerCase(), sai = /\bset\s+schema\s+"?(\w+)/i.exec(m[2])?.[1].toLowerCase();
      if (novo || (sai && sai !== "public")) { visoes.delete(n); if (novo) visoes.set(novo, v); }
    } else if ((m = /^drop\s+view\s+(?:if\s+exists\s+)?([\s\S]{1,1000})$/i.exec(c))) {
      for (const n of m[1].split(",")) visoes.delete(n.trim().replace(/^"?public"?\./i, "").replace(/"/g, "").split(/\s/)[0].toLowerCase());
    } else if (/^alter\s+default\s+privileges\b[\s\S]{0,300}\brevoke\b/i.test(c) || /^revoke\b[\s\S]{0,200}\bon\s+all\s+tables\s+in\s+schema\s+"?public\b[\s\S]{0,200}\bauthenticated\b/i.test(c)) { fechado = true; dada.clear(); }
    else if ((m = ACESSO.exec(c))) {
      const n = m[2].toLowerCase(), v = visoes.get(n), da = /^grant$/i.test(m[1]);
      if (da && /\b(?:anon|authenticated|public)\b/i.test(m[3])) { dada.add(n); if (v) v.fechada = false; }
      if (!da && /\bauthenticated\b/i.test(m[3])) { dada.delete(n); if (v) v.fechada = true; } // tirar só do "anon" ainda deixa qualquer conta ler tudo
    }
  }
  return [...visoes].flatMap(([n, v]) => {
    if (v.trava || v.fechada || (fechado && !dada.has(n)) || /publi[ck]|public[ao]/i.test(n)) return []; // o nome já diz que é para todos
    if (/\bauth\s*\.|current_setting\s*\(/i.test(v.corpo)) return []; // confere a pessoa ela mesma
    if (/^\s*\(?\s*select\s+(?:count|sum|avg|min|max|coalesce|round)\s*\(/i.test(v.corpo) && !/\bgroup\s+by\b/i.test(v.corpo)) return []; // um total só, sem linha de ninguém
    const le = [...new Set([...v.corpo.matchAll(LE_DE)].map((x) => x[1].toLowerCase()))].filter((x) => comRls.has(x) && !livres.has(x));
    return le.length ? [[n, le]] : [];
  });
}

/** Palavras que dizem "aqui se confere alguém". Basta uma: na dúvida, não acusa. */
const CONFERE = /headers\s*\.\s*get\(\s*["'`](?!content-type|origin|user-agent|referer|accept|host\b|x-forwarded|x-real-ip|cf-)|\breq(?:uest)?\.headers\b(?!\s*\.\s*(?:get|has)\()|token|secret|senha|passw|signature|assinatura|captcha|turnstile|nonce|hmac|jwt|rate_?limit|getUser|getClaims|getSession|verif|autoriz|authoriz/i;
const MUDA = /\.\s*(?:update|upsert|delete)\s*\(|\.auth\s*\.\s*admin\s*\./;
/**
 * Função do Supabase com `verify_jwt = false`, a chave que passa por cima da RLS e nenhuma conferência no código: qualquer pessoa com o
 * endereço muda o banco. Desligar o `verify_jwt` é normal; o problema é não pôr nada no lugar. Aviso de pagamento tem regra própria.
 * Devolve [[função, arquivo]].
 */
export function funcaoSemPorta(proj, vale) {
  const maus = [], tem = new Set(vale);
  for (const f of vale.filter((x) => /(^|\/)supabase\/config\.toml$/.test(x))) {
    const base = f.slice(0, -"config.toml".length), secoes = new Map(); let em = null;
    for (const l of proj.le(f).split(/\r?\n/)) {
      const s = /^\s*\[([^\]]*)\]/.exec(l);
      if (s) { const n = /^functions\."?([\w-]+)"?$/.exec(s[1].trim())?.[1]; em = n ? secoes.get(n) ?? {} : null; if (n) secoes.set(n, em); continue; }
      const m = em && /^\s*(verify_jwt|enabled|entrypoint)\s*=\s*"?([^"#\s]+)/.exec(l); if (m) em[m[1]] = m[2];
    }
    for (const [n, c] of secoes) {
      if (c.verify_jwt !== "false" || c.enabled === "false" || /hook|callback|notif|ipn|aviso/i.test(n)) continue;
      const alvo = [c.entrypoint && path.posix.join(base, c.entrypoint), ...["ts", "js", "tsx", "mjs"].map((e) => `${base}functions/${n}/index.${e}`)].find((x) => x && tem.has(x));
      if (!alvo) continue;
      const s = semComentario(proj.le(alvo), alvo), pasta = path.posix.dirname(alvo);
      const junto = [...s.matchAll(/(?:from|import)\s*\(?\s*["'](\.[^"'\n]{1,200})["']/g)].slice(0, 30).map((m) => path.posix.join(pasta, m[1]));
      const lidos = junto.map((x) => (tem.has(x) ? semComentario(proj.le(x), x) : ""));
      if (lidos.some((x) => !x)) continue; // traz de um arquivo que não vi: pode conferir lá
      // O nome da chave do próprio Supabase e a lista de cabeçalhos do CORS não são conferência.
      const tudo = [s, ...lidos].join("\n"), semRuido = tudo.replace(/SUPABASE_\w+/g, "").replace(/access-control-allow-headers["'`]?\s*[:,]\s*["'`][^"'`\n]{0,400}["'`]/gi, "");
      if (/SUPABASE_(?:SERVICE_ROLE_KEY|SECRET_KEYS?)\b/.test(tudo) && MUDA.test(tudo) && !CONFERE.test(semRuido)) maus.push([n, alvo]);
    }
  }
  return maus;
}

/** `**` aceita imagem de qualquer site: um estranho usa o seu servidor para tratar as dele, e isso entra na sua conta. */
export const imagemDeFora = (s) => /\bremotePatterns\b/.test(s) && /\bhostname\s*:\s*["'`]\*\*?["'`]/.test(s) && !/\bunoptimized\s*:\s*true|\bloader(?:File)?\s*:|\boutput\s*:\s*["'`]export/.test(s);

const NOME_SECRETO = /(?:^|_)(?:SECRET|PASSWORD|PASSWD|SENHA|PRIVATE_KEY|SECRET_KEY|SERVICE_ROLE(?:_KEY)?|(?:API|AUTH|ACCESS|BOT|ADMIN|BEARER|REFRESH|SIGNING|ENCRYPTION|JWT|SESSION)_?(?:KEY|TOKEN|SECRET))$/i;
const E_PUBLICO = /PUBLIC|PUBLISHABLE|SITE_?KEY|ANON|CLIENT|DSN/i;
/** Parece chave de verdade: comprida, misturada, sem palavra de exemplo nem começo de chave que nasceu pública. */
const pareceChave = (v) => /^[\w+/=.:@!#%^&*~-]{20,}$/.test(v) && /\d/.test(v) && /[a-z]/i.test(v) && new Set(v).size >= 12 && !/exemplo|example|placeholder|xxxx|changeme|your[-_]|sua[-_]|dummy|fake|test[-_]|1234567890/i.test(v) && !/^(?:pk[_.]|phc_|pub|AIza|sb_publishable_|https?:|0x)/i.test(v) && !(v.startsWith("eyJ") && !segredosEm(v).length);
const DE_CASA = /^(?:dev|development|local|test|teste)$/i;
/** Em qual chave do JSON mora o que está na posição `i`: volta contando as chaves até a que ainda está aberta. */
function dentroDe(s, i) {
  for (let nivel = 0, j = i - 1; j >= 0 && j > i - 20_000; j--) {
    if (s[j] === "}") nivel++;
    else if (s[j] === "{" && !nivel--) return /"([\w-]+)"\s*:\s*$/.exec(s.slice(Math.max(0, j - 100), j))?.[1] ?? "";
  }
  return "";
}
/** O que está em `[vars]` do wrangler vai para o git e aparece no painel. Devolve só os nomes, nunca o valor. */
export function segredoNoWrangler(texto, f) {
  const pares = [];
  if (f.endsWith(".toml")) {
    let vale = false;
    for (const l of texto.split(/\r?\n/)) {
      const s = /^\s*\[+([^\]]*)\]/.exec(l);
      if (s) { const m = /^(?:env\.([\w-]+)\.)?vars$/.exec(s[1].replace(/["\s]/g, "")); vale = !!m && !DE_CASA.test(m[1] ?? ""); continue; }
      const junto = /^\s*vars\s*=\s*\{(.{0,4000})\}/.exec(l)?.[1];
      if (junto) for (const m of junto.matchAll(/(\w+)"?\s*=\s*"([^"]*)"/g)) pares.push([m[1], m[2]]);
      else if (vale) { const m = /^\s*"?(\w+)"?\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(l); if (m) pares.push([m[1], m[2] ?? m[3]]); }
    }
  } else {
    const s = texto.replace(/^[ \t]*\/\/.*$/gm, "");
    for (const m of s.matchAll(/"vars"\s*:\s*\{([^{}]{0,20000})/g)) if (!DE_CASA.test(dentroDe(s, m.index))) for (const p of m[1].matchAll(/"(\w+)"\s*:\s*"([^"\n]*)"/g)) pares.push([p[1], p[2]]);
  }
  // O que tem formato conhecido já trava em "chave escrita nos arquivos": dizer duas vezes confunde.
  return [...new Set(pares.filter(([n, v]) => NOME_SECRETO.test(n) && !E_PUBLICO.test(n) && pareceChave(v) && !segredosEm(v).length).map(([n]) => n))];
}
