# Perguntas que programa nenhum responde

O teste vê o que está no código e na página. Isto aqui só você sabe. Não é parecer jurídico: é a lista do que costuma ser esquecido.
Conferido em dezembro de 2026. Leis mudam: confira o texto oficial antes de decidir.

| Se o seu site... | Pergunte a si mesmo | De onde vem |
|---|---|---|
| tem login ou é de empresa | Guardo os registros de acesso (IP, data e hora) por 6 meses, em sigilo? | [Marco Civil](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm), art. 15 |
| guarda dado de alguém | Se vazar hoje, quem avisa a ANPD e as pessoas em até 3 dias úteis? | [Resolução ANPD 15/2024](https://www.gov.br/anpd/pt-br) |
| guarda dado de alguém | Quem responde pelos dados? Empresa pequena pode ser dispensada do encarregado, mas precisa de um canal. | [Resolução ANPD 2/2022](https://www.gov.br/anpd/pt-br) |
| usa hospedagem, banco ou IA de fora do país | O contrato cobre a saída dos dados do Brasil, e a política conta isso? | [Resolução ANPD 19/2024](https://www.gov.br/anpd/pt-br) |
| deixa a IA decidir preço, crédito ou bloqueio | A pessoa consegue pedir revisão? | [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm), art. 20 |
| vende | Toda venda gera nota fiscal? | [Lei 8.137/1990](https://www.planalto.gov.br/ccivil_03/leis/l8137.htm), art. 1º |
| é hotel, pousada ou agência | O Cadastur está ativo? | [Lei 11.771/2008](https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2008/lei/l11771.htm), art. 22 |
| é usado por criança ou adolescente, ou proibido para eles | A idade é verificada de um jeito que não seja só um botão "tenho 18"? | ECA Digital (Lei 15.211/2025), em vigor desde 17/03/2026 |
| vende comida embalada | A página mostra ingredientes, alergênicos e glúten? | [Lei 10.674/2003](https://www.planalto.gov.br/ccivil_03/leis/2003/l10.674.htm) e Anvisa |
| atende quem está na Europa | O rastreador só carrega depois do sim? | [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj) e ePrivacy |

## O que só se vê usando a tela

Nenhum programa sem navegador responde a isto. Abra o site no celular, ou peça à sua IA que abra, e confira:

1. **O botão principal aparece sem rolar?** Se a página é comprida, ele continua à mão no meio dela?
2. **Toquei e demorou: a tela avisa que está trabalhando?** Sem isso a pessoa toca duas vezes. Teste com a internet do celular no 3G.
3. **Preenchi errado: a mensagem diz o que corrigir, ao lado do campo, e guarda o que já escrevi?**
4. **Enviei: a tela confirma que chegou e diz o que acontece agora?**
5. **Em 320 pixels de largura, e com a letra do celular aumentada, algo sai da tela?**

**Contador de visitas não é obrigatório.** Se puser um que usa cookie, precisa do aviso que deixa recusar. Os que não usam dispensam o aviso.

**Marco legal da inteligência artificial:** em dezembro de 2026 ainda era projeto (PL 2338/2023). Quem disser que já é obrigatório está enganado.

## O que ficou de fora do teste, de propósito

- **Contraste, tamanho de botão e foco do teclado.** Dependem do navegador montar a página. Lendo só o código, erra demais. Use o Lighthouse do Chrome.
- **Rota de administração sem login, vista pelo código.** A proteção costuma morar em outro arquivo. Prove com um teste de duas contas (é a regra `equipe`).
- **DKIM.** O DNS não lista os nomes usados. Adivinhar dá alarme falso.
- **Ver se o site responde diferente para robô de IA.** Mandar o nome do robô no pedido não prova nada: a Cloudflare e outras conferem o robô pelo endereço de internet dele e barram o imitador. O que dá para ler é o `robots.txt`, e esse o teste lê.
- **Ano velho no rodapé.** `© 2023` pode ser o ano em que a obra nasceu, e está certo. E em janeiro todo site seria acusado.
- **Pacote com `@dono` que não aparece no npm.** Pacote particular responde "não existe" para quem é de fora, igual ao inventado.
- **Procurar subdomínios por tentativa.** Parece ataque. O teste só olha os que a sua página já liga.
