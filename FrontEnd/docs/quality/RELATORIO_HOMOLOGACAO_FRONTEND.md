# Relatório de homologação do Frontend — TimeTracker 2026.2

## Reorganização estrutural — 10/12/2026

Base: branch `main`, commit `8174d47061fce04fc3305d4a73ecb53c2c240bfa`, checkout limpo. A reorganização de módulos ficou restrita a `FrontEnd/` e preservou comportamento, contratos, endpoints, flags e barreiras de segurança. O estado de código observado no fechamento está em `059e2b59f81418820f0d0ca2b697d11d964b7358`; esta atualização de documentação segue no worktree.

- `npm ci` passou, sem alteração do lockfile. A política local avisou que scripts de instalação de esbuild/MSW não foram aprovados; build e testes passaram.
- `npm run check:full` passou antes e depois: 466 testes em 72 arquivos; cobertura final de 93,61% statements, 91,15% branches, 94,84% functions e 96,29% lines; 38 testes E2E locais passaram e 7 cenários reais foram ignorados.
- Bundle principal: 177,44 kB (56,81 kB gzip). Os quatro pares de flags de Analytics/Attendance passaram; build seguro `0/0` restaurado e `VITE_ENABLE_SETTINGS_WRITES=0`.
- `npm audit` e `npm audit --omit=dev`: zero vulnerabilidades. Nenhuma API real foi chamada.

Veja [Alterações](../management/ALTERACOES.md), [Arquitetura](../architecture/ARQUITETURA.md) e [Testes](TESTES.md) para o mapa de arquivos e as evidências detalhadas.

**Rodada de código funcional anterior (histórica):** 10/12/2026. **Branch/commit auditado:** `main` / `fe0eac8df88dbf1bf3f268ba91cce0bebea8de8e`. **Pacote:** `timetracker-dashboard@1.1.0`. Checkout limpo no início; commit não criado. A consolidação documental atual usa a base `5aa0947e8bc580e0c8c5158f0704edba9b2469dd` e não substitui esse registro.

## Consolidação documental — 10/12/2026

### Resumo e escopo

Base de código: branch `main`, commit `5aa0947e8bc580e0c8c5158f0704edba9b2469dd`; checkout limpo. Foram revisados README, arquitetura, contratos, funcionalidades, rastreabilidade, guias, segurança, operação, testes e pendências. A escrita ficou restrita a `FrontEnd/`; nenhum código funcional, dependência, lockfile, Backend, Agent, requisito, raiz ou workflow foi alterado.

### Evidências

- `npm.cmd ci`: 486 pacotes; 0 vulnerabilidades; lockfile inalterado. A instalação avisou que os scripts opcionais de esbuild/msw não foram aprovados pela política local; build e testes concluíram.
- `npm.cmd run check:full`: aprovado depois de formatar somente os Markdown. Incluiu lint, Prettier, typecheck, 466 Vitest em 72 arquivos, build, 6 testes de bundle, 7 verificações do runner real, 15 smoke tests simulados e Playwright com 38 aprovados/7 reais ignorados.
- Cobertura: 93,53% statements, 91,10% branches, 94,78% functions e 96,19% lines.
- Build principal: 178,42 kB (56,95 kB gzip); build E2E: 178,24 kB (56,87 kB gzip).
- `npm.cmd audit` e `npm.cmd audit --omit=dev`: zero vulnerabilidades.
- A homologação de API real não foi executada: 7 cenários foram ignorados pelas proteções opt-in, sem acesso a serviço externo.

### Inconsistências e limites

O PDF atual usa título/descrição compatíveis com resumo diário por colaborador/categoria; testes locais do Backend existem, mas não foram executados nesta auditoria. BE-08 permanece ativa até homologação de autorização e conteúdo reais. Attendance e resumo por Task estão integrados em código e desligados por padrão. Jornada formal, horas extras, produtividade e timeline continuam sem contrato. Issues #141 está aberta; #156 e #157 estão em Backlog. Mermaid foi revisado estaticamente, pois não havia parser instalado.

### Parecer

A documentação está organizada para entrega e onboarding, com limitações externas claramente registradas. A homologação externa e a decisão sobre PWA continuam pendentes. Nenhum PR foi aberto.

## Relatório residual de código — commit fe0eac8 (histórico)

### Resumo e escopo

As pendências locais de autenticação, proteção de rascunhos de Tasks, disponibilidade do filtro Task, atualidade dos dados realtime e fuso horário foram corrigidas. A validação simulada/local passou. A homologação externa permanece bloqueada; não se afirma aprovação integral da integração real. Escritas ficaram em `FrontEnd/`; Backend, Agent, requisitos, workflows e arquivos da raiz não foram alterados. Nenhuma dependência foi atualizada e não houve commit, push, merge, criação de PR ou fechamento de issue.

