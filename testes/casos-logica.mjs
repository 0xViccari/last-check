/** Um projeto com a falha e o mesmo projeto certo, para cada regra de negocio.mjs e acordos.mjs. Tudo inventado. */
const troca = (textos, ...pares) => Object.fromEntries(Object.entries(textos).map(([f, s]) => [f, pares.reduce((a, [de, para]) => a.replaceAll(de, para), s)]));
const par = (textos, ...pares) => [textos, troca(textos, ...pares)];
const tabela = (nome, ...campos) => `model ${nome} {\n  id String @id\n${campos.map((c) => `  ${c}\n`).join("")}}\n`;

export const MAIS = {
  "regra-sem-uso": par({
    "prisma/schema.prisma": tabela("Voucher", "code String @unique", "expiresAt DateTime"),
    "src/voucher.ts": "export async function abreVoucher(code: string) {\n  const v = await prisma.voucher.findUnique({ where: { code } });\n  if (!v) throw new Error('nao existe');\n  return v;\n}\n",
  }, ["if (!v)", "if (!v || v.expiresAt < new Date())"]),
  "linha-livre": par({
    "supabase/migrations/1.sql": "create table profiles (\n  id uuid primary key,\n  nome text,\n  plan text\n);\ncreate policy \"edita\" on profiles for update using (auth.uid() = id);\n",
  }, ["using (auth.uid() = id);\n", "using (auth.uid() = id);\nrevoke update on profiles from authenticated;\ngrant update (nome) on profiles to authenticated;\n"]),
  "passo-repetido": par({
    "src/estorno.ts": "export async function estornaCompra(id: string) {\n  const c = await prisma.compra.findUnique({ where: { id } });\n  await prisma.cliente.update({ where: { id: c.clienteId }, data: { saldo: { increment: c.valor } } });\n  await prisma.compra.update({ where: { id }, data: { status: 'estornada' } });\n}\n",
  }, ["  await prisma.cliente", "  if (c.status === 'estornada') throw new Error('ja foi');\n  await prisma.cliente"]),
  "aviso-repetido": par({
    "src/webhook.ts": "export async function webhookPagamento(aviso) {\n  if (aviso.type !== 'charge.succeeded') return;\n  await prisma.cliente.update({ where: { id: aviso.cliente }, data: { saldo: { increment: aviso.valor } } });\n}\n",
  }, ["  await prisma.cliente", "  await prisma.aviso.create({ data: { eventId: aviso.id } });\n  await prisma.cliente"]),
  "desfaz-pela-metade": par({
    "src/pedidos.ts": "export async function criaPedido(p) {\n  await prisma.produto.update({ where: { id: p.produto }, data: { estoque: { decrement: p.qtd } } });\n  return prisma.pedido.create({ data: { produtoId: p.produto, qtd: p.qtd } });\n}\nexport async function cancelaPedido(id: string) {\n  const r = await prisma.pedido.updateMany({ where: { id, status: 'aberto' }, data: { status: 'cancelado' } });\n  if (!r.count) throw new Error('nao da');\n}\n",
  }, ["throw new Error('nao da');\n", "throw new Error('nao da');\n  await prisma.produto.update({ where: { id: r.produto }, data: { estoque: { increment: r.qtd } } });\n"]),
  "sem-piso": par({
    "src/conta.ts": "export function fecha(subtotal: number, cupom) {\n  const desconto = cupom.tipo === 'fixo' ? cupom.valor : 0;\n  const total = subtotal - desconto;\n  return total;\n}\n",
  }, ["subtotal - desconto;", "Math.max(0, subtotal - desconto);"]),
  "indica-a-si": par({
    "src/indica.ts": "export async function usaCodigo(eu, refCode: string) {\n  const padrinho = await prisma.cliente.findUnique({ where: { refCode } });\n  if (!padrinho) throw new Error('codigo');\n  await prisma.cliente.update({ where: { id: eu.id }, data: { referredBy: padrinho.id } });\n}\n",
  }, ["if (!padrinho)", "if (!padrinho || padrinho.id === eu.id)"]),
  "cache-sem-dono": par({
    "src/painel.ts": "export async function painel(userId: string) {\n  const pronto = await redis.get('painel:resumo');\n  if (pronto) return pronto;\n  return prisma.pedido.findMany({ where: { userId } });\n}\n",
  }, ["'painel:resumo'", "`painel:${userId}`"]),
  "convite-de-outro": par({
    "prisma/schema.prisma": tabela("Convite", "email String", "token String @unique", "usado Boolean"),
    "src/convite.ts": "export async function aceitaConvite(user, token: string) {\n  const convite = await prisma.convite.findUnique({ where: { token } });\n  if (!convite || convite.usado) throw new Error('nao vale');\n  await prisma.membro.create({ data: { pessoa: user.id, casa: convite.casa } });\n  await prisma.convite.update({ where: { token }, data: { usado: true } });\n}\n",
  }, ["|| convite.usado", "|| convite.usado || convite.email !== user.email"]),
  "cargo-acima": par({
    "src/membros.ts": "export async function mudaCargo(eu, body) {\n  if (eu.role !== 'admin' && eu.role !== 'owner') throw new Error('nao pode');\n  await prisma.membro.update({ where: { id: body.membroId, casa: eu.casa }, data: { role: body.role } });\n}\n",
  }, ["  await prisma.membro", "  if (body.role === 'owner') throw new Error('nao pode');\n  await prisma.membro"]),
  "codigo-que-fica": par({
    "src/senha.ts": "export async function redefineSenha(token: string, nova: string) {\n  const t = await prisma.pedidoDeSenha.findUnique({ where: { token } });\n  if (!t || t.vence < new Date()) throw new Error('nao vale');\n  await prisma.pessoa.update({ where: { id: t.pessoaId }, data: { password: await embaralha(nova) } });\n}\n",
  }, ["await embaralha(nova) } });\n", "await embaralha(nova) } });\n  await prisma.pedidoDeSenha.delete({ where: { token } });\n"]),
  "resposta-ignorada": par({
    "src/pode.ts": "export function podeApagar(eu, obra) {\n  return eu.casa === obra.casa;\n}\n",
    "src/obra.ts": "import { podeApagar } from './pode';\nexport async function apagaObra(eu, obra) {\n  podeApagar(eu, obra);\n  await prisma.obra.delete({ where: { chave: obra.chave } });\n}\n",
  }, ["  podeApagar(eu, obra);\n", "  if (!podeApagar(eu, obra)) throw new Error('nao pode');\n"]),
  "falha-aberta": par({
    "src/acesso.ts": "export async function temAcesso(chave: string) {\n  try {\n    const r = await consulta(chave);\n    return r.vale;\n  } catch (e) {\n    return true;\n  }\n}\nexport const abre = async (k) => (await temAcesso(k)) ? 1 : 0;\n",
  }, ["return true;", "return false;"]),
  "condicao-sempre": par({
    "src/papel.ts": "export function barra(papel: string) {\n  if (papel !== 'gerente' || papel !== 'caixa') return 403;\n  return 200;\n}\n",
  }, ["||", "&&"]),
  "porteiro-depois": [
    { "src/app.ts": "import express from 'express';\nconst app = express();\napp.post('/relatorios', gera);\napp.use(requireAuth);\napp.post('/notas', cria);\n" },
    { "src/app.ts": "import express from 'express';\nconst app = express();\napp.use(requireAuth);\napp.post('/relatorios', gera);\napp.post('/notas', cria);\n" }],
  "passa-um": par({
    "src/turma.ts": "export async function entraNaTurma(turma, aluno) {\n  const inscritos = await prisma.vagaDaTurma.count({ where: { turma: turma.chave } });\n  if (inscritos > turma.capacidade) throw new Error('lotada');\n  await prisma.vagaDaTurma.create({ data: { turma: turma.chave, aluno: aluno.chave } });\n}\n",
  }, ["inscritos > turma", "inscritos >= turma"]),
  "teste-de-novo": par({
    "src/teste.ts": "export async function liberaDias(conta) {\n  await prisma.conta.update({ where: { chave: conta.chave }, data: { trialEndsAt: daquiA(14) } });\n}\n",
  }, ["  await prisma", "  if (conta.trialEndsAt) throw new Error('ja usou');\n  await prisma"]),
  "na-duvida-sim": par({
    "src/planos.ts": "const LIMITS = { gratis: 3, pago: 50 };\nexport const quantos = (plano: string) => LIMITS[plano] ?? Infinity;\n",
  }, ["?? Infinity", "?? 0"]),
  "dominio-parecido": par({
    "src/interno.ts": "export const daCasa = (email: string) => email.endsWith('minhaempresa.com.br');\n",
  }, ["'minhaempresa", "'@minhaempresa"]),
  "checa-e-grava": par({
    "prisma/schema.prisma": tabela("Agendamento", "sala String", "hora DateTime"),
    "src/agenda.ts": "export async function marca(sala: string, hora: Date) {\n  const ja = await prisma.agendamento.findFirst({ where: { sala, hora } });\n  if (ja) throw new Error('ocupado');\n  return prisma.agendamento.create({ data: { sala, hora } });\n}\n",
  }, ["  hora DateTime\n", "  hora DateTime\n  @@unique([sala, hora])\n"]),
  "tabela-sem-dono": par({
    "app/api/notas/[id]/route.ts": "export async function GET(req, { params }) {\n  const user = await exigeUser();\n  return Response.json(await prisma.nota.findFirst({ where: { id: params.id, userId: user.id } }));\n}\n",
    "app/api/copia/[id]/route.ts": "export async function GET(req, { params }) {\n  await contaVisita();\n  return Response.json(await prisma.nota.findFirst({ where: { id: params.id } }));\n}\n",
  }, ["  await contaVisita();", "  const user = await exigeUser();"], ["{ where: { id: params.id } }", "{ where: { id: params.id, userId: user.id } }"]),
  "gravado-sem-ler": par({
    "prisma/schema.prisma": tabela("Resgate", "pontos_gastos Int"),
    "src/resgate.ts": "export async function troca(brinde, pessoa) {\n  return prisma.resgate.create({ data: { brinde: brinde.chave, pontos_gastos: brinde.custo } });\n}\nexport async function mostra(chave) {\n  const r = await prisma.resgate.findUnique({ where: { chave } });\n  return r.brinde;\n}\n",
  }, ["return r.brinde;", "return [r.brinde, r.pontos_gastos];"]),
  "trava-esquecida": par({
    "src/carteira.ts": "export async function paga(tx, loja, valor) {\n  await tx.execute('select 1 from lojas where chave = $1 for update');\n  if ((await saldo(tx, loja)) < valor) throw new Error('falta');\n  await prisma.lancamento.create({ data: { loja, valor } });\n}\nexport async function saca(tx, loja, valor) {\n  const saldoHoje = await saldo(tx, loja);\n  if (saldoHoje < valor) throw new Error('falta');\n  await prisma.lancamento.create({ data: { loja, valor } });\n}\n",
  }, ["  const saldoHoje", "  await tx.execute('select 1 from lojas where chave = $1 for update');\n  const saldoHoje"]),
  "escopo-esquecido": par({
    "app/Http/Controllers/ContatoController.php": "<?php\nclass ContatoController extends Controller {\n    public function index(Request $request) {\n        return Contato::query()->visibleTo($request->user())->get();\n    }\n}\n",
    "app/Http/Controllers/PlanilhaController.php": "<?php\nclass PlanilhaController extends Controller {\n    public function baixa(Request $request) {\n        return Contato::query()->orderBy('nome')->get();\n    }\n}\n",
  }, ["Contato::query()->orderBy('nome')", "Contato::query()->visibleTo($request->user())->orderBy('nome')"]),
  "prazo-renovavel": par({
    "src/devolucao.ts": "export function aindaDevolve(compra) {\n  return differenceInDays(new Date(), compra.updatedAt) <= 7;\n}\n",
  }, ["compra.updatedAt", "compra.entregueEm"]),
  "cache-antes-da-porta": [
    { "aulas/rotas.py": "@cached(\"aula:{aula}\")\ndef abre_aula(aula, quem):\n    ensure_access(quem, aula)\n    return texto_da(aula)\n" },
    { "aulas/rotas.py": "@cached(\"aula:{aula}\")\ndef texto(aula):\n    return texto_da(aula)\n\ndef abre_aula(aula, quem):\n    ensure_access(quem, aula)\n    return texto(aula)\n" }],
  "arredonda-por-unidade": par({
    "src/taxa.ts": "export function taxaDaVenda(preco: number, qtd: number, quantity: number) {\n  return Math.floor((preco * taxaBps) / 10000) * quantity;\n}\n",
  }, ["Math.floor((preco * taxaBps) / 10000) * quantity", "Math.floor((preco * quantity * taxaBps) / 10000)"]),
  "aprovacao-que-fica": par({
    "prisma/schema.prisma": tabela("Despesa", "valor Int", "approvedAt DateTime?"),
    "src/despesa.ts": "export async function pagaDespesa(chave) {\n  const d = await prisma.despesa.findUnique({ where: { chave } });\n  if (!d.approvedAt) throw new Error('falta aprovar');\n  await envia(d.valor);\n}\nexport async function updateDespesa(chave, input) {\n  await prisma.despesa.update({ where: { chave }, data: { valor: input.valor } });\n}\n",
  }, ["valor: input.valor }", "valor: input.valor, approvedAt: null }"]),
  "valor-nao-confere": par({
    "prisma/schema.prisma": tabela("Pedido", "total Int", "status String"),
    "src/webhook.ts": "export async function webhook(aviso) {\n  if (aviso.status !== 'approved') return;\n  await prisma.pedido.updateMany({ where: { chave: aviso.ref, status: 'pendente' }, data: { status: 'pago' } });\n}\n",
  }, ["  await prisma.pedido", "  const p = await prisma.pedido.findUnique({ where: { chave: aviso.ref } });\n  if (aviso.amount !== p.total) throw new Error('valor');\n  await prisma.pedido"]),
  "estorno-com-acesso": par({
    "src/curso.ts": "export async function confirmaCompra(c) {\n  if (c.status !== 'pendente') return;\n  await prisma.matricula.create({ data: { curso: c.curso, pessoa: c.pessoa } });\n}\nexport async function estornaCompra(c) {\n  if (c.status !== 'paga') throw new Error('nao da');\n  await prisma.compra.update({ where: { chave: c.chave }, data: { status: 'estornada' } });\n}\n",
  }, ["data: { status: 'estornada' } });\n", "data: { status: 'estornada' } });\n  await prisma.matricula.deleteMany({ where: { curso: c.curso, pessoa: c.pessoa } });\n"]),
  "teste-de-quem-cancelou": par({
    "src/assina.ts": "export async function startTrial(pessoa) {\n  const viva = await prisma.assinatura.findFirst({ where: { pessoa: pessoa.chave, status: 'ativa' } });\n  if (viva) throw new Error('ja assina');\n  await prisma.assinatura.create({ data: { pessoa: pessoa.chave, status: 'trialing' } });\n}\n",
  }, ["chave, status: 'ativa'", "chave"], ["if (viva)", "const jaUsou = pessoa.jaUsouTeste || (await alreadyTried(pessoa));\n  if (viva || jaUsou)"]),
  "saiu-e-ficou": par({
    "prisma/schema.prisma": tabela("Pessoa", "nome String", "currentTeamId String?"),
    "src/equipe.ts": "export async function removeMembro(equipe, pessoa) {\n  await prisma.membro.deleteMany({ where: { equipe: equipe.chave, pessoa: pessoa.chave } });\n}\n",
  }, ["pessoa: pessoa.chave } });\n", "pessoa: pessoa.chave } });\n  await prisma.pessoa.update({ where: { chave: pessoa.chave }, data: { currentTeamId: null } });\n"]),
  "dia-em-utc": par({
    "prisma/schema.prisma": tabela("Loja", "nome String", "timezone String"),
    "src/prazo.ts": "/** Prazo para o cliente pedir cancelamento. */\nexport function diaDoPrazo(quando: Date, loja) {\n  const cancelaAte = quando.toISOString().slice(0, 10);\n  return cancelaAte;\n}\nexport const cancelamento = diaDoPrazo;\n",
  }, ["quando.toISOString().slice(0, 10)", "formataNoFuso(quando, loja.timezone)"]),
  "fuso-do-cliente": par({
    "src/perfil.ts": "export async function updateProfile(eu, dados) {\n  await prisma.pessoa.update({ where: { chave: eu.chave }, data: { timezone: dados.timezone } });\n}\n",
    "src/checkin.ts": "export async function fazCheckin(eu) {\n  const dia = diaEm(eu.timezone);\n  if (await jaFez(eu, dia)) throw new Error('hoje ja foi');\n  await prisma.presente.create({ data: { pessoa: eu.chave, dia, pontos: 5 } });\n}\n",
  }, ["diaEm(eu.timezone)", "diaEm(CIDADE_DA_LOJA)"]),
  "proposta-reusada": par({
    "prisma/schema.prisma": tabela("Proposta", "preco Int", "status String") + tabela("Pedido", "propostaId String"),
    "src/compra.ts": "export async function compraPelaProposta(eu, propostaId) {\n  const o = await prisma.proposta.findFirst({ where: { chave: propostaId, status: 'aceita' } });\n  if (!o) throw new Error('nao vale');\n  await prisma.pedido.create({ data: { propostaId, preco: o.preco } });\n}\n",
  }, ["preco: o.preco } });\n", "preco: o.preco } });\n  await prisma.proposta.update({ where: { chave: propostaId }, data: { status: 'usada' } });\n"]),
  "soma-de-tudo": par({
    "src/extrato.ts": "export const devolve = (eu, points) => lanca(eu, points, 'estorno');\nexport const nivel = (eu) => sql(`select sum(points) from extrato where pessoa = $1 and points > 0`);\n",
  }, ["points > 0`", "points > 0 and tipo in ('compra')`"]),
  "indicacao-velha": par({
    "src/indicacao.ts": "export async function usaIndicacao(eu, code) {\n  const quem = await prisma.pessoa.findUnique({ where: { code } });\n  if (!quem || quem.chave === eu.chave) throw new Error('nao vale');\n  await prisma.premio.create({ data: { pessoa: quem.chave, pontos: 100 } });\n}\n",
  }, ["|| quem.chave === eu.chave", "|| quem.chave === eu.chave || eu.createdAt < semanaPassada()"]),
  "estorno-sem-desconto": par({
    "prisma/schema.prisma": tabela("Pedido", "discountCents Int", "total Int"),
    "src/devolve.ts": "export function valorDaDevolucao(pedido, item) {\n  return item.unitPrice * item.qtd;\n}\nexport const abatido = (p) => p.discountCents;\n",
  }, ["return item.unitPrice * item.qtd;", "return item.unitPrice * item.qtd - parteDoDesconto(pedido.discountCents, item);"]),
  "cupom-so-dos-pagos": par({
    "src/cupom.ts": "export async function vezesUsado(cupom, pessoa) {\n  return prisma.pedido.count({ where: { cupom: cupom.chave, pessoa: pessoa.chave, status: 'pago' } });\n}\n",
  }, ["status: 'pago'", "status: { in: ['pago', 'pendente'] }"]),
  "outro-sem-conferir": par({
    "prisma/schema.prisma": tabela("Servico", "salonId String", "preco Int") + tabela("Horario", "salonId String", "quando DateTime"),
    "src/marca.ts": "export async function marcaHorario(salao, input) {\n  const s = await prisma.servico.findFirst({ where: { id: input.servico, salonId: salao.chave } });\n  const h = await prisma.horario.findFirst({ where: { id: input.horario } });\n  if (!s || !h) throw new Error('nao existe');\n  return [s, h];\n}\n",
  }, ["{ id: input.horario }", "{ id: input.horario, salonId: salao.chave }"]),
  "qualquer-lado": par({
    "src/entrega.ts": "export async function confirmaEntrega(eu, v) {\n  if (v.buyerId !== eu.chave && v.sellerId !== eu.chave) throw new Error('nao e seu');\n  if (v.status !== 'enviado') throw new Error('ainda nao');\n  await liberaSaldo(v);\n}\n",
  }, ["v.buyerId !== eu.chave && v.sellerId !== eu.chave", "v.buyerId !== eu.chave"]),
  "sobe-sem-cobrar": par({
    "src/plano.ts": "export async function changePlan(conta, novo) {\n  await prisma.conta.update({ where: { chave: conta.chave }, data: { plan: novo } });\n}\n",
  }, ["  await prisma", "  await cobraDiferenca(conta, novo);\n  await prisma"]),
  "unico-por-pessoa": par({
    "db/1.sql": "create table notas_lidas (\n  user_id uuid not null,\n  receipt_id text not null,\n  unique (user_id, receipt_id)\n);\n",
  }, ["unique (user_id, receipt_id)", "unique (receipt_id)"]),
  "conta-repetido": par({
    "prisma/schema.prisma": tabela("Progresso", "aula String", "pessoa String"),
    "src/progresso.ts": "export async function marcaAula(aula, pessoa) {\n  await prisma.progresso.create({ data: { aula, pessoa } });\n}\nexport async function terminou(pessoa, total) {\n  const feitas = await prisma.progresso.count({ where: { pessoa } });\n  return feitas >= total;\n}\n",
  }, ["  pessoa String\n", "  pessoa String\n  @@unique([aula, pessoa])\n"]),
  "limite-sem-soma": par({
    "prisma/schema.prisma": tabela("Cupom", "codigo String @unique", "usos Int @default(0)", "limiteUsos Int"),
    "src/cupom.ts": "export async function valeCupom(codigo: string) {\n  const c = await prisma.cupom.findUnique({ where: { codigo } });\n  if (!c || c.usos >= c.limiteUsos) throw new Error('esgotou');\n  return c.desconto;\n}\n",
  }, ["  return c.desconto;", "  const r = await prisma.cupom.updateMany({ where: { codigo, usos: { lt: c.limiteUsos } }, data: { usos: { increment: 1 } } });\n  if (!r.count) throw new Error('esgotou');\n  return c.desconto;"]),
  "limite-so-na-rota": par({
    "supabase/migrations/1.sql": "create table recados (\n  id uuid primary key,\n  autor uuid not null,\n  texto text\n);\ncreate policy \"envia\" on recados for insert with check (autor = auth.uid());\n",
    "app/api/recados/route.ts": "export async function POST(req) {\n  const { supabase, eu } = await quem();\n  const { count } = await supabase.from('recados').select('id', { count: 'exact', head: true }).eq('autor', eu.id);\n  if ((count ?? 0) >= LIMITE_GRATIS) return nega();\n  const { texto } = await req.json();\n  await supabase.from('recados').insert({ autor: eu.id, texto });\n  return Response.json({ ok: true });\n}\n",
  }, ["with check (autor = auth.uid());\n", "with check (autor = auth.uid());\nrevoke insert on recados from authenticated;\n"]),
  "email-sem-confirmar": par({
    "prisma/schema.prisma": tabela("Pessoa", "email String @unique", "emailVerified DateTime?"),
    "src/porta.ts": "export const passa = (eu) => Boolean(eu.emailVerified);\n",
    "src/perfil.ts": "export async function salvaPerfil(eu, dados) {\n  await prisma.pessoa.update({ where: { chave: eu.chave }, data: { nome: dados.nome, email: dados.email } });\n}\n",
  }, ["email: dados.email }", "email: dados.email, emailVerified: null }"]),
};
