/** Opção que precisa de um valor. */
const COM_VALOR = ["lang", "idioma", "pasta", "dir", "config", "so", "only", "cliente", "client", "por", "by", "paginas", "pages"];
/** Opção que grava arquivo: sem nome, ganha este. */
const GRAVA = { html: "security-test.html", relatorio: "security-test.html", report: "security-test.html", json: "security-test-resultado.json", resumo: "security-test.md", summary: "security-test.md", sarif: "security-test.sarif", pdf: "last-check.pdf", cartao: "last-check-cartao.png", card: "last-check-card.png", entrega: "folha-de-entrega.html", handover: "handover.html" };
/** Opção que pode vir sozinha ou com arquivo. */
const TALVEZ = ["ia", "ai", "diario", "log", "tela", "screen", "com-ia", "with-ai"];
const SOZINHA = ["ajuda", "help", "versao", "version", "tudo", "all", "provar", "prove", "offline", "sem-rede", "sem-historico", "no-history", "anotar", "annotate", "a-fundo", "deep", "mapa", "map", "linha-de-base", "baseline", "selo", "badge", "abrir", "open", "limpar", "clean", "aplicar", "apply", "so-falhas", "findings-only", "com-conserto", "with-fixes"];
const TODAS = [...COM_VALOR, ...Object.keys(GRAVA), ...TALVEZ, ...SOZINHA];

/** Quantas letras trocar para uma virar a outra. */
function distancia(a, b) {
  let ant = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const l = [i]; for (let j = 1; j <= b.length; j++) l[j] = Math.min(ant[j] + 1, l[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); ant = l; }
  return ant[b.length];
}

export function argumentos(crus) {
  const args = []; let estranha;
  for (let i = 0; i < crus.length; i++) {
    const a = crus[i] === "-h" ? "--help" : crus[i] === "-v" ? "--version" : crus[i];
    if (!a.startsWith("--")) { args.push(a); continue; }
    const nome = a.slice(2).split("=")[0], temValor = a.includes("="), prox = crus[i + 1];
    if (!TODAS.includes(nome)) { const [d, perto] = TODAS.map((x) => [distancia(nome, x), x]).sort((x, y) => x[0] - y[0])[0]; estranha ??= { nome: `--${nome}`, perto: d <= 2 ? perto : "" }; continue; }
    if (temValor) { args.push(a); continue; }
    if (COM_VALOR.includes(nome) && prox && !prox.startsWith("--")) { args.push(`${a}=${prox}`); i++; continue; }
    if ((nome in GRAVA || TALVEZ.includes(nome)) && prox && /^(?:[a-z]:[\\/])?[^:]*\.(?:html?|jsonl?|md|txt|sarif|pdf|png|svg)$/i.test(prox)) { args.push(`${a}=${prox}`); i++; continue; }
    args.push(nome in GRAVA ? `${a}=${GRAVA[nome]}` : a);
  }
  return { args, estranha };
}

/** O security-test.json aceita os mesmos campos em inglês. */
const CAMPOS = { internal: "interno", proofs: "provas", accepted: "aceitos", acceptedDependencies: "dependenciasAceitas", name: "nome", public: "publicas", private: "privadas" };
const DA_PROVA = { file: "arquivo", snippet: "trecho", command: "comando", notApplicable: "naoSeAplica", require: "exigir", title: "titulo" };
const REGRA = { owner: "dono", admin: "equipe", throttle: "freio", price: "preco", coupon: "cupom", upload: "arquivo", ai: "ia", data: "dados" };
const vira = (o, mapa) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [Object.hasOwn(mapa, k) ? mapa[k] : k, v]));
const volta = (mapa) => Object.fromEntries(Object.entries(mapa).map(([a, b]) => [b, a]));

/** O nome da regra em inglês, para a dica que a pessoa copia. */
export const regraEmIngles = (id) => volta(REGRA)[id] ?? id;

export function emPortugues(cfg) {
  if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) throw new Error("{ }");
  const c = vira(cfg, CAMPOS);
  if (c.provas) c.provas = Object.fromEntries(Object.entries(vira(c.provas, REGRA)).map(([k, v]) => [k, vira(v, DA_PROVA)]));
  return c;
}
export const emIngles = (cfg) => {
  const c = vira(cfg, volta(CAMPOS));
  c.proofs = Object.fromEntries(Object.entries(vira(c.proofs, volta(REGRA))).map(([k, v]) => [k, vira(v, volta(DA_PROVA))]));
  return c;
};
