# Testes e validação do Frontend

Este documento registra a execução atual e sua baseline. Resultados anteriores foram preservados como histórico em [Alterações](../management/ALTERACOES.md).

## Reorganização estrutural — 10/12/2026

**Base:** branch `main`, commit anterior às mudanças `8174d47061fce04fc3305d4a73ecb53c2c240bfa`; 203 arquivos rastreados em `FrontEnd/`. O baseline foi executado antes das movimentações. A instalação `npm ci` instalou 486 pacotes, não alterou o lockfile e reportou zero vulnerabilidades; os scripts opcionais de `esbuild` e `msw` foram bloqueados pela política local de instalação, sem impedir as verificações.

| Verificação                               | Baseline                                                                   | Após a reorganização                                                                                |
| ----------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `npm run check:full`                      | Passou; 466 testes em 72 arquivos; 38 E2E locais e 7 casos reais ignorados | Passou; 466 testes em 72 arquivos; 38 E2E locais e 7 casos reais ignorados                          |
| Statements / branches / functions / lines | 93,53% / 91,10% / 94,78% / 96,19%                                          | 93,61% / 91,15% / 94,84% / 96,29%                                                                   |
| Build seguro `0/0`                        | 178,42 kB principal (56,95 kB gzip), 330 módulos transformados             | 177,44 kB principal (56,81 kB gzip), 351 módulos transformados; verificador passou                  |
| Bundle / independentes                    | 6 testes do bundle; 7 verificações do runner e 15 smoke locais             | 6 testes do bundle; 7 verificações do runner e 15 smoke locais                                      |
| `npm audit` / `npm audit --omit=dev`      | 0 / 0 vulnerabilidades                                                     | 0 / 0 vulnerabilidades                                                                              |
| Matriz de flags                           | Não reexecutada no baseline                                                | `0/0`, `1/0`, `0/1`, `1/1` aprovados; Settings writes mantido em `0`; build seguro `0/0` restaurado |
| Homologação de API real                   | 7 cenários ignorados                                                       | 7 cenários ignorados; nenhuma chamada real executada                                                |

A primeira execução final da cobertura identificou um ramo de descrição inválida sem exercício no teste já existente do payload de atualização. Uma asserção foi acrescentada a esse teste, sem aumentar a contagem, e o `check:full` completo passou na repetição. Os thresholds não foram reduzidos.

## Registro da consolidação documental anterior — 10/12/2026 (histórico)

**Base de código:** branch main, commit 5aa0947e8bc580e0c8c5158f0704edba9b2469dd; checkout limpo antes da documentação. **Ambiente:** Windows, Node.js 24.22.3, npm 11.19.1, Chromium do Playwright. **Escopo:** somente Markdown foi editado; nenhuma chamada de API real foi feita.

| Verificação                               | Resultado observado                                                                                                  | Status                                |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| npm.cmd ci                                | 486 pacotes instalados/auditados; 0 vulnerabilidades; lockfile inalterado                                            | Aprovado                              |
| npm.cmd run lint                          | Passou                                                                                                               | Aprovado                              |
| npm.cmd run format:check                  | A primeira execução encontrou 11 Markdown novos/atualizados; após formatar esses documentos, a execução final passou | Aprovado na execução final            |
| npm.cmd run typecheck                     | Passou                                                                                                               | Aprovado                              |
| npm.cmd run test:coverage                 | 466 testes em 72 arquivos; 0 falhas ou ignorados                                                                     | Aprovado                              |
| Statements / branches / functions / lines | 93,53% / 91,10% / 94,78% / 96,19%                                                                                    | Aprovado; thresholds atuais cumpridos |
| npm.cmd run build                         | Passou; bundle principal 178,42 kB (56,95 kB gzip)                                                                   | Aprovado                              |
| npm.cmd run test:bundle                   | 6 aprovados                                                                                                          | Aprovado                              |
| npm.cmd run test:independent              | 7 verificações do runner e 15 smoke tests simulados passaram                                                         | Aprovado                              |
| npm.cmd run test:e2e, via check:full      | 38 aprovados; 7 cenários de API real ignorados                                                                       | Aprovado localmente                   |
| npm.cmd audit / npm.cmd audit --omit=dev  | 0 vulnerabilidades em cada consulta                                                                                  | Aprovado                              |
| npm.cmd run check:full                    | Passou após a formatação Markdown                                                                                    | Aprovado                              |
| Homologação contra API real               | 7 cenários não executados porque faltam API/URL autorizada, ambiente descartável e credenciais                       | Pendente externo                      |

