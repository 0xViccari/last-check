// Uma loja feita com defeitos de propósito, para ver a ferramenta trabalhar sem ter projeto. Nada aqui funciona nem abre nada.
// A chave é montada em pedaços: nenhum leitor confunde este arquivo com um vazamento.
const CHAVE = ["sk", "live", "9fK2mQ7xT4bV8nR3pL6s"].join("_");

/** Cada defeito tem o arquivo errado e o arquivo consertado: a página troca um pelo outro e roda de novo. */
export const DEFEITOS = [
  {
    id: "chave", arquivo: "app/pagar.ts",
    titulo: ["Chave do Stripe no código", "Stripe key in the code"],
    dano: ["Um estranho cobra e devolve dinheiro na sua conta.", "A stranger charges and refunds money on your account."],
    errado: `// cobra o cartão\nconst stripe = "${CHAVE}";\nexport const paga = (total: number) => cobra(stripe, total);\n`,
    certo: `// cobra o cartão\nconst stripe = process.env.STRIPE_KEY;\nexport const paga = (total: number) => cobra(stripe, total);\n`,
  },
  {
    id: "banco", arquivo: "supabase/migrations/001.sql",
    titulo: ["Tabela de pedidos aberta", "Orders table left open"],
    dano: ["Qualquer pessoa lê o e-mail de todos os seus clientes.", "Anyone reads the email of every customer."],
    errado: "create table pedidos (\n  id bigint primary key,\n  dono uuid,\n  email text\n);\n",
    certo: "create table pedidos (\n  id bigint primary key,\n  dono uuid,\n  email text\n);\nalter table pedidos enable row level security;\ncreate policy so_o_dono on pedidos for select using (auth.uid() = dono);\n",
  },
  {
    id: "busca", arquivo: "api/busca.ts",
    titulo: ["Busca montada com texto de fora", "Search built from outside text"],
    dano: ["Uma aspa no campo de busca abre o banco inteiro.", "One quote in the search box opens the whole database."],
    errado: ["export const busca = (req) =>\n  db.query(`select * from produtos where nome = '$", "{req.query.nome}'`);\n"].join(""),
    certo: "export const busca = (req) =>\n  db.query(\"select * from produtos where nome = $1\", [req.query.nome]);\n",
  },
];

const FIXOS = {
  "package.json": `${JSON.stringify({ name: "minha-loja", dependencies: { next: "16.5.3", stripe: "20.0.0", "@supabase/supabase-js": "2.90.0" } }, null, 2)}\n`,
  ".gitignore": ".env*\n!.env.example\nnode_modules\n",
  "package-lock.json": '{ "lockfileVersion": 3, "packages": {} }\n',
  "public/robots.txt": "User-agent: *\nAllow: /\nSitemap: https://minhaloja.example/sitemap.xml\n",
  "public/sitemap.xml": "<urlset><url><loc>https://minhaloja.example/</loc></url></urlset>\n",
  "public/llms.txt": "# Minha loja\n> Camisetas feitas em Santa Catarina.\n",
  "app/privacidade/page.tsx": "export default () => <main><h1>Privacidade</h1></main>;\n",
  "app/termos/page.tsx": "export default () => <main><h1>Termos</h1><p>Troca e reembolso em 7 dias.</p></main>;\n",
  "app/layout.tsx": 'export const metadata = { title: "Minha loja", description: "Camisetas" };\nexport default ({ children }) => <html lang="pt-BR"><body>{children}<footer>CNPJ {cnpj} · {endereco} · contato@minhaloja.example <a href="/termos">Termos de uso</a> <a href="/privacidade">Privacidade</a></footer></body></html>;\n',
  "testes/dono.test.js": 'it("B não abre o pedido de A", () => {})\n',
};
const CFG = { nome: "minha-loja", provas: {
  dono: { arquivo: "testes/dono.test.js", trecho: "B não abre o pedido de A" },
  ...Object.fromEntries(["equipe", "freio", "webhook", "cupom", "dados"].map((r) => [r, { naoSeAplica: "loja de exemplo" }])),
} };

/** Os arquivos da loja. `consertados`: ids dos defeitos já resolvidos. */
export function loja(consertados = []) {
  return { nome: CFG.nome, cfg: CFG, textos: { ...FIXOS, ...Object.fromEntries(DEFEITOS.map((d) => [d.arquivo, consertados.includes(d.id) ? d.certo : d.errado])) } };
}
