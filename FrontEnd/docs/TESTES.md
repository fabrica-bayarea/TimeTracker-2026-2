# Testes e validação do Frontend

Este documento registra a execução atual e sua baseline. Resultados anteriores foram preservados como histórico em [Alterações](ALTERACOES.md).

## Execução atual — 04/12/2026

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

Os resultados de API real continuam bloqueados. Não há serviço em `localhost:8000`, `VITE_API_URL`, `REAL_API_AUTHORIZED=1` ou credenciais descartáveis. Os 15 smoke tests usam respostas simuladas em HTTP local ao processo e não comprovam persistência, autorização real, CORS, TLS ou isolamento no Backend. `backend/app/main.py` ainda tem `allow_origins=["*"]` com `allow_credentials=True`; veja [Pendências Backend](PENDENCIAS_BACKEND.md#be-03--configurar-cors-e-deploy-https-por-ambiente).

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
