// O relatório em papel (PDF): não é a tela impressa. É o documento que se entrega a um cliente ou a um sócio, em linguagem de laudo.
// Mora no mesmo arquivo, escondido na tela. Mostra o que foi medido: "já arrumei" é da tela e não muda o papel.
import { icone, mapa, MARCA, QR } from "./relatorio-arte.mjs";

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export function papel({ nome, itens, faltas, velhas, certos, trava, avisa, ok, quando, versao, site, exemplo, por, cliente, aviso, en, esc, cod, oQueE = "", soFalhas = false, pedido = "" }) {
  if (!itens.length) return "";
  const grupos = [...new Set(itens.map((i) => i.grupo))], total = itens.length, cor = trava ? "trava" : avisa ? "avisa" : "ok";
  const T = en ? {
    tit: "Security report", data: "Date", por: "Prepared by", para: "Prepared for", com: "Checked with", pontos: "Points checked",
    frase: aviso || (trava ? `${plural(trava, "serious flaw", "serious flaws")} open.` : avisa ? `No serious flaw. ${plural(avisa, "point needs", "points need")} attention.` : `No flaw found in the ${plural(total, "point", "points")} checked.`),
    resumo: "Summary", texto: `We checked ${plural(total, "point", "points")} in ${plural(grupos.length, "area", "areas")}. ${trava ? `${plural(trava, "is a serious flaw", "are serious flaws")}: fix ${trava === 1 ? "it" : "them"} before you send customers here.` : "No serious flaw was found."}${avisa ? ` ${plural(avisa, "needs", "need")} attention.` : ""}`,
    grave: "Serious", graves: "Serious", atencao: "Attention", certo: "Fine", antiga: "Old", area: "By area", ordem: "Fine", s: (a, b, c) => [a && `${a} serious`, b && `${b} to look at`, c && `${c} old`].filter(Boolean).join(", "),
    alcance: "What this check covers", sim: "Covered", nao: "Not covered", cobre: site ? "The public pages of the site, opened the way a visitor opens them." : "The files of the project: code, settings and packages.", fora: site ? "What sits behind the login, the rules between customers and the server code." : "Rules only the owner knows, how people really use it and flaws nobody has published yet.", nota: "Passing says what was checked, not that the system is secure.",
    corrigir: soFalhas ? "What was found" : "What to fix", risco: soFalhas ? "What it can cause" : "Risk", conserto: "Fix", ia: "Request for your AI", iaSub: "Copy the text below and paste it into Claude, ChatGPT, Cursor or Lovable. It fixes every point, in order.", quem: "Who", voce: "The account owner, in the service's panel", dev: "Development", bem: "What is right", sobre: "About this report", feito: "Made with Last Check, an open tool by 0xViccari. Anyone can repeat this check:",
  } : {
    tit: "Relatório de segurança", data: "Data", por: "Preparado por", para: "Preparado para", com: "Conferido com", pontos: "Pontos conferidos",
    frase: aviso || (trava ? `${plural(trava, "falha grave", "falhas graves")} em aberto.` : avisa ? `Nenhuma falha grave. ${plural(avisa, "ponto pede", "pontos pedem")} atenção.` : total === 1 ? "Nenhuma falha no ponto conferido." : `Nenhuma falha nos ${total} pontos conferidos.`),
    resumo: "Resumo", texto: `${total === 1 ? "Foi conferido 1 ponto" : `Foram conferidos ${total} pontos`} em ${plural(grupos.length, "área", "áreas")}. ${trava ? `${plural(trava, "é falha grave e deve ser corrigida", "são falhas graves e devem ser corrigidas")} antes de receber clientes.` : "Nenhuma falha grave foi encontrada."}${avisa ? ` ${plural(avisa, "pede", "pedem")} atenção.` : ""}`,
    grave: "Grave", graves: trava === 1 ? "Grave" : "Graves", atencao: "Atenção", certo: ok === 1 ? "Certo" : "Certos", antiga: "Antiga", area: "Por área", ordem: "Em ordem", s: (a, b, c) => [a && plural(a, "grave", "graves"), b && `${b} de atenção`, c && plural(c, "antiga", "antigas")].filter(Boolean).join(", "),
    alcance: "Alcance do teste", sim: "Coberto", nao: "Não coberto", cobre: site ? "As páginas públicas do site, abertas como um visitante abre." : "Os arquivos do projeto: código, configuração e pacotes.", fora: site ? "O que fica atrás do login, as regras entre clientes e o código do servidor." : "As regras que só o dono conhece, o uso por pessoas de verdade e falhas que ninguém publicou ainda.", nota: "Passar diz o que foi conferido, não que o sistema está seguro.",
    corrigir: soFalhas ? "O que foi encontrado" : "O que corrigir", risco: soFalhas ? "O que pode causar" : "Risco", conserto: "Correção", ia: "Pedido para a sua IA", iaSub: "Copie o texto abaixo e cole no Claude, no ChatGPT, no Cursor ou no Lovable. Ele corrige todos os pontos, em ordem.", quem: "Quem resolve", voce: "quem tem a conta, no painel do serviço", dev: "desenvolvimento", bem: "O que está certo", sobre: "Sobre este relatório", feito: "Feito com o Last Check, ferramenta aberta de 0xViccari. Qualquer pessoa pode repetir a conferência:",
  };
  const dado = (rot, v, classe = "") => `<div><dt>${rot}</dt><dd${classe ? ` class="${classe}"` : ""}>${esc(v)}</dd></div>`;
  // No papel o quadradinho leva ao ponto do papel, e a cor é a do dia do teste.
  const numero = (i) => faltas.indexOf(i) + 1, desenho = mapa(itens, T.pontos, esc, numero).replace(/^[^]*?<\/i>/, "").replace(/ k k\d+"/g, ' k"').replace(/href="#f/g, 'href="#p');
  const linha = (g) => {
    const m = itens.filter((i) => i.grupo === g), n = (x) => m.filter((i) => i.nivel === x).length;
    return `<tr><th scope="row">${icone(g)}<span>${esc(g)}</span></th><td class="p-q">${m.length > 40 ? m.length : m.map((i) => `<i class="${i.nivel}"></i>`).join("")}</td><td>${T.s(n("trava"), n("avisa"), n("antiga")) || T.ordem}</td></tr>`;
  };
  const ponto = (i) => {
    const k = numero(i), nivel = i.nivel === "trava" ? T.grave : i.nivel === "avisa" ? T.atencao : T.antiga;
    return `<article class="p-p ${i.nivel}"${k ? ` id="p${k}"` : ""}><p class="p-n">${k || "–"}</p><div><p class="p-c"><b>${nivel}</b>${esc(i.grupo)}</p><h3>${esc(i.item)}</h3>${i.detalhe ? `<p class="p-o">${esc(i.detalhe)}</p>` : ""}<dl>${i.risco ? `<div><dt>${T.risco}</dt><dd>${esc(i.risco)}</dd></div>` : ""}${i.conserto && !soFalhas ? `<div><dt>${T.conserto}</dt><dd>${cod(i.conserto)}</dd></div>` : ""}</dl>${i.nivel === "trava" && !aviso && !soFalhas ? `<p class="p-w">${T.quem}: ${i.voce ? T.voce : T.dev}</p>` : ""}</div></article>`;
  };
  return `<div class="papel">
<section class="p-capa"><div class="p-topo">${MARCA}<b>0xViccari Last Check</b><span>viccari.com.br/last-check</span></div>
<div class="p-tit">${exemplo ? `<p class="p-ex">${exemplo}</p>` : ""}<h2>${T.tit}</h2><p class="p-proj">${esc(nome)}</p></div>
<p class="p-frase ${cor}">${esc(T.frase)}</p>
<div class="p-baixo"><dl>${dado(T.data, quando)}${dado(T.por, por, "p-por")}${dado(T.para, cliente, "p-para")}${dado(T.pontos, String(total))}${dado(T.com, `Last Check${versao ? ` ${versao}` : ""}`)}</dl><div class="p-mapa">${desenho}</div></div></section>
<section class="p-resumo"><h2>${T.resumo}</h2><p class="p-texto">${T.texto}${oQueE ? ` ${esc(oQueE)}` : ""}</p>
<ul class="p-contas"><li class="trava"><b>${trava}</b>${T.graves}</li><li class="avisa"><b>${avisa}</b>${T.atencao}</li><li class="ok"><b>${ok}</b>${T.certo}</li></ul>
<h3>${T.area}</h3><table>${grupos.map(linha).join("")}</table>
<h3>${T.alcance}</h3><dl class="p-dois"><div><dt>${T.sim}</dt><dd>${T.cobre}</dd></div><div><dt>${T.nao}</dt><dd>${T.fora}</dd></div></dl><p class="p-nota">${T.nota}</p>
<div class="p-sobre"><div><h3>${T.sobre}</h3><p>${T.feito}</p><p class="p-o">viccari.com.br/last-check · github.com/0xViccari/last-check</p></div>${QR}</div></section>${faltas.length + velhas.length ? `
<section class="p-folha"><h2>${T.corrigir}</h2>${[...faltas, ...velhas].map(ponto).join("")}</section>` : ""}${pedido && !soFalhas ? `
<section class="p-folha p-ia"><h2>${T.ia}</h2><p class="p-texto">${T.iaSub}</p><pre>${esc(pedido)}</pre></section>` : ""}${certos.length ? `
<section class="p-folha"><h2>${T.bem}</h2><div class="p-certos">${[...new Set(certos.map((i) => i.grupo))].map((g) => `<div><h4>${icone(g)}${esc(g)}</h4><ul>${certos.filter((i) => i.grupo === g).map((i) => `<li>${esc(i.item)}${i.detalhe ? `<small>${esc(i.detalhe)}</small>` : ""}</li>`).join("")}</ul></div>`).join("")}</div></section>` : ""}
</div>`;
}
