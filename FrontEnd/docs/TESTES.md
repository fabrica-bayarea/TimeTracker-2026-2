# Testes e validação do Frontend

Este documento registra a execução atual e sua baseline. Resultados anteriores foram preservados como histórico em [Alterações](ALTERACOES.md).

## Suítes e comandos

| Comando                    | Escopo                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| `npm run lint`             | ESLint no código e nas regras locais de arquitetura                                         |
| `npm run format:check`     | Prettier nos arquivos do Frontend                                                           |
| `npm run typecheck`        | Tipos JSDoc dos contratos JavaScript                                                        |
| `npm run test:coverage`    | Vitest, React Testing Library e cobertura                                                   |
| `npm run build`            | Build de produção e verificação de exclusão de mocks                                        |
| `npm run test:bundle`      | Testes independentes do verificador do bundle                                               |
| `npm run test:independent` | Testes do runner real e smoke HTTP dos contratos analíticos                                 |
| `npm run test:e2e`         | Playwright local com respostas interceptadas; testes da API real ficam ignorados sem opt-in |
| `npm run test:e2e:real`    | Playwright exclusivo para API real autorizada                                               |
| `npm run check:full`       | lint, formatação, typecheck, cobertura, build, bundle, testes independentes e E2E local     |

Vitest fica próximo ao código em `src/`; Playwright fica em `e2e/`. Com Node.js 24.22.3, o smoke ESM usa `--experimental-vm-modules` e emite o aviso experimental do Node. O projeto não declara `engines` em `package.json`; Vitest 4.1.12 e Vite 6.4.6 foram executados com sucesso nesta versão do Node. No PowerShell com política que bloqueia `npm.ps1`, use `npm.cmd`.

## Baseline 30/11/2026; resultado final 01/12/2026

**Branch:** `main`. **Commit base:** `99957592f03f816bc0bc0abe0974bb3023de2dfa`. **Ambiente:** Node.js 24.22.3, npm 11.19.1, Chromium do Playwright. O checkout estava limpo antes desta revisão.

| Verificação                | Baseline antes das correções          | Resultado final                                    |
| -------------------------- | ------------------------------------- | -------------------------------------------------- |
| ESLint                     | passou                                | passou                                             |
| Prettier                   | falhou em 10 arquivos                 | passou                                             |
| Typecheck                  | passou                                | passou                                             |
| Vitest                     | 406 testes em 67 arquivos             | 416 testes em 70 arquivos                          |
| Statements                 | 93,98%                                | 94,04%                                             |
| Branches                   | 91,07%                                | 91,13%                                             |
| Functions                  | 95,22%                                | 95,23%                                             |
| Lines                      | 96,39%                                | 96,46%                                             |
| Build                      | passou                                | passou; bundle principal 175,39 kB / 56,14 kB gzip |
| Verificador de bundle      | 5 aprovados                           | 5 aprovados                                        |
| Teste de configuração real | 5 aprovados                           | 7 aprovados                                        |
| Smoke analítico HTTP local | 15 aprovados                          | 15 aprovados                                       |
| Playwright local           | 34 passaram, 0 falhas, 7 ignorados    | 35 passaram, 0 falhas, 7 ignorados                 |
| `npm audit`                | 6 vulnerabilidades de desenvolvimento | 0 vulnerabilidades                                 |

Na baseline, `npm run check` interrompeu após lint porque o Prettier apontou 10 arquivos. Typecheck, cobertura, build, bundle, testes independentes e E2E foram executados separadamente. As falhas de formatação foram corrigidas somente nos arquivos sinalizados e o diff foi revisado.

A execução final foi `npm run check:full`, que passou por todas as etapas oficiais. As quatro combinações de `VITE_ENABLE_TASK_ANALYTICS` e `VITE_ENABLE_ATTENDANCE` (`0/0`, `1/0`, `0/1`, `1/1`) também foram construídas sem chamadas à API; ao final, o build seguro `0/0` foi restaurado. O E2E local verifica responsividade em 320×568, 360×800, 375×667, 390×844, 768×1024, 1024×768, 1366×768 e 1920×1080, além de axe-core nas páginas cobertas.

## Skips e homologação real

Os sete skips de Playwright pertencem exclusivamente a `e2e/real-api.spec.js`. Sem `RUN_REAL_API=1`, `REAL_API_AUTHORIZED=1`, URL HTTPS autorizada e credenciais descartáveis, todos os sete casos reais são ignorados antes de executar login, requisições ou CRUD. A contagem inclui acesso autenticado, exportações, Tasks, CRUD condicional, isolamento entre dois gestores e dois cenários analíticos. `npm run test:e2e:real` foi chamado sem precondições e recusado antes do build ou da rede.

Não houve chamadas ao Backend, Agent ou banco; portanto, os resultados simulados não comprovam autorização, persistência, CORS, TLS, dados reais ou isolamento no servidor. O teste real continua bloqueado por ambiente. Traces, screenshots e vídeos permanecem desativados na suíte real.

## Segurança e bundle

`npm audit` encontrou seis vulnerabilidades em dependências de desenvolvimento (cinco moderadas e uma alta); a auditoria de produção já estava limpa. Vite e Vitest foram atualizados somente para patches corrigidos e as correções transitivas foram aplicadas sem `--force`. A auditoria final completa e `npm audit --omit=dev` encontraram zero vulnerabilidades.

O build final não contém worker demonstrativo, `setupWorker`, handlers, fixtures sensíveis ou rotas exclusivas de mocks. O verificador do bundle passou com as flags desativadas e nas quatro combinações controladas. Nenhuma credencial foi fornecida ao build.

## Limites

- Playwright e axe-core cobrem o Chromium automatizado; não foram feitos testes manuais com leitor de tela, dispositivos físicos ou navegadores adicionais.
- Formatação de horários foi validada com `Intl.DateTimeFormat` nos fusos `America/Sao_Paulo`, `UTC`, `America/New_York` e `Europe/Lisbon`; isso não substitui uma matriz manual de navegadores.
- A jornada e o resumo por Task foram exercitados com fixtures e HTTP local simulado, não com endpoints publicados.
- Produtividade e timeline permanecem indisponíveis porque faltam contratos e regras do Backend/produto.
- Testes do Frontend não validam migrações, persistência ou autorização do Backend.

Ao registrar a próxima execução, indique data, commit, comando, ambiente, resultados e skips; marque explicitamente se a resposta foi simulada ou veio da API real.
