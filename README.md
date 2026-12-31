<div align="center">

# 0xViccari Last Check

**A última conferência antes de publicar o que você fez com IA.**

[![Testes](https://github.com/0xViccari/last-check/actions/workflows/testes.yml/badge.svg)](https://github.com/0xViccari/last-check/actions/workflows/testes.yml) [![Versão](docs/selos/versao.svg)](https://github.com/0xViccari/last-check/releases) [![Licença MIT](docs/selos/licenca.svg)](LICENSE) ![Zero dependências](docs/selos/dependencias.svg)

**[▶ Testar no navegador](https://www.viccari.com.br/last-check)** · **[English](README.en.md)**

<a href="https://www.viccari.com.br/last-check"><picture><source media="(max-width: 600px)" srcset="docs/capa-celular.svg"><img alt="Fez com IA? Teste antes de publicar. O teste percorre uma loja e para em três falhas: chave exposta, banco aberto e preço que o cliente muda. Resolvidas as três, o veredito passa de Ainda não para Vai pro ar." src="docs/capa.svg" width="860"></picture></a>

</div>

**Grátis · Sem conta · Sem dependência · IA só se você quiser, e é a sua**

Funcionar e estar seguro parecem a mesma coisa na tela. A diferença costuma ser um destes três:

- <img src="docs/fantasma.svg" width="18" height="18" alt=""> **A chave que vazou.** Quem abre o código do seu site gasta na sua conta.
- <img src="docs/fantasma.svg" width="18" height="18" alt=""> **O banco aberto.** Qualquer pessoa lê os pedidos dos seus clientes.
- <img src="docs/fantasma.svg" width="18" height="18" alt=""> **O preço que vem do navegador.** O cliente escolhe quanto paga.

Ele acha os três e confere mais de 100 outros pontos. Em cada um, diz o que um estranho faria e como arrumar.

### [Testar no navegador →](https://www.viccari.com.br/last-check)

Cole o endereço do site ou o link do GitHub, ou solte a pasta ou o zip. O seu código não sai do aparelho. Ou, no terminal, com o Node 20 ou mais novo:

```
npx github:0xViccari/last-check
```

Só segurança, sem lei nem busca: `--so=seguranca`. Para fora vão só nomes e versões, de pacotes e de ações do GitHub ([o que sai](#perguntas)); com `--offline`, nada.

### O relatório que você recebe

<a href="https://www.viccari.com.br/last-check-exemplo"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/relatorio.webp"><source media="(max-width: 600px)" srcset="docs/relatorio-vivo-celular.webp"><img alt="O relatório de uma loja de exemplo se mexendo: ele varre e diz Ainda não; um estranho leva a chave; a pessoa marca que arrumou, uma parede desce e ele bate nela; com tudo marcado, a tela fica verde e pede: Rode de novo" src="docs/relatorio-vivo.webp" width="100%"></picture></a>

**[Abrir e mexer neste relatório →](https://www.viccari.com.br/last-check-exemplo)** Marque o que arrumou e o veredito muda.

O seu sai no botão "Relatório interativo" da página ou pelo terminal: um arquivo só, com o pedido para a sua IA a um toque de copiar. O PDF é para imprimir ou mandar a um cliente.

```
npx github:0xViccari/last-check --html=relatorio.html
npx github:0xViccari/last-check --pdf=relatorio.pdf
```

### Passou? Mostre

Um cartão para postar e um selo para o README ou o rodapé do seu site.

```
npx github:0xViccari/last-check --cartao=cartao.png
npx github:0xViccari/last-check --selo
```

<p align="center"><a href="https://www.viccari.com.br/last-check"><img alt="Cartão para postar: Conferi antes de publicar. 43 pontos certos, nada trava" src="docs/cartao.webp" width="320"></a></p>

[![Conferido com 0xViccari Last Check](docs/selos/conferido.svg)](https://www.viccari.com.br/last-check)

Os dois só saem quando nada trava, e não levam o nome do projeto nem o que ficou em aberto. Dizem que você conferiu naquele dia, não que está seguro.

<details><summary>O que aparece no terminal, na mesma loja</summary>

<picture><source media="(max-width: 600px)" srcset="docs/exemplo-celular.svg"><img alt="Resultado numa loja feita com defeitos de propósito" src="docs/exemplo.svg"></picture>

</details>

Sem projeto à mão? Rode nessa loja, feita com defeitos de propósito:

```
npx github:0xViccari/last-check exemplo
```

<p align="center"><img src="docs/trilha.svg" width="860" alt=""></p>

## Comece pelo que você usa

**Lovable, Bolt, v0.** Baixe o projeto em zip e solte na [página](https://www.viccari.com.br/last-check). O botão "Copiar para a minha IA" leva a lista pronta para ela consertar.

**Claude Code, Codex, Cursor.** Cole isto:

> Rode npx github:0xViccari/last-check neste projeto. Explique em português cada item que travar, conserte e escreva os testes que faltam. Se achar chave vazada, me diga onde trocar antes de mexer no código.

Para ele fazer isso sempre, sem você pedir: `npx skills add 0xViccari/last-check`

**GitHub.** Roda a cada mudança, barra a que trouxer erro que trava e mostra o conserto na linha do código:

```yaml
- uses: actions/checkout@v7
  with: { fetch-depth: 0 }
- uses: 0xViccari/last-check@v2.25.0
  with: { so: seguranca } # tire esta linha para conferir também lei, busca e celular
```

**Uma skill ou um projeto de outra pessoa, antes de instalar.** Procura ordem invisível para a sua IA, programa baixado escondido e pasta que roda ao ser aberta. Baixa, lê e apaga. O código **nunca é executado**, e a configuração que vier nele não vale:

```
npx github:0xViccari/last-check https://github.com/dono/projeto
```

**O seu site no ar.** Só visita comum: não ataca e não envia formulário.

```
npx github:0xViccari/last-check https://seusite.com
```

**Os dois juntos.** Dentro da pasta do projeto, uma rodada só confere o código e o site, e abre o relatório no navegador:

```
npx github:0xViccari/last-check . https://seusite.com --abrir
```

Vale a pena: chave no código, pacote com falha e banco aberto só aparecem nos arquivos. Certificado, velocidade e e-mail falso no seu nome, só no ar.

## Por que dá para confiar

| O que decidi | Por quê |
|---|---|
| **Zero dependência** | Ferramenta de segurança não pode trazer mais uma porta para dentro. |
| **A mesma resposta em toda entrada** | Link, zip, pasta e terminal passam pelos mesmos cenários a cada mudança: 114, contando os de site no ar. |
| **Projeto de estranho não se absolve** | Ele pode marcar o próprio erro como alarme falso. Aqui conta do mesmo jeito. |
| **"Não deu para conferir" aparece** | Silêncio não é aprovação. |
| **Alarme falso é defeito** | Quando apareceu no meu próprio site, a correção saiu na versão seguinte. |
| **Ele nunca diz que você está seguro** | Diz o que olhou, o que não olhou e [o que já deixou passar](docs/placar.md). |

## Já usa Gitleaks ou Semgrep? Continue usando

Eles conhecem mais chaves e mais padrões de código. Este olha o que costuma ficar no meio:

- **A rota que abriu ontem.** Ele guarda [o mapa das entradas](#o-mapa-das-entradas) e avisa quando uma nova abre ou perde o login.
- **A ordem escondida para a sua IA**, numa skill, num `CLAUDE.md` ou num projeto que você ia abrir.
- **A regra do negócio sem prova.** "O cliente B não abre o pedido do cliente A" aponta para [o teste que prova](#a-regra-que-importa-pede-prova). O teste sumiu: trava.
- **O que já está no ar.** Arquivo interno que abre, chave dentro do JavaScript, script de endereço que mudou de dono.

## A fundo, com a sua IA

**O que tem forma conhecida ele procura sozinho, sem IA:** chave exposta, `.env` no git, pacote com falha, tabela aberta. Na última prova às cegas, achou 43 de 50 chaves e senhas esquecidas no código, sem acusar nenhum dos 50 projetos certos.

**Erro de lógica quase sempre pede quem entende o sistema:** o convite que nunca é gasto, o estorno que devolve o dinheiro e deixa o acesso. Ele procura 64 desses sozinho, mas erro novo passa. Por isso a sua IA lê junto, num comando:

```
npx github:0xViccari/last-check --com-ia
```

Ele chama o Claude Code que você já tem, na sua conta, e confere cada resposta no código: achado com trecho inventado sai, arquivo sem ler aparece. A IA só lê, e só a pasta do projeto: não roda comando, não grava e não abre o `.env`. O que ela lê vai para a IA, como numa conversa sua.

| Erros de lógica inéditos, em 18 sistemas | Achou |
|---|---|
| Só o teste | 9 de 90 |
| Com a sua IA lendo | **89 de 90** |

A mesma IA sem ele também achou 30 de 30 na prova em que comparei. Em lógica, quem acha é ela. Ele soma o que ela não abre: chave no histórico do Git, pacote com falha, site no ar, tela medida em seis larguras e a prova de que cada arquivo foi lido. [Como medi, e o que isso não garante](docs/placar.md).

Usa outra IA? `--a-fundo` escreve o roteiro com 20 perguntas. Diga a ela: **"Leia security-test-roteiro.md e faça o que ele pede"**, e rode de novo para ele conferir.

## Por que usar, se a IA já confere?

Porque a mesma IA que acerta a prova esquece na entrega. Medi os dois em 31/12/2026, com pedido comum, sem treinar ninguém.

**Quando a tarefa é achar defeito, ela é melhor que ele.** Em 40 defeitos inéditos, a IA achou 39 e ele 20.

**Quando ela constrói, ninguém pediu para achar.** Seis sistemas feitos a partir do pedido de um dono de negócio:

| | Pontos que ele ainda aponta |
|---|---|
| Como a IA entregou | 44 |
| Depois de a mesma IA "conferir tudo e arrumar" | **44** |
| Depois de ela arrumar com a lista dele na mão | **27** |

Nenhum era falha grave. Eram política de privacidade, termos, dono do site, versões travadas, cartão do link. Sozinha, ela arrumou outras coisas, que ele não vê. Parte dos 27 só o dono resolve.

Ela muda de resposta a cada rodada. Ele faz as mesmas perguntas sempre, no seu computador, sem conta e sem mandar o código para ninguém. Use os dois: ele não esquece, ela entende. [Números, limites e o que ela acha e ele não](docs/placar.md#se-a-ia-já-confere-para-que-ele).

## O mapa das entradas

A IA abre uma rota nova e ninguém percebe. O mapa percebe.

```
npx github:0xViccari/last-check --mapa
```

Ele lista cada endereço e ação do sistema e diz o que viu conferindo quem chama: login, assinatura, chave ou nada. Guarde o `security-test-mapa.json` no Git. Dali em diante, a rodada comum avisa quando **uma entrada nova abre** ou **uma perde a conferência que tinha**.

Lê Next.js, SvelteKit, Nuxt, Express, Fastify, Hono, Supabase, Vercel, Cloudflare, FastAPI, Flask, Django e Laravel. O mapa diz o que está escrito no código, não que está protegido.

## O projeto já tem falhas

Ninguém para tudo para consertar 40 avisos antigos. Guarde os de hoje e barre só o que for novo.

```
npx github:0xViccari/last-check --linha-de-base
```

Ponha o `security-test-base.json` no Git. Ele guarda onde está cada falha, nunca o trecho do código.

- **O arquivo só encolhe.** Rodar de novo tira o que você resolveu e não põe nada. A sua IA não consegue calar uma falha nova repetindo o comando.
- **Um pull request não perdoa a si mesmo.** Na Action, vale o arquivo do ramo de destino. Por isso o primeiro entra pelo ramo principal, ou num PR que fica vermelho e você aceita.
- **Alguns nunca entram:** chave no código, golpe contra a sua IA e regra marcada como obrigatória sem teste.
- **Nada some.** Toda rodada diz quantas antigas seguem abertas, e `--tudo` mostra quais.

Quando a conferência olha o arquivo inteiro, uma segunda falha do mesmo tipo no mesmo arquivo não aparece como nova. Na injeção, vale linha por linha.

## Na aba Security do GitHub

Cada achado vira um alerta com arquivo, linha e conserto, e o GitHub acompanha até sumir.

```yaml
permissions:
  contents: read
  security-events: write
steps:
  - uses: actions/checkout@v7
    with: { fetch-depth: 0 }
  - uses: 0xViccari/last-check@v2.25.0
    with: { sarif: security-test.sarif }
  - uses: github/codeql-action/upload-sarif@v4
    if: always()
    with: { sarif_file: security-test.sarif }
```

Em repositório privado, o GitHub pede o Code Security, que é pago. Sem ele, a Action continua marcando a linha no pull request.

## A regra que importa pede prova

Leitor de código acha chave vazada. Não acha que **o cliente B abre o pedido do cliente A**, nem que **o mesmo aviso de pagamento credita duas vezes**. Isso só um teste prova.

No `security-test.json`, cada regra do negócio aponta para o teste que a prova. O teste sumiu, foi pulado ou falhou: trava.

```json
{
  "provas": {
    "dono":    { "arquivo": "testes/pedido.test.js", "trecho": "B não abre o pedido de A" },
    "webhook": { "arquivo": "testes/pagar.test.js",  "trecho": "o mesmo aviso duas vezes", "comando": "npm test -- pagar" },
    "cupom":   { "naoSeAplica": "não temos cupom" }
  }
}
```

Este comando cria o arquivo com as regras que combinam com o seu projeto. Com `--provar`, ele também roda os comandos escritos ali.

```
npx github:0xViccari/last-check iniciar
```

## O que ele confere

Outra IA escreveu 100 falhas para tentar passar por ele, e rodei em três projetos famosos feitos para ser invadidos. [Veja o que ele achou e o que deixou passar](docs/placar.md).

**Trava a publicação**

- **Dado de cliente aberto:** o endereço que a sua página chama entrega CPF, e-mail ou senha guardada a quem não entrou.
- **Segredos:** 96 tipos de chave nos arquivos e em todo o histórico do git, chave de serviço desconhecido pelo nome da variável ou pelo uso, `.env` que já foi para o git, segredo com nome público (`NEXT_PUBLIC_`, `VITE_`) ou em `vars` do Cloudflare.
- **Banco:** tabela do Supabase sem RLS, política que deixa todos gravarem, Firebase em modo de teste.
- **Injeção:** texto de um estranho escrito dentro de uma consulta ao banco, de um comando ou de um `eval`.
- **Contas e pagamento:** chave de IA indo para o navegador, login que aceita crachá falso, senha guardada sem proteção, segredo do login escrito no código, quem não pode entrar e entra assim mesmo.
- **Pacotes:** falha grave conhecida em nove linguagens, com a versão que corrige, e pacote que a IA inventou e não existe.

**Avisa**

- **Injeção que passa por uma variável:** consulta, comando, caminho de arquivo, endereço (SSRF), HTML (XSS) e desvio para outro site, inclusive em servidor MCP.
- **Entrada que destoa:** quatro rotas conferem o login e a quinta, que apaga, não.
- **Uma pessoa na conta da outra:** quem está logado guardado numa variável de todos, ou a resposta dele no cache público.
- **Pagamento:** aviso de pagamento sem conferir, preço vindo do navegador.
- **Lei:** CNPJ e contato à vista, política de privacidade, rastreador sem aviso, desistência em 7 dias, sorteio, link com comissão.
- **Ser achado:** robots.txt, sitemap, llms.txt, título, descrição, `noindex` esquecido, robô de IA bloqueado sem querer.
- **Celular, acesso e velocidade:** ajuste à tela, imagem sem descrição, botão sem nome, imagem pesada, servidor lento.
- **O que afasta cliente:** foto do link que não abre, botão de rede social ou WhatsApp que não leva a você, telefone escrito que não abre com um toque, certificado para vencer.

<details><summary>A lista inteira, por tipo de projeto</summary>

| Parte | O que olha |
|---|---|
| **Chaves reconhecidas** | OpenAI, Anthropic, Gemini, OpenRouter, Groq, xAI, Hugging Face, Stripe, Mercado Pago, Asaas, Supabase, AWS, Google, DigitalOcean, GitHub, GitLab, npm, PyPI, Shopify, Telegram, Discord, Slack, Resend, SendGrid, segredo de webhook, senha de banco e chave privada |
| **O que a IA erra com cara de certo** | Rota que recusa e segue em frente, ação do servidor sem login, id do cliente vindo do navegador, pedido inteiro gravado no banco, plano ou preço escolhido pelo navegador, assinatura de pagamento opcional, rota de IA aberta, SQL escrito pela IA, senha conferida sem `await`, pedido marcado como pago pelo endereço, quantidade negativa, saldo gasto duas vezes, link de entrar montado com o `host` do pedido |
| **Instruções para a IA** | Skill, `CLAUDE.md`, `AGENTS.md`, regra do Cursor e do Copilot: texto invisível ou em comentário, programa baixado escondido, senha mandada para fora, ordem para não te contar, servidor MCP com a chave de outro serviço, extensão imitada, projeto que roda ao ser aberto, permissão desligada |
| **A IA dentro do seu app** | Uso sem limite por pessoa, laço de ferramentas sem número máximo de voltas, modelo ou instrução escolhidos pelo visitante, busca e conversa que mostram o texto de um cliente para outro |
| **Banco** | Supabase sem RLS, política aberta, permissão que a pessoa edita, função `security definer` ou `verify_jwt = false` sem conferir quem chamou, visão que passa por cima da RLS; regra do Firebase aberta ou que confia em e-mail não confirmado |
| **Pacotes** | npm, pnpm, Yarn, Bun, Deno, Composer, pip, Poetry, uv, Go, Ruby, Rust, Dart, .NET e Gradle |
| **Celular** | Android em modo de depuração, conversa sem https no Android e no iPhone, `.env` dentro do app Flutter |
| **Programa de computador** | Electron com acesso ao sistema, sem isolamento ou sem proteção; Tauri sem política |
| **Extensão de navegador** | Permissão para todos os sites, `unsafe-eval` |
| **Servidor** | Django e Flask em depuração, certificado sem conferência, `phpinfo()`, chave dentro da imagem Docker, banco do Docker aberto na internet, Next tratando imagem de qualquer site, zip enviado que grava fora da pasta, objeto do visitante que roda ao ser aberto (`pickle`, `unserialize`), `.env` dentro da imagem Docker |
| **Código de fora** | Script de endereço que foi tomado (`polyfill.io` e a família dele) e script de um domínio que não existe mais, que qualquer um pode registrar |
| **GitHub Actions** | Código de estranho rodando com as suas chaves, título de issue ou mensagem de commit virando comando, ação invadida ou com falha conhecida, ação de terceiro que pode mudar sozinha, condição que sempre dá sim, senha escrita, todas as chaves num passo só |
| **Instalação** | Projeto que baixa e roda algo escondido no `npm install` |
| **Site no ar** | https, certificado perto de vencer, cabeçalhos, cookie de login, CORS, arquivos internos que abrem (`.env`, `.git`, cópia do banco), painel aberto, chave no código que o navegador baixa, dado de pessoas num endereço que a página chama, links quebrados, endereço inventado que abre, servidor lento, telefone que não abre com um toque, foto do link, SPF e DMARC, subdomínio abandonado |
| **Regras do negócio** | Dono do dado, administrador, tentativas de senha, aviso de pagamento, preço, cupom e comissão, arquivo enviado, IA, dados da pessoa |

O que só você sabe responder está em [perguntas ao dono](docs/perguntas-ao-dono.md).

</details>

<details><summary>Opções</summary>

| Opção | O que faz |
|---|---|
| `--ia[=arquivo]` | a lista do que falta, na ordem, para colar na sua IA |
| `--abrir` | abre o relatório interativo no navegador assim que termina |
| `--html=arquivo` | relatório interativo, num arquivo só, que abre no celular |
| `--tela` | abre o site no Chrome em seis larguras, com a letra chegando atrasada, e mede: rolagem para o lado, texto cortado, menu encavalado, preço ou código partido no meio, botão pequeno, foto espremida, tela que pula e rastreador antes do sim. `--tela=pasta` guarda as fotos |
| `--paginas=30` | o `--tela` no site inteiro: além da inicial, abre as páginas do `sitemap.xml`, uma de cada pasta por vez. `--paginas=todas` abre todas (até 300) |
| `--limpar` | mostra o que a IA esqueceu no código e dá para tirar sem risco; com `--aplicar`, tira |
| `--pdf=arquivo` | o relatório para entregar: capa, resumo, situação por área, risco e correção. No fim vai o pedido pronto para colar na sua IA. Com `--por="Seu nome" --cliente="Nome do cliente"` os dois vão na capa e sai a versão do cliente: só as falhas e o que elas causam. `--com-conserto` devolve a correção; `--so-falhas` tira em qualquer caso. Usa o Chrome, o Edge ou o Brave que você já tem |
| `--cartao=arquivo.png`, `--selo` | a imagem para postar e o selo do README e do site: [só quando nada trava](#passou-mostre) |
| `--entrega` | a [folha para o seu cliente](#entregar-para-um-cliente): só sai sem falha grave aberta |
| `--so=seguranca` | deixa de fora busca, lei e aparência |
| `--provar` | roda os testes apontados |
| `--tudo` | mostra também o que está certo |
| `--diario[=arquivo]` | uma linha por rodada, sem o detalhe, e a diferença desde a última vez. Deixe fora do Git |
| `--linha-de-base` | guarda as falhas de hoje e passa a travar só no que é novo |
| `--sarif=arquivo` | o resultado para a aba Security do GitHub |
| `--json=arquivo`, `--resumo=arquivo` | o resultado para outro programa, ou em Markdown |
| `--offline`, `--sem-historico` | não usa a internet; pula o histórico do git |
| `--lang=en` | em inglês |

Sai com `1` quando algo trava.

</details>

**Achado que você já resolveu:** ponha em `aceitos`, no `security-test.json`, com o motivo. Sem motivo escrito, ninguém lembra por quê.

```json
{ "aceitos": { "stripe:src/antigo.ts": "chave trocada em 20/12" }, "dependenciasAceitas": { "pacote": "não usamos a parte com falha" } }
```

**Painel, robô ou programa só seu:** ponha `"interno": "painel da equipe, atrás de login"`. A conferência fica só na segurança, sem cobrar busca, termos de uso nem aparência.

## Entregar para um cliente

Fez um site ou sistema para alguém? A folha de entrega diz, em linguagem de cliente, o que foi conferido, o que ainda está aberto e o que passa para o nome dele: domínio, hospedagem, código, cópia dos dados, contas pagas e quem chamar.

```bash
npx github:0xViccari/last-check --entrega --cliente="Padaria Sol" --por="Ana"
```

Abra o arquivo, preencha os campos e salve como PDF. Com falha grave aberta ela não sai, nem se a falha estiver guardada na linha de base. Ela também não diz que o sistema está seguro: diz o que foi olhado naquele dia.

## O que ele não faz

- Não diz que o seu sistema é seguro. Diz o que foi conferido e o que não foi.
- Não segue o dado por dentro do código inteiro: só quando ele chega direto, ou por uma variável ali perto. Para ir além, use também o [Semgrep](https://github.com/semgrep/semgrep).
- Não procura todo tipo de segredo. O [Gitleaks](https://github.com/gitleaks/gitleaks) conhece muito mais formatos; aqui entram os que quase nunca dão alarme falso.
- Não ataca o que está no ar, nem prova dali que o banco está fechado.

## Perguntas

**O que sai do meu computador?** No teste de um site pela página, o servidor dela abre as páginas públicas do endereço que você digitou e não guarda nada. No resto: só o nome e a versão dos pacotes, e o nome das ações do GitHub que você usa, para a base aberta [osv.dev](https://osv.dev). No terminal, o nome do pacote que ainda não está no arquivo de trava também vai ao npm ou ao PyPI, para saber se existe. Quando confere um site no ar, também pergunta ao DNS público sobre o domínio e sobre os endereços de onde a página puxa scripts. Com `--offline`, nada.

**Ele mostra a chave que achou?** Nunca. Mostra o serviço, o arquivo e o commit. Os arquivos `.env` são apontados pelo nome, sem abrir.

**Deu alarme falso.** [Conte aqui](https://github.com/0xViccari/last-check/issues/new?template=alarme-falso.yml), sem a chave. Alarme falso é defeito: ensina a ignorar aviso.

**O que mudou?** [CHANGELOG.md](CHANGELOG.md). Quer ajudar? [CONTRIBUTING.md](CONTRIBUTING.md).

## Quem fez

Sou o [0xViccari](https://www.viccari.com.br). Faço sites e sistemas com IA, e esta é a porta que cada um atravessa antes de publicar. Não fazia sentido guardar só para mim.

- **Quer que eu use o seu sistema antes dos seus clientes?** É [um serviço meu](https://www.viccari.com.br/last-check): entro como dois clientes diferentes e tento o que o teste não vê.
- **Quer a IA trabalhando no seu computador?** É o [AFK](https://afk.ia.br).
- **Ajudou?** Deixe uma estrela aqui em cima. É ela que faz o próximo achar a ferramenta antes de publicar.

Livre (MIT).
