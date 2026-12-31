# Placar

Todo leitor de código diz o que acha. Aqui está também o que este deixa passar.

Os três projetos abaixo são públicos e têm falhas de propósito, para ensinar. Eu li o código, listei falhas conhecidas de cada um e rodei a ferramenta. **Este placar não é uma nota geral:** eu usei estes mesmos projetos para melhorar a ferramenta, então ela vai melhor neles do que iria num código que nunca viu.

## Prova às cegas

A medida mais dura. Outra IA escreveu, em cada rodada, 20 falhas comuns e 20 arquivos certos, em Express, Next.js, FastAPI, Django e Laravel, **sem saber o que a ferramenta procura**. Anotei o resultado antes de mexer em qualquer regra.

| Rodada | Versão | Falhas achadas | Alarme falso nos 20 certos |
|---|---|---|---|
| 1 | 1.13.0 | 4 de 20 | 0 |
| 2 | 1.14.0, em preparo | 7 de 20 | 0 |
| 3 | 1.14.0, em preparo | 9 de 20 | 0 |
| 4 | 1.14.0 | 3 de 20 | 1 |
| 5 | 1.15.0, em preparo | 4 de 20 | 0 |

Somando as cinco: 27 de 100 às cegas, com 1 alarme falso em 100 arquivos certos. Depois de cada rodada, escrevi regras para o que passou, e hoje a 1.15.0 acha 95 das 100. Esse segundo número não mede nada sozinho, porque as regras já conhecem os casos. E o primeiro não subiu, porque cada prova pede falhas de outro tipo. **Num código que ela nunca viu, espere que passe a maior parte.** Um "nada a corrigir" quer dizer que os erros conhecidos não estão lá, não que o sistema está seguro.

O que ainda passa, de propósito: link feito com o endereço que a pessoa cadastrou (`href={link.url}`) e texto em Markdown mostrado como página, porque quase todo site tem um e a maioria está certa; código de 4 números sem limite de tentativas, porque o limite costuma morar em outro arquivo; e `CHAVE_AQUI`, que a outra IA pôs no lugar da chave e não é chave de ninguém.

## Chave e senha esquecidas no código

Medido em 31/12/2026. Aqui não há IA nenhuma ajudando: são só as regras. Outra IA escreveu projetos pequenos com uma credencial exposta em cada, de serviço famoso a sistema interno sem formato público, e o mesmo tanto de projetos certos que parecem errados, sem saber o que a ferramenta procura.

| Prova | 2.21.0 | 2.22.0, antes de ver os casos | Certos acusados |
|---|---|---|---|
| Primeira, 40 e 40 | 22 de 40 | 27 de 40 | 0 |
| Segunda, 40 e 40 | 19 de 40 | 24 de 40 | 0 |
| Terceira, 50 e 50 | 20 de 50 | 30 de 50 | 1 |
| Quarta, 50 e 50 | 25 de 50 | **43 de 50** | 0 |

Entre uma prova e outra escrevi regras para o que passou, por isso a que vale é a quarta. Em 7 projetos públicos grandes, com mais de 19 mil arquivos lidos, a regra por nome e por uso fez 1 acusação: a senha de uma conta de teste.

**O que ainda passa:** chave guardada em pedaços, em arquivo binário ou em imagem, e a chave do Google que serve para o mapa do site e para o servidor, porque as duas são iguais por fora.

## Com a sua IA lendo junto

Erro de lógica é o que só aparece para quem entende o sistema: o convite que nunca é gasto, a rota fora do grupo da equipe. O `--a-fundo` escreve o roteiro para a IA que você já usa e confere a resposta dela no próprio código. O `--com-ia`, da 2.23.0, faz tudo num comando com o Claude Code.

### Erro de lógica, medido em 31/12/2026

Outra IA escreveu, em cada prova, 6 sistemas pequenos com 30 erros de lógica escondidos e 30 lugares que parecem errados e estão certos, sem saber o que a ferramenta procura.

| Prova | Só as regras, antes de ver os casos | Com `--com-ia` | Certos acusados pela IA |
|---|---|---|---|
| Primeira | 2 de 30 | **30 de 30** | 0 de 30 |
| Segunda | 2 de 30 | **29 de 30** | 0 de 30 |
| Terceira | 5 de 30 | **30 de 30** | 0 de 30 |

**A mesma IA, sem a ferramenta, também achou 30 de 30 na terceira**, com um pedido simples e as mesmas travas de leitura. Em sistema pequeno, para erro de lógica, a ferramenta não acha mais que ela. O que muda é o resto da conferência e a lista de arquivos lidos, que ela sozinha não entrega. Em projeto grande ainda não comparei.