O primeiro check:full interrompeu em format:check. O Prettier foi aplicado apenas aos documentos Markdown sinalizados; o fluxo completo reexecutado passou. npm ci emitiu avisos de depreciação transitiva e de scripts opcionais de esbuild/msw não aprovados pela política local. A instalação, build e suítes terminaram sem erro; nenhuma dependência ou lockfile foi alterado.

check:full executa lint, formatação, typecheck, cobertura, build, verificação do bundle, smoke tests independentes e Playwright local. O build reproduzido pelo runner E2E gerou bundle principal de 178,24 kB (56,87 kB gzip). Os casos locais usam API interceptada ou simulada; não comprovam autorização, CORS, TLS, persistência ou isolamento de dados em servidor real.

## Execução anterior — correções residuais no commit fe0eac8 (histórica)

**Branch/commit:** `main` / inicial e final `fe0eac8df88dbf1bf3f268ba91cce0bebea8de8e`; sem commit criado. **Ambiente:** Windows, Node.js 24.22.3, npm 11.19.1, Chromium do Playwright. Checkout estava limpo antes das alterações. `npm ci` instalou 486 pacotes, auditou 487 e encontrou 0 vulnerabilidades; lockfile não foi alterado.

| Verificação                               | Baseline executado antes das edições               | Resultado pós-correções                                             | Status                                    |
| ----------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------- |
| ESLint, Prettier e typecheck              | passaram                                           | passaram                                                            | APROVADO                                  |
| Vitest                                    | 438 testes em 72 arquivos                          | 466 aprovados em 72 arquivos; 0 falhas/ignorados                    | APROVADO (+28)                            |
| Statements / branches / functions / lines | 93,70% / 91,04% / 94,98% / 96,27%                  | 93,53% / 91,10% / 94,78% / 96,19%                                   | APROVADO; thresholds existentes cumpridos |
| Build de produção e bundle                | principal 177,08 kB / 56,60 kB gzip                | principal 178,42 kB / 56,95 kB gzip; verificador de produção passou | APROVADO                                  |
| Combinações de flags                      | resultados históricos não reutilizados como atuais | `0/0`, `1/0`, `0/1`, `1/1` passaram; build seguro `0/0` restaurado  | APROVADO                                  |
| Testes independentes                      | runner 7; smoke HTTP 15                            | runner 7; smoke HTTP 15; bundle 6                                   | APROVADO (simulado local)                 |
| Playwright local                          | 37 aprovados, 7 testes reais ignorados             | 38 aprovados, 7 testes reais ignorados; 45 cenários                 | APROVADO (local)                          |
| `npm audit` / `npm audit --omit=dev`      | 0 / 0 vulnerabilidades                             | 0 / 0 vulnerabilidades                                              | APROVADO                                  |
| E2E com API real                          | sem ambiente autorizado                            | 7 cenários ignorados sem acesso a API                               | BLOQUEADO por ambiente                    |

`npm run test` e `npm run test:coverage` passaram com 466 testes. A cobertura variou -0,17 p.p. em statements, +0,06 p.p. em branches, -0,20 p.p. em functions e -0,08 p.p. em lines; os thresholds não foram reduzidos. `npm run test:e2e` executou 38 cenários locais e ignorou os 7 reais. Um E2E separado com `VITE_BUSINESS_TIMEZONE=Pacific/Auckland` e navegador em UTC também passou. A matriz de builds foi executada com os nomes reais `VITE_ENABLE_TASK_ANALYTICS` e `VITE_ENABLE_ATTENDANCE`; o build final `0/0` foi restaurado. Nenhuma API real foi chamada.

