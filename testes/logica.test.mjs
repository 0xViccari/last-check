import assert from "node:assert/strict";
import { test } from "node:test";
import { opcoes, Relatorio } from "../lib/base.mjs";
import { FALHA } from "../lib/falhas.mjs";
import { LOGICA, logica } from "../lib/logica.mjs";
import { ProjetoMemoria } from "../lib/memoria.mjs";
import { risco } from "../lib/riscos.mjs";
import { rapido } from "./ajuda.mjs";
import { MAIS } from "./casos-logica.mjs";

opcoes.en = false;
const roda = (textos, cfg = {}) => { const rel = new Relatorio(); logica(new ProjetoMemoria(textos), cfg, rel); return rel.itens.filter((i) => i.nivel !== "ok"); };
const ids = (textos, cfg) => roda(textos, cfg).map((i) => i.id);

/** Cada regra: [projeto com a falha, o mesmo projeto certo]. */
const CASOS = {
  "espera": [
    { "lib/pode.ts": "export async function podeEditar(id: string) {\n  return (await db.find(id)) != null;\n}\n", "app/rota.ts": "export async function POST(req) {\n  if (!podeEditar(req.id)) return new Response(null, { status: 403 });\n  await apaga(req.id);\n}\n" },
    { "lib/pode.ts": "export async function podeEditar(id: string) {\n  return (await db.find(id)) != null;\n}\n", "app/rota.ts": "export async function POST(req) {\n  if (!(await podeEditar(req.id))) return new Response(null, { status: 403 });\n  await apaga(req.id);\n}\n" }],
  "ponto-no-endereco": [
    { "middleware.ts": "export async function middleware(r) { const s = await getSession(r); if (!s) return nega(); }\nexport const config = { matcher: ['/((?!_next|.*\\\\..*).*)'] };\n", "app/api/admin/vendas.csv/route.ts": "export async function GET() {\n  return new Response(await tudo());\n}\n" },
    { "middleware.ts": "export async function middleware(r) { const s = await getSession(r); if (!s) return nega(); }\nexport const config = { matcher: ['/((?!_next|.*\\\\..*).*)'] };\n", "app/api/admin/vendas.csv/route.ts": "export async function GET() {\n  const s = await getSession();\n  if (!s) return nega();\n  return new Response(await tudo());\n}\n" }],
  "cargo-do-cadastro": [
    { "supabase/migrations/1.sql": "create function meu_cargo() returns text language sql as $$ select auth.jwt() -> 'user_metadata' ->> 'cargo' $$;\n" },
    { "supabase/migrations/1.sql": "create function meu_cargo() returns text language sql as $$ select auth.jwt() -> 'app_metadata' ->> 'cargo' $$;\n" }],
  "guarda-parada": [
    { "lib/tentativas.ts": "export async function registraFalhaLogin(email: string) {\n  await db.tentativa.create({ data: { email } });\n}\nexport async function passouDoLimite(email: string) {\n  return (await db.tentativa.count({ where: { email } })) > 5;\n}\n", "app/entrar.ts": "import { passouDoLimite } from './lib/tentativas';\nexport async function POST(r) {\n  if (await passouDoLimite(r.email)) return nega();\n  return entra(r);\n}\n" },
    { "lib/tentativas.ts": "export async function registraFalhaLogin(email: string) {\n  await db.tentativa.create({ data: { email } });\n}\n", "app/entrar.ts": "import { registraFalhaLogin } from './lib/tentativas';\nexport async function POST(r) {\n  if (!(await confere(r))) { await registraFalhaLogin(r.email); return nega(); }\n  return entra(r);\n}\n" }],
  "so-na-memoria": [
    { "app/Models/Convite.php": "<?php\nclass Convite extends Model {\n    public function marcaUsado(): void {\n        $this->used_at = now();\n    }\n}\n" },
    { "app/Models/Convite.php": "<?php\nclass Convite extends Model {\n    public function marcaUsado(): void {\n        $this->used_at = now();\n        $this->save();\n    }\n}\n", "app/aceita.php": "<?php\n$convite->marcaUsado();\n" }],
  "conta-depois": [
    { "src/cupom.ts": "export async function usa(c) {\n  if (c.usedCount >= c.maxUses) throw new Error('acabou');\n  await prisma.cupom.update({ where: { id: c.id }, data: { usedCount: { increment: 1 } } });\n}\n" },
    { "src/cupom.ts": "export async function usa(c) {\n  if (c.usedCount >= c.maxUses) throw new Error('acabou');\n  const r = await prisma.cupom.updateMany({ where: { id: c.id, usedCount: { lt: c.maxUses } }, data: { usedCount: { increment: 1 } } });\n  if (!r.count) throw new Error('acabou');\n}\n" }],
  "area-sem-cargo": [
    { "src/app.ts": "import devolve from './rotas/devolve';\nimport precos from './rotas/precos';\napp.use('/api/admin/precos', entrou, requireRole('admin'), precos);\napp.use('/api/admin/devolucoes', entrou, devolve);\n", "src/rotas/devolve.ts": "const r = Router();\nr.post('/', async (req, res) => res.json(await devolver(req.body.id)));\nexport default r;\n", "src/rotas/precos.ts": "const r = Router();\nexport default r;\n" },
    { "src/app.ts": "import devolve from './rotas/devolve';\napp.use('/api/admin', entrou, requireRole('admin'));\napp.use('/api/admin/devolucoes', devolve);\n", "src/rotas/devolve.ts": "const r = Router();\nr.post('/', async (req, res) => res.json(await devolver(req.body.id)));\nexport default r;\n" }],
  "rota-fora-do-grupo": [
    { "routes/api.php": "<?php\nRoute::middleware('cargo:dono')->group(function () {\n    Route::post('/obras', [ObraController::class, 'store']);\n});\nRoute::patch('/obras/{id}/custo', [ObraController::class, 'custo']);\n", "app/Http/Controllers/ObraController.php": "<?php\nclass ObraController extends Controller {\n    public function custo(Request $request, $id) {\n        return Obra::find($id)->update(['custo' => $request->custo]);\n    }\n}\n" },
    { "routes/api.php": "<?php\nRoute::middleware('cargo:dono')->group(function () {\n    Route::post('/obras', [ObraController::class, 'store']);\n    Route::patch('/obras/{id}/custo', [ObraController::class, 'custo']);\n});\n", "app/Http/Controllers/ObraController.php": "<?php\nclass ObraController extends Controller {\n    public function custo(Request $request, $id) {\n        return Obra::find($id)->update(['custo' => $request->custo]);\n    }\n}\n" }],
  "campo-de-poder": [
    { "src/esquemas.ts": "const base = z.object({ nome: z.string(), saldo: z.number() });\nexport const updateProfileSchema = base.partial();\n", "src/perfil.ts": "import { updateProfileSchema } from './esquemas';\nexport const salva = (req) => grava(updateProfileSchema.parse(req.body));\n" },
    { "src/esquemas.ts": "const base = z.object({ nome: z.string(), saldo: z.number() });\nexport const updateProfileSchema = base.omit({ saldo: true }).partial();\n", "src/perfil.ts": "import { updateProfileSchema } from './esquemas';\nexport const salva = (req) => grava(updateProfileSchema.parse(req.body));\n" }],
  "embaralhado-cru": [
    { "src/sessao.ts": "export const cria = (token) => db.sessao.create({ data: { tokenHash: hashToken(token) } });\nexport const sai = (refreshToken) => db.sessao.deleteMany({ where: { tokenHash: refreshToken } });\n" },
    { "src/sessao.ts": "export const cria = (token) => db.sessao.create({ data: { tokenHash: hashToken(token) } });\nexport const sai = (refreshToken) => db.sessao.deleteMany({ where: { tokenHash: hashToken(refreshToken) } });\n" }],
  "irma-sem-conferir": [
    { "curso/views.py": "def aula(request, aula_id):\n    a = Aula.objects.get(pk=aula_id)\n    if not can_access_plan(request.user, a):\n        return nega()\n    return mostra(a)\n\ndef apostila(request, aula_id):\n    a = Aula.objects.get(pk=aula_id)\n    return FileResponse(a.pdf)\n" },
    { "curso/views.py": "def aula(request, aula_id):\n    a = Aula.objects.get(pk=aula_id)\n    if not can_access_plan(request.user, a):\n        return nega()\n    return mostra(a)\n\ndef apostila(request, aula_id):\n    a = Aula.objects.get(pk=aula_id)\n    if not can_access_plan(request.user, a):\n        return nega()\n    return FileResponse(a.pdf)\n" }],
  "nivel-sem-par": [
    { "curso/planos.py": "PLANOS = [('gratis', 'Grátis'), ('mensal', 'Mensal'), ('anual', 'Anual')]\nNIVEL = {'gratis': 0, 'mensal': 1, 'premium': 2}\n\ndef pode(a, b):\n    return NIVEL.get(a, 0) >= NIVEL.get(b, 0)\n" },
    { "curso/planos.py": "PLANOS = [('gratis', 'Grátis'), ('mensal', 'Mensal'), ('anual', 'Anual')]\nNIVEL = {'gratis': 0, 'mensal': 1, 'anual': 2}\n\ndef pode(a, b):\n    return NIVEL.get(a, 0) >= NIVEL.get(b, 0)\n" }],
  "assinatura-cortada": [
    { "pagamento.py": "def vale(corpo, assinatura):\n    certo = hmac.new(CHAVE, corpo, hashlib.sha256).hexdigest()\n    return hmac.compare_digest(certo[:len(assinatura)], assinatura)\n" },
    { "pagamento.py": "def vale(corpo, assinatura):\n    certo = hmac.new(CHAVE, corpo, hashlib.sha256).hexdigest()\n    return hmac.compare_digest(certo, assinatura)\n" }],
  "existe-nao-basta": [
    { "database/migrations/1_obras.php": "<?php\nSchema::create('obras', function (Blueprint $t) {\n    $t->id();\n    $t->foreignId('team_id');\n});\n", "app/Http/Requests/NovaTarefa.php": "<?php\nclass NovaTarefa extends FormRequest {\n    public function rules() { return ['obra_id' => ['required', 'exists:obras,id']]; }\n}\n" },
    { "database/migrations/1_obras.php": "<?php\nSchema::create('obras', function (Blueprint $t) {\n    $t->id();\n    $t->foreignId('team_id');\n});\n", "app/Http/Requests/NovaTarefa.php": "<?php\nclass NovaTarefa extends FormRequest {\n    public function rules() { return ['obra_id' => ['required', Rule::exists('obras', 'id')->where('team_id', $this->user()->team_id)]]; }\n}\n" }],
  "libera-antes": [
    { "app/Policies/ObraPolicy.php": "<?php\nclass ObraPolicy {\n    public function before(User $u) {\n        if ($u->role === 'admin') { return true; }\n    }\n    public function view(User $u, Obra $o) { return $u->team_id === $o->team_id; }\n}\n" },
    { "app/Policies/ObraPolicy.php": "<?php\nclass ObraPolicy {\n    public function before(User $u) {\n        if ($u->is_super_admin) { return true; }\n    }\n    public function view(User $u, Obra $o) { return $u->team_id === $o->team_id; }\n}\n" }],
  "sabe-e-nao-usa": [
    { "app/api/laudos/[id]/route.ts": "export async function GET(req, { params }) {\n  const user = await getUser();\n  if (!user) return nega();\n  const { data } = await createAdminClient().from('laudos').select('*').eq('id', params.id).single();\n  return Response.json(data);\n}\n" },
    { "app/api/laudos/[id]/route.ts": "export async function GET(req, { params }) {\n  const user = await getUser();\n  if (!user) return nega();\n  const { data } = await createAdminClient().from('laudos').select('*').eq('id', params.id).eq('paciente', user.id).single();\n  return Response.json(data);\n}\n" }],
  "filtro-que-some": [
    { "src/pedidos.ts": "import { prisma } from './db';\ninterface Quem {\n  userId?: string;\n}\nexport async function abre(id: string, quem: Quem) {\n  return prisma.pedido.findFirst({ where: { id, userId: quem.userId } });\n}\n" },
    { "src/pedidos.ts": "import { prisma } from './db';\ninterface Quem {\n  userId?: string;\n}\nexport async function abre(id: string, quem: Quem) {\n  if (!quem.userId) throw new Error('sem dono');\n  return prisma.pedido.findFirst({ where: { id, userId: quem.userId } });\n}\n" }],
};
Object.assign(CASOS, MAIS);

