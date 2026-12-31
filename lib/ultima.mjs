import { chamadas, NO_SERVIDOR } from "./acesso.mjs";
import { DE_TESTE, semAula, semComentario, t } from "./base.mjs";
import { botaoBaixo, dadoDeExemplo, noMapaEEscondida, pessoaNoRegistro, prazoVencido, zoomTravado } from "./de-perto.mjs";
import { nodePrometido, novoDemais } from "./node-antigo.mjs";
import { cpfValido } from "./pessoas.mjs";
import { linhaDe } from "./trechos.mjs";

/** A última olhada: o que uma pessoa com calma veria no projeto inteiro na véspera de publicar. */
const JUNTO = () => t("O que vai junto", "What ships along"), CONFIG = () => t("Configuração", "Configuration"), ACHAVEL = () => t("Achável (busca e IA)", "Discoverable (search & AI)");
const TEXTO = () => t("Aparência (visual e celular)", "Appearance (visual & mobile)");
const MAX = 3_000_000;

const CAMPO = /^["'`]?(?:.*[_\s])?(cpf|rg|telefone|celular|whats(?:app)?|fone|phone|mobile|e-?mail|nascimento|birth\w*|endere[cç]o|address|cep|ssn|diagn[oó]stico|prontu[aá]rio)["'`]?$/i;
const EMAIL = /[\w.+-]+@(?!(?:[\w-]+\.)*(?:example|exemplo|test|teste|localhost|invalid|email|dominio|domain)\b)[\w-]+(?:\.[\w-]+)+/gi, CPF = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, FONE = /(?:\+?55\s?)?\(?\b\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/g;
const FALSO = /(^|\/)(?:seeds?|seeders?|fixtures?|factories|mocks?|demo|exemplos?|examples?|samples?|fake|dummy|i18n|locales?)(?:[/._-]|$)|\bseed\b/i;
/** Quantas pessoas de verdade a tabela tem: linha com CPF, telefone ou e-mail dentro de um arquivo que diz ter esses campos. */
function pessoasNaTabela(linhas) {
  let n = 0, cpf = false;
  for (const l of linhas.slice(0, 5000)) { const c = l.match(CPF) ?? []; if (c.some(cpfValido)) cpf = true; if (c.length || (l.match(EMAIL) ?? []).length || (l.match(FONE) ?? []).length) n++; }
  return { n, cpf };
}
/** Planilha ou cópia de banco com gente dentro. O modelo vazio, o dado inventado de exemplo e a lista só de empresas ficam de fora. */
export function gente(s, f) {
  if (/\.(?:csv|tsv)$/i.test(f)) {
    const linhas = s.split(/\r?\n/), cab = linhas[0].split(/[;,\t]/).map((x) => x.trim().replace(/^["']|["']$/g, "")); if (!cab.some((c) => CAMPO.test(c))) return null;
    const r = pessoasNaTabela(linhas.slice(1)); return r.n >= 2 ? r : null;
  }
  if (/\.(?:sql|dump|bak)$/i.test(f)) {
    let n = 0, cpf = false;
    for (const m of [...s.matchAll(/\b(?:COPY|INSERT\s+(?:IGNORE\s+)?INTO)\s+[\w."`[\]]+\s*\(([^()]{3,2000})\)/gi)].slice(0, 200)) {
      if (!m[1].split(",").some((c) => CAMPO.test(c.trim()))) continue;
      const resto = s.slice(m.index + m[0].length, m.index + m[0].length + 200_000), fim = /^COPY/i.test(m[0]) ? resto.search(/^\\\./m) : resto.search(/;\s*(?:\r?\n|$)/), r = pessoasNaTabela(resto.slice(0, fim < 0 ? undefined : fim).split(/\r?\n|\)\s*,\s*\(/)); n += r.n; cpf ||= r.cpf;
    }
    /** O `mysqldump` não repete o nome das colunas: valem as linhas em que CPF, telefone e e-mail aparecem juntos. */
    if (n < 2) for (const m of [...s.matchAll(/\bINSERT\s+INTO\s+[\w."`[\]]+\s+VALUES\s*(?=\()/gi)].slice(0, 200)) {
      const resto = s.slice(m.index + m[0].length, m.index + m[0].length + 200_000), fim = resto.search(/;\s*(?:\r?\n|$)/);
      for (const l of resto.slice(0, fim < 0 ? undefined : fim).split(/\)\s*,\s*\(/).slice(0, 5000)) { const c = l.match(CPF) ?? []; if ((c.length > 0) + ((l.match(EMAIL) ?? []).length > 0) + (/\(\d{2}\)\s?9?\d{4}-?\d{4}/.test(l) ? 1 : 0) >= 2) { n++; if (c.some(cpfValido)) cpf = true; } }
    }
    return n >= 2 ? { n, cpf } : null;
  }
  if (/\.(?:json|ndjson|jsonl)$/i.test(f) && s.length < 1_000_000) {
    const n = Math.max(...["cpf", "telefone", "celular", "phone", "email"].map((c) => (s.match(new RegExp(`"${c}"\\s*:\\s*"[^"\\n]{6,}"`, "gi")) ?? []).filter((x) => { const v = x.slice(x.indexOf(":")); return (v.match(CPF) ?? v.match(EMAIL) ?? v.match(FONE)) !== null; }).length));
    return n >= 3 && /"(?:nome|name|cliente|paciente|aluno|customer)\w*"\s*:/i.test(s) ? { n, cpf: false } : null;
  }
  return null;
}
/** Gravação da aba Rede do navegador: leva o login de quem gravou. */
export const gravacao = (s, f) => /\.har$/i.test(f) && /"name"\s*:\s*"(?:authorization|cookie|set-cookie|x-refresh-token|apikey)"\s*,\s*"value"\s*:\s*"[^"]{8,}/i.test(s);
/** Registro que o servidor escreveu: caminho de pasta, consulta e às vezes dado de cliente. */
export const registro = (s, f) => /(?:^|\/)(?:error(?:_log|s)?|erros?|debug|access|php_errors?|laravel|npm-debug|yarn-error|server|servidor|app|producao|production)(?:[-_.]\d[\d-]*)?(?:\.log(?:\.\d+)?|_log)$/i.test(f) && s.trim().split("\n").length >= 2;

/** Pede para o Google esconder o site inteiro pelo cabeçalho da hospedagem: a página parece certa, e some da busca. */
export function semBuscaNoCabecalho(proj, le) {
  const r = [], poe = (f, s, i) => r.push(`${f}:${linhaDe(s, i)}`), NAO = /x-robots-tag["']?\s*[:=,]?\s*(?:["']?value["']?\s*[:=]\s*)?["']?[^"'\n]{0,40}\b(?:noindex|none)\b/i;
  for (const f of proj.arquivos) {
    if (DE_TESTE.test(f)) continue;
    if (/(^|\/)_headers$/.test(f)) { const s = le(f); let dono = ""; for (const m of s.matchAll(/^([ \t]*)(\S[^\n]*)$/gm)) { if (!m[1]) dono = m[2].trim(); else if (/^(?:https?:\/\/(?![^/]*(?:pages\.dev|workers\.dev|netlify\.app))[^/]+)?\/\*$/.test(dono) && NAO.test(m[2])) poe(f, s, m.index); } }
    else if (/(^|\/)netlify\.toml$/.test(f)) { const s = le(f); for (const b of s.split(/(?=^[ \t]*\[\[)/m)) if (/^[ \t]*\[\[headers\]\]/.test(b) && /^[ \t]*for\s*=\s*["']\/\*["']/m.test(b) && NAO.test(b)) poe(f, s, s.indexOf(b) + b.search(/x-robots-tag/i)); }
    else if (/(^|\/)vercel\.json$/.test(f)) { const j = proj.json(f), s = le(f); for (const h of [j?.headers].flat()) if (/^\/(?:\(\.\*\)|:path\*|\(\?:?\.\*\)|\.\*)$/.test(h?.source ?? "") && !h.has && !h.missing && [h.headers].flat().some((x) => /^x-robots-tag$/i.test(x?.key ?? "") && /noindex|none/i.test(x?.value ?? ""))) poe(f, s, Math.max(0, s.search(/x-robots-tag/i))); }
    else if (/(^|\/)next\.config\.\w+$/.test(f)) { const s = le(f); for (const m of s.matchAll(/\bsource\s*:\s*["'`]\/(?:\(\.\*\)|:path\*|:path\(\.\*\))["'`]([^]{0,3000}?)(?=\bsource\s*:|$)/g)) { const i = m[1].search(/x-robots-tag/i); if (i >= 0 && /^x-robots-tag["'`]\s*,\s*value\s*:\s*["'`][^"'`\n]*\b(?:noindex|none)\b/i.test(m[1].slice(i)) && !/VERCEL_ENV|NODE_ENV|\bhas\s*:/.test(m[1].slice(Math.max(0, i - 300), i + 200))) poe(f, s, m.index); } }
    else if (/(^|\/)\.htaccess$/.test(f)) { const s = le(f), i = s.search(/^[ \t]*Header\s+(?:always\s+)?set\s+X-Robots-Tag\s+["'][^"'\n]*noindex/im); if (i >= 0 && !/<(?:Files|FilesMatch|If|Location)[^>]*>[^<]*$/i.test(s.slice(0, i))) poe(f, s, i); }
    else if (/(^|\/)(?:src\/)?app\/layout\.[jt]sx?$/.test(f)) { const s = le(f), m = /\brobots\s*:\s*(?:\{[^{}]{0,200}\bindex\s*:\s*false|["'][^"'\n]*noindex)/.exec(s); if (m && !/process\.env|VERCEL_ENV|isProd|producao/.test(s.slice(Math.max(0, m.index - 200), m.index + 200))) poe(f, s, m.index); }
  }
  return r;
}

/** Sistema só da equipe: tem login, o site inteiro pede para ficar fora da busca e a entrada só manda para dentro. */
export function pareceInterno(proj, quem) {
  if (!quem.login || proj.arquivos.some((f) => /\.html?$/i.test(f) && !DE_TESTE.test(f))) return false;
  const casa = proj.arquivos.find((f) => /^(?:src\/)?app\/(?:\([\w-]+\)\/)?page\.[jt]sx?$/.test(f)), s = casa ? proj.le(casa) : ""; if (!/\bredirect\s*\(/.test(s) || /<(?:main|section|h1|header)\b/.test(s)) return false;
  return semBuscaNoCabecalho(proj, (f) => proj.le(f)).length > 0;
}

const NOME_MODELO = /^(?:create next app|vite(?:\s*\+\s*\w+)+|react app|nuxt(?: app)?|astro(?: basics)?|remix app|sveltekit app|my app|v0 app|lovable app)$/i;
/** O título que veio com o modelo, escrito em código (`metadata`, `useHead`). */
export const tituloDoModelo = (s, f) => { if (!/(^|\/)(?:layout|page|_app|root|app|nuxt\.config|\+layout)\.(?:[jt]sx?|vue|svelte)$/i.test(f)) return null; const m = /\btitle\s*:\s*(?:\{\s*default\s*:\s*)?["'`]([^"'`\n]{3,40})["'`]/.exec(s); return m && NOME_MODELO.test(m[1].trim()) ? [linhaDe(s, m.index), m[1]] : null; };

/** Todas as variáveis do servidor numa resposta. */
export function ambienteNaResposta(s, f) {
  if (/\.php$/.test(f)) { const m = /\bphpinfo\s*\(\s*\)|\b(?:print_r|var_dump|json_encode)\s*\(\s*\$_(?:ENV|SERVER)\s*[,)]|\bjson_encode\s*\(\s*getenv\s*\(\s*\)/.exec(s); return m ? linhaDe(s, m.index) : 0; }
  if (/\.py$/.test(f)) { const m = /\breturn\b[^\n]{0,200}(?:dict\(\s*os\.environ\s*\)|\bos\.environ\b(?!\s*[.[]))/.exec(s); return m && /@\w+\.(?:route|get|post)\s*\(/.test(s) ? linhaDe(s, m.index) : 0; }
  if (!/\.[mc]?[jt]sx?$/.test(f)) return 0;
  for (const m of [...s.matchAll(/(?:\.(?:json|send|end)|\bnew\s+(?:Next)?Response)\s*\(/g)].slice(0, 200)) { const i = s.slice(m.index, m.index + 600).search(/\bprocess\.env\b(?!\s*(?:\??\.|\[))/), c = i < 0 ? "" : s.slice(m.index, m.index + i); if (c && !/;\s*\n/.test(c)) return linhaDe(s, m.index + i); }
  const solto = /\breturn\s*\{[^{};]{0,300}\bprocess\.env\b(?!\s*(?:\??\.|\[))/.exec(s); return solto && /\.(?:get|post|all|route)\s*\(\s*["'`]\//.test(s) && !/\benv\s*:\s*$/.test(solto[0].slice(0, -11)) ? linhaDe(s, solto.index) : 0;
}

const DE_LOGIN = /^[\w-]*(?:sess(?:ao|ion)?|auth|token|jwt|\bsid\b|login)[\w-]*$/i;
/** O cookie de quem entrou sem `httpOnly`: qualquer script da página o lê. */
export function cookieAoAlcance(s, f) {
  const nome = (c) => /\(\s*(?:\{\s*name\s*:\s*)?["'`]([\w-]{2,40})["'`]/.exec(c.slice(0, 80))?.[1] ?? "";
  if (/\.py$/.test(f)) { const c = chamadas(s, /\.set_cookie\s*\(/g).find((x) => DE_LOGIN.test(/\(\s*(?:key\s*=\s*)?["'](\w[\w-]*)["']/.exec(x)?.[1] ?? "") && !/csrf|xsrf/i.test(x.slice(0, 60)) && !/httponly\s*=\s*(?!False)|\*\*/i.test(x)); return c ? linhaDe(s, s.indexOf(c)) : 0; }
  if (/\.php$/.test(f)) { const no = /["'](?:session\.cookie_)?httponly["']\s*(?:=>|,)\s*(?:false\b|0\b|["'](?:0|off|false)?["'])/i.exec(s); if (no) return linhaDe(s, no.index); if (/cookie_httponly["']?\s*(?:,|=>|=)\s*["']?(?:1|true|on)/i.test(s)) return 0; const c = chamadas(s, /(?<![\w>$])setcookie\s*\(/g).find((x) => DE_LOGIN.test(nome(x)) && !/csrf|xsrf/i.test(x.slice(0, 60)) && !/httponly["']\s*=>\s*true/i.test(x) && !/,\s*true\s*\)\s*$/i.test(x) && !/,\s*(?:time\(\)\s*-|1\s*[,)])|["']["']\s*,/.test(x) && !/,\s*\$\w+\s*\)$/.test(x)); return c ? linhaDe(s, s.indexOf(c)) : 0; }
  if (!/\.[mc]?[jt]sx?$/.test(f) || /^[ \t]*["']use client["']/m.test(s.slice(0, 500))) return 0;
  const c = chamadas(s, /(?:(?<=\bcookies\(\)\)?|\b(?:cookies|res|reply|response|cookieStore))\.(?:set|cookie|setCookie)|\bsetCookie)\s*\(/g).find((x) => {
    const n = x.startsWith("setCookie") && /^setCookie\s*\(\s*\w+\s*,/.test(x) ? /,\s*["'`]([\w-]{2,40})["'`]/.exec(x)?.[1] ?? "" : nome(x);
    return DE_LOGIN.test(n) && !/csrf|xsrf|theme|tema/i.test(n) && !/httponly/i.test(x) && !/\.\.\./.test(x) && !/,\s*[a-zA-Z_$][\w$.]*(?:\([^()]*\))?\s*,?\s*\)?\s*$/.test(x.replace(/^[^(]*\(\s*(?:\w+\s*,\s*)?["'`][^"'`]*["'`]\s*,\s*(?:[^,{}()]|\([^()]*\))*/, "")) && !/["'`]\s*,\s*["'`]{2}\s*[,)]/.test(x);
  });
  return c ? linhaDe(s, s.indexOf(c)) : 0;
}

/** Modo de quem está programando, ligado no que vai ao ar. */
export function depuracao(s, f) {
  const m = /\.py$/.test(f) ? /\b(?:FastAPI|Starlette|Litestar|Quart)\s*\([^()]{0,400}\bdebug\s*=\s*True\b/.exec(s)
    : /\.php$/.test(f) ? /\bini_set\s*\(\s*["']display_(?:startup_)?errors["']\s*,\s*(?:["'](?:1|on|true)["']|1|true)\s*\)|\bdefine\s*\(\s*["']WP_DEBUG["']\s*,\s*true\s*\)/i.exec(s)
      : /(^|\/)(?:Dockerfile[\w.-]*|(?:docker-)?compose(?!.*(?:dev|local|override))[\w.-]*\.ya?ml|fly\.toml|render\.yaml|app\.yaml)$/i.test(f) && !/dev|local/i.test(f) ? /\b(?:APP_DEBUG|FLASK_DEBUG|DJANGO_DEBUG)["']?\s*[=:]\s*["']?(?:true|1)\b|\bNODE_ENV["']?\s*[=:]\s*["']?development\b|\bASPNETCORE_ENVIRONMENT["']?\s*[=:]\s*["']?Development\b/i.exec(s) : null;
  return m && !/if\s*\([^)]*(?:local|dev|debug)[^)]*\)\s*\{?\s*$/i.test(s.slice(Math.max(0, m.index - 120), m.index)) ? linhaDe(s, m.index) : 0;
}
/** O programa roda como administrador dentro do contêiner. Só quando a última etapa é uma linguagem: nginx, banco e imagem pronta cuidam disso sozinhos. */
export function dockerRaiz(s, f) {
  if (!/(^|\/)(?:Dockerfile(?:\.(?:prod|production|web|api|app))?|[\w-]+\.Dockerfile)$/i.test(f) || /(^|\/)\.devcontainer\//.test(f)) return 0;
  const i = [...s.matchAll(/^[ \t]*FROM\s+(?:--platform=\S+\s+)?(\S+)/gim)].at(-1); if (!i) return 0;
  const fim = s.slice(i.index), usuario = [...fim.matchAll(/^[ \t]*USER\s+(\S+)/gim)].at(-1)?.[1] ?? "";
  if (!/^(?:docker\.io\/)?(?:library\/)?(?:node|python|ruby|php|openjdk|eclipse-temurin|oven\/bun|denoland\/deno|golang|rust)(?::|$)/i.test(i[1]) || /nonroot|rootless/i.test(i[1]) || !/^[ \t]*(?:CMD|ENTRYPOINT)\b/im.test(fim)) return 0;
  return /^(?:root|0)?(?::\w+)?$/i.test(usuario) && !/\b(?:gosu|su-exec|setpriv)\b/.test(fim) ? linhaDe(s, i.index + (fim.search(/^[ \t]*(?:CMD|ENTRYPOINT)\b/im))) : 0;
}

/** Letra que ninguém lê no celular. Número de contador, nota de rodapé de impressão e texto só para leitor de tela ficam de fora. */
export function letraMiuda(s, f) {
  if (/\.(?:css|scss|less)$/i.test(f)) { for (const m of s.matchAll(/([^{}]{1,300})\{([^{}]{0,3000})\}/g)) { const n = /(?:^|[;\s])font(?:-size)?\s*:[^;{}]*?(?<![\w.(+*/-])(\d*\.?\d+)(px|rem|em|pt)\b/i.exec(m[2]); if (!n) continue; const px = +n[1] * { px: 1, rem: 16, em: 16, pt: 1.333 }[n[2].toLowerCase()]; if (px >= 5 && px < (n[2] === "em" ? 8 : 10) && !/sr-only|print|badge|count|contador|sup\b|sub\b|icon|::|visually/i.test(m[1]) && !/@media[^{]*print[^{]*\{[^}]*$/i.test(s.slice(Math.max(0, m.index - 400), m.index))) return [linhaDe(s, m.index + m[1].length), `${n[1]}${n[2]}`]; } return null; }
  const m = /\bclass(?:Name)?=(?:["'`{][^"'`]{0,300}[\s"'`])?text-\[([1-9])px\]/.exec(s); return m && /\.(?:html?|[jt]sx|vue|svelte|astro|php)$/i.test(f) ? [linhaDe(s, m.index), `${m[1]}px`] : null;
}

const AQUI_FORA = /^(?:[a-z][\w+.-]*:|\/\/|#|\{|<|\$|%|\?|@)/i;
/** Link, foto ou estilo do próprio site que aponta para arquivo que não existe. Só em página pronta: em site gerado, o endereço nasce na publicação. */
export function quebrados(proj, paginas) {
  const tem = new Set([...proj.arquivos, ...proj.prontos ?? []]), desvios = ["_redirects", "vercel.json", "netlify.toml", ".htaccess", "nginx.conf"].map((n) => proj.arquivos.filter((f) => f === n || f.endsWith(`/${n}`)).map((f) => proj.texto(f) ?? "").join("\n")).join("\n"), r = [], fotos = [];
  /** Com servidor por trás, endereço sem extensão pode ser rota dele. */
  const temServidor = proj.tem(/(^|\/)(?:package\.json|wrangler\.(?:jsonc?|toml)|_worker\.js|(?:server|worker)\.[mc]?[jt]s|(?:functions|api|server|routes)\/.+\.(?:[mc]?[jt]s|py|php)|main\.py|app\.py|artisan|index\.php|[\w.]+\.go|Gemfile|_config\.yml|mkdocs\.yml|hugo\.toml)$/);
  const existe = (p) => tem.has(p) || (proj.temGit && proj.texto(p) !== null);
  for (const [f, s] of paginas) {
    if (/\{\{|\{%|<\?php|<%/.test(s) || /(^|\/)(?:antig[oa]s?|old|archive|backup|legacy|specs?|design|mockups?|prototipos?)\//i.test(f)) continue;
    const pasta = f.split("/").slice(0, -1), raizes = pasta.map((_, i) => pasta.slice(0, pasta.length - i)).concat([[]]).flatMap((d) => [d, [...d, "public"], [...d, "static"]]), limpa = s.replace(/<!--[^]*?-->/g, "").replace(/<script\b[^>]*>[^]*?<\/script>/gi, (x) => x.slice(0, x.indexOf(">") + 1)), base = /<base\s[^>]*href/i.test(limpa);
    const acha = (alvo) => {
      let p = alvo.split(/[?#]/)[0]; try { p = decodeURIComponent(p); } catch { return true; } if (!p) return true;
      const partes = (de) => { const q = [...de]; for (const x of p.replace(/^\//, "").split("/")) { if (x === "..") q.pop(); else if (x && x !== ".") q.push(x); } return q.join("/"); };
      return (p.startsWith("/") ? raizes : [pasta]).some((d) => { const c = partes(d); return !c || existe(c) || (!/\.\w{2,5}$/.test(c) || p.endsWith("/") ? existe(`${c}.html`) || existe(`${c}/index.html`) || (p.endsWith("/") && !c) : false); });
    };
    for (const m of [...limpa.matchAll(/<(a|img|link|script|source)\b[^<>]{0,1500}?\s(href|src)\s*=\s*["']([^"'\s]{1,300})["']/gi)].slice(0, 2000)) {
      const alvo = m[3], nome = alvo.split(/[?#]/)[0]; if (AQUI_FORA.test(alvo) || base || /[{}$<>]/.test(alvo) || /^\/(?:api|cdn-cgi|_)/.test(alvo)) continue;
      if (!/\.(?:html?|pdf|png|jpe?g|webp|avif|gif|svg|css|js|ico|docx?|xlsx?|zip)$/i.test(nome) && !(m[1].toLowerCase() === "a" && /^[\w./-]+$/.test(nome) && paginas.length > 2 && !temServidor)) continue;
      if (/rel=["']?(?:canonical|preconnect|dns-prefetch)/i.test(m[0]) || acha(alvo) || desvios.includes(nome.replace(/^\.?\//, "").replace(/\.html$/, ""))) continue;
      r.push({ onde: `${f}:${linhaDe(s, Math.max(0, s.indexOf(m[0])))}`, texto: `${alvo} (${f})` });
    }
    const og = /<meta\b[^<>]{0,300}\b(?:property|name)=["']og:image["'][^<>]{0,600}>/i.exec(limpa)?.[0], u = og && /\bcontent=["']([^"']+)["']/i.exec(og)?.[1], casa = /<link\b[^<>]{0,300}rel=["']canonical["'][^<>]{0,400}>/i.exec(limpa)?.[0], dono = /href=["'](https?:\/\/[^/"']+)/i.exec(casa ?? "")?.[1] ?? /<meta\b[^<>]{0,200}og:url["'][^<>]{0,80}content=["'](https?:\/\/[^/"']+)/i.exec(limpa)?.[1];
    if (u && /\.(?:png|jpe?g|webp|gif)(?:\?|$)/i.test(u)) { const local = dono && u.startsWith(`${dono}/`) ? u.slice(dono.length) : AQUI_FORA.test(u) ? "" : u; if (local && !acha(local) && !desvios.includes(local.split("?")[0])) fotos.push({ onde: `${f}:${linhaDe(s, s.indexOf(og))}`, texto: `${local} (${f})` }); }
  }
  return { links: r, fotos };
}

export function ultima(proj, cfg, rel, { soSeguranca = false, paginas = [] } = {}) {
  const aceito = cfg.aceitos ?? {}, guarda = new Map(), le = (f) => { if (!guarda.has(f)) { const s = proj.le(f); guarda.set(f, s && s.length <= MAX ? s : ""); } return guarda.get(f); }, limpo = (f) => semComentario(semAula(le(f), f), f);
  const nota = (g, id, item, nivel, achou, conserto, quieto = true) => { const v = achou.filter((x) => !aceito[`${id}:${(x.onde ?? x).replace(/:\d+$/, "")}`]); if (aceito[id] || (quieto && !v.length)) return; rel.nota(g, id, item, v.length ? nivel : "ok", v.slice(0, 5).map((x) => x.texto ?? x).join(", ") + (v.length > 5 ? ` +${v.length - 5}` : ""), conserto).em(v); };
  const vale = proj.arquivos.filter((f) => !DE_TESTE.test(f)), dados = [], redes = [], logs = [];
  for (const f of proj.arquivos) {
    if (/\.(?:csv|tsv|sql|dump|bak|json|ndjson|jsonl)$/i.test(f) && !FALSO.test(f) && !/(^|\/)(?:package(?:-lock)?|composer|tsconfig[\w.]*|vercel|manifest)\.json$/i.test(f) && !/(^|\/)(?:tests?|testes?|spec|__tests__|__mocks__)\//i.test(f)) { const x = gente(le(f), f); if (x) dados.push({ onde: f, texto: `${f} (${t(`${x.n} pessoas`, `${x.n} people`)})`, cpf: x.cpf }); }
    else if (gravacao(/\.har$/i.test(f) ? le(f) : "", f)) redes.push(f);
    else if (/log(?:\.\d+)?$/i.test(f) && registro(le(f), f)) logs.push(f);
  }
  nota(JUNTO(), "dado-de-gente", t("Nenhuma lista com dado de pessoas vai junto", "No list of people's data ships along"), dados.some((x) => x.cpf) ? "trava" : "avisa", dados, t("Guarde fora do projeto e tire também do histórico do Git: apagar só o arquivo deixa a cópia lá. Se é dado inventado, ponha em `seeds/` ou `exemplo/`.", "Keep it outside the project and remove it from the Git history too: deleting only the file leaves a copy there. If it is made-up data, put it in `seeds/` or `examples/`."), false);
  nota(JUNTO(), "gravacao-de-rede", t("Nenhuma gravação do navegador (.har) vai junto", "No browser recording (.har) ships along"), "trava", redes, t("Ela leva o login de quem gravou. Apague o arquivo, tire do histórico do Git e encerre a sessão dessa pessoa.", "It carries the login of whoever recorded it. Delete the file, remove it from the Git history and end that person's session."));
  nota(JUNTO(), "registro-junto", t("Nenhum registro do servidor vai junto", "No server log ships along"), "avisa", logs, t("Tire do Git e ponha `*.log` no `.gitignore`: registro conta caminhos, consultas e às vezes dado de cliente.", "Remove it from Git and add `*.log` to `.gitignore`: logs reveal paths, queries and sometimes customer data."));
  const cada = (re, regra) => vale.filter((f) => re.test(f)).flatMap((f) => { const s = limpo(f), n = s && regra(s, f); return !n ? [] : Array.isArray(n) ? [{ onde: `${f}:${n[0]}`, texto: `${f}:${n[0]} (${n[1]})` }] : [`${f}:${n}`]; });
  const CODIGO = /\.(?:[mc]?[jt]sx?|py|php)$/;
  nota(CONFIG(), "ambiente-exposto", t("Nenhuma rota mostra as variáveis do servidor", "No route shows the server's variables"), "trava", cada(CODIGO, ambienteNaResposta), t("Apague a rota. Ela entrega senha do banco e chaves a quem abrir o endereço; se já foi ao ar, troque todas.", "Delete the route. It hands database passwords and keys to anyone who opens the address; if it was ever live, rotate them all."));
  nota(CONFIG(), "cookie-ao-alcance", t("O cookie de login pede proteção", "The login cookie asks for protection"), "avisa", cada(CODIGO, cookieAoAlcance), t("Use `httpOnly`, `secure` e `sameSite: \"lax\"`: sem isso, um script na página lê o login da pessoa.", "Use `httpOnly`, `secure` and `sameSite: \"lax\"`: without them a script on the page can read the person's login."));
  nota(CONFIG(), "depuracao", t("O modo de programar está desligado", "Development mode is off"), "avisa", cada(/\.(?:py|php|ya?ml|toml)$|Dockerfile[\w.-]*$/i, depuracao), t("Desligue no que vai ao ar: com ele, um erro mostra ao visitante trechos do código e caminhos do servidor.", "Turn it off for production: with it on, an error shows visitors pieces of code and server paths."));
  nota(CONFIG(), "docker-raiz", t("O contêiner não roda como administrador", "The container does not run as root"), "avisa", cada(/Dockerfile/i, dockerRaiz), t("Crie um usuário e ponha `USER` antes do `CMD`: se alguém invadir o programa, não manda no contêiner inteiro.", "Create a user and add `USER` before `CMD`: if someone breaks into the program, they do not own the whole container."));
  nota(CONFIG(), "pessoa-no-registro", t("O registro não guarda a ficha inteira da pessoa", "The log does not keep a person's whole record"), "avisa", cada(/\.php$/, pessoaNoRegistro), t("Registre só o número do pedido. Nome, CPF e telefone num arquivo de texto vazam junto com ele.", "Log only the record number. Names, IDs and phones in a text file leak along with it."));
  if (soSeguranca) return;
  const promete = nodePrometido(proj, le);
  nota(CONFIG(), "node-antigo", t("O código roda no Node que o projeto promete", "The code runs on the Node version the project promises"), "avisa", cada(/\.(?:[mc]?js|[mc]?ts)$/, (s, f) => novoDemais(s, f, promete(f))), t("No seu computador funciona; no Node prometido, para com erro. Troque o comando (`[...lista].map` no lugar de `lista.values().map`) ou suba o `engines` do package.json, e teste na versão mais antiga.", "It works on your machine; on the promised Node it stops with an error. Replace the call (`[...list].map` instead of `list.values().map`) or raise `engines` in package.json, and test on the oldest version."));
  nota(ACHAVEL(), "noindex-cabecalho", t("A hospedagem não esconde o site da busca", "The hosting does not hide the site from search"), "avisa", semBuscaNoCabecalho(proj, le), t("Tire o `X-Robots-Tag: noindex` da regra que vale para todas as páginas: com ele o Google esconde o site inteiro.", "Remove `X-Robots-Tag: noindex` from the rule that covers every page: with it Google hides the whole site."));
  nota(ACHAVEL(), "modelo-no-codigo", t("O título é seu, não o do modelo (no código)", "The title is yours, not the template's (in code)"), "avisa", cada(/\.(?:[jt]sx?|vue|svelte)$/, tituloDoModelo), t("Troque o título e a descrição que vieram com o modelo pelos do que você faz.", "Replace the title and description that came with the template by your own."));
  nota(TEXTO(), "dado-de-exemplo", t("Os dados são os seus, não os de exemplo", "The data is yours, not sample data"), "avisa", cada(/\.(?:[mc]?[jt]sx?|json|ya?ml|html?|vue|svelte|astro|php|md|txt|toml)$/i, dadoDeExemplo), t("Troque pelos nomes, preços e textos de verdade antes de publicar.", "Replace with the real names, prices and texts before publishing."));
  nota(TEXTO(), "prazo-vencido", t("Nada passou da data marcada para sair", "Nothing is past its own removal date"), "avisa", vale.flatMap((f) => { const n = prazoVencido(le(f), f); return n ? [{ onde: `${f}:${n[0]}`, texto: `${f}:${n[0]} "${n[1]}"` }] : []; }), t("Tire o que venceu, ou mude a data no comentário se ainda vale.", "Remove what expired, or change the date in the comment if it still applies."));
  nota(TEXTO(), "letra-miuda", t("Nenhuma letra menor que 10 px", "No text smaller than 10 px"), "avisa", cada(/\.(?:css|scss|less|html?|[jt]sx|vue|svelte|astro|php)$/i, letraMiuda), t("Use 14 px ou mais no texto e 12 px no mínimo em legenda.", "Use 14 px or more for text and at least 12 px for captions."));
  nota(TEXTO(), "zoom-no-codigo", t("Dá para aumentar a página com os dedos (no código)", "People can zoom in (in code)"), "avisa", cada(/\.(?:php|erb|ejs|hbs|twig|jinja2?|astro|svelte|vue|[jt]sx?|njk|liquid)$/i, zoomTravado), t("Tire `user-scalable=no` e `maximum-scale`.", "Remove `user-scalable=no` and `maximum-scale`."));
  nota(TEXTO(), "botao-baixo", t("Nenhum botão com menos de 24 px de altura", "No button under 24 px tall"), "avisa", cada(/\.(?:css|scss|less)$/i, botaoBaixo), t("Use 44 px no celular e 24 px no mínimo.", "Use 44 px on phones and 24 px at the very least."));
  if (!paginas.length) return;
  nota(ACHAVEL(), "mapa-e-noindex", t("Nenhuma página do mapa do site pede para sumir", "No page in the sitemap asks to disappear"), "avisa", noMapaEEscondida(proj, paginas), t("Decida: ou tire o `noindex` da página, ou tire a página do sitemap. Com os dois, o Google obedece ao `noindex`.", "Decide: remove `noindex` from the page or remove the page from the sitemap. With both, Google obeys `noindex`."));
  const q = quebrados(proj, paginas);
  nota(TEXTO(), "arquivo-que-falta", t("Todo arquivo que a página pede existe", "Every file the page asks for exists"), "avisa", q.links, t("Crie o arquivo que falta ou corrija o endereço. Maiúscula conta: `Foto.JPG` e `foto.jpg` são dois arquivos no servidor.", "Create the missing file or fix the address. Case matters: `Photo.JPG` and `photo.jpg` are two files on the server."), false);
  nota(ACHAVEL(), "foto-do-link-falta", t("A foto do link compartilhado existe", "The shared-link picture exists"), "avisa", q.fotos, t("Ponha no projeto a imagem do `og:image`, em 1200×630: sem ela o link chega sem foto no WhatsApp.", "Add the `og:image` file to the project, at 1200×630: without it the link shows no picture on WhatsApp."));
}
