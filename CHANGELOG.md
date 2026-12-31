# Versões

## 2.27.0

- **O texto do Google cortado no meio da frase.** O site fatia a descrição ou o título para caber e o resultado sai "preço de hoje e alerta de…". Ele avisa quando termina em reticências e quando várias páginas param no mesmo tamanho exato, e diz quais são. Reticências de propósito, como "e muito mais…", não contam. Nasceu de quatro sites nossos com o mesmo defeito no mesmo dia.

## 2.26.0

- **O site com www e sem www.** Quem é o dono digita sempre do mesmo jeito e nunca vê o outro quebrado. Ele abre os dois e diz se um não abre, dá erro, leva para outro lugar ou serve uma cópia que o Google pode contar como outro site. Nasceu de dois casos em nove sites nossos.
- **`http` que não vira `https`.** Agora ele também confere quando você passa o endereço já com cadeado.
- As duas valem no comando, na skill e na Action. Pela página, não: o servidor de lá às vezes recebe erro de site que está bom.

## 2.25.0

- **Comando mais novo que o Node prometido.** O código funciona no seu computador e quebra no servidor, ou no de quem instala. Ele lê o `engines`, o `.nvmrc` e o `Dockerfile` e mostra a linha. Nasceu de um erro nosso, que o teste no Node 20 pegou antes de sair.

## 2.24.0

**O defeito aparece marcado na foto da tela, e a última olhada pega o que a IA esquece na entrega.**

- **Foto marcada.** Com `--tela` e `--html`, cada defeito de tela vem com um quadro em cima, na largura em que apareceu.
- **Quatro medidas novas na tela.** Botão coberto por outra coisa, botão que o leitor de tela não sabe o nome, letra apagada demais e letra miúda.
- **O que vai junto sem querer.** Planilha ou cópia do banco com dado de gente, gravação de rede, registro de erro, dado pessoal escrito no registro, título do modelo que ninguém trocou.
- **Dado de exemplo no lugar do seu.** "Atendente 1, Atendente 2" ou "PREENCHER" prestes a ir ao ar.
- **Promoção que venceu.** Faixa ou aviso com data que já passou.
- **Firebase mais justo.** Aula, preço ou anúncio de leitura pública não trava mais. Em troca, ele avisa quando basta ter uma conta para mexer no que é dos outros.
- **Menos alarme falso.** Política de privacidade que abre numa janela da página conta. `robots.txt`, mapa e `llms.txt` criados pelo servidor ou na construção também. Sistema só da equipe é perguntado, não cobrado como site.
- **Site em PHP puro** é reconhecido como site, com o login e o envio de arquivo dele.
- **Pacote com falha que você aceitou continua à vista.** Antes a linha dizia só "nenhum pacote com falha grave".
- **A dica da prova vem pronta para copiar**, com o nome da regra e o formato.
- **Por que usar se a IA já confere?** Medi, e a resposta está no README e no placar, com o que ela acha e ele não.

## 2.23.0

**Erro de lógica: a sua IA lê junto, num comando só.**

- **`--com-ia`.** Chama o Claude Code deste computador, com a sua conta, e confere no código o que ele responder. Em três provas inéditas achou 89 de 90 erros de lógica e não acusou nenhum dos 90 lugares certos. A mesma IA sem a ferramenta empatou na prova em que comparei. Ele só lê, só a pasta do projeto, e não abre `.env`. Projeto com ordem escondida para a IA: ela não é chamada.
- **64 erros de lógica que ele procura sozinho.** Comparam uma parte do sistema com a outra: cupom que nunca esgota, convite que dá cargo de dono, estorno que deixa o acesso, saque sem trava, prazo que recomeça, limite que só existe na tela. Todos avisam, nenhum trava.
- **O limite disso está no placar.** Sozinhas, as regras acharam 9 de 90 erros inéditos. Erro que ninguém escreveu ainda pede leitura.
- **Tablet em toda página.** Com `--tela` e `--paginas`, cada página é medida em celular, tablet e notebook; antes, tablet era só na inicial.

## 2.22.0

**O pulo de tela aparece em toda página, não só na primeira.**

- **Toda página abre como primeira visita.** A letra ficava guardada no navegador depois da página inicial, chegava na hora nas seguintes, e o pulo que ela causa sumia da medida. Quem usou `--paginas` na 2.21.0 deve medir de novo.
- **O que a página busca depois também chega tarde.** Preço, lista e álbum vêm 1,5 s depois, como em internet lenta: o que eles empurram conta.
- **Uma letra de cada vez.** Duas letras que chegam juntas podem esconder o pulo uma da outra.
- **Acha mais mapas.** Site que mora numa pasta usa o mapa dela, e vale todo mapa que o `robots.txt` declara.

**Muito mais chave exposta, sem precisar de IA.**

- **De 55 para 95 tipos de chave**, com PagBank, Z-API, Twilio, HubSpot, Discord, Azure, senha de app do Gmail e outros. Parte dos formatos vem do Gitleaks (MIT).
- **Chave de serviço que nenhuma lista conhece.** O nome da variável denuncia (`api_key`, `chave_api`, `senha`), em código, YAML, JSON, `.ini`, `.properties` e `.env.example`.
- **Segue a variável.** Ela pode se chamar `k` ou `x1`: se vai parar num `Authorization`, num `token:` ou num `jwt.sign`, é chave.
- **Senha no comando e no endereço.** `curl -u`, `sshpass -p`, `?api_token=`, `IDENTIFIED BY` no SQL e a senha dentro do endereço do banco ou da câmera.
- **Mais tipos de arquivo:** SQL, XML, Makefile, notebook, firmware de placa, Perl e Apps Script entram na leitura.
- **A medida está no placar**, com o que ainda passa.

## 2.21.0

**O site inteiro, e não só a página inicial.**

- **`--paginas=30`.** O `--tela` abria a inicial e mais quatro páginas. Agora lê o `sitemap.xml` e mede quantas você pedir, uma de cada pasta por vez, para passar por todo tipo de página. `--paginas=todas` abre todas, até 300. No fim, diz quantas páginas e telas mediu.
- **Site aberto no seu computador.** Em `localhost`, os endereços do mapa são abertos na cópia local, antes de publicar.
- **Menos alarme falso.** Termos de uso que abrem na própria página (`/#termos`) contam como termos.

## 2.20.0

**Preço, hora e código inteiros no celular.**

- **Palavra partida no meio.** Quando a caixa aperta e o navegador quebra um cupom, um preço, uma hora ou uma palavra ao meio, o `--tela` avisa e mostra onde partiu: `08: | 45`. Endereço comprido, palavra com hífen e hifenização do idioma ficam de fora.

