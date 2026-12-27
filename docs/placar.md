# Placar

Todo leitor de código diz o que acha. Aqui está também o que este deixa passar.

Os três projetos abaixo são públicos e têm falhas de propósito, para ensinar. Eu li o código, listei falhas conhecidas de cada um e rodei a versão 1.13.0. **Este placar não é uma nota geral:** eu usei estes mesmos projetos para melhorar a ferramenta, então ela vai melhor neles do que iria num código que nunca viu.

## NodeGoat, da OWASP

`npx github:0xViccari/security-test https://github.com/OWASP/NodeGoat`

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

`npx github:0xViccari/security-test https://github.com/snyk-labs/nodejs-goof`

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

`npx github:0xViccari/security-test https://github.com/juice-shop/juice-shop`

| Falha | Onde | Resultado |
|---|---|---|
| Login com consulta montada com texto | `routes/login.ts` | ✕ trava |
| Chave privada escrita no código | `lib/insecurity.ts` | ✕ trava |
| Senha conferida dentro da consulta, cifrada sem sal | `routes/login.ts` | ✕ trava |
| Pacotes com falha grave | `package-lock.json` | ✕ trava |
| Busca montada com texto | `routes/search.ts` | ! avisa |
| Consulta do Mongo montada com texto | `routes/trackOrder.ts`, `routes/showProductReviews.ts` | ! avisa |
| Texto do visitante roda como código | `routes/userProfile.ts`, `routes/captcha.ts` | ! avisa |
| O servidor abre o endereço que o visitante manda | `routes/profileImageUrlUpload.ts` | **não acha**: há uma conferência no caminho, que não protege |
| Mudar a avaliação de outra pessoa | `routes/updateProductReviews.ts` | **não acha no código**; rodando na pasta, pede o teste que prova |
| Lista de endereços permitidos que dá para enganar | `lib/insecurity.ts` | **não acha** |

O Juice Shop tem dezenas de desafios. Esta tabela traz só os que eu conferi lendo o código.

## Alarme falso

As regras novas da 1.13.0 rodaram em oito projetos públicos sérios: Cal.com, Supabase, Directus, Medusa, Express, o modelo de chat com IA da Vercel, Chatbot UI e node-express-boilerplate. São mais de 47 mil arquivos. Nenhuma acusou nada. Uma regra antiga acusou o Medusa por engano, e foi corrigida nesta versão.

## O que tirar daqui

Ele pega o que está escrito numa linha ou perto dela. Quando o dado passa por outra função ou outro arquivo, ele não segue. Para isso existem o [Semgrep](https://github.com/semgrep/semgrep) e o [CodeQL](https://codeql.github.com). E nenhum leitor de código sabe se um cliente pode ver o pedido do outro no seu negócio: essa parte só um teste prova.

Achou uma falha que ele devia pegar? [Conte aqui](https://github.com/0xViccari/security-test/issues/new?template=deixou-passar.yml).