### Evidências e resultado

- Baseline antes das edições desta rodada: 438 testes Vitest em 72 arquivos, cobertura 93,70% / 91,04% / 94,98% / 96,27% e 37 E2E locais, com 7 casos reais ignorados. Não foram tratados como resultado pós-correção.
- Após as correções: 466 testes Vitest em 72 arquivos; cobertura 93,53% statements, 91,10% branches, 94,78% functions e 96,19% lines. Os thresholds existentes passaram e não foram reduzidos.
- Playwright local: 38 aprovados e 7 casos de API real ignorados. Um E2E adicional com `VITE_BUSINESS_TIMEZONE=Pacific/Auckland` e navegador em UTC passou.
- As quatro builds com `VITE_ENABLE_TASK_ANALYTICS`/`VITE_ENABLE_ATTENDANCE` `0/0`, `1/0`, `0/1`, `1/1` passaram; o build seguro `0/0` foi restaurado. Os verificadores de bundle passaram.
- `npm audit` e `npm audit --omit=dev`: 0 vulnerabilidades. `npm ci` instalou 486 pacotes, auditou 487, não alterou lockfile/dependências e concluiu com código 0.
- Homologação real: bloqueada por falta de API/URL autorizada e ambiente descartável comprovados, credenciais autorizadas, e requisitos externos de CORS/HTTPS. Os 7 casos reais foram ignorados sem chamadas reais.

### Restrições e pendências externas

O cancelamento local de cadastro não desfaz uma criação que já tenha sido processada pelo servidor. CORS, HTTPS/infraestrutura, autorização do Settings no Backend, timeout de inatividade, envio de atividades vinculadas pelo Agent, produtividade por Task, timeline, jornada individual, horas extras, relatórios completos e PWA permanecem fora desta correção residual. Referências #157 e #141 continuam documentadas e não foram fechadas.

### PR sugerido

**Título:** `Corrige pendências residuais de autenticação, filtros e dados temporais`

**Descrição:** Corrige cancelamento e respostas tardias de login/cadastro; mantém rascunhos de Tasks consistentes após falha de exclusão e prioriza logout/expiração; habilita o filtro Task conforme a disponibilidade analítica; identifica dados realtime preservados como desatualizados; centraliza horários de consulta e timezone nos testes E2E. Validação local aprovada; homologação real segue bloqueada por precondições externas. Referências #157 e #141; sem fechamento automático de issues.

## Relatório anterior — 10/12/2026 (histórico)

### Relatório final anterior (A–S, registro histórico)

### A. Resumo executivo

O Frontend foi estabilizado e validado localmente. As alterações cobrem configurações globais em modo somente leitura por padrão, limpeza restrita do Service Worker de demonstração, timezone IANA configurável, reconciliação segura de filtros, atualização automática e contenção de requisições simultâneas, proteção contra perda de formulários e limites/erros de Tasks. As verificações locais passaram. A homologação externa permanece bloqueada por falta de API/URL, autorização e contas descartáveis; o CORS atual do Backend também precisa ser restringido.

### B. Branch, commit e estado inicial

O checkout local estava na branch `main`, commit `688c03fcc36ae850269c273b4ead4d27a33ea30f`, sem mudanças staged, unstaged ou untracked antes do trabalho. Os remotes locais `origin` e `upstream` foram identificados. O trabalho autorizado foi executado sob `FrontEnd/`.

### C. Diagnóstico antes das mudanças

O baseline de `npm ci` e `npm run check:full` passou. Vitest registrou 419 testes em 71 arquivos; cobertura: 94,10% statements, 91,18% branches, 95,25% functions e 96,53% lines. O bundle e as verificações independentes passaram; Playwright local registrou 35 aprovados e 7 casos de API real ignorados. Os achados priorizados foram PUT global sem proteção operacional no cliente, incompatibilidade fixa de timezone nos validadores, limpeza de mocks/worker sem regressão de transição, ausência de polling coerente para catálogos/colaboradores, reconciliação de filtros após consulta válida e riscos de saída com rascunho de Task.

### D. Arquivos criados, modificados e removidos

