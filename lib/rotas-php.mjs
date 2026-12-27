// Laravel: cada método do controlador lido sozinho. O erro comum é uma ausência: acha o pedido pelo número e não pergunta de quem é.
import { foge } from "./acesso.mjs";

/** Os métodos do arquivo: o que recebem e o miolo, até o método seguinte. */
export function metodos(s) {
  const m = [...s.matchAll(/\bfunction\s+(\w{1,60})\s*\(([^{}]{0,600}?)\)\s*(?::\s*[\w?|\\]{1,80}\s*)?\{/g)].slice(0, 200);
  return m.map((x, i) => ({ nome: x[1], recebe: x[2], miolo: s.slice(x.index + x[0].length, m[i + 1]?.index ?? x.index + 6000).slice(0, 6000) }));
}
const COISA = "(?:Pedido|Order|Agendamento|Appointment|Reserva|Booking|Fatura|Invoice|Cliente|Customer|Mensagem|Message|Documento|Document|Prontuario|Paciente|Patient|Endereco|Address|Boleto|Contrato|Contract|Recibo|Receipt|Assinatura|Subscription|Cobranca|Consulta|Exame)";
export const semDonoPhp = (s, f) => /\.php$/.test(f) && !/admin|webhook|painel|backoffice/i.test(f) && !/authorizeResource|Gate::|policy|can:|role|isAdmin/i.test(s)
  && metodos(s).some(({ recebe, miolo }) => {
    const id = /\$(\w*id)\b/i.exec(recebe)?.[1];
    if (!id || !new RegExp(`\\b${COISA}::(?:with\\([^()]{0,120}\\)->)?(?:findOrFail|find)\\(\\s*\\$${foge(id)}\\s*\\)`).test(miolo)) return false;
    // `if (!$request->user())` só pergunta se alguém entrou.
    const resto = miolo.replace(/if\s*\(\s*!\s*(?:\$request->user\(\)|auth\(\)->(?:check|user)\(\)|Auth::(?:check|user)\(\))\s*\)/g, "");
    return resto !== miolo && !/user|auth|owner|dono|tenant|cliente_id|abort_(?:if|unless)|\bcan\b|403/i.test(resto);
  });

const VALOR = "(?:preco|price|valor|total|amount|subtotal|desconto|discount|valor_total|total_price)";
/** O total do pedido é feito com o preço, ou o desconto, que o visitante mandou. */
export function precoPhp(s, f) {
  if (!/\.php$/.test(f) || /admin|doac|donat|gorjeta|recarga|import|webhook/i.test(f)) return false;
  return metodos(s).some(({ miolo }) => {
    const vem = `\\$request->(?:input|get|post|float|integer)\\(\\s*["']${VALOR}["'][^()\\n]{0,40}\\)|\\$request->${VALOR}\\b(?!\\s*\\()`, nomes = [];
    for (const [, n, v] of miolo.matchAll(/\$(\w{1,40})\s*=(?!=)\s*([^;\n]{1,300})/g)) if (new RegExp(vem, "i").test(v) || nomes.some((x) => new RegExp(`\\$${x}\\b(?!->)`).test(v))) nomes.push(n);
    if (nomes.some((n) => new RegExp(`\\$${n}\\s*[!=]==?|[!=]==?\\s*\\$${n}\\b`).test(miolo))) return false;
    const grava = [...miolo.matchAll(/\b(?:Pedido|Order|Compra|Purchase|Venda|Sale)::create\(\s*\[([^\]]{0,800})\]/g), ...miolo.matchAll(/DB::table\(\s*["'](?:pedidos|orders|compras|vendas)["']\s*\)->insert(?:GetId)?\(\s*\[([^\]]{0,800})\]/g)].map((m) => m[1]);
    return grava.some((g) => new RegExp(`["']${VALOR}\\w*["']\\s*=>\\s*(?:\\(\\w+\\)\\s*)?(?:${[vem, ...nomes.map((n) => `\\$${n}\\b(?!->)`)].join("|")})`, "i").test(g));
  });
}
