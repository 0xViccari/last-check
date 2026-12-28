// No navegador não existe disco, terminal nem git. As partes que usam isso não são chamadas aqui; se um dia forem, param com erro claro.
const nao = () => { throw new Error("só no terminal"); };
export const spawn = nao, spawnSync = nao;
/** Os pedaços de `path` que a conferência usa fora do disco. Usou outro em `lib/`? Entra aqui: testes/navegador.test.mjs cobra. */
const normalize = (p) => { const r = []; for (const x of p.split("/")) { if (x === ".." && r.length && r.at(-1) !== "..") r.pop(); else if (x && x !== ".") r.push(x); } return (p.startsWith("/") ? "/" : "") + r.join("/"); };
const join = (...p) => normalize(p.filter(Boolean).join("/")) || ".";
const dirname = (p) => { const i = p.replace(/\/+$/, "").lastIndexOf("/"); return i > 0 ? p.slice(0, i) : i === 0 ? "/" : "."; };
export default { posix: { normalize, join, dirname }, resolve: nao, join: nao, readFileSync: nao, lstatSync: nao, readdirSync: nao };
