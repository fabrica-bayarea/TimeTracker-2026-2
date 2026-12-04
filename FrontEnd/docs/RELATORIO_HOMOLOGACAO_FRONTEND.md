# Relatório de homologação do Frontend — TimeTracker 2026.2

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
