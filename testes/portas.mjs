// O mesmo projeto por todas as portas: terminal (com e sem git), pasta arrastada, zip feito à mão, zip do GitHub e link. E o site, pelo endereço.
// Tudo de verdade, menos a internet: o GitHub, o servidor da página e o DNS daqui são de mentira.
import fs from "node:fs";
import { deflateRawSync } from "node:zlib";
import { opcoes, Projeto, Relatorio } from "../lib/base.mjs";
import { agrupa, confere } from "../lib/confere.mjs";
import { trabalha } from "../web/motor.mjs";
import { projeto } from "./ajuda.mjs";

/** Um zip de verdade, montado à mão. */
export function zip(arquivos, { comentario = "" } = {}) {
  const partes = [], indice = []; let onde = 0;
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    const n = Buffer.from(nome), c = Buffer.from(conteudo), d = deflateRawSync(c), l = Buffer.alloc(30), i = Buffer.alloc(46);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(d.length, 18); l.writeUInt32LE(c.length, 22); l.writeUInt16LE(n.length, 26);
    i.writeUInt32LE(0x02014b50, 0); i.writeUInt16LE(8, 10); i.writeUInt32LE(d.length, 20); i.writeUInt32LE(c.length, 24); i.writeUInt16LE(n.length, 28); i.writeUInt32LE(onde, 42);
    partes.push(l, n, d); indice.push(i, n); onde += 30 + n.length + d.length;
  }
  const f = Buffer.alloc(22), q = Object.keys(arquivos).length;
  f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(q, 8); f.writeUInt16LE(q, 10); f.writeUInt32LE(indice.reduce((s, x) => s + x.length, 0), 12); f.writeUInt32LE(onde, 16); f.writeUInt16LE(comentario.length, 20);
  return new File([Buffer.concat([...partes, ...indice, f, Buffer.from(comentario)])], "loja.zip");
}

/** O GitHub de mentira: a lista de arquivos e o conteúdo de cada um. */
const github = (arquivos) => async (u) => {
  if (u.includes("/git/trees/")) return Response.json({ sha: "a".repeat(40), tree: Object.entries(arquivos).map(([path, c]) => ({ type: "blob", mode: "100644", path, size: Buffer.byteLength(c) })) });
  const f = new URL(u).pathname.split("/").slice(4).map(decodeURIComponent).join("/");
  return f in arquivos ? new Response(arquivos[f]) : new Response("", { status: 404 });
};
const comPasta = (arquivos) => Object.fromEntries(Object.entries(arquivos).map(([f, c]) => [`loja/${f}`, c]));

const PORTAS = {
  link: (a) => trabalha({ tipo: "link", link: "ana/loja", semRede: true }, undefined, github(a)),
  pasta: (a) => trabalha({ tipo: "pasta", semRede: true, arquivos: Object.entries(comPasta(a)).map(([f, c]) => ({ caminho: f, arquivo: new File([c], f.split("/").pop()) })) }),
  zip: (a) => trabalha({ tipo: "zip", semRede: true, arquivo: zip(comPasta(a)) }),
  zipDoGitHub: (a) => trabalha({ tipo: "zip", semRede: true, arquivo: zip(comPasta(a), { comentario: "b".repeat(40) }) }),
  terminalSemGit: (a) => doDisco(a, false),
  terminal: (a) => doDisco(a, true),
};
export const NOMES = Object.keys(PORTAS);
async function doDisco(arquivos, git) {
  const p = projeto(arquivos, { git, ignora: "" });
  try { opcoes.en = false; const rel = new Relatorio(); await confere(new Projeto(p.raiz), {}, rel, { semRede: true, semLoja: true }); return { itens: agrupa(rel.itens) }; } finally { p.fim(); }
}
/** { porta: itens } */
export async function portas(arquivos, quais = NOMES) {
  const r = {};
  for (const k of quais) r[k] = (await PORTAS[k]({ ".gitignore": ".env*\n!.env.example\n", ...arquivos })).itens;
  return r;
}

const letras = new TextEncoder(), TIPO = { html: "text/html; charset=utf-8", txt: "text/plain; charset=utf-8", xml: "application/xml", svg: "image/svg+xml", js: "text/javascript", css: "text/css" };
function embrulha(lista) {
  const p = [];
  for (const [cab, corpo] of lista) for (const x of [letras.encode(JSON.stringify(cab)), letras.encode(corpo)]) { const n = Buffer.alloc(4); n.writeUInt32BE(x.length); p.push(n, x); }
  const b = Buffer.concat(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}
/** Os mesmos arquivos publicados em https://ze.com.br, abertos como um visitante. */
export async function noSite(arquivos) {
  const abre = (u) => { const f = decodeURIComponent(new URL(u).pathname.slice(1)) || "index.html", c = arquivos[f]; return c === undefined ? [{ s: 404, h: [["content-type", "text/html"]] }, "nada"] : [{ s: 200, h: [["content-type", TIPO[f.split(".").pop()] ?? "text/plain"], ["content-encoding", "br"]] }, c]; };
  const busca = async (u, o) => (u.startsWith("https://cloudflare-dns.com/") ? Response.json({ Status: 0 }) : new Response(embrulha(JSON.parse(o.body).abrir.map(({ u: x }) => abre(x)))));
  return (await trabalha({ tipo: "site", url: "ze.com.br", janela: "/porta" }, () => {}, busca)).itens;
}