**Leia a coluna do meio com calma.** Depois de cada prova escrevi regras para o que passou, e hoje são 64. Elas pegam o erro conhecido de novo, mas o erro que ninguém escreveu ainda continua passando. Sem a leitura de quem entende o sistema, "nada a corrigir" não quer dizer que a lógica está certa.

Na terceira, as regras acusaram 1 dos 30 lugares certos. Em 15 projetos, 8 deles meus e 7 públicos grandes, com 45 mil arquivos, elas deram 25 avisos, todos nos públicos. Uma leitura levou cerca de 1 minuto por sistema, que tinha entre 8 e 14 arquivos. A IA também apontou três coisas que não estavam na lista, como login sem limite de tentativas.

### As provas de antes

As duas provas abaixo são inéditas: o roteiro estava pronto antes de elas existirem. Um modelo escreveu os casos, outro leu, sem ver o gabarito, e eu conferi se cada falha achada era a plantada.

| Prova | Só as regras | Regras e IA | Arquivo certo acusado |
|---|---|---|---|
| 20 arquivos soltos com falha, 20 certos | 5 de 20 | **17 de 20** | 0 de 20 |
| 4 sistemas inteiros, 20 falhas espalhadas, 20 lugares que só parecem errados | 1 de 20 | **20 de 20** | 0 de 20 |

As 3 que passaram na primeira estavam em arquivos que a lista de leitura não incluía (Rails e função do banco). Corrigi antes da segunda. Nela, uma das 20 estava num arquivo fora da lista, e a IA chegou lá por outro caminho; a lista já inclui esse tipo de pasta. Nas 100 falhas das provas antigas a mesma dupla achou as 100, mas esse número vale menos, porque o roteiro foi escrito olhando para elas, e nos 100 certos a IA acusou 8.

**Não leia isso como garantia.** São 40 falhas inéditas, comuns, escritas por uma IA, em sistemas pequenos de 12 a 14 arquivos. Nos 4 sistemas a IA apontou 12 coisas além das plantadas, que não conferi uma a uma. Uma IA mais fraca acha menos, e a mesma IA pode achar outra coisa amanhã.

## Se a IA já confere, para que ele?

Medido em 31/12/2026. A IA recebeu pedido comum ("confere tudo antes de eu publicar"), sem roteiro e sem saber o que a ferramenta procura. Ela podia ler e editar, não rodar comandos.

### Achar defeito escondido

| Prova | Ele sozinho | A IA sozinha |
|---|---|---|
| 40 defeitos, primeira | 16 (18 com a tela) | **40, 39 e 39**, em três rodadas |
| 40 defeitos inéditos, segunda | 18 (20 com a tela) | **39** |

Na segunda, a versão da ferramenta foi congelada antes de eu abrir o gabarito. Depois dela escrevi regras para o que passou, e esse número melhor não entra aqui. **Para achar defeito num projeto pequeno, a IA é melhor.**

### Entregar

Seis sistemas pedidos como um dono de negócio pede: barbearia, loja, clínica, imobiliária, curso e atendente. Os três braços foram medidos com a mesma versão.

| Sistema | Entregue | A IA conferiu e arrumou | A IA arrumou com a lista |
|---|---|---|---|
| Barbearia | 10 | 10 | 8 |
| Loja | 7 | 7 | 2 |
| Clínica | 2 | 2 | 2 |
| Imobiliária | 5 | 5 | 3 |
| Curso | 9 | 9 | 4 |
| Atendente | 11 | 11 | 8 |
| **Soma** | **44** | **44** | **27** |

Regras do negócio sem teste apontado ficam fora da conta: eram 19 nos três braços.

**O que isso não prova.** Nenhum dos 44 travava a publicação. A conta é do que a ferramenta procura, então a lista dela ajuda mais nesta medida. Foi uma rodada por sistema, com um modelo só. Parte do que sobrou pede dado do dono ou instalar pacotes, o que a IA não podia fazer.

**O que ela arrumou e ele não viu:** data falsa num prontuário, desvio para outro site depois do login, a pasta `.git` indo junto, texto que prometia mais do que o código fazia.

### Projetos de verdade

Passei os dois em seis sistemas meus, como estavam antes de uma auditoria. A ferramenta apontou por volta de 43 coisas: anotação da IA e pedido interno junto do código, caminho do computador, e-mail pessoal, pacote com falha grave, letra de 9 px. Na primeira rodada, a IA citou por volta de 7 delas. E achou o que ele não acha: conta que um estranho consegue trancar, número fixo mostrado como real, limite de envio que a hospedagem recusa. Na segunda rodada, a lista dela mudou.

## Contra falhas de verdade