## 2.19.0

**Dois defeitos que só aparecem fora do computador de quem programa.**

- **A letra chega atrasada.** O `--tela` segura a letra por 0,7 s, como numa internet lenta, e mede o pulo que ela causa. No computador de quem faz o site a letra chega na hora, e esse pulo não aparece.
- **Menu encavalado.** Um link ou botão com o texto escrito por cima do outro vira aviso, com a página, a largura e os dois nomes. Cartão empilhado de propósito e topo que acompanha a tela ficam de fora.
- **Mais uma largura.** A página inicial passa a ser medida também em 1024 px, onde o menu do computador costuma entrar apertado.
- **Menos alarme falso.** Foto com respiro interno (`padding`) não conta mais como foto espremida.

## 2.18.0

**O script que a sua hospedagem põe na página.**

- **Pede a página como um navegador.** Algumas hospedagens só acrescentam o script delas quando o pedido vem de um navegador. O teste agora se apresenta assim e enxerga o que a pessoa recebe.
- **Script barrado pela própria política.** Quando a página pede um script de fora que a CSP dela não autoriza, vira aviso com o endereço. Costuma ser o contador automático da hospedagem, ou um script seu que não roda para ninguém.
- **Computador lento.** O `--tela` espera o navegador acordar antes de contar o prazo, e diz quando ele não respondeu.
- **Menos alarme falso.** `GTM-XXXXXXX` de exemplo não conta como rastreador.

## 2.17.0

**De 27 para 55 tipos de chave.**

- **Mais serviços reconhecidos.** Notion, Linear, Perplexity, Brevo, Airtable, Square, Postman, Sentry, PlanetScale, Grafana, Facebook e Instagram, Cloudflare, 1Password, Doppler, Databricks, Heroku, Fly, RubyGems, Vault, Pulumi, Terraform, Teams, Bedrock, age, Shippo, EasyPost, Azure e Artifactory. No GitLab, mais formatos de token.
- **De onde vieram.** Os formatos novos foram adaptados das regras do gitleaks (MIT); a licença está em `lib/segredos.LICENCA.txt`.

## 2.16.1

- **Recado interno contado como conversa.** "O dono perguntou", "definição do dono, 2025-03-10", "10/03: saiu, reprovado pelo dono" e uma fala entre aspas atribuída ao cliente agora viram aviso. "Dono do álbum", "saldo do dono" e afins seguem de fora.

## 2.16.0

**Dado seu que ia junto com o código.**

- **CPF, e-mail pessoal e endereço de servidor.** Número de CPF que confere, conta de Gmail, Hotmail e afins escrita no código, e o IP usado em `ssh` ou `VPS_HOST` viram aviso, com arquivo e linha. O relatório mostra o dado coberto. Exemplo conhecido, página de termos, contato na tela e rede de casa ficam de fora.
- **Recado interno em mais formas.** `(dono, 28/12: "...")`, `30/12, cliente: "..."` e "por decisão do dono" agora contam, também em arquivo de teste.
- **Todas as ocorrências.** Antes o aviso trazia só a primeira de cada arquivo.
- **`settings.local.json` do assistente** entra na lista do que fica só no seu computador, e o caminho do seu PC é procurado também em `docs/`.

## 2.15.0

**O que não devia subir para o GitHub junto com o código.**

- **Pasta do seu computador.** Caminho com o seu nome de usuário escrito em código, texto ou configuração vira aviso, com arquivo e linha. Exemplo como `C:/Users/seu-usuario` fica de fora.
- **Endereço da conversa com a IA.** O link da sessão que algumas ferramentas põem nos arquivos e nos commits aparece no aviso, também no histórico do Git. O relatório nunca mostra o link inteiro.
- **Diário da IA e pedido interno.** Pasta de memória, plano ou conversa do assistente dentro do projeto, e comentário que conta quem pediu em vez do que o código faz. `CLAUDE.md`, `AGENTS.md` e skill são instrução e ficam de fora.
- **Menos alarme falso.** Letra de reserva do próprio sistema não conta como fonte, catálogo de serviço sem preço não é oferta incompleta, página que fala de "texto de exemplo" não tem texto de exemplo, e avisar o Google da escolha do visitante não é rastrear.
- **Código mais enxuto.** Saíram os comentários soltos; ficou a linha que diz o que cada regra detecta.

## 2.14.0

**A conferência abre o site no Chrome, encontra o que a IA esqueceu no código e faz dois PDFs.**

- **`--tela`: o que só aparece depois de desenhar.** Abre a home em cinco larguras (360 a 1920 px) e até quatro outras páginas em duas, no Chrome, Edge ou Brave que já está no computador. Aponta página, largura e elemento: o que rola para o lado, texto cortado, botão pequeno colado em outro, foto espremida, tela que pula ao carregar (CLS), foto principal com `loading="lazy"` e rastreador que sai antes do primeiro toque. Nada é clicado. `--tela=pasta` guarda as fotos. O que não abriu consta como não conferido.
- **O que a IA deixou para trás.** Recado esquecido, texto de exemplo, `TODO` sem dono, `console.log` e código morto, com arquivo e linha. `--limpar` mostra o que dá para tirar sem risco, `--aplicar` tira e `--provar` roda os seus testes depois.
- **Dois PDFs.** Um para corrigir, com o pedido pronto para a sua IA. Outro para o cliente, só com as falhas e o que elas causam (`--so-falhas`, ou direto com `--cliente`).
- **O que o site declara tem de bater com o que mostra.** Cartão de compartilhar completo e com foto do tamanho certo, dado estruturado com os campos obrigatórios, nota e preço que existem na página, e endereço oficial de cada página.
- **Rastreador pelo nome.** Google, Meta, TikTok, Clarity, Hotjar, LinkedIn e outros, e se carrega antes do sim. Site sem nenhum consta como "não se aplica".
- **Filtro de envio que só olha o nome do arquivo** passa a avisar, e a chave no endereço é achada em mais duas formas, com todos os arquivos.
- **Menos alarme falso.** Conta feita com lista fechada de nomes, entrada aberta com o motivo escrito ao lado, amostra com o próprio `robots.txt`, logo que leva ao topo, zip do GitHub sem a pasta do git, e projeto que não recebe aviso de pagamento nem tem cupom. Programa que só escuta no próprio computador ganha uma pergunta no lugar de dez avisos.
- **O motivo que você já escreveu aparece.** Quem confere por zip ou link vê que aquele ponto já tem explicação no `security-test.json`.

## 2.13.0

**A página de erro e o título de cada página entram na conferência.**

