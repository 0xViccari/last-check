// O que um estranho faz com cada problema, para quem não programa. Só entra o que é verdade em qualquer projeto com aquele defeito.
// O nome do problema está em falhas.mjs; o conserto, em cada regra.
export const RISCO = {
  "segredo-arquivos": ["Quem ler o código usa essa chave como se fosse você: gasta, lê ou apaga na sua conta.", "Whoever reads the code uses that key as you: spends, reads or deletes in your account."],
  "segredo-historico": ["Apagar do arquivo não adiantou: quem tiver o projeto volta no tempo e usa a chave.", "Deleting it from the file did not help: anyone with the project can go back and use the key."],
  "env-no-git": ["Todas as senhas do projeto estão guardadas junto com o código.", "Every password in the project is stored along with the code."],
  "nome-publico": ["O navegador de cada visitante recebe esse segredo.", "Every visitor's browser receives that secret."],
  "arquivo-de-chave": ["Quem tiver esse arquivo pode se passar pelo seu app ou servidor.", "Whoever has that file can pose as your app or server."],
  navegador: ["Qualquer visitante abre o código da página e copia a chave.", "Any visitor can open the page source and copy the key."],
  "ia-navegador": ["Um visitante copia a chave e usa a IA na sua conta. A fatura vem para você.", "A visitor copies the key and uses the AI on your account. You get the bill."],
  "docker-chave": ["Quem baixar a imagem lê a chave que está dentro.", "Whoever pulls the image reads the key inside."],
  rls: ["Qualquer pessoa pode ler, mudar ou apagar o que está nessa tabela, sem entrar na sua conta.", "Anyone may read, change or delete what is in this table, without signing in."],
  politica: ["Qualquer pessoa pode gravar nessa tabela, inclusive mudar o que já existe.", "Anyone may write to this table, including changing what is already there."],
  leitura: ["Os dados dos seus clientes podem ser lidos por quem não deveria.", "Your customers' data may be read by people who should not see it."],
  firebase: ["Qualquer pessoa lê e grava no seu banco.", "Anyone can read and write your database."],
  "firebase-prazo": ["Até o prazo acabar, qualquer pessoa lê e grava. Depois dele, o app para.", "Until the deadline, anyone can read and write. After it, the app stops."],
  "firebase-rt": ["Qualquer pessoa lê e grava no seu banco.", "Anyone can read and write your database."],
  "docker-porta": ["O banco fica à vista da internet, com gente tentando senha o dia todo.", "The database is in plain sight of the internet, with bots trying passwords all day."],
  tls: ["Alguém no meio da conexão pode ler e trocar o que passa por ela.", "Someone in the middle can read and change what goes through."],
  "electron-node": ["Uma página aberta no programa pode mexer nos arquivos do computador da pessoa.", "A page opened in the program can touch files on the person's computer."],
  "ci-alvo": ["Um estranho manda uma sugestão de mudança e leva as suas chaves.", "A stranger sends a pull request and leaves with your secrets."],
  "ci-texto": ["Um estranho escreve um comando no título de uma issue e ele roda na sua automação.", "A stranger writes a command in an issue title and your workflow runs it."],
  "pacote-script": ["Quem instala o projeto roda um programa que não viu.", "Whoever installs the project runs a program they never saw."],
  "ia-codigo": ["Quem convencer a IA a responder errado manda no seu servidor.", "Whoever talks the AI into a bad answer controls your server."],
  jwt: ["Uma pessoa pode entrar na conta de outra.", "A person can sign in as someone else."],
  "segredo-reserva": ["Se a chave faltar no servidor, um estranho que conhece a reserva entra como qualquer pessoa.", "If the key is missing on the server, a stranger who knows the fallback signs in as anyone."],
  "cors-codigo": ["Um site malicioso pode agir com a conta do seu cliente enquanto ele navega.", "A malicious site can act with your customer's account while they browse."],
  cors: ["Um site malicioso pode ler dados com a conta do seu cliente enquanto ele navega.", "A malicious site can read data with your customer's account while they browse."],
  "sessao-servidor": ["Uma pessoa pode mandar um cookie adulterado e se passar por outra.", "A person can send a tampered cookie and pose as someone else."],
  "aviso-pagamento": ["Um estranho pode avisar que pagou sem pagar, e o pedido é liberado.", "A stranger can say they paid without paying, and the order is released."],
  "preco-de-fora": ["O cliente muda o preço no navegador e paga o que quiser.", "The customer edits the price in the browser and pays whatever they like."],
  "cookie-codigo": ["Um script malicioso na página pode roubar o login.", "A malicious script on the page can steal the login."],
  cookie: ["Um script malicioso, ou uma rede sem proteção, pode roubar o login.", "A malicious script, or an unsafe network, can steal the login."],
  "arquivo-nome": ["Quem envia o arquivo pode gravar por cima de outro.", "Whoever uploads can overwrite another file."],
  interno: ["Quem souber o endereço baixa um arquivo que é só seu.", "Whoever knows the address downloads a file that is yours alone."],
  exposicao: ["Um estranho vê por dentro como o seu sistema funciona.", "A stranger sees how your system works inside."],
  "email-falso": ["Um golpista pode escrever aos seus clientes com o seu endereço.", "A scammer can write to your customers from your address."],
  orfao: ["Um estranho pode ocupar esse endereço e falar em seu nome.", "A stranger can take that address over and speak in your name."],
  terceiro: ["Se o outro site for invadido, o código dele roda no seu.", "If that other site is broken into, its code runs on yours."],
  "lgpd:dado": ["O dado da pessoa fica gravado em lugares que você não controla.", "The person's data gets recorded in places you do not control."],
  "inj:sql": ["Um estranho escreve um comando no lugar do texto e pode ler ou apagar o banco.", "A stranger types a command instead of text and may read or wipe the database."],
  "inj:comando": ["Um estranho pode rodar programas no seu servidor.", "A stranger may run programs on your server."],
  "inj:codigo": ["Um estranho pode rodar o que quiser dentro do seu sistema.", "A stranger may run anything inside your system."],
  "inj:arquivo": ["Um estranho pode abrir arquivos do servidor que não eram para ele.", "A stranger may open server files not meant for them."],
  "inj:endereco": ["Um estranho faz o seu servidor abrir endereços internos por ele.", "A stranger makes your server open internal addresses for them."],
  "inj:html": ["Um estranho deixa um código na página que age na conta de quem a abrir.", "A stranger leaves code on the page that acts in the account of whoever opens it."],
};
const PROVA = {
  dono: ["Se falhar, um cliente abre os dados do outro.", "If it fails, one customer opens another's data."],
  equipe: ["Se falhar, um usuário comum faz o que só o administrador pode.", "If it fails, a regular user does what only an admin may."],
  freio: ["Se falhar, um robô tenta senhas até acertar.", "If it fails, a bot tries passwords until one works."],
  webhook: ["Se falhar, um aviso falso ou repetido credita sem pagamento.", "If it fails, a fake or repeated event credits without a payment."],
  preco: ["Se falhar, o cliente escolhe quanto paga.", "If it fails, the customer picks what they pay."],
  cupom: ["Se falhar, alguém usa o mesmo desconto sem limite.", "If it fails, someone uses the same discount without limit."],
  arquivo: ["Se falhar, alguém envia um programa disfarçado de foto.", "If it fails, someone uploads a program disguised as a photo."],
  ia: ["Se falhar, uma mensagem esperta muda as regras da sua IA.", "If it fails, a clever message changes your AI's rules."],
  dados: ["Se falhar, a pessoa pede para apagar os dados e eles continuam lá.", "If it fails, a person asks for their data to be deleted and it stays."],
};
/** [pt, en] do que um estranho faz, ou nada quando não há o que dizer com certeza. */
export function risco(id) {
  if (id.startsWith("prova:")) return Object.hasOwn(PROVA, id.slice(6)) ? PROVA[id.slice(6)] : undefined;
  if (id.startsWith("privada:")) return ["Quem souber o endereço entra sem senha.", "Whoever knows the address gets in without a password."];
  return Object.hasOwn(RISCO, id) ? RISCO[id] : undefined;
}
/** O que nenhuma IA faz pela pessoa: trocar chave em painel de terceiro. */
export const SO_VOCE = /^(?:segredo-arquivos|segredo-historico|env-no-git|nome-publico|arquivo-de-chave|navegador|ia-navegador|docker-chave)$/;