Foram modificados `.env.example`, `README.md`, os documentos técnicos em `docs/`, `e2e/app.spec.js`, `e2e/run.mjs`, os verificadores de bundle e arquivos de `src/` em `main`, Settings, Dashboard, Relatórios, Tasks, Colaboradores, API e utilitários compartilhados. `useAutoRefresh` foi movido de `src/features/dashboard/hooks/` para `src/shared/lib/` com o respectivo teste. Não houve exclusão funcional de arquivos; o par antigo do hook aparece como remoção/adicionamento devido à mudança de caminho. A lista completa é conferível no `git status --short` do checkout.

### E. Problemas corrigidos e evidências

- Settings mantém leitura, mas bloqueia PUT por padrão; gravação requer `VITE_ENABLE_SETTINGS_WRITES=1` e continua descrita como global/sem autorização atual no Backend. Testes cobrem somente leitura e opt-in.
- A inicialização valida `VITE_BUSINESS_TIMEZONE`, compara fuso retornado por attendance/task summary e interrompe montagem em configuração inválida. Validadores aceitam fusos IANA; horários continuam usando o fuso da API.
- Em modo real, o cliente remove somente o worker com caminho exato `/mockServiceWorker.js`; falha de limpeza impede montagem e chamadas, sem remover workers de outras aplicações. Testes e verificador permitem apenas o módulo de limpeza no bundle.
- Dashboard e Relatórios só limpam seleções após catálogo atualizado com sucesso; falhas preservam filtros. Catálogos usam intervalo de 5 minutos, métricas 30 segundos; polling pausa em aba oculta e retoma ao retornar.
- Colaboradores usam polling compartilhado e mantêm status fornecido pela API. Requisições duplicadas não abortam consultas lentas.
- Formulário de Task protege navegação/fechamento e troca de Task com rascunho; confirmação de exclusão explica o efeito histórico, e falha ambígua oferece atualização sem retry automático. A atribuição limita 500 pessoas.
- Mensagem de Relatórios descreve escopo autenticado da equipe. Matriz E2E inclui 640px e 1280px.

### F. Problemas já resolvidos e preservados

Foram preservados o JWT do gestor, isolamento implementado nas rotas privadas locais, CRUD autenticado de Tasks, integração dos contratos de attendance/task summary, respostas de realtime determinadas pelo Backend, data civil definida pelo timezone de negócio, apresentação do `as_of`, exportações diárias e carregamento lazy das páginas. Nenhuma rota nova foi inventada.

### G. Problemas não corrigidos e justificativas

Não há URL, API real, autorização nem contas descartáveis para homologar login, CRUD, isolamento, filtros, exportações, CORS ou TLS. `/config/` continua global e sem autenticação no Backend; a UI é protegida operacionalmente, mas isso não substitui autorização no servidor. O limite global salvo ainda não governa os estados realtime conforme a issue #156. Produtividade, timeline e jornada formal não têm contrato aprovado. A acessibilidade automatizada passou; leitor de tela, zoom nativo e navegadores/dispositivos adicionais exigem validação humana.

### H. Alterações de contratos e integrações

`VITE_BUSINESS_TIMEZONE` deve corresponder a `BUSINESS_TIMEZONE`, com padrão `America/Sao_Paulo`. `validAttendance` e `validTaskSummary` aceitam fuso IANA e o cliente rejeita divergência de timezone/data/filtros. Ambos `POST /activities/` e `POST /activities/sync` aceitam `task_id` no Backend consultado; `agent/Dtos/ApiDtos.cs::ActivityLogCreateDto` não declara `TaskId`, então a mudança de envio cabe à equipe Agent. O modo real mantém flags analíticas em `0`; o modo E2E interceptado liga apenas a proteção local de Settings.

### I. Testes executados, comandos e skips

- `npm.cmd ci`: passou; 0 vulnerabilidades; avisos de scripts opcionais de `esbuild`/`msw` não aprovados pela política local. Lockfile permaneceu inalterado.
- `npm.cmd test`: 438 passaram em 72 arquivos.
- Baseline `npm.cmd run check:full`: passou com 419 testes Vitest/71 arquivos, bundle, runner, smoke HTTP e 35 E2E locais; 7 E2E reais ignorados.
- Final `npm.cmd run check:full`: passou com 438 testes Vitest/72 arquivos, bundle, 7 testes do runner, 15 smoke HTTP simulados e 37 E2E locais; 7 casos reais ignorados.
- As larguras cobertas são 320, 360, 375, 390, 640, 768, 1024, 1280, 1366 e 1920px; zoom CSS 200% passou.
- Builds com `VITE_ENABLE_TASK_ANALYTICS`/`VITE_ENABLE_ATTENDANCE` em `0/0`, `1/0`, `0/1` e `1/1` passaram; `0/0` foi restaurado no build final.
- `npm.cmd run lint`, `format:check`, `typecheck`, `test:bundle`, `test:independent`, `npm.cmd audit` e `npm.cmd audit --omit=dev`: passaram; as auditorias reportaram 0 vulnerabilidades.
- Falhas intermediárias de formatação e expectativas de testes prévias foram corrigidas; a execução final não teve falhas Vitest, build ou E2E local.

