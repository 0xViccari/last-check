/** Coleção que guarda gente, dinheiro ou conversa. Preço, aula, anúncio e texto do site são públicos de propósito. */
const GUARDA_GENTE = /user|usuari|pessoa|people|client|customer|pacient|patient|alun[oa]|student|pedido|order|reserva|booking|agend|appointment|consulta|conversa|chat|messag|mensage|pagament|payment|invoice|fatura|contato|contact|lead|exame|laudo|document|contrat|privad|private|secret|token|sess[ai]|admin|enroll|matricul|endereco|address|cpf|prontuario|salari|curricul/i;

/** Cada `allow` com a coleção dele, seguindo as chaves: `{ caminho, pode, se }`. */
export function permissoes(s) {
  const r = [], pilha = [];
  for (const m of s.matchAll(/\bmatch\s+(\/(?:[^\s{]|\{[^{}\n]{0,80}\})*)\s*\{|\ballow\s+([\w\s,]{1,80}?)\s*(?::\s*if\s+([^;]{0,3000}))?;|([{}])/g)) {
    if (m[1]) pilha.push(m[1]); else if (m[4] === "{") pilha.push(""); else if (m[4] === "}") pilha.pop();
    else if (m[2]) r.push({ caminho: pilha.join(""), pode: m[2].split(",").map((x) => x.trim()), se: (m[3] ?? "true").trim() });
  }
  return r;
}
const nome = (c) => c.replace(/\/databases\/\{\w+\}\/documents|\/b\/\{\w+\}\/o/g, "").split("/").filter((x) => x && !x.startsWith("{")).join("/"), tudo = (c) => /=\*\*\}\s*$/.test(c) && !nome(c);
const GRAVA = /^(?:write|create|update|delete)$/;

/** Aberto para quem nem entrou: gravar em qualquer lugar, ou ler o que guarda gente. */
export const firebaseAberto = (s) => permissoes(s).some((p) => /^\(*\s*true\s*\)*$/.test(p.se) && (p.pode.some((x) => GRAVA.test(x)) || !p.caminho || tudo(p.caminho) || GUARDA_GENTE.test(nome(p.caminho))));

/** Basta ter uma conta, de qualquer pessoa, para ler ou mudar o que é dos outros. */
export function firebaseSoLogado(s) {
  const LOGADO = "request\\.auth(?:\\.uid)?\\s*!=\\s*null", nomes = [...s.matchAll(new RegExp(`\\bfunction\\s+(\\w{1,60})\\s*\\(\\s*\\)\\s*\\{\\s*return\\s+${LOGADO}\\s*;?\\s*\\}`, "g"))].map((m) => `${m[1]}\\(\\s*\\)`), so = new RegExp(`^\\(*\\s*(?:${[LOGADO, ...nomes].join("|")})\\s*\\)*$`);
  return permissoes(s).some((p) => so.test(p.se) && (tudo(p.caminho) || (GUARDA_GENTE.test(nome(p.caminho)) && p.pode.some((x) => x !== "create" && x !== "get"))));
}

/** Confiar no e-mail só é perigoso quando ele abre uma porta. Exigir que a pessoa grave o próprio e-mail na própria ficha é o certo. */
export const emailSemConfirmar = (s) => !/email_verified/.test(s) && /request\.auth\.token\.email\b(?!_verified)/.test(s.replace(/request\.resource\.data(?:\.\w+|\[["']\w+["']\])\s*==\s*request\.auth\.token\.email\b|request\.auth\.token\.email\s*==\s*request\.resource\.data(?:\.\w+|\[["']\w+["']\])/g, ""));