Os casos acima foram escritos para teste. Estes não: são falhas reais, com aviso público, em projetos que muita gente usa. A lista vem do [banco de provas da Cloudflare](https://github.com/cloudflare/security-audit-skill) (licença MIT), que diz o arquivo com a falha e o arquivo já consertado. Medido em 27/12/2026, com a 1.19.0.

| O que leu | Falha achada em 20 | A mesma falha acusada no arquivo consertado |
|---|---|---|
| Só as regras | **0** | 0 |
| Regras e IA, roteiro de 20 perguntas | **11**, as mesmas em duas leituras | 0 de 20, nas duas |
| Regras e IA, roteiro antigo, de 16 | 10, em uma leitura | 0 de 20, mas apontou outras 4 coisas em 2 arquivos, que não conferi |

Os 20 são de JavaScript, TypeScript, PHP, Python e Ruby. Nas 76 falhas reais que rodei só com as regras, em 11 linguagens, o resultado foi o mesmo: **0**. Quase todas moram em biblioteca e framework, e as regras miram o erro comum de site e sistema. Se você mantém uma biblioteca, esta ferramenta sozinha não basta.

A diferença entre 10 e 11 é pequena demais para dizer que o roteiro novo acha mais. A IA recebeu ordem de não usar memória de falha conhecida, mas não há como provar que não usou. As 9 que ela perdeu pediam conhecer a regra de fora do arquivo: como o navegador lê um endereço, como o Redis separa comandos, o que o OpenSSL aceita como chave.

## Nas automações do GitHub

Medido em 28/12/2026, com a 2.2.0, em 868 automações (`.github/workflows`) de 37 projetos conhecidos, como React, Next, Astro, Django e Playwright.

| | |
|---|---|
| Projetos sem nenhuma acusação | 28 de 37 |
| Trava | 1 |
| Avisos | 9 |

Li as 10 no arquivo de cada projeto e nenhuma dizia coisa errada. Isso só mede alarme falso: não sei quantas falhas passaram. A primeira versão das regras acusou coisa certa em 6 desses projetos, e outra IA, lendo o código, achou mais 8 casos. Cada um foi corrigido antes de lançar e virou teste.

## A IA dentro do app

Medido em 28/12/2026, com a 2.3.0.

**Às cegas.** Outra IA escreveu 12 apps pequenos com uma falha cada e 12 certos, em Next.js, Express, Hono, Supabase e FastAPI, sem saber o que a ferramenta procura.

| | Falhas achadas | Alarme falso nos 12 certos |
|---|---|---|
| Primeira leitura, antes de mexer | **6 de 12** | 0 |
| Depois das regras que ela rendeu | 10 de 12 | 0 |

O segundo número vale menos: as regras já conhecem os casos. As duas que ainda passam são o texto enviado sem limite de tamanho e a resposta guardada que serve para todos os clientes.

**Em 50 projetos públicos que usam IA**, as regras novas fizeram 5 acusações, em 4 projetos. Li cada uma no código e nenhuma dizia coisa errada. Dois exemplos oficiais estão entre eles: num, o modelo vem do navegador sem lista do que vale; no outro, o laço de ferramentas não tem número máximo de voltas. Isso só mede alarme falso: não sei quantas falhas passaram.

A regra do limite de uso é tímida de propósito. Uma palavra sobre cota em qualquer arquivo do projeto já basta para ela calar.

## O que vem de um estranho

Medido em 29/12/2026, com a 2.5.0: script de endereço tomado, zip que grava fora da pasta, objeto do visitante que roda ao ser aberto e `.env` dentro da imagem Docker.

**Às cegas.** Outra IA escreveu 12 projetos pequenos com uma falha cada e 12 certos, em Node, Python, PHP e Go, sem saber o que a ferramenta procura.

| | Falhas achadas | Alarme falso nos 12 certos |
|---|---|---|
| Primeira leitura, antes de mexer | **6 de 12** | 0 |
| Depois das regras que ela rendeu | 12 de 12 | 0 |

O segundo número vale menos: as regras já conhecem os casos. A versão final também passou por outra IA, que leu a regra e tentou quebrar, em duas rodadas: trouxe 14 trechos certos que ela acusaria e 12 com falha que ela deixaria passar. Conferi um a um, corrigi e cada um virou teste. Por fim, eu mesmo escrevi 25 trechos certos: a versão quase pronta acusava cinco, a que saiu não acusa nenhum.

**Em 33 projetos conhecidos**, com 96 mil arquivos, ela fez uma acusação: uma imagem do Flowise que leva o `.env` da raiz, se ele existir na hora de montar. Uma versão no meio do caminho acusou também o BookStack e o Hoppscotch, que faziam certo; os dois casos viraram teste. Isso só mede alarme falso: não sei quantas falhas passaram.

**Em nove projetos públicos com falha de verdade**, ela achou `pickle` ou `unserialize` lendo o pedido em cinco, script de endereço tomado em dois e tar sem conferência em dois. Achou também a falha plantada em quatro projetos de treino: RailsGoat, PyGoat, DVNA e Juice Shop. Todos eu procurei de propósito, então isso não diz quantas ela acha num projeto qualquer.

## NodeGoat, da OWASP

`npx github:0xViccari/last-check https://github.com/OWASP/NodeGoat`

| Falha | Onde | Resultado |
|---|---|---|
| Texto do visitante roda como código (`eval`) | `app/routes/contributions.js` | ✕ trava |
| Chave privada no projeto | `artifacts/cert/server.key` | ✕ trava |
| Pacotes com falha grave | `package-lock.json` | ✕ trava |
| Consulta do Mongo montada com texto (`$where`) | `app/data/allocations-dao.js` | ! avisa |
| O servidor abre o endereço que o visitante manda (SSRF) | `app/routes/research.js` | ! avisa |
| Desvio para qualquer site | `app/routes/index.js` | ! avisa |
| Um cliente vê os investimentos do outro | `app/routes/allocations.js` | **não acha no código**; rodando na pasta, pede o teste que prova |
| Senha guardada como foi digitada | `app/data/user-dao.js` | **não acha**: a comparação está em outra função |
| Segredo do cookie num arquivo de configuração | `config/env/all.js` | **não acha** |
| Conferência de texto que trava o servidor (ReDoS) | `app/routes/profile.js` | **não acha** |

## nodejs-goof, da Snyk

`npx github:0xViccari/last-check https://github.com/snyk-labs/nodejs-goof`

| Falha | Onde | Resultado |
|---|---|---|
| Senha conferida dentro da consulta: dá para entrar sem saber a senha | `routes/index.js` | ✕ trava |
| Segredo do login escrito no código | `app.js` | ✕ trava |
| Pacotes com falha grave | `package-lock.json` | ✕ trava |
| Texto do visitante vira comando do sistema | `routes/index.js` | ! avisa |
| Banco aberto para a rede | `docker-compose.yml` | ! avisa |
| Desvio para qualquer site depois de entrar | `routes/index.js` | **não acha**: o endereço passa por outra função |
| O pedido inteiro vai para a página | `routes/index.js` | **não acha** |
| Zip que grava fora da pasta | `routes/index.js` | **não acha no código**; acusa o pacote |

## Juice Shop, da OWASP

`npx github:0xViccari/last-check https://github.com/juice-shop/juice-shop`

| Falha | Onde | Resultado |
|---|---|---|
| Login com consulta montada com texto | `routes/login.ts` | ✕ trava |
| Chave privada escrita no código | `lib/insecurity.ts` | ✕ trava |
| Senha conferida dentro da consulta, cifrada sem sal | `routes/login.ts` | ✕ trava |
| Pacotes com falha grave | `package-lock.json` | ✕ trava |
| Busca montada com texto | `routes/search.ts` | ! avisa |
| Consulta do Mongo montada com texto | `routes/trackOrder.ts`, `routes/showProductReviews.ts` | ! avisa |
| Zip enviado que grava fora da pasta | `routes/fileUpload.ts` | ! avisa |
| Texto do visitante roda como código | `routes/userProfile.ts`, `routes/captcha.ts` | ! avisa |
| O servidor abre o endereço que o visitante manda | `routes/profileImageUrlUpload.ts` | **não acha**: há uma conferência no caminho, que não protege |
| Mudar a avaliação de outra pessoa | `routes/updateProductReviews.ts` | **não acha no código**; rodando na pasta, pede o teste que prova |
| Lista de endereços permitidos que dá para enganar | `lib/insecurity.ts` | **não acha** |

O Juice Shop tem dezenas de desafios. Esta tabela traz só os que eu conferi lendo o código.

## Alarme falso

As regras de código da 1.14.0 rodaram em 18 projetos públicos sérios, mais de 69 mil arquivos em JavaScript, Python e PHP. As da 1.15.0 rodaram em sete deles, com 54 mil arquivos: Cal.com, Documenso, Formbricks, LibreChat, Monica, BookStack e Mealie. Li cada aviso no código, e os enganos que apareceram foram corrigidos. Ela continua acusando `eval` onde ele existe, mesmo quando o uso é de propósito.

## O que tirar daqui

Ele pega o que está escrito numa linha ou perto dela. Quando o dado passa por outra função ou outro arquivo, ele não segue. Para isso existem o [Semgrep](https://github.com/semgrep/semgrep) e o [CodeQL](https://codeql.github.com). E nenhum leitor de código sabe se um cliente pode ver o pedido do outro no seu negócio: essa parte só um teste prova.

Achou uma falha que ele devia pegar? [Conte aqui](https://github.com/0xViccari/last-check/issues/new?template=deixou-passar.yml).