### J. Cobertura anterior e posterior

Baseline: 94,10% statements, 91,18% branches, 95,25% functions e 96,53% lines. Final: 93,70%, 91,04%, 94,98% e 96,27%, respectivamente. A cobertura caiu em relação ao baseline, mas todos os thresholds existentes passaram e não foram alterados.

### K. Auditoria de dependências

`npm audit` e `npm audit --omit=dev` reportaram 0 vulnerabilidades na auditoria atual. Nenhuma dependência ou lockfile foi alterado nesta rodada.

### L. Resultado da acessibilidade

Playwright com axe-core passou nos cenários automatizados de Login, Dashboard, Tasks, Colaboradores, Relatórios e Configurações; os cenários de teclado/foco em menu mobile e contraste em tema escuro também passaram. Não foi executado teste manual com leitor de tela nem em outros navegadores.

### M. Resultado do build e verificação de mocks

`npm run build` passou. Bundle principal: 177,23 kB (56,66 kB gzip). Seis testes do verificador passaram; MSW, handlers, fixtures e rotas demonstrativas ficaram fora do bundle. O módulo seguro de limpeza do worker ocupa 0,82 kB (0,46 kB gzip). O E2E recompilou o principal em 177,08 kB (56,60 kB gzip).

### N. Limitações da homologação real

Os sete casos reais não iniciaram rede, login ou CRUD porque não há URL, autorização e credenciais descartáveis configuradas. Não foi feita escrita em API compartilhada nem validada integração real Agent → Backend → Dashboard.

### O. Pendências de Backend, Agent, DevOps e Requisitos

Backend/DevOps: CORS com origens explícitas e ambiente HTTPS autorizado; proteção/autorização de `/config/`; aplicação do limite de inatividade salvo. Agent: incluir `TaskId` no DTO/caminho aprovado e homologar ingestão; consulta autenticada das Tasks atribuídas permanece pendente. Produto: decidir escopo de PWA e, se aplicável, contratos de produtividade/timeline.

### P. Rastreabilidade das issues

A integração e validação local são relacionadas à #157; ambiente, CORS e HTTPS são relacionados à #141. Segurança e semântica de Settings permanecem relacionadas à #156. A sugestão de PR abaixo usa `Refs`, sem fechar issues que dependem de validação externa.

### Q. Confirmação de escopo dos arquivos

`git status --short` confirma que todos os caminhos alterados estão sob `FrontEnd/`. Backend, Agent, requisitos, raiz, workflows e demais arquivos fora desse diretório não foram escritos. Nenhum commit, push, merge, issue ou Pull Request foi criado.

### R. Sugestão de título e descrição de Pull Request

**Título:** `Estabiliza integração e proteção operacional do Frontend`

**Descrição:**

```text
Estabiliza timezone, analytics, atualização de catálogos e reconciliação de filtros.
Protege configurações globais por opt-in, a transição do worker de demonstração e rascunhos de Tasks.
Amplia regressões de contratos, polling, exclusões, acessibilidade automatizada e larguras responsivas.

Refs #157
Refs #141
```

### S. Parecer final de prontidão

**Classificação 4 — Frontend funcional e validado localmente, aguardando homologação externa.** A classificação não cobre autorização/CORS/TLS reais, comportamento do Agent ou persistência; os sete casos reais seguem bloqueados.

---

## Registro histórico — relatório de 04/12/2026

**Data:** 04/12/2026. **Branch:** `main`. **Commit auditado:** `0e050fb8685bcd9597409b3f558c0090ee9058ac`. **Pacote:** `timetracker-dashboard@1.1.0`.

## A. Resumo executivo

O checkout começou limpo. `origin/main` e `upstream/main` apontavam para o mesmo commit auditado. A integração dos endpoints de jornada e resumo por Task já existia no cliente, mas comentários, telas e documentos ainda afirmavam que as rotas não existiam. O Backend local e os dois remotes contêm `GET /dashboard/attendance` e `GET /dashboard/tasks-summary` com schemas compatíveis com os validadores do Frontend.