- **Página de erro com caminho de volta.** Além de responder 404, ela agora precisa ter um link do próprio site ou uma busca. A tela padrão do servidor vira aviso.
- **Cada página com o seu título.** Antes, no site no ar, só a home era lida. Agora a conferência lê também as páginas que ela liga (até 15) e avisa quando o título se repete, falta, ou falta a descrição. Na pasta, avisa do título repetido.
- **O que só se vê usando a tela** ganhou uma lista curta em `docs/perguntas-ao-dono.md`: botão principal, aviso de carregando, erro de formulário, confirmação e celular estreito. A skill manda a IA conferir se ela tiver navegador.

## 2.12.2

**As anotações da própria conferência não vão para o ar.**

- Projeto sem etapa de build publica a pasta inteira, e o `security-test.json` ia junto: não tem chave, mas diz onde está cada prova e qual falha você aceitou. A conferência do site agora avisa quando ele abre.

## 2.12.1

**Página compactada deixa de levar bronca à toa.**

- Site que sai sem aspas no HTML (`<meta name=viewport …>`) era acusado de não ter ajuste de celular, ícone, idioma ou descrição. O navegador lê igual, e agora a conferência também.

## 2.12.0

**Site e projeto numa rodada só, e três conferências novas para o que está no ar.**

- **Os dois juntos:** `last-check . https://seusite.com` confere a pasta e o site de uma vez. Com `--abrir`, o relatório abre no navegador assim que termina.
- **Dado de pessoas aberto.** A conferência abre os endereços que a própria página chama e avisa quando um deles entrega CPF, e-mail de clientes ou senha guardada a quem não entrou. Diz quantos, nunca o valor. Só pedidos simples, até cinco por site.
- **O servidor responde em até 1 segundo.** Se a primeira resposta demora, a conferência pede de novo e vale o melhor tempo: servidor que estava dormindo não vira aviso.
- **O telefone abre com um toque.** Número escrito na página, sem link para ligar nem para o WhatsApp, vira aviso. Página sem telefone não é cobrada, e CNPJ, CEP e protocolo não contam como telefone.
- **Um certo a menos, de propósito.** Projeto só em Kotlin, Java, C#, Swift ou outra linguagem que as regras de injeção não leem recebia "nenhum dado de fora cai num ponto perigoso". Agora diz que não conferiu.
- Os números escritos no README são cobrados por teste, como a versão já era.

## 2.11.1

**Três alarmes falsos a menos.**

- `llms.txt.ts`, `robots.txt.ts` e `sitemap.xml.ts`, o jeito do Astro de gerar esses arquivos, contam como o arquivo.
- Página que só desvia na hora para outra não é cobrada por se ajustar ao celular: ninguém chega a vê-la.
- Busca e escolha de datas são formulário, mas não coletam dado de ninguém: sozinhas, não pedem mais termos nem política de privacidade. Nome, recado, e-mail ou telefone continuam pedindo.

## 2.11.0

**Botão de copiar o pedido para a IA, e menos alarme falso.**

- **"Copiar o pedido para a minha IA" na primeira tela do relatório,** e um botão que acompanha a leitura do bloco. É o único script do arquivo: ele não fala com a internet, e o próprio relatório barra qualquer outro. Onde script não roda, como na prévia de um e-mail, o botão vira um atalho até o texto.
- **Painel, robô ou programa só seu:** `"interno": "o motivo"` no `security-test.json` deixa a conferência só na segurança, sem cobrar busca, termos nem aparência.
- **A conferência de script do site diz o que é.** "Script de fora pode rodar" aparecia também para quem só aceitava script escrito na própria página. O texto e o conserto agora separam os dois casos.
- **Menos alarme falso:** programa de teste chamado `testar-*`, modelo de e-mail do Supabase cobrado como página, código de verificação de domínio lido como troca de senha, chave inventada em teste, `app.` ou `painel.` cobrado por estar fora da busca, nome de arquivo que o código já confere, CPF escrito com etiqueta no meio, letra de logotipo contada como fonte, página com várias telas acusada de repetir o H1, RLS ligada num laço com os nomes das tabelas escritos e tela logada, já fechada no `robots.txt`, cobrada por descrição e Open Graph.

## 2.10.0

**A mesma resposta por qualquer entrada, skill lida a fundo e fantasmas na grade.**

- **Link, zip, pasta e terminal agora respondem igual.** 113 cenários passam por todas as entradas a cada mudança, e o site no ar é comparado com os arquivos dele. As diferenças que isso mostrou foram corrigidas: `package.json` salvo com marca invisível no começo, site pronto (`dist`, `build`) guardado no projeto e regras com teste que só o terminal lia.
- **Projeto de estranho não se absolve.** O que ele marca como alarme falso no `security-test.json` não vale por link, zip nem pasta. Se o projeto é seu, um botão desconta.
- **Skill lida a fundo:** nome e descrição pela especificação, arquivo citado que não existe, programa que ela manda rodar, permissão pedida, o que baixa e para onde manda. Uma skill que rendia 9 conferências rende 25.
- **"Não deu para conferir" tem nome próprio.** Pacote sem conferência aparecia como "Dependência sem falha conhecida", com cara de acerto.
- **Menos alarme falso:** página com `noindex` cobrada como se fosse para busca, fonte somada no projeto inteiro, código QR de login lido como rastreador, senha pedida por script de terminal, ícone do site que abre sem etiqueta e site vazio acusado de não ter política.
- **O relatório cabe na primeira tela do celular,** e o que trava virou um fantasma: some quando você marca que arrumou.

## 2.9.0

**Dois alarmes falsos a menos, PDF para entregar a um cliente e pedido pronto para a sua IA.**

- **Alarme falso corrigido, "o servidor manda tudo sem comprimir":** aparecia em qualquer site testado pela página. O servidor que abre o site desfaz a compressão antes de entregar, então dali não dá para saber. Agora só o terminal opina sobre isso.
- **Alarme falso corrigido, "link quebrado na home" em `/cdn-cgi/l/email-protection`:** é o e-mail que a Cloudflare protege de robô. Para o visitante ele abre. Valia para a página e para o terminal.
- **O PDF virou um documento:** capa com data, quem fez e para quem (`--por="Seu nome" --cliente="Nome do cliente"`), resumo, situação por área, o que o teste cobre e não cobre, risco e correção de cada ponto. Mostra o que foi medido: marcar "já arrumei" na tela não muda o papel.
- **O pedido para a IA manda confirmar antes de mexer,** separa cada ponto em achado e correção, e pede a prova no fim. Quem testou um site é mandado de volta para o mesmo teste, e não para o terminal.

## 2.8.0

**A página testa o seu site, o relatório vira PDF de verdade e quem passa pode mostrar.**

