// No navegador não existe disco, terminal nem git. As partes que usam isso não são chamadas aqui; se um dia forem, param com erro claro.
const nao = () => { throw new Error("só no terminal"); };
export const spawn = nao, spawnSync = nao;
/** O único pedaço de `path` que a conferência usa fora do disco. */
const normalize = (p) => { const r = []; for (const x of p.split("/")) { if (x === ".." && r.length && r.at(-1) !== "..") r.pop(); else if (x && x !== ".") r.push(x); } return (p.startsWith("/") ? "/" : "") + r.join("/"); };
export default { posix: { normalize }, resolve: nao, join: nao, readFileSync: nao, lstatSync: nao, readdirSync: nao };