Foram alinhadas as mensagens e contratos documentados, corrigido o cálculo da data atual para o dia civil de `America/Sao_Paulo`, exibido o `as_of` da resposta de jornada, e corrigida uma expectativa de teste que ainda refletia o estado anterior. Duas dependências transitivas de desenvolvimento vulneráveis foram atualizadas dentro das faixas compatíveis. A suíte completa passou localmente.

O Frontend está **funcional e validado localmente, aguardando homologação externa**. A homologação ponta a ponta está bloqueada: não há API local em `localhost:8000`, URL, autorização ou credenciais descartáveis. CORS ainda usa origem wildcard com credenciais; o Agent local ainda utiliza a rota de atividade legada; e `/dashboard/summary` agrupa a data de forma diferente das duas novas rotas.

## B. Arquivos alterados

| Arquivo                                                        | Problema/alteração e motivo                                                                                                    | Evidência de validação                                                                          |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `.env.example`                                                 | Remove a afirmação de que as rotas não foram verificadas; documenta ativação separada e mantém `0` em deploys não homologados. | Quatro builds de flags; `npm run check:full`.                                                   |
| `README.md`                                                    | Atualiza estado, versões Vite/Vitest e precondições seguras para E2E real.                                                     | Prettier e regressão completa.                                                                  |
| `docs/ALTERACOES.md`                                           | Registra base, correções, testes e dependências externas desta revisão.                                                        | Revisão documental.                                                                             |
| `docs/ARQUITETURA.md`                                          | Atualiza fluxo de analytics, filtros, timezone e comportamento das flags.                                                      | Revisão documental e testes de integração.                                                      |
| `docs/ATUALIZACAO_ANALYTICS.md`                                | Substitui alegações obsoletas sobre rotas ausentes e registra o bloqueio real.                                                 | Comparação com routers, schemas e CRUD locais.                                                  |
| `docs/CONTRATOS_API.md`                                        | Registra os contratos atuais, filtros, regras de agregação e diferença entre API e fixtures MSW.                               | Validadores, rotas e schemas comparados; smoke HTTP local simulado.                             |
| `docs/FUNCIONALIDADES.md`                                      | Atualiza o estado visível da jornada e do resumo por Task; conserva produtividade/timeline como indisponíveis.                 | Revisão documental e testes de componente.                                                      |
| `docs/PENDENCIAS_BACKEND.md`                                   | Registra CORS wildcard, diferença de fuso do resumo geral, endpoints entregues e dependência do Agent.                         | Inspeção somente leitura de `backend/app/main.py`, `crud.py`, routers, schemas e cliente Agent. |
| `docs/PENDENCIAS_FRONTEND.md`                                  | Reclassifica FE-02 como integrada localmente; detalha o que falta para homologação real.                                       | Suíte local; precondições reais ausentes.                                                       |
| `docs/README.md`                                               | Atualiza commit, estado e índice do relatório.                                                                                 | Revisão documental.                                                                             |
| `docs/TESTES.md`                                               | Registra baseline observado, resultados finais e limites reais.                                                                | Saídas efetivas dos comandos.                                                                   |
| `docs/RELATORIO_HOMOLOGACAO_FRONTEND.md`                       | Novo relatório consolidado com critérios, rastreabilidade, riscos e PR sugerido.                                               | Este relatório.                                                                                 |
| `package-lock.json`                                            | Atualiza somente `cross-spawn` 7.0.6 → 7.1.2 e `ws` 8.21.3 → 8.23.1.                                                           | `npm ci`, `npm audit`, auditoria de produção.                                                   |
| `src/shared/lib/date.js`                                       | Faz `todayIso()` usar `America/Sao_Paulo`, evitando que o navegador envie o dia errado perto da meia-noite.                    | Dois testes novos de rollover; typecheck e suíte completa.                                      |
| `src/shared/lib/date.test.js`                                  | Adiciona casos de meia-noite UTC e início do dia civil de São Paulo.                                                           | 2 testes Vitest.                                                                                |
| `src/features/dashboard/lib/attendance.js`                     | Adiciona formatação zonada de data/hora para o campo `as_of`.                                                                  | Teste de timezone.                                                                              |
| `src/features/dashboard/lib/attendance.test.js`                | Verifica exibição do `as_of` no fuso informado.                                                                                | Testes de timezone aprovados.                                                                   |
| `src/features/dashboard/components/AttendanceSummary.jsx`      | Renomeia o card para “Primeiro e último registro”, mostra `as_of` e evita sugerir ponto formal quando a flag está desligada.   | Testes do componente e Playwright local.                                                        |
| `src/features/dashboard/components/AttendanceSummary.test.jsx` | Atualiza estado desativado e verifica hora, `as_of` e rótulo não ambíguo.                                                      | Testes do componente aprovados.                                                                 |
| `src/features/dashboard/components/TaskSummaryCard.jsx`        | Troca mensagem de rota ausente por integração desativada; esclarece soma de segundos e colaboradores.                          | Testes de resumo por Task.                                                                      |
| `src/features/dashboard/components/TaskSummaryCard.test.jsx`   | Atualiza estado sem flag e confirma que colaboradores não são somados novamente.                                               | Testes do componente aprovados.                                                                 |
| `src/features/dashboard/components/DashboardFilters.jsx`       | Corrige a ajuda do filtro Task quando a consulta real está desativada.                                                         | Testes de filtros e suíte completa.                                                             |
| `src/features/dashboard/pages/DashboardPage.test.jsx`          | Atualiza texto obsoleto e aguarda a conclusão do carregamento assíncrono do catálogo.                                          | 14 testes da página aprovados, sem aviso de `act`.                                              |
| `src/features/dashboard/services/taskAnalyticsSource.js`       | Atualiza comentário sobre a ativação por ambiente após publicação do Backend.                                                  | Typecheck e smoke de analytics.                                                                 |
| `src/shared/api/analyticsCandidate.js`                         | Atualiza comentário do construtor de query; as rotas de leitura existem no Backend auditado.                                   | Testes de API e smoke HTTP.                                                                     |
| `src/shared/api/api.js`                                        | Atualiza comentário de status das rotas. Bearer, filtros, validação e cancelamento já estavam implementados.                   | Testes de API/contrato existentes e suíte completa.                                             |
| `src/shared/api/contracts.js`                                  | Remove descrições incorretas de “candidate shape” para Attendance e TaskSummary.                                               | Typecheck e validadores.                                                                        |