`npm ci` emitiu avisos de depreciação transitiva e de scripts opcionais de `esbuild`/`msw` não aprovados pela política local; a instalação terminou com código 0. Nenhuma dependência ou lockfile foi atualizada. Homologação externa aguarda API autorizada, URL, ambiente descartável, credenciais e condições de CORS/HTTPS.

## Registro da rodada anterior — 10/12/2026 (histórico)

**Branch/commit inicial:** `main` / `688c03fcc36ae850269c273b4ead4d27a33ea30f`; checkout limpo antes da auditoria. **Ambiente:** Windows, Node.js 24.22.3, npm 11.19.1, Chromium do Playwright. `npm ci` terminou com código 0, lockfile inalterado e 0 vulnerabilidades.

| Verificação                               | Baseline antes das mudanças                 | Resultado final observado                                                       | Status                          |
| ----------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------- |
| ESLint, Prettier e typecheck              | passaram                                    | passaram                                                                        | APROVADO                        |
| Vitest                                    | 419 testes em 71 arquivos                   | 438 aprovados em 72 arquivos; 0 falhas/ignorados                                | APROVADO                        |
| Statements / branches / functions / lines | 94,10% / 91,18% / 95,25% / 96,53%           | 93,70% / 91,04% / 94,98% / 96,27%                                               | APROVADO; thresholds cumpridos  |
| Build de produção e bundle                | passou; principal 175,50 kB / 56,13 kB gzip | passou; principal 177,23 kB / 56,66 kB gzip; 6 verificações do bundle aprovadas | APROVADO                        |
| Builds das flags analíticas               | histórico anterior                          | `0/0`, `1/0`, `0/1` e `1/1` passaram; build seguro `0/0` restaurado             | APROVADO                        |
| Testes independentes                      | runner 7; smoke HTTP 15                     | runner 7; smoke HTTP 15                                                         | APROVADO (smoke simulado local) |
| Playwright local, após ampliar a matriz   | 35 aprovados, 7 reais ignorados             | 37 aprovados, 7 reais ignorados; 44 cenários totais                             | APROVADO (local)                |
| Larguras e ampliação                      | matriz anterior sem 640px e 1280px          | 320, 360, 375, 390, 640, 768, 1024, 1280, 1366 e 1920px; zoom CSS de 200%       | APROVADO                        |
| `npm audit` / `npm audit --omit=dev`      | 0 / 0 vulnerabilidades                      | 0 / 0 vulnerabilidades                                                          | APROVADO                        |
| E2E com API real                          | sem ambiente autorizado                     | 7 casos ignorados antes de rede/login/CRUD                                      | BLOQUEADO por ambiente          |

`npm test` e `npm run check:full` passaram com 438 testes em 72 arquivos; o check completo também passou com 37 E2E locais, enquanto os 7 casos reais continuaram ignorados. Os quatro builds de flags foram verificados sem chamadas externas, e o build final seguro `0/0` foi restaurado. A queda de cobertura relativa ao baseline está medida acima; todos os thresholds existentes passaram, sem alterá-los. O build inclui um módulo de limpeza de 0,82 kB (0,46 kB gzip) para remover somente o worker MSW conhecido; MSW, handlers e fixtures não aparecem no bundle.

`npm ci` mostrou avisos de scripts opcionais do `esbuild` e `msw` não aprovados pela política local, sem impedir instalação ou verificações. Não houve atualização do lockfile nem alteração de dependências nesta auditoria. Testes intermediários encontraram falhas de formato e expectativas antigas de retries; os arquivos alterados foram corrigidos e a execução final passou sem falhas.

