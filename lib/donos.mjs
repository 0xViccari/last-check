// De quem é um endereço. Fica à parte porque o navegador também usa, e lá não existe DNS.
/** Sufixos com duas partes: em "loja.com.br" o domínio é ele inteiro, não "com.br". */
const DUPLO = /\.(?:com|net|org|gov|edu|app|blog|eco|ia|dev|art|adv|med|ind|srv|tur|log|tec|wiki|co|ac|ltd|me)\.(?:br|uk|au|nz|jp|za|mx|ar|pt|in)$/i;
export function dominioDe(host) {
  const p = host.split(".");
  return p.length < 2 ? host : p.slice(DUPLO.test(`.${host}`) && p.length > 2 ? -3 : -2).join(".");
}
/** Domínio de hospedagem: o e-mail dali não é seu. */
export const EMPRESTADO = /(?:^|\.)(?:vercel\.app|netlify\.app|pages\.dev|workers\.dev|github\.io|gitlab\.io|web\.app|firebaseapp\.com|onrender\.com|fly\.dev|railway\.app|herokuapp\.com|lovable\.app|replit\.app|bolt\.host|framer\.website|webflow\.io|myshopify\.com|wixsite\.com|blogspot\.com|wordpress\.com|azurewebsites\.net|azurestaticapps\.net|cloudfront\.net|amazonaws\.com|supabase\.co|surge\.sh|streamlit\.app|hf\.space|replit\.dev|base44\.app)$/i;
/** Dois endereços do mesmo dono: www, cdn e app de um domínio só. Em hospedagem emprestada o vizinho é um estranho. */
export function mesmoDono(a, b) {
  const [x, y] = [a, b].map((h) => h.toLowerCase().replace(/^www\./, ""));
  return x === y || (!/^[\d.]+$|:/.test(x) && x.includes(".") && !EMPRESTADO.test(x) && dominioDe(x) === dominioDe(y));
}