Todos os arquivos alterados estão dentro de `FrontEnd/`. Nenhum arquivo fora desse diretório, alteração preexistente ou arquivo pessoal foi modificado/sobrescrito.

## C. Resultados dos testes

| Teste                                   |                    Aprovados | Falhas |           Ignorados | Status                            |
| --------------------------------------- | ---------------------------: | -----: | ------------------: | --------------------------------- |
| Vitest                                  |                          419 |      0 |                   0 | APROVADO                          |
| Integração HTTP/contrato local simulado |                           15 |      0 |                   0 | APROVADO (simulado)               |
| Configuração e proteções do runner real |                            7 |      0 |                   0 | APROVADO                          |
| Playwright local                        |                           35 |      0 | 7 casos de API real | APROVADO (local)                  |
| Playwright com API real                 |                            0 |      0 |       não executado | BLOQUEADO — precondições ausentes |
| Smoke tests                             |                           15 |      0 |                   0 | APROVADO (HTTP local simulado)    |
| Bundle                                  |                            5 |      0 |                   0 | APROVADO                          |
| Acessibilidade automatizada (axe-core)  |   incluída nos 35 E2E locais |      0 |                   0 | APROVADO (Chromium)               |
| Auditoria npm completa                  | 0 vulnerabilidades restantes |      0 |                   0 | APROVADO                          |
| Auditoria npm de produção               |           0 vulnerabilidades |      0 |                   0 | APROVADO                          |

Também passaram ESLint, Prettier, typecheck, build de produção e `npm ci`. Os builds `0/0`, `1/0`, `0/1`, `1/1` e a compilação segura final `0/0` passaram. O bundle final foi **175,50 kB** (**56,13 kB gzip**), contra 175,39 kB (56,14 kB gzip) no baseline local desta auditoria.

Os testes HTTP locais e fixtures não são homologação real: não provam persistência, autorização do servidor, CORS, TLS ou isolamento de equipes em serviço implantado.

## D. Cobertura

| Medida           | Baseline local antes das alterações |                 Após alterações |              Variação |
| ---------------- | ----------------------------------: | ------------------------------: | --------------------: |
| Testes Vitest    |                  416 em 70 arquivos |              419 em 71 arquivos | +3 testes, +1 arquivo |
| Statements       |                              94,09% |                          94,10% |            +0,01 p.p. |
| Branches         |                              91,17% |                          91,23% |            +0,06 p.p. |
| Functions        |                              95,23% |                          95,25% |            +0,02 p.p. |
| Lines            |                              96,52% |                          96,53% |            +0,01 p.p. |
| Playwright local |     35 aprovados, 7 reais ignorados | 35 aprovados, 7 reais ignorados |         sem regressão |

Os três testes adicionados validam o rollover de data em São Paulo e a formatação do `as_of`; a expectativa de uma página foi atualizada para corresponder à integração presente.