Não houve chamada à API real. Não há URL/autorização/credenciais descartáveis configuradas e o CORS do Backend local ainda usa origem wildcard com credenciais; veja [Pendências Backend](../management/PENDENCIAS_BACKEND.md#be-03--configurar-cors-e-deploy-https-por-ambiente). Os resultados HTTP locais são simulados e não comprovam persistência, autorização, CORS, TLS ou isolamento.

## Execução anterior — 04/12/2026 (histórica)

**Branch/commit:** `main` / `0e050fb8685bcd9597409b3f558c0090ee9058ac`; remotes `origin/main` e `upstream/main` iguais. **Ambiente:** Windows, Node.js 24.22.3, npm 11.19.1, Chromium do Playwright. O working tree estava limpo antes da auditoria.

| Verificação                          | Resultado observado                                                                        | Status                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------ | --------------------------- |
| `npm ci`                             | instalou 486 pacotes e auditou 487; 0 vulnerabilidades                                     | APROVADO                    |
| ESLint / Prettier / typecheck        | todos passaram no `npm run check:full`                                                     | APROVADO                    |
| Vitest                               | 419 aprovados, 0 falhas, 0 ignorados em 71 arquivos                                        | APROVADO                    |
| Cobertura Vitest                     | 94,10% statements; 91,23% branches; 95,25% functions; 96,53% lines                         | APROVADO                    |
| Build e verificador de bundle        | build de produção passou; 5 testes de bundle passaram; mocks/worker não entraram no bundle | APROVADO                    |
| Combinações de flags                 | `0/0`, `1/0`, `0/1`, `1/1` e build seguro final `0/0` passaram                             | APROVADO                    |
| Runner real                          | 7 testes de configuração passaram; nenhum destino real foi iniciado                        | APROVADO (proteções locais) |
| Smoke HTTP/contratos analíticos      | 15 cenários locais simulados passaram                                                      | APROVADO (simulado)         |
| Playwright local                     | 35 aprovados, 0 falhas e 7 testes reais ignorados                                          | APROVADO (local)            |
| Playwright com API real              | não executado: sem listener local, URL, autorização e credenciais descartáveis             | BLOQUEADO                   |
| `npm audit` / `npm audit --omit=dev` | 0 vulnerabilidades em ambas as consultas após atualização transitiva compatível            | APROVADO                    |

O build principal ficou em **175,50 kB** (56,13 kB gzip). Antes das alterações, o baseline executado nesta auditoria foi 416 testes em 70 arquivos, cobertura de 94,09% / 91,17% / 95,23% / 96,52%, build de 175,39 kB (56,14 kB gzip) e 35 testes locais aprovados com 7 reais ignorados. A cobertura atual aumentou em statements, branches, functions e lines. Os três testes Vitest adicionais cobrem o dia civil de São Paulo e a formatação do `as_of`.

`npm audit` inicial encontrou uma vulnerabilidade crítica em `cross-spawn` e uma alta em `ws`, ambas em dependências de desenvolvimento. `npm audit fix` aplicou apenas atualizações sem breaking change no lockfile; a instalação limpa subsequente e as duas auditorias passaram. O `npm ci` exibiu avisos de scripts opcionais não listados na política local (`esbuild` e `msw`), mas concluiu com exit code 0 e as verificações posteriores passaram.

Os resultados de API real continuam bloqueados. Não há serviço em `localhost:8000`, `VITE_API_URL`, `REAL_API_AUTHORIZED=1` ou credenciais descartáveis. Os 15 smoke tests usam respostas simuladas em HTTP local ao processo e não comprovam persistência, autorização real, CORS, TLS ou isolamento no Backend. `backend/app/main.py` ainda tem `allow_origins=["*"]` com `allow_credentials=True`; veja [Pendências Backend](../management/PENDENCIAS_BACKEND.md#be-03--configurar-cors-e-deploy-https-por-ambiente).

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