test("toda regra de lógica tem um caso errado e um certo", () => assert.deepEqual(Object.keys(CASOS).sort(), [...LOGICA].sort()));
for (const [id, [errado, certo]] of Object.entries(CASOS)) test(`${id}: acusa o errado e cala no certo`, () => {
  assert.ok(ids(errado).includes(id), `não achou: ${ids(errado)}`);
  assert.deepEqual(ids(certo), [], "acusou o certo");
});
test("lógica avisa, nunca trava, e diz o lugar, o nome da falha e o risco", () => {
  for (const id of LOGICA) {
    const i = roda(CASOS[id][0]).find((x) => x.id === id);
    assert.equal(i.nivel, "avisa", id); assert.match(i.detalhe, /\.\w+:\d+$/, id); assert.ok(i.conserto.length > 30, id); assert.ok(FALHA[id] && risco(id), id);
  }
});
test("aceito com motivo sai do aviso", () => assert.deepEqual(ids(CASOS["libera-antes"][0], { aceitos: { "libera-antes:app/Policies/ObraPolicy.php": "uma equipe só" } }), []));
test("regra que para no meio aparece como não conferida, nunca como certa", () => {
  const p = new ProjetoMemoria({ "a.ts": "x" }), rel = new Relatorio(); p.le = () => { throw new Error("disco"); }; logica(p, {}, rel);
  assert.ok(rel.itens.length >= LOGICA.length - 6 && rel.itens.some((i) => i.duvida && /não deu para conferir/.test(i.detalhe)));
});
test("o mesmo erro num arquivo de teste não conta", () => assert.deepEqual(ids(Object.fromEntries(Object.entries(CASOS.espera[0]).map(([f, s]) => [`tests/${f.replace(".ts", ".test.ts")}`, s]))), []));
test("projeto feito para cansar a leitura termina logo", async () => {
  const s = "if (" + "podeX(".repeat(20000) + "\n" + "const a = z.object({ ".repeat(8000) + "\nexport async function podeX(a) {\n" + "  { ".repeat(20000);
  await rapido(5000, "lógica", () => roda({ "a.ts": s, "b.php": `<?php ${"middleware('cargo')->".repeat(8000)}`, "c.py": "def a(request, x_id):\n" + "    a[:len(".repeat(8000) }));
});
