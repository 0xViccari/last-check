# 0xViccari Security Test

**Vai pro ar?** A última conferência antes de publicar um site, aplicativo ou sistema. Um comando, sem instalar nada:

```
npx github:0xViccari/security-test
```

[English](README.en.md) · [Página com exemplos](https://www.viccari.com.br/security-test) · Sem dependência · Sem conta · Sem IA · O seu código não sai do computador

![Resultado numa loja feita com defeitos de propósito](docs/exemplo.svg)

## Por que existe

Leitor de código acha chave vazada. Não acha que **o cliente B abre o pedido do cliente A**, nem que **o mesmo aviso de pagamento credita duas vezes**. Isso só um teste prova.

Aqui, cada regra do negócio aponta para o teste que a prova. O teste sumiu, foi pulado ou falhou: não vai pro ar.

```json
{
  "provas": {
    "dono":    { "arquivo": "testes/pedido.test.js", "trecho": "B não abre o pedido de A" },
    "webhook": { "arquivo": "testes/pagar.test.js",  "trecho": "o mesmo aviso duas vezes", "comando": "npm test -- pagar" },
    "cupom":   { "naoSeAplica": "não temos cupom" }
  }
}
```

`npx github:0xViccari/security-test iniciar` cria esse arquivo com as regras que combinam com o seu projeto. Com `--provar`, ele também roda os comandos que você escreveu ali.

## O que ele confere

| Parte | O que olha |
|---|---|
| **Segredos** | Chaves de 21 serviços (Stripe, OpenAI, Anthropic, Supabase, Mercado Pago, Asaas, AWS...) nos arquivos e em **todo o histórico do git**; `.env` que já foi para o git; variável secreta com nome público (`NEXT_PUBLIC_`, `VITE_`, `EXPO_PUBLIC_`...); certificado e keystore no projeto |
| **Dependências** | Falhas conhecidas em npm, pnpm, Yarn, Composer, pip, Poetry, uv, Go, Ruby, Rust, Dart, .NET e Gradle, com a versão que corrige |
| **Banco** | Tabela do Supabase sem RLS, política que deixa todos gravarem, regras do Firebase abertas ou em modo de teste |
| **Aplicativo de celular** | Android em modo de depuração, conversa sem https no Android e no iPhone, `.env` dentro do app Flutter |
| **Programa de computador** | Electron com acesso ao sistema, sem isolamento ou sem proteção do navegador; Tauri sem política |
| **Extensão de navegador** | Permissão para todos os sites, `unsafe-eval` |
| **Servidor** | Django e Flask em depuração, certificado sem conferência (Node, Python, Go, PHP, Ruby), `phpinfo()`, chave dentro da imagem Docker, banco do Docker aberto na internet |
| **GitHub Actions** | Código de estranho rodando com as suas chaves, título de issue virando comando |
| **Injeção** | Dado que vem de fora (`req.body`, `req.query`, `process.argv`, `$_GET`...) caindo direto em consulta ao banco, comando do sistema, caminho de arquivo, endereço de busca (SSRF), `eval` ou HTML (XSS) |
| **Achável (busca e IA)** | robots.txt, sitemap.xml, **llms.txt** (para o ChatGPT e o Claude resumirem seu site certo — poucos têm), título e descrição por página, Open Graph, dados estruturados (JSON-LD), um só H1 e idioma declarado |
| **Legal (identificação e LGPD)** | Quem responde pelo site (CNPJ/razão/endereço/contato) e o CNPJ que o CDC exige de loja, termos de uso, página de política, aviso antes de rastrear (Google Analytics, Meta Pixel, Hotjar...), dado pessoal escapando pela URL ou pelo log |
| **Aparência (visual e celular)** | Ajuste ao celular (meta viewport), quantas fontes a página manda o navegador baixar (uma ou duas é o ideal) e ícone na aba (favicon). Não julga bom gosto — isso é olho, não programa |
| **Regras do negócio** | Nove regras prontas, cada uma com o que o teste tem de provar: dono do dado, administrador, tentativas de senha, aviso de pagamento, preço, cupom e comissão, arquivo enviado, IA, dados da pessoa |

Segredo, dependência e as regras de segurança **travam** a publicação. Achável, Legal e Aparência só **avisam**: são o que falta para o site ser encontrado, estar em ordem e abrir bem no celular, não vazamento.

E o site já no ar, visto de fora:

```
npx github:0xViccari/security-test https://seusite.com
```

Olha https, cabeçalhos, cookie de login, CORS, arquivos internos que abrem (`.env`, `.git`, cópia do banco, `/actuator/env`), painel ou medidor interno aberto (`/server-status`, `/metrics`) e chaves dentro do código que o navegador baixa — e também se o site é achável (robots, sitemap, llms.txt, meta tags), os sinais legais (identificação, política, aviso de rastreador) e a aparência no celular (viewport, fontes, favicon). Site no ar não ouve "vai pro ar?": a pergunta vira "o que dá pra melhorar?". Só faz visita comum (GET): não ataca e não envia formulário. Use nos seus sites.

E um repositório pelo link, seu ou de outra pessoa, antes de você usar ou instalar:

```
npx github:0xViccari/security-test https://github.com/dono/projeto
```

Baixa numa pasta temporária, lê, mostra o resultado e apaga. O código baixado **nunca é executado**, e a configuração que vier nele não vale: ela poderia mandar calar um achado. Funciona com GitHub, GitLab e Bitbucket.

## No dia a dia

**Com Claude Code, Codex ou Cursor.** O [SKILL.md](SKILL.md) ensina o assistente a rodar antes de publicar e a escrever o teste que falta, em vez de só marcar a lista:

```
npx skills add 0xViccari/security-test
```

**No GitHub**, a cada mudança:

```yaml
- uses: actions/checkout@v7
  with: { fetch-depth: 0 }
- uses: 0xViccari/security-test@v1.6.0
```

**Opções:** `--provar` roda os testes apontados · `--offline` não usa a internet · `--sem-historico` pula o histórico do git · `--json=arquivo` grava o resultado · `--html=arquivo` gera um relatório para abrir e salvar como PDF · `--diario[=arquivo]` acrescenta uma linha por rodada (contagem e nível de cada item, **sem o detalhe**) para acompanhar a evolução — deixe o arquivo fora do Git · `--lang=en` em inglês. Sai com `1` quando algo trava.

**Achado que você já resolveu:** ponha em `aceitos`, com o motivo. Sem motivo escrito, ninguém lembra por quê.

```json
{ "aceitos": { "stripe:src/antigo.ts": "chave trocada em 20/12" }, "dependenciasAceitas": { "pacote": "não usamos a parte com falha" } }
```

## O que ele não faz

- Não diz que o seu sistema é seguro. Diz o que foi conferido e o que não foi.
- Não segue o caminho do dado dentro do código. Para isso, use também o [Semgrep](https://github.com/semgrep/semgrep).
- Não procura todo tipo de segredo. O [Gitleaks](https://github.com/gitleaks/gitleaks) conhece muito mais formatos; aqui entram só os que quase nunca dão alarme falso.
- Não ataca o que está no ar.

## Perguntas

**O que sai do meu computador?** Só o nome e a versão dos pacotes, para a base aberta [osv.dev](https://osv.dev). Com `--offline`, nada.

**Ele mostra a chave que achou?** Nunca. Mostra o serviço, o arquivo e o commit. Os arquivos `.env` são apontados pelo nome, sem abrir.

**Deu alarme falso.** [Abra uma issue](https://github.com/0xViccari/security-test/issues) com o trecho, sem a chave. Regra que erra sai ou é corrigida: aviso falso ensina a ignorar aviso.

## Quem fez

[0xViccari](https://www.viccari.com.br). Nasceu como a porta que todo site meu atravessa antes de publicar, usada junto com o [AFK](https://afk.ia.br), o meu sistema de IA que trabalha no computador do dono. Este projeto é livre (MIT) e funciona sozinho.
