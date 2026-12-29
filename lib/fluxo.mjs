// Lê o YAML de uma automação do GitHub sem biblioteca. O formato é regular: recuo, chave e dois pontos.
// Tudo linha a linha: expressão que atravessa linhas trava em arquivo grande.
export const recuo = (l) => l.search(/\S/);

/** Tira o comentário sem apagar conteúdo: dentro de um bloco (`run: |`) e entre aspas, `#` é texto. */
export function semNota(s) {
  let bloco = -1;
  return s.split("\n").map((l) => {
    if (!l.trim()) return l;
    if (/^\s*#/.test(l)) return "";
    if (bloco >= 0) { if (recuo(l) > bloco) return l; bloco = -1; }
    const aspas = /^\s*(?:-\s+)?(?:[\w.-]+:\s+)?(?:"(?:[^"\\]|\\.)*"|'(?:[^']|'')*')/.exec(l)?.[0].length ?? 0, fim = l.slice(aspas).search(/\s#/), limpa = fim < 0 ? l : l.slice(0, aspas + fim);
    bloco = /^(\s*(?:-\s+)?)[\w.-]+:\s*(?:&\S+\s+)?[|>][+\-\d]{0,2}\s*$/.exec(limpa)?.[1].length ?? -1;
    return limpa;
  }).join("\n");
}

/** O que está dentro de `on:`. */
export function gatilhos(s) {
  const linhas = s.split("\n"), i = linhas.findIndex((l) => /^(?:on|"on"|'on')\s*:/.test(l));
  if (i < 0) return "";
  let f = i + 1;
  while (f < linhas.length && (!linhas[f].trim() || /^[\s-]/.test(linhas[f]))) f++;
  return linhas.slice(i, f).join("\n");
}

/** O topo do arquivo e cada trabalho (job). */
export function trabalhos(s) {
  const l = s.split("\n"), i = l.findIndex((x) => /^jobs:\s*$/.test(x));
  if (i < 0) return { topo: s, jobs: [] };
  const topo = l.slice(0, i), jobs = [];
  let col = -1, dentro = true;
  for (const x of l.slice(i + 1)) {
    if (/^\S/.test(x)) dentro = false;
    if (!dentro) { topo.push(x); continue; }
    if (!x.trim()) continue;
    if (col < 0) col = recuo(x);
    if (recuo(x) === col) jobs.push([]);
    jobs.at(-1)?.push(x);
  }
  return { topo: topo.join("\n"), jobs: jobs.map((j) => j.join("\n")) };
}

/** Os trabalhos que este espera terminar. */
export function espera(job) {
  const m = /^[ \t]*needs:[ \t]*([^\n]*)((?:\n[ \t]*-[ \t]+[^\n]*)*)/m.exec(job);
  return m ? `${m[1]} ${m[2]}`.match(/\w[\w-]*/g) ?? [] : [];
}

/** Cada passo, com as linhas dele. */
export function passos(s) {
  const saida = [];
  let lista = -1, atual = null;
  for (const l of s.split("\n")) {
    if (!l.trim()) { atual?.push(l); continue; }
    const r = recuo(l), novo = /^\s*-\s/.test(l);
    if (/^\s*steps:\s*$/.test(l)) { lista = -2; atual = null; continue; }
    if (lista === -2) { if (!novo) { lista = -1; continue; } lista = r; }
    if (lista < 0) continue;
    if (r === lista && novo) saida.push((atual = [l])); else if (r > lista) atual?.push(l); else { lista = -1; atual = null; }
  }
  return saida.map((x) => x.join("\n"));
}

/** Cada `if:`, inteiro: `bloco` é o "|" ou ">" que o abre, `v` é a condição numa linha só. */
export function condicoes(s) {
  const linhas = s.split("\n"), saida = [];
  for (let i = 0; i < linhas.length; i++) {
    const m = /^(\s*(?:-\s+)?)if:\s*(?:&\S+\s+)?(.*?)\s*$/.exec(linhas[i]);
    if (!m) continue;
    const bloco = /^[|>][+-]?\d*$/.test(m[2]) ? m[2] : "", resto = [];
    let j = i + 1;
    for (; j < linhas.length && (!linhas[j].trim() || recuo(linhas[j]) > m[1].length); j++) resto.push(linhas[j].trim());
    let v = (bloco ? resto : [m[2], ...resto]).join(" ").trim();
    if (!bloco && /^(["']).*\1$/.test(v)) v = v.slice(1, -1).trim();
    saida.push({ bloco, v });
    i = j - 1;
  }
  return saida;
}

/** Cada linha que vira comando: o que está em `run:` e em `script:`. Nome de variável dentro de `env:` não conta. */
export function* comandos(s) {
  let col = -1, env = -1, script = false;
  for (const l of s.split("\n")) {
    if (!l.trim()) continue;
    const r = recuo(l);
    if (col >= 0 && r > col) { yield { l, script }; continue; }
    col = -1;
    if (env >= 0 && r > env) continue;
    env = -1;
    const m = /^(\s*(?:-\s+)?)(run|script|env):\s*(.*)$/.exec(l);
    if (!m) continue;
    if (m[2] === "env") { env = m[1].length; continue; }
    col = m[1].length; script = m[2] === "script";
    yield { l: m[3], script };
  }
}