- **Site no ar, pela página:** cole `seusite.com.br` em [viccari.com.br/last-check](https://www.viccari.com.br/last-check). São as conferências do terminal, no mesmo motor, em segundos. O navegador não deixa uma página ler o site de outra pessoa, então o servidor dela abre só as páginas públicas, e a conferência roda no seu aparelho.
- **O que a página não faz:** procurar `.env`, `.git`, cópia do banco e painel aberto. Um estranho usaria isso para vasculhar o site dos outros. Para o seu, rode no terminal.
- **Site que recusa a visita não ganha resultado:** a página diz que não deu para ver, em vez de "nada trava".
- **`--pdf=arquivo`:** capa de folha inteira com o veredito e o que fazer primeiro, marca e número em cada página. Usa o Chrome, o Edge ou o Brave que já está no computador; sem nenhum deles, deixa o relatório pronto para "Salvar como PDF".
- **`--cartao=arquivo.png` e `--selo`:** a imagem para postar e o selo para o README ou o rodapé do site. Só saem quando nada trava, e não levam o nome do projeto nem o que ficou em aberto.

## 2.7.0

**Um relatório que se mexe inteiro, sem uma linha de script.** O de `--html` e o do botão "Baixar o relatório" foram refeitos. Mexa num pronto: [português](https://www.viccari.com.br/last-check-exemplo) · [inglês](https://www.viccari.com.br/last-check-example).

- **Ele varre na sua frente:** cada conferência é um quadradinho, e o veredito só cai no fim.
- **A falha encenada:** um estranho entra pelo buraco e leva o que é seu. Marcou "Já arrumei", a parede desce e ele bate nela.
- **O veredito conta com você:** "Ainda não" vira "Faltam 3", "Falta 1" e, no fim, "Rode de novo". Marcar não é prova: só uma nova conferência diz se ficou certo, e o relatório avisa isso.
- **Cada falha num cartão:** o que um estranho faz de um lado, como arrumar do outro.
- **Golpe contra a sua IA não tem caixinha para marcar.** Ali só cabe o aviso de não instalar.
- **No papel ele fica parado:** as caixas saem abertas e nenhum cartão parte ao meio.
- **Um arquivo só, com 80 KB,** que não busca nada na internet. Dá para pausar, funciona pelo teclado e respeita quem pediu menos movimento no aparelho.

## 2.6.0

**A Action no seu ritmo, e um README que mostra em vez de despejar.**

- **`so: seguranca` na Action:** só segurança, sem lei, busca e aparência. Para quem já tem outra ferramenta e quer só o que falta. Valor errado para com erro, em vez de conferir outra coisa calada.
- **`offline: true` na Action:** a parte do projeto não usa a internet. O endereço em `site`, se houver, continua sendo visitado.
- **README:** capa nova, com três falhas de uma loja sendo resolvidas; a saída do terminal aparece uma vez só, para quem quiser abrir; o que ele soma a Gitleaks e Semgrep; e o que sai do seu aparelho dito logo no começo.

## 2.5.0

**O que chega de um estranho.** Cinco conferências sobre o que o seu app aceita de fora sem perguntar, e uma coisa que sai junto sem querer. Cada uma tem o par certo, que não pode ser acusado, em `testes/estranho.test.mjs`.

- **Script de endereço tomado:** `polyfill.io`, `bootcdn.net`, `bootcss.com`, `staticfile.org` e os outros do mesmo grupo mudaram de dono e trocaram o código que entregavam. As IAs aprenderam com páginas antigas e ainda escrevem esses endereços: em [junho de 2026](https://rdi.berkeley.edu/blog/polyfill), pesquisadores de Berkeley testaram quatro modelos e todos escreveram ao menos um. Trava, no código e no site no ar.
- **Script de um domínio que não existe mais:** quem registrar o nome passa a rodar código na sua página. Só trava quando o DNS do seu computador e um público dizem a mesma coisa.
- **Zip enviado que grava fora da pasta:** o nome de cada arquivo é escolhido por quem mandou, e `../../server.js` troca o que encontrar. Node, Python, PHP e Go. Avisa.
- **Objeto do visitante que roda ao ser aberto:** `pickle`, `joblib`, `yaml.load` sem o carregador seguro, `unserialize` do PHP, `Marshal` do Ruby e `node-serialize`, quando o conteúdo vem do pedido. Conteúdo assinado por você passa. Trava.
- **`.env` dentro da imagem Docker:** `COPY . .` leva o arquivo de senhas, e quem baixar a imagem lê. Ela segue as etapas: levar só a pasta pronta passa. Avisa.

Projeto grande também termina antes: as consultas à base de falhas agora vão juntas, e não em fila.

**Prova às cegas:** outra IA escreveu 12 projetos com falha e 12 certos, sem saber o que a ferramenta procura. Na primeira leitura ela achou 6 das 12 e não acusou nenhum certo. Depois das regras que isso rendeu, acha as 12. Em 33 projetos conhecidos, com 96 mil arquivos, fez uma acusação, e ela está certa. Os detalhes estão no [placar](docs/placar.md).

## 2.4.0

**A folha para o seu cliente.** Quem faz site e sistema com IA entrega o endereço e pronto. O cliente fica sem saber o que foi conferido, em nome de quem está o domínio e quem ele chama quando parar.

- `--entrega --cliente="Padaria Sol" --por="Ana"` grava uma página só, que abre no celular e vira PDF: o que passa para o nome do cliente, com campo para preencher, o que ainda está aberto e o que foi conferido.
- **Não sai com falha grave aberta.** Vale também para a falha guardada na linha de base: ela continua aberta, e o cliente não pode receber um papel dizendo o contrário.
- **Só com a conferência inteira.** Com `--offline`, `--so` ou `--sem-historico` ela avisa e não grava.
- Mostra o motivo de cada aviso que quem fez decidiu aceitar. Não mostra nome de arquivo, código nem conserto técnico, e não diz que o sistema está seguro.

## 2.3.0

**A IA dentro do seu app.** Quem põe IA num app paga por cada pedido, e o código que a IA escreve quase nunca lembra disso. Cada conferência tem o par certo, que não pode ser acusado, em `testes/ia.test.mjs`.

- **Uso sem limite por pessoa:** a rota pede login, mas nada no projeto conta os pedidos. Uma pessoa só, com um robô, gasta a sua fatura. Basta um sinal de limite em qualquer arquivo para ela calar.
- **A IA chamando a si mesma sem parar:** laço de ferramentas em que só a IA decide a hora de sair.
- **O visitante manda na IA:** o modelo, a instrução ou o tamanho da resposta vêm do navegador, sem lista do que vale.
- **Busca que mistura clientes:** a IA procura nos textos de todo mundo, e não só nos de quem perguntou. Vale para função do Supabase que passa por cima da RLS, SQL e Drizzle no código, Pinecone, Chroma e Qdrant. Também acusa quando o filtro existe, mas usa o id que veio do navegador.
- **Conversa lida por outra pessoa:** a lista de mensagens criada no topo do arquivo é uma só para o servidor inteiro, e o número da conversa que vem no pedido abre as mensagens sem ninguém perguntar de quem ela é.

**Prova às cegas:** outra IA escreveu 12 apps com falha e 12 certos, sem saber o que a ferramenta procura. Na primeira leitura ela achou 6 das 12 e não acusou nenhum certo. Depois das regras que isso rendeu, acha 10. Ainda passam: texto enviado à IA sem limite de tamanho e resposta guardada que serve para todos.

Medido também em 50 projetos públicos que usam IA: 5 acusações, conferidas uma por uma no código ([placar](docs/placar.md)).

## 2.2.0

**As automações do GitHub.** Em 2026 trocaram o código do Trivy e de outras ações muito usadas por um que copiava chaves. Quem usava `@v1` baixou sem saber. Cada conferência tem o par certo, que não pode ser acusado, em `testes/automacao.test.mjs`.

- **Ação com falha conhecida (trava):** pergunta à base pública o nome de cada ação e compara com a versão que você usa. Vai só o nome. Três foram invadidas, o GitHub bloqueou e a base não tem a ficha: essas ela acusa até sem internet.
- **Ação de terceiro que pode mudar sozinha:** só no trabalho que tem chave ou permissão de escrita, e só se o projeto ainda não tem o arquivo de trava que o GitHub lançou em outubro.
- **Código de estranho com as suas chaves (trava):** agora vê também `gh pr checkout`, comentário de issue e a automação que começa depois de outra (`workflow_run`). Se ela confere quem pediu, não acusa.
- **Automação de PR que parou:** o `actions/checkout` passou a recusar o código de um PR de fora, e o GitHub bloqueou o gatilho em repositório público. A ferramenta diz qual das suas parou. Conferido versão por versão.
- **Condição que sempre dá sim:** `if: ${{ a }} && b` vira uma frase, e frase é sempre verdadeira.
- **E mais:** senha escrita na automação (trava), mensagem de commit virando comando, `toJSON(secrets)`, `secrets: inherit` para a automação de outra pessoa, robô reconhecido por `github.actor`, `contains()` que aceita um pedaço do nome e o modo antigo de comandos.

**O que ela dizia errado e foi corrigido:**

- Arquivo salvo no Windows escapava da regra do título de issue: a quebra de linha é outra.
- Num `run: |`, `echo "Issue #${{ número }}: ${{ título }}"` escapava: o `#` no meio do texto era lido como comentário.
- Arquivo com o mesmo nome repetido milhares de vezes levava mais de 1 segundo numa regra só. Agora leva menos de um décimo disso.
- Título de issue dentro de `contains(...)` ou de uma comparação era acusado. O resultado é sim ou não, e isso não vira comando.
- Em `pull_request` comum o GitHub já tira as chaves de quem é de fora: agora avisa, em vez de travar.

Medido em 868 automações de 37 projetos conhecidos, como React, Next, Astro e Playwright: 10 acusações, lidas uma por uma ([placar](docs/placar.md)). Inspirado no [zizmor](https://github.com/zizmorcore/zizmor) (MIT), sem código copiado. Para a varredura completa de Actions, ele continua sendo a referência.

## 2.1.0

**Dez conferências novas**, todas do que a IA costuma deixar para trás. Cada uma tem o par certo, que não pode ser acusado, em `testes/lote-do-relatorio.test.mjs`.

- **Pacote que não existe (trava):** a IA inventa nome de pacote, a instalação quebra, e quem registrar o nome primeiro roda o que quiser no seu computador. Pergunta ao npm e ao PyPI só o nome do que está na lista e não está no arquivo de trava. Pacote com `@dono`, de pasta, de endereço ou de loja própria fica de fora, porque ali "não existe" não prova nada.
- **Segredo em `vars` do wrangler (trava):** vai para o git e aparece no painel do Cloudflare. Mostra o nome, nunca o valor.
- **Visão do Supabase que passa por cima da RLS:** sem `security_invoker`, ela mostra as linhas de todos mesmo com a tabela fechada. Inspirada no `supabase/splinter` (PostgreSQL License), sem código copiado.
- **Função do Supabase aberta:** `verify_jwt = false`, a chave que passa por cima da RLS e nenhuma conferência no código.
- **`remotePatterns` com `**` no Next:** um estranho usa o seu site para tratar as imagens dele.
- **No site no ar:** certificado perto de vencer sem ter renovado, endereço inventado que abre como página, foto do link (`og:image`) quebrada ou apontando para `localhost`, e SPF com mais de 10 consultas.
- **Botão de rede social que não leva ao seu perfil**, ou WhatsApp com número de exemplo. Vale na pasta e no ar.

**O que ela dizia errado e foi corrigido:**

- "Arquivos lidos" contava os que existiam, não os que leu: com mais de 60, ou com um que não abriu, o número era falso. A conferência de imagem agora também diz quantas testou.
- Chave no código servido por um subdomínio seu (`cdn.seusite.com`) passava sem ser vista. Em hospedagem emprestada, como `vercel.app`, o vizinho continua de fora.
- Certificado recusado aparecia como "não respondeu". Agora diz o motivo.
- Projeto com páginas demais podia ser acusado de não ter CNPJ sem o rodapé ter sido lido. Agora diz que não conferiu.
- Cookie de login sem `SameSite` avisa. Fontes de `next/font` e `@fontsource` contam. Dois sites conferidos ao mesmo tempo, por quem usa o código como biblioteca, não misturam mais a conta de pedidos barrados.

## 2.0.2

- **Função numa linha só:** a busca por injeção lia linha por linha e perdia o erro quando a função inteira estava numa linha. Agora ela separa comando por comando.
- **Rota de admin aberta:** no Next, uma rota dentro de `api/admin` que não pergunta nada a ninguém (nem login, nem cargo, nem chave) passava calada. Agora avisa. Se o site confere no `middleware`, ou se a rota passa por uma função que confere, não acusa.
- **Selos do README:** versão e licença apareciam como "invalid" quando o serviço de fora falhava. Agora são desenhados aqui, e um teste cobra a versão.

## 2.0.1

- **Certo que não era certo:** página que não vende nem coleta dado, e que não traz CNPJ, endereço nem contato, recebia "✓ Mostra quem responde pelo site". Agora ela não recebe nem certo nem aviso. Loja sem identificação continua avisada.
- **Alarme falso:** um pacote montado que continha o texto da própria regra contava como rastreador do LinkedIn. A regra passou a exigir o código de verdade (`_linkedin_partner_id =`).
- O selo de estrelas do README aponta para o repositório: a lista de quem deu estrela responde 404 para quem não entrou no GitHub.

## 2.0.0

- **Novo nome: 0xViccari Last Check** (antes "Security Test"). Ele confere muito mais que segurança — chave, banco, preço, comissão, LGPD, SEO, aparência — e o nome passou a dizer isso. O repositório virou `github.com/0xViccari/last-check` (o GitHub redireciona os links antigos), e o comando agora é `npx github:0xViccari/last-check`. **O que a ferramenta faz não mudou** nesta versão: só o nome.

## 1.23.0

- O bloco **pronto para colar na sua IA** (Claude Code, ChatGPT, Cursor) corrigir tudo agora aparece **sozinho** no terminal quando há o que resolver — sem precisar da flag `--ia`. No CI (sem terminal) continua quieto. O prompt ainda recusa gerar quando há ordem escondida no código, e agora pede para a IA apontar alarme falso. Link guiado para relatar alarme falso logo abaixo. `testes/oferece-ia.test.mjs`.

## 1.22.0

- Nova regra de banco: função `SECURITY DEFINER` sem `set search_path` vira aviso (um esquema no caminho troca a tabela que a função usa). Inspirada no `supabase/splinter` (PostgreSQL License). Prova certa e errada em `testes/deixou-passar.test.mjs`.

## 1.21.1 (28/12/2026)

**Na página, o teste voltou a terminar.** Desde a 1.18.0, no navegador, projeto que divide as rotas em vários arquivos parava no meio da conferência. No terminal e na Action nunca aconteceu. Agora um teste roda a conferência com as mesmas peças do navegador.

## 1.21.0 (28/12/2026)

**Uma pessoa na conta da outra.** O erro não aparece testando sozinho: só quando duas pessoas usam o sistema juntas. Duas regras novas, que avisam:

- **Memória:** quem está logado fica numa variável do arquivo, que é uma só para todos os pedidos. Vale para JavaScript, TypeScript e Python na web.
- **Cache:** a resposta de quem entrou sai com `public` ou `s-maxage`, e a rede entrega para o próximo visitante.

## 1.20.0 (28/12/2026)

**`--linha-de-base`: projeto que já tem falhas passa a travar só no que é novo.** Ele guarda as de hoje em `security-test-base.json`, sem o trecho do código, e toda rodada diz quantas seguem abertas.

- O arquivo só encolhe: rodar de novo tira o resolvido e nunca põe falha nova. É o que impede a IA de calar o aviso repetindo o comando.
- Num pull request, vale o arquivo do ramo de destino. Quem abre a falha não consegue perdoá-la no mesmo PR.
- Chave no código, golpe contra a IA e regra obrigatória sem teste nunca entram. Aviso que virou grave conta como novo, e falha publicada hoje num pacote antigo também.
- Repositório baixado por link, exemplo e navegador ignoram o arquivo.

**`--sarif`: o resultado na aba Security do GitHub**, com arquivo, linha, gravidade e conserto. Só o que é segurança. Na Action, use a entrada `sarif`.

- O JSON ganhou `lugares`, com todos os lugares de cada achado. O texto continua mostrando cinco.
- A anotação no pull request marca todos os lugares, não só os cinco do texto.

## 1.19.0 (27/12/2026)

**A entrada que destoa das vizinhas.** Se quatro rotas do mesmo arquivo ou pasta conferem quem chama e a quinta, que muda dado, não confere, ela avisa. Nenhuma linha dessa rota parece errada sozinha.

- Só avisa quando a exceção é clara: pelo menos quatro vizinhas com conferência para cada aberta. Leitura, login, cadastro, contato e aviso de pagamento ficam de fora. Em 14 projetos públicos deu um alarme falso, numa rota aberta de propósito.
- `--a-fundo` foi de 16 para 20 perguntas: a entrada que confere menos, o acesso que continua depois do cancelamento, o dado de uma pessoa que sobra para a próxima e a conferência que falha e deixa passar. A IA também passa a procurar a mesma causa em outros lugares e a reler cada achado tentando derrubar.
- O placar ganhou uma prova com falhas reais. As regras sozinhas acharam **0 de 20**; com a IA, **11 de 20**.

As ideias vieram do [security-audit-skill](https://github.com/cloudflare/security-audit-skill), da Cloudflare (MIT). Nenhum código foi copiado.

## 1.18.1 (27/12/2026)

**Zip de estranho, no navegador.** Veio de uma pergunta: e se alguém subir um arquivo malicioso de propósito? O arquivo nunca sai do aparelho e nada dele é executado. Atacando a leitura, dois pontos cederam e foram fechados

- Um zip de 6 KB que mentia o próprio tamanho abria 174 MB e passava do teto de 80. Só pesava na aba de quem abriu. Agora cada arquivo abre no máximo o que declarou.
- Uma skill de golpe podia trazer um `security-test.json` que perdoava o próprio golpe. No navegador, golpe contra a IA não aceita perdão, e a página conta quantos pontos o projeto manda ignorar.

## 1.18.0 (27/12/2026)

**`--mapa`: a entrada que a IA abriu aparece pelo nome.** Ele lista cada endereço e ação do sistema, com o que viu conferindo quem chama. O arquivo fica no Git, e a rodada comum avisa quando uma entrada nova abre ou quando uma perde a conferência que tinha.

- Lê Next.js, SvelteKit, Nuxt, Express, Fastify, Hono, Supabase, Vercel, Cloudflare, FastAPI, Flask, Django e Laravel.
- Avisa, nunca trava: ler o código mostra o que está escrito, não prova que falta. Quem não pediu o mapa não vê nada novo.
- Repositório baixado por link não passa por aqui: o mapa que viesse nele não vale nada.
- Antes de sair, passou por 20 trechos de código comum feitos para enganar: middleware que só renova o cookie, lista de CORS com `authorization`, `req.user` só anotado no registro. Todos viraram teste.
- **Consertado em todas as conferências:** o `/*` de `'/api/*'` era lido como começo de comentário e escondia o código até o próximo `*/`.

## 1.17.0 (27/12/2026)

**Código escrito dentro de um texto não é falha.** Quem faz curso, documentação ou demonstração guarda o código errado num texto, e texto não roda. Peguei 122 exemplos com falha e escrevi cada um dentro de uma aula: a 1.16.0 acusava até 52, a 1.17.0 acusa 1. Se o arquivo grava, roda ou serve esse texto, ele continua sendo lido.

- **Trava: consulta ao banco em várias linhas com o pedido dentro** (`where nome = '${req.query.nome}'` numa linha só dela). Antes passava. Com `Number(...)`, parâmetro ou `sql` na frente, não acusa.
- No celular, a figura do README ficou legível.
- O teste no Mac roda no pedido de mudança. A fila do GitHub às vezes não anda, e isso deixava a versão marcada como falha sem o código ter falhado.

## 1.16.0 (27/12/2026)

**`--a-fundo`: a sua IA lê, a ferramenta cobra.** Regra sozinha não entende o sistema. Agora ela lista os arquivos que importam, escreve um roteiro com 16 perguntas para a IA que você já usa e confere a resposta no próprio código. Em 4 sistemas inéditos com 20 falhas escondidas, as regras sozinhas acharam 1 e, com a IA, 20, sem acusar nenhum dos 20 lugares certos. Como medi e o que isso não garante: [docs/placar.md](docs/placar.md).

- Arquivo que ficou sem ler aparece pelo nome. Achado que cita código que não existe é descartado. Arquivo que mudou depois da leitura volta para a fila.
- Nada sai do seu computador por causa da ferramenta: ela não chama IA nenhuma. Achado de IA avisa, nunca trava. Repositório baixado por link não traz resposta pronta.
- A pasta pode ir direto no comando: `npx github:0xViccari/last-check ./meu-projeto`.
- Alarme falso corrigido: a busca da pessoa numa rota não se mistura mais com a resposta de outra rota que usa o mesmo nome.

## 1.15.0 (27/12/2026)

**Mais duas provas às cegas, e os números ruins também estão no placar.** Com 40 falhas novas, a 1.14.0 achou 3 de 20 e deu um alarme falso; com as correções, a rodada seguinte achou 4 de 20, sem alarme falso. Cada prova traz falhas de outro tipo, então o número não sobe só porque a lista cresce. Está tudo em [docs/placar.md](docs/placar.md).

- Trava: rota que devolve a chave secreta; `whereRaw`, `orderByRaw` e `DB::raw` com o texto do visitante.
- Avisa, em contas: entrar só com o e-mail; link de entrar que vale para sempre; cadastro em que a pessoa escolhe o cargo; cargo lido do cabeçalho; código do Mongo que aceita um objeto; trocar a senha com o e-mail em base64; senha no registro do servidor; lista de pessoas com a senha cifrada junto; segredo digitado no código.
- Avisa, em dinheiro: o mesmo Pix usado várias vezes; saldo lido e descontado em duas idas ao banco; cupom sem limite; `isPremium` vindo do navegador; aviso de pagamento sem conferência em Laravel e Django.
- Avisa, em Laravel e Django: tela da equipe só com login, IA paga aberta, arquivo salvo com o nome do visitante, `@csrf_exempt` em rota de quem está logado, `mark_safe` com recado de visitante, perfil que grava qualquer campo.
- Avisa, no Supabase: pasta de documento de cliente criada como pública.
- **Corrigido: `if (!url)` só pergunta se veio um endereço.** Antes a ferramenta lia isso como conferência e deixava passar.
- Alarmes falsos corrigidos: projeto que só guarda arquivos no Supabase; `eval` em declaração de tipo; função própria chamada `open`; `Object.values(req.body)`.

## 1.14.0 (27/12/2026)

**Prova às cegas.** Outra IA escreveu 60 falhas comuns de sistema feito com IA e 60 arquivos certos, sem saber o que a ferramenta procura. A 1.13.0 achou 4 das 20 primeiras. Corrigi, e na rodada seguinte, com falhas novas, achou 7 de 20; na outra, 9 de 20. Alarme falso nos 60 certos: nenhum. Os números estão em [docs/placar.md](docs/placar.md), e esta versão já traz a correção do que passou na última.

- **Python e Laravel são lidos rota por rota**: o que ela recebe, quem ela exige e se usa essa pessoa para alguma coisa.
- Trava: senha guardada com MD5 ou SHA; código de trocar a senha devolvido a quem pediu; login que confia num número solto no cookie ou no cabeçalho; crachá (JWT) aberto com `decode` e nunca conferido; chave da IA escrita na tela; consulta ao banco montada em várias linhas ou guardada numa variável.
- Avisa: pedido, fatura ou consulta aberto pelo número sem ver de quem é; rota da equipe que só pede login; pedido gravado com o preço ou o desconto que o navegador mandou; pedido que vira pago sem perguntar a quem cobra; senha gravada como foi digitada; troca de senha só com o e-mail; comentário de visitante mostrado como HTML (React, Vue, Laravel, Django); arquivo salvo com o nome que o visitante deu; chave sorteada com `Math.random`; pasta do projeto servida como site.
- Alarme falso corrigido: abrir o crachá para ver de quem é e conferir logo depois é o jeito certo.

## 1.13.0 (27/12/2026)

**Testada contra projetos famosos feitos para ser invadidos.** Rodei no NodeGoat (OWASP), no Juice Shop (OWASP) e no nodejs-goof (Snyk), e corrigi o que passou. O que ela acha e o que ainda não acha está em [docs/placar.md](docs/placar.md).

- **No GitHub, o achado aparece na linha do código**, dentro do PR, com o conserto.
- Trava: senha conferida dentro da consulta ao banco; segredo do login escrito no código (Express, Flask, Django); consulta, comando e `eval` com o pedido do visitante escrito dentro do texto, que antes só avisavam.
- Avisa: visitante que escolhe para onde o site manda a pessoa; `$where` do Mongo montado com texto; dado de fora que passa por duas variáveis antes de virar comando; `needle` e `superagent`.
- **Corrigido: em arquivo salvo no Windows, o dado que passava por uma variável não era seguido.** Rode de novo se o seu projeto é de lá.
- Corrigido: chave privada colada no código com `\r\n` ou quebrada em partes não era vista.
- Alarmes falsos corrigidos: `sql\`...${x}\`` é a forma certa e não é mais acusada; recusa sem ponto e vírgula com o `return` na linha de baixo.

## 1.12.0 (27/12/2026)

**Mais golpes contra a sua IA, e o conselho certo quando há um.**

- Trava: ordem para a IA dentro de um comentário que não aparece no GitHub; instrução que manda enviar algo para fora e não contar; gancho que leva a pasta de credenciais.
- Avisa: servidor MCP que recebe a chave de outro serviço; extensão com nome que imita a original; devcontainer que manda dados ao abrir; skill que roda algo ao ser instalada.
- Com ordem escondida, o terminal, o relatório e o resumo dizem "Não instale nem abra com a sua IA", e a lista para colar na IA não sai mais.
- Alarmes falsos corrigidos: lista do que é perigoso numa skill de segurança, instaladores oficiais da Microsoft e a chave de exemplo da documentação do Standard Webhooks.

## 1.11.0 (27/12/2026)

**Vai instalar uma skill? Teste antes.** A ferramenta agora lê o que a sua IA vai obedecer: skill, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, regra do Cursor, do Windsurf e do Copilot, ajustes do Claude Code e tarefa do VS Code. Em dezembro de 2026, milhares de skills falsas mandavam a IA rodar um programa que rouba senhas.

- Trava: texto invisível que só a IA lê, em qualquer arquivo; instrução que baixa ou esconde um programa; instrução que manda senha para fora.
- Avisa: projeto que roda um comando ao ser aberto no editor; instalação de endereço desconhecido; permissão da IA desligada para todos.
- O que a instrução diz nunca é mostrado nem copiado para a sua IA: só o arquivo e a linha.
- Conferida em seis coleções públicas conhecidas de skills, sem alarme grave.
- Pelo link do GitHub, esses arquivos são lidos primeiro.

## 1.10.0 (27/12/2026)

**Segunda rodada contra outra IA.** Mais 16 falhas, agora em Hono, SvelteKit, Nuxt, Laravel, Django, tRPC, Clerk, Asaas, Stripe Connect e servidor MCP. A 1.9.0 não via nenhuma; agora vê 14. As outras duas são de dono do dado e só se provam com teste. Nenhum dos 8 arquivos certos que parecem errados foi acusado.

- Trava: senha conferida sem `await` (qualquer senha entra); pedido marcado como pago porque o endereço diz que foi; CORS que devolve a origem de quem pediu, com login.
- Dinheiro: quantidade negativa no carrinho; saldo ou cupom gasto duas vezes por pedidos juntos.
- Conta: login criado em nome de outra pessoa; link de entrar montado com o `host` do pedido; volta do OAuth sem conferir o `state`.
- Arquivo: documento de outro cliente baixado com a chave de administrador; envio que aceita qualquer tipo.
- Servidor: `filter(**pedido)` no Django; texto de estranho no `vm` do Node; `shell: true` com argumento de fora; ordem da lista dentro de `sql.raw`.
- Rota em `app/api/docs/` era pulada como se fosse documentação. Agora é lida.

## 1.9.0 (27/12/2026)

**O que a IA erra com cara de certo.** Pedimos a outra IA que escrevesse 16 falhas do jeito que código gerado costuma trazer. A ferramenta não via nenhuma; agora vê 15. A que falta, o dono do dado numa consulta com login, só se prova com teste, e já está entre as provas pedidas.

- Login: rota que responde 401 e segue em frente; ação do servidor sem conferir quem chamou; id da pessoa vindo do navegador; pedido inteiro gravado no banco.
- Pagamento: assinatura conferida só quando vem; qualquer pagamento aprovado libera a compra; plano escolhido pelo navegador; preço vindo de variável do pedido.
- IA: rota aberta para qualquer pessoa gastar na sua conta; SQL escrito pela IA rodando direto no banco.
- Supabase e Firebase: permissão lida de um campo que a pessoa edita; função `security definer` sem conferir quem chamou; regra que confia em e-mail não confirmado.
- Servidor: caminho de arquivo em Python; texto do visitante no molde do Flask; bloqueio de `localhost` que esquece a rede interna.
- Instalar o Husky do jeito que o Husky ensina não é mais acusado.

## 1.8.2 (27/12/2026)

**Menos alarme falso.** Passamos a ferramenta em 18 projetos públicos conhecidos e corrigimos o que ela acusava à toa. Cada caso virou um teste, junto do par que ainda tem de ser pego.

- A chave de demonstração do Supabase local, igual no computador de todo mundo, não é mais tratada como vazamento.
- `.env` em pasta de teste ou do ambiente de desenvolvimento avisa em vez de travar. Arquivo `.diff` não conta.
- Biblioteca publicada não é cobrada por não ter arquivo de trava.
- Programa de computador e extensão com telas em HTML não são cobrados como site.
- Várias pastas sem trava viram um aviso só, e o placar mostra o número de linhas que você vê.

## 1.8.1 (27/12/2026)

- O teste pelo link lê sempre a versão atual do projeto. Antes, quem consertava e testava de novo podia ver o resultado antigo por até 5 minutos.
- A ferramenta passa em si mesma sem nenhuma exceção aceita.

## 1.8.0 (27/12/2026)

**Teste sem instalar nada.** O mesmo motor agora roda no navegador, em [viccari.com.br/last-check](https://www.viccari.com.br/last-check): solte a pasta, o zip ou cole o link do GitHub. O projeto não sai do aparelho. A montagem está em `web/`.

- `exemplo` mostra a ferramenta numa loja com defeitos de propósito, sem precisar de projeto.
- Cada problema grave diz, em português simples, o que um estranho faria com ele, e avisa quando só a pessoa pode resolver.
- O resultado dá nome ao problema ("Chave escrita no código"). Antes repetia a regra ("Nenhuma chave escrita nos arquivos") mesmo quando achava uma.
- Injeção: segue o dado que passa por uma variável antes de chegar ao banco, ao sistema ou ao endereço.
- `--so=seguranca` deixa de fora busca, lei e aparência.
- `--resumo=arquivo` grava em Markdown; a Action usa isso para mostrar o resultado na página da execução.
- `--diario` diz quantos pontos foram resolvidos e quantos apareceram desde a última vez.
- Lê também `bun.lock` e `deno.lock`. Reconhece chave do Gemini.
- `security-test.json` aceita os campos em inglês (`proofs`, `accepted`, `owner`...).
- Opção digitada errada agora avisa e sugere a certa.
- Menos alarme falso: `.gitignore` sem `.env` só trava quando existe um `.env`; Supabase sem os arquivos das tabelas diz "não conferi" em vez de "certo"; a lei do Brasil só vale para site do Brasil.

## 1.7.1 (27/12/2026)

- Argumento de ferramenta em servidor MCP que vira comando.

## 1.7.0 (27/12/2026)

- Contas e pagamento, leis por tipo de site, acessibilidade, velocidade e domínio.

## 1.0.0 a 1.6.1 (26/12/2026)

- Primeira versão, injeções, relatório em HTML, ser achado, LGPD, aparência, diário e conferência de repositório pelo link. Detalhe de cada uma em [Releases](https://github.com/0xViccari/last-check/releases).
