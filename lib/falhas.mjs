// O nome de cada problema quando ele EXISTE. Certo diz a regra ("Nenhuma chave nos arquivos"); errado diz o que aconteceu ("Chave escrita no código").
// "✕ Nenhuma chave nos arquivos" fazia a pessoa ler o contrário. O id é o mesmo; só o texto muda.
export const FALHA = {
  // Segredos
  "segredo-arquivos": ["Chave escrita no código", "Key written in the code"],
  "segredo-historico": ["Chave guardada no histórico do git", "Key kept in the git history"],
  "sem-git": ["Projeto sem git", "Project without git"],
  "env-no-git": ["Arquivo de senhas (.env) foi para o git", "The .env file reached git"],
  gitignore: ["O .env pode ir para o git sem querer", "The .env can reach git by accident"],
  "nome-publico": ["Segredo com nome que o navegador recebe", "Secret under a name the browser receives"],
  "arquivo-de-chave": ["Arquivo de chave ou certificado no projeto", "Key or certificate file in the project"],
  // Dependências
  "sem-trava": ["Versões soltas", "Unpinned versions"],
  // Banco
  rls: ["Tabela do Supabase aberta para qualquer pessoa (sem RLS)", "Supabase table open to anyone (no RLS)"],
  politica: ["Política que deixa todo mundo gravar", "A policy that lets everyone write"],
  leitura: ["Tabela com dado de cliente aberta para leitura", "Table with customer data open for reading"],
  firebase: ["Regras do Firebase abertas", "Firebase rules are open"],
  "firebase-prazo": ["Firebase em modo de teste", "Firebase is in test mode"],
  "firebase-rt": ["Banco em tempo real do Firebase aberto", "Firebase realtime database is open"],
  // Aplicativo, programa, extensão
  "android-debug": ["Android em modo de depuração", "Android is debuggable"],
  "android-http": ["Android conversa sem https", "Android talks without https"],
  "ios-http": ["iPhone conversa sem https", "iOS talks without https"],
  "flutter-env": ["O .env vai dentro do app Flutter", "The .env ships inside the Flutter app"],
  "electron-node": ["Janela do Electron com acesso ao computador", "Electron windows have Node access"],
  "electron-isola": ["Electron sem a página isolada", "Electron context isolation is off"],
  "electron-web": ["Electron com a proteção do navegador desligada", "Electron web security is off"],
  "tauri-csp": ["Tauri sem política de conteúdo", "Tauri has no content policy"],
  "ext-tudo": ["A extensão pede acesso a todos os sites", "The extension asks for every site"],
  "ext-eval": ["A extensão roda texto como código", "The extension evals text"],
  // Servidor
  tls: ["Conexão que aceita certificado falso", "A connection accepts a fake certificate"],
  "django-debug": ["Django em modo de depuração", "Django debug is on"],
  "django-host": ["Django atende qualquer endereço", "Django answers for any host"],
  "flask-debug": ["Flask em modo de depuração", "Flask debug is on"],
  "php-info": ["Página mostra a configuração do PHP", "A page prints the PHP configuration"],
  "dev-rede": ["Servidor de desenvolvimento aberto na rede", "The dev server is open to the network"],
  "docker-chave": ["Chave dentro da imagem Docker", "Key baked into the Docker image"],
  "docker-porta": ["Banco do Docker aberto para a internet", "The Docker database is open to the internet"],
  "docker-privilegio": ["Container que manda no servidor inteiro", "A container controls the whole server"],
  // GitHub Actions
  "ci-poder": ["Automação com poder demais", "The workflow can do too much"],
  "ci-versao": ["Ação de terceiro sem versão fixa", "Third-party action with no pinned version"],
  "ci-alvo": ["Código de estranho roda com as suas chaves", "Strangers' code runs with your secrets"],
  "ci-texto": ["Título de issue vira comando", "An issue title becomes a command"],
  // Contas, pagamento e IA
  "pacote-script": ["Instalar o projeto baixa e roda algo escondido", "Installing downloads and runs something hidden"],
  "ia-navegador": ["A chave da IA vai para o navegador", "The AI key reaches the browser"],
  "ia-codigo": ["Resposta da IA vira comando", "AI output becomes a command"],
  jwt: ["O login aceita crachá falso (JWT)", "Login tokens can be forged (JWT)"],
  "segredo-reserva": ["Sem a chave configurada, usa uma que todo mundo conhece", "With no key set, the app falls back to a known one"],
  "cors-codigo": ["Outro site pode usar o login do seu cliente (CORS)", "Other sites can use your customer's login (CORS)"],
  "sessao-servidor": ["O servidor não confere quem está logado (Supabase)", "The server does not verify who is signed in (Supabase)"],
  "aviso-pagamento": ["Aviso de pagamento aceito sem conferir", "Payment notifications are not verified"],
  "preco-de-fora": ["O preço cobrado vem do navegador", "The charged price comes from the browser"],
  "cookie-codigo": ["Cookie de login ao alcance de scripts", "The login cookie is within reach of scripts"],
  "arquivo-nome": ["Arquivo enviado escolhe o próprio nome", "Uploads choose their own name"],
  // Achável
  "robots-ia": ["Buscas com IA bloqueadas", "AI search is blocked"],
  titulo: ["Página sem título ou descrição", "Page with no title or description"],
  og: ["Link compartilhado aparece sem foto", "Shared links show no image"],
  jsonld: ["Sem dados estruturados para o Google", "No structured data for Google"],
  h1lang: ["Título principal ou idioma da página fora do lugar", "Main heading or page language is off"],
  robots: ["robots.txt faltando ou bloqueando o site", "robots.txt missing or blocking the site"],
  sitemap: ["Sem mapa do site (sitemap.xml)", "No sitemap.xml"],
  llms: ["Sem llms.txt, o resumo do site para as IAs", "No llms.txt, the site summary for AIs"],
  // Página
  noindex: ["Página pública escondida da busca", "Public page hidden from search"],
  vazia: ["A página chega sem texto", "The page arrives with no text"],
  canonical: ["Endereço oficial da página errado (canonical)", "Wrong official page address (canonical)"],
  modelo: ["O título ainda é o do modelo", "The title is still the template's"],
  rascunho: ["Texto de rascunho no ar", "Draft text left in"],
  "link-quebrado": ["Link quebrado na home", "Broken link on the home page"],
  zoom: ["Zoom bloqueado no celular", "Zoom is blocked on phones"],
  "jsonld-valido": ["Dados estruturados com erro", "Structured data is broken"],
  "link-vazio": ["Link que não leva a lugar nenhum", "Link that goes nowhere"],
  alt: ["Imagem sem descrição", "Image with no description"],
  campo: ["Campo sem nome", "Field with no name"],
  botao: ["Botão de ícone sem nome", "Icon button with no name"],
  "imagem-pesada": ["Imagem acima de 500 KB", "Image over 500 KB"],
  compressao: ["O servidor manda tudo sem comprimir", "The server sends everything uncompressed"],
  "js-pesado": ["A home carrega código demais", "The home page loads too much code"],
  // Site no ar
  https: ["O site abre sem cadeado", "The site opens without a padlock"],
  hsts: ["O navegador ainda pode tentar sem https (HSTS)", "Browsers may still try plain http (HSTS)"],
  nosniff: ["O navegador pode confundir o tipo de um arquivo", "Browsers may guess file types"],
  moldura: ["Outro site pode abrir o seu por dentro", "Another site can frame yours"],
  referencia: ["O site conta de onde a pessoa veio", "The site leaks where people came from"],
  csp: ["Script de fora pode rodar no seu site (CSP)", "Outside scripts can run on your site (CSP)"],
  cors: ["Outro site lê dados em nome do visitante (CORS)", "Other sites can read data as the visitor (CORS)"],
  cookie: ["Cookie de login sem proteção", "The login cookie is unprotected"],
  interno: ["Arquivo interno abre no navegador", "An internal file opens in the browser"],
  exposicao: ["Painel ou medidor interno aberto", "An internal panel or metrics page is open"],
  privada: ["Página fechada abre sem entrar", "A private page opens without signing in"],
  publicas: ["Página pública fora do ar", "A public page is down"],
  terceiro: ["Biblioteca de fora carregada sem conferir", "Outside library loaded without verification"],
  navegador: ["Chave no código que o navegador baixa", "Key in the code browsers download"],
  barrado: ["A conferência não chegou até o fim", "The check did not run to the end"],
  mapas: ["O código-fonte original vai junto", "The original source is shipped along"],
  "email-falso": ["Dá para mandar e-mail se passando pelo seu domínio", "Someone can send email as your domain"],
  orfao: ["Subdomínio abandonado", "Abandoned subdomain"],
  // Aparência
  "aparencia:viewport": ["Página que não se ajusta ao celular", "Page that does not fit the phone"],
  "aparencia:favicon": ["Sem ícone na aba (favicon)", "No tab icon (favicon)"],
  "aparencia:fontes": ["Fontes demais", "Too many fonts"],
  // Lei e LGPD
  "legal:id": ["Não mostra quem responde pelo site", "Does not show who is responsible"],
  "legal:termos": ["Sem termos de uso", "No terms of use"],
  "lgpd:politica": ["Sem política de privacidade à vista", "No privacy policy in sight"],
  "lgpd:cookie": ["Rastreia sem avisar", "Tracks without warning"],
  "lgpd:dado": ["Dado pessoal na URL ou no log", "Personal data in the URL or the log"],
  "lgpd:canal": ["A política não diz com quem falar", "The policy does not say who to contact"],
  "lei:arrependimento": ["Não diz como desistir da compra em 7 dias", "Does not say how to cancel a purchase within 7 days"],
  "lei:cancelar": ["Cobra todo mês e não diz como cancelar", "Charges monthly and does not say how to cancel"],
  "lei:avista": ["Parcela sem o preço à vista", "Installments without the full price"],
  "lei:comissao": ["Link com comissão sem aviso", "Affiliate link with no notice"],
  "lei:sorteio": ["Sorteio sem a autorização", "Raffle with no authorization"],
  "lei:medico": ["Site de médico sem o CRM", "Doctor's site without the license number"],
};
/** Estes já nascem dizendo o problema, ou são o nome da regra que falta provar. */
export const JA_DIZ = /^(?:inj:|prova:|site$)/;

/** Título do problema: [pt, en], ou nada quando o próprio item já diz. */
export function falha(id, nivel) {
  if (id.startsWith("dep:")) { const f = id.slice(4); return nivel === "trava" ? [`Pacote com falha grave (${f})`, `Package with a serious hole (${f})`] : [`Pacote com falha conhecida (${f})`, `Package with a known hole (${f})`]; }
  if (id.startsWith("sem-trava:")) return [`Versões soltas em ${id.slice(10)}`, `Unpinned versions in ${id.slice(10)}`];
  if (id.startsWith("privada:")) return [`${id.slice(8)} abre sem entrar`, `${id.slice(8)} opens without signing in`];
  return FALHA[id];
}