## E. Segurança

- A auditoria inicial encontrou `cross-spawn` 7.0.6 (crítica) e `ws` 8.21.3 (alta), ambas em dependências de desenvolvimento. `npm audit fix`, sem `--force`, aplicou versões compatíveis 7.1.2 e 8.23.1. `npm ci`, `npm audit` e `npm audit --omit=dev` passaram com zero vulnerabilidades.
- Não foram encontrados `dangerouslySetInnerHTML`, segredos Vite de token/senha/chave, credenciais hardcoded nem gravação de tokens em URL nos arquivos do Frontend. O token de gestor continua em `sessionStorage`, é enviado no header `Authorization: Bearer` e não é registrado pelo cliente HTTP. 401 atrasado e resposta de sessão anterior têm cobertura automatizada; 403 preserva a sessão.
- O verificador de bundle passou e não encontrou worker/MSW/handlers de demonstração no build de produção.
- **Risco externo aberto:** `backend/app/main.py` ainda declara `allow_origins=["*"]` com `allow_credentials=True`. Isso não atende à exigência de origens explicitamente configuradas por ambiente e pode bloquear ou ampliar indevidamente chamadas entre origens. Responsáveis: Backend/DevOps. O Frontend não alterou esse arquivo.
- O `npm ci` reportou avisos locais sobre scripts de `esbuild` e `msw` não listados em `allowScripts`; instalação e todas as validações posteriores concluíram com sucesso. Nenhuma configuração pessoal do npm foi alterada.

## F. Rastreabilidade por issue

| Issue                               | Requisito/evidência                                                                                                                                                                                                           | Status desta auditoria                                                           | Pendência e responsável                                                                                                                                                                     |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #157 — US-16.3 Frontend (aberta)    | Bearer, schemas estritos, filtros, estados, retry, refresh manual, proteção a respostas antigas; Attendance e TaskSummary ligados ao cliente real e sem depender de demo em produção. 419 testes, smoke e E2E local passaram. | APROVADO localmente; homologação real BLOQUEADA.                                 | API autorizada, URL HTTPS, isolamento real e comparação de valores; Backend/DevOps. Vínculo de atividade no sync; Agent. Produtividade/timeline requerem contrato e regra; produto/Backend. |
| #141 — US-16.2 Homologação (aberta) | E2E local e verificações de bundle/a11y aprovados; teste real não iniciado.                                                                                                                                                   | BLOQUEADO para homologação integral; CORS local REPROVADO para origem explícita. | Configurar CORS por ambiente, HTTPS e ambiente de dados descartáveis; Backend/DevOps. Validar Agent → Backend → Dashboard; Agent/Backend.                                                   |
| #140 — US-16.1 Backend (encerrada)  | Rotas, schemas e filtros foram inspecionados somente para leitura e coincidem com validadores do Frontend.                                                                                                                    | Implementação presente no commit auditado; não executamos testes do Backend.     | Nenhuma alteração solicitada ao Frontend. Dados de Task dependem do Agent enviar `/activities/sync`.                                                                                        |
| #132 — US-16 pai (aberta)           | Frontend validado localmente; critérios externos permanecem abertos.                                                                                                                                                          | Parcial; não concluída integralmente.                                            | Aguardar conclusão das issues filhas e homologação compartilhada. Backend/Agent/DevOps/produto conforme dependência.                                                                        |

## G. Dependências externas e bloqueios

| Arquivo/sistema                                                | Problema e evidência                                                                                                             | Impacto no Frontend                                                                  | Correção recomendada / responsável                                             | Bloqueia homologação?                                                                    |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `backend/app/main.py`                                          | `allow_origins=["*"]` com `allow_credentials=True`; contraria origens explícitas por ambiente.                                   | Browser pode bloquear preflight ou a política de origem não atende ao deploy seguro. | Configurar origens permitidas e HTTPS por ambiente; Backend/DevOps.            | Sim, para E2E entre origens.                                                             |
| `backend/app/crud.py`                                          | `/dashboard/summary` filtra com `date(captured_at)`; Attendance e tasks-summary usam intervalo do dia civil `America/Sao_Paulo`. | Perto da meia-noite, os cards podem divergir mesmo com a mesma data selecionada.     | Usar o mesmo limite civil de São Paulo no resumo geral; Backend.               | Bloqueia coerência temporal completa do Dashboard; não bloqueia os novos cards isolados. |
| Agent local, `Services/QueueSenderService.cs` e cliente de API | Ainda envia `POST /activities/`; não usa `POST /activities/sync` com `task_id`, `scope`, `started_at` e `ended_at`.              | O resumo pode não ter registros vinculados a Task, embora a rota de leitura exista.  | Alinhar DTO, fila e envio ao contrato de sync; equipe Agent, com Backend.      | Sim, para fluxo ponta a ponta de Task.                                                   |
| Ambiente de homologação                                        | Sem listener em `localhost:8000`, `VITE_API_URL`, autorização ou credenciais descartáveis.                                       | Nenhum CRUD, autenticação, CORS, TLS ou isolamento real pôde ser exercitado.         | Provisionar API HTTPS e banco/contas descartáveis autorizados; Backend/DevOps. | Sim, para FE-01/FE-02/FE-141 real.                                                       |
| Contratos de produtividade/timeline                            | Backend não expõe produtividade por Task ou timeline, e faltam regras para `productive_seconds`/eventos.                         | Cards permanecem indisponíveis; calcular a partir de realtime seria incorreto.       | Definir contrato e semântica; produto/Backend.                                 | Não bloqueia jornada nem resumo por Task; bloqueia somente essas funcionalidades.        |

