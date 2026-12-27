# Contribuir

Regra nova só entra se quase nunca errar. Mande no mesmo PR, em `testes/projeto.test.mjs`, um projeto com o defeito e o mesmo projeto certo:
o primeiro tem de ser acusado; o segundo, passar. Sem dependência nova. Alarme falso é defeito: abra uma issue com o trecho, sem a chave.

`npm test` roda tudo. `node docs/figura.mjs` refaz a imagem do README.

| Onde | O quê |
|---|---|
| `lib/confere.mjs` | a ordem da conferência, a mesma no terminal e no navegador |
| `lib/codigo.mjs`, `lib/injecoes.mjs`, `lib/regras.mjs` | as regras de código |
| `lib/falhas.mjs` | o nome do problema quando ele existe |
| `web/` | a versão do navegador; `node web/monta.mjs` junta tudo num arquivo (precisa do esbuild) |

---

A new rule gets in only if it is almost never wrong. Send, in the same PR, one project with the flaw and the same project done right (see
`testes/projeto.test.mjs`): the first must be flagged, the second must pass. No new dependencies. English is welcome in issues and PRs.