## H. Estado por funcionalidade

| Funcionalidade         | Local                                                                                               | Homologação real                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Login e sessão         | Implementados; JWT em `sessionStorage`; respostas antigas são descartadas.                          | Não validada contra ambiente real.                                               |
| Dashboard existente    | Resumo, equipe, realtime, filtros e refresh cobertos por testes locais.                             | Não validado; o resumo geral ainda tem diferença temporal próxima da meia-noite. |
| Colaboradores          | Consulta e filtros locais aprovados.                                                                | Não validado contra API implantada.                                              |
| Tasks                  | CRUD/autorização do cliente e fluxos simulados/local E2E aprovados.                                 | CRUD e isolamento reais pendentes.                                               |
| Resumo por Task        | Integrado à rota real do contrato, schema validado, flags/filtros e estados funcionais.             | Não homologado; Agent pode não enviar vínculos Task pelo sync.                   |
| Jornada diária         | Integrada à rota real; timestamps e `as_of` exibidos no fuso da API; sem inferir horas de trabalho. | Não homologada.                                                                  |
| Produtividade por Task | Indisponível sem contrato/regra de negócio.                                                         | Não aplicável até decisão e contrato.                                            |
| Timeline por Task      | Indisponível sem endpoint e semântica de eventos.                                                   | Não aplicável até contrato.                                                      |
| Relatórios/exportações | Download CSV/PDF, MIME e fluxos locais aprovados no Playwright.                                     | Conteúdo real e segurança do endpoint não homologados nesta execução.            |
| Configurações          | Leitura, gravação e erros cobertos localmente.                                                      | Política global/escopo do Backend permanece externa.                             |

## I. Parecer de prontidão

**Classificação 4 — Frontend funcional e validado localmente, aguardando homologação externa.** Evidências: `npm ci` e `npm run check:full` aprovados; 419 testes Vitest; 35 E2E locais e axe-core; bundle sem mocks; flags testadas nas quatro combinações; auditorias npm limpas. A classificação não é 5 porque os 7 testes com API real não foram executados, CORS/HTTPS não estão comprovados e o fluxo do Agent não foi testado ponta a ponta.

## J. Pull Request — rascunho

**Título sugerido:** `Integra analytics do Dashboard e estabiliza datas da jornada`

**Descrição sugerida:**

```markdown
## Resumo

- Alinha o Frontend aos contratos de attendance e resumo por Task entregues no Backend.
- Usa o dia civil de America/Sao_Paulo nos filtros e mostra o instante as_of da jornada.
- Atualiza mensagens/documentação e remove alegações de rotas inexistentes.
- Corrige cross-spawn e ws transitivos vulneráveis sem atualização forçada.

## Validação

- npm ci
- npm run check:full — 419 Vitest, 35 Playwright local, 7 testes reais ignorados
- 4 combinações de feature flags compiladas; build seguro final 0/0
- npm audit e npm audit --omit=dev — 0 vulnerabilidades

## Limites

- API real não homologada: sem URL/autorização/credenciais descartáveis.
- CORS com wildcard e credenciais exige correção de Backend/DevOps.
- Agent ainda usa POST /activities/ e não envia vínculos Task pelo sync.
- Resumo geral legado tem semântica temporal diferente das novas rotas.
- Produtividade/timeline dependem de contrato e regra de produto.

Refs #157
Refs #141
```

Não usar `Closes`: a homologação real e critérios compartilhados das issues permanecem pendentes. Todas as alterações preparadas nesta revisão estão restritas a `FrontEnd/`.
