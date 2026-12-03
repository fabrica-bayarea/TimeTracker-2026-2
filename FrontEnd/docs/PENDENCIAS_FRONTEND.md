# Pendências do Frontend

Fonte para trabalho ainda necessário na aplicação web. Estado revisado sobre o commit base **99957592f03f816bc0bc0abe0974bb3023de2dfa**; `upstream/main` está em **db4f383** e o checkout está quatro commits à frente, zero atrás. Consulte [Atualização de analytics](ATUALIZACAO_ANALYTICS.md) e [Testes](TESTES.md) para as mudanças, evidências e limites. Testes controlados não comprovam autorização, persistência ou CORS de uma API implantada.

Na consulta ao repositório oficial em 01/12/2026, a issue [#157](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157) permanecia aberta no backlog e a [#141](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/141) estava aberta após reabertura. O PR [#163](https://github.com/fabrica-bayarea/TimeTracker-2026-2/pull/163) estava integrado. Esse estado oficial não substitui a classificação técnica abaixo.

## Resumo

| ID    | Status                               | Prioridade | Trabalho restante                                              |
| ----- | ------------------------------------ | ---------: | -------------------------------------------------------------- |
| FE-01 | Bloqueado por ambiente externo       |         P1 | Homologar sessão, equipe e Tasks com API real autorizada       |
| FE-02 | Preparado; bloqueado pelo Backend    |         P1 | Confirmar contratos e homologar jornada e resumo por Task      |
| FE-03 | Bloqueado por definição de escopo    |         P3 | Concluir validação humana de acessibilidade e navegadores alvo |
| FE-04 | Bloqueado por conflito de requisitos |         P2 | Confirmar se a aplicação deve ser PWA e o que isso exige       |

## FE-01 — Homologar sessão e operações de equipe com API real

**Status:** Bloqueado por ambiente externo. **Prioridade:** P1. **Responsável:** Frontend com Backend/Infra. **Issues:** [#131](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/131), [#132](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/132), [#141](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/141). **Evidências:** [ManagerSession](../src/shared/auth/ManagerSession.jsx), [api.js](../src/shared/api/api.js), [teste de API real](../e2e/real-api.spec.js), [BE-03](PENDENCIAS_BACKEND.md#be-03--configurar-cors-e-deploy-https-por-ambiente).

**Estado atual:** login, validação via /auth/me, logout, Bearer, guardas de página, CRUD de Tasks e atribuição usando /users/ estão implementados. O cliente impede URL inválida e conteúdo misto e protege a sessão atual de respostas de tokens anteriores. A suíte real exige ativação literal, URL explícita, autorização declarada e credenciais descartáveis; inclui cenários de login/logout, Bearer, exportações, catálogo, CRUD autorizado, isolamento entre gestores e analytics condicionais. Esses cenários ainda não foram executados contra uma API real. CORS com `allow_origins=["*"]` e credenciais habilitadas no Backend e a ausência de ambiente HTTPS comprovado permanecem dependências de Backend/Infra, descritas em [BE-03](PENDENCIAS_BACKEND.md#be-03--configurar-cors-e-deploy-https-por-ambiente).

**Trabalho restante:** a regressão oficial local foi executada e passou nesta revisão. Aguardar URL HTTPS, API, banco e gestores descartáveis autorizados; então executar o E2E real e completar verificações de cadastro, autorização cruzada, 401/403, CORS externo e fluxos do Agent após o alinhamento do cliente desktop.

**Dependências externas:** URL HTTPS, CORS, banco de homologação e credenciais autorizadas. O alinhamento do Agent está descrito em [Dependências externas do Backend](PENDENCIAS_BACKEND.md#dependências-externas-que-não-são-tarefas-do-backend).

**Critérios de aceite:** registrar resultado real com commit, ambiente e escopo; confirmar isolamento entre gestores; não usar produção nem gravar fora de banco descartável.

## FE-02 — Conectar jornada e analytics reais do Dashboard

**Status:** Preparado no Frontend, bloqueado por dependência do Backend. **Prioridade:** P1. **Responsável:** Frontend após confirmação dos contratos; Backend, Agent e produto nas dependências. **Issues:** [#157](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157), relacionada à [#140](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/140) e [#132](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/132). **Dependências:** [BE-12 — TaskId e analytics](PENDENCIAS_BACKEND.md#be-12--persistir-taskid-e-fornecer-analytics-reais-por-task) e [BE-14 — primeiro e último registro](PENDENCIAS_BACKEND.md#be-14--fornecer-resumo-diário-de-primeiro-e-último-registro). **Evidências:** [taskAnalyticsSource.js](../src/features/dashboard/services/taskAnalyticsSource.js), [useTaskAnalytics.js](../src/features/dashboard/hooks/useTaskAnalytics.js), [AttendanceSummary.jsx](../src/features/dashboard/components/AttendanceSummary.jsx), [TaskSummaryCard.jsx](../src/features/dashboard/components/TaskSummaryCard.jsx), `api.js` e `contracts.js`.

**Estado atual:** catálogo de Tasks é real e autenticado. Os métodos candidatos `api.taskSummary` e `api.attendance` utilizam Bearer, validadores e filtros; o Dashboard e os hooks estão conectados a fontes reais, mas as duas integrações estão desativadas por padrão (`VITE_ENABLE_TASK_ANALYTICS=0`, `VITE_ENABLE_ATTENDANCE=0`). Não ativar até confirmação dos endpoints, que ainda não existem no Backend consultado. O botão Atualizar agora reconsulta Attendance; fixtures validam as quatro combinações de flags. Jornada e resumo podem ser homologados separadamente; produtividade e timeline permanecem indisponíveis por falta de regra e contrato. O PR #163 persiste dados de Task e intervalo no caminho `POST /activities/sync`, mas o Agent local ainda usa `POST /activities/`, e os endpoints de leitura não expõem esses campos.

**Fuso horário:** `todayIso()` usa a hora local do navegador, enquanto o validador candidato de jornada exige `America/Sao_Paulo`; o resumo Backend também não declara fuso para agrupar `captured_at`. A apresentação de jornada segue o fuso informado pela API. O seletor geral não foi alterado sem definição de BE-07; o teste real usa o fuso de Brasília e uma data controlada.

**Trabalho restante:** Backend publica rotas, schemas e filtros; Agent alinha o envio de atividade; produto define duração produtiva e regras de tempo/fuso. Conferir os contratos reais com os validadores, ajustar incompatibilidades se necessário, ativar cada integração em homologação, reexecutar a suíte oficial e confrontar valores reais do servidor com a interface. Confirmar também os casos de atividade sem Task, Task removida e ausência de registros. Os contratos esperados e a distinção entre persistência e exposição estão em [BE-12](PENDENCIAS_BACKEND.md#be-12--persistir-taskid-e-fornecer-analytics-reais-por-task) e [BE-14](PENDENCIAS_BACKEND.md#be-14--fornecer-resumo-diário-de-primeiro-e-último-registro).

**Critérios de aceite:** Frontend não infere métrica nem jornada; horários de registro não são apresentados como entrada/saída; filtros enviados seguem os contratos aprovados; vazio, erro e demonstração são distinguidos; testes de cliente, hooks, componentes e E2E passam com os contratos publicados.

## FE-03 — Validar acessibilidade manual e navegadores alvo

**Status:** Bloqueado pela definição de escopo e dispositivos alvo. **Prioridade:** P3. **Responsável:** Frontend/produto. **Issue:** não confirmada. **Evidências:** [accessibility.spec.js](../e2e/accessibility.spec.js), [accessibility-auth.spec.js](../e2e/accessibility-auth.spec.js), [Testes](TESTES.md).

**Estado atual:** Playwright e axe-core cobrem os cenários automatizados documentados. Leitor de tela, zoom nativo e execução manual em dispositivos/navegadores não foram homologados nesta revisão. Não foi localizado aceite que exija PWA/offline.

**Trabalho restante:** aprovar navegadores, dispositivos, larguras e leitor de tela; executar o roteiro manual após a definição e registrar os resultados.

**Critérios de aceite:** matriz aprovada; leitor de tela, zoom nativo, teclado e navegadores alvo verificados; achados e correções registrados por data.

## FE-04 — Resolver o requisito conflitante de PWA

**Status:** Bloqueado por conflito entre documentos de requisitos. **Prioridade:** P2. **Responsável:** Produto/requisitos com Frontend. **Issue:** não confirmada. **Evidências:** [visao.md](../../requisitos/visao.md), que chama o Dashboard de PWA; [responsividade.md](../../requisitos/responsividade.md), que afirma que o Dashboard não tem manifest/service worker nem é instalável como PWA; o código também não contém esses recursos.

**Estado atual:** a aplicação não oferece instalação PWA nem política offline. Os dois documentos de requisito divergem entre uma descrição de produto PWA e a diretriz de responsividade que nega a instalação.

**Trabalho restante:** obter decisão dos responsáveis pelos requisitos. Se PWA fizer parte do escopo, definir critérios para instalação, cache, dados sensíveis, sessão e comportamento offline antes da implementação. Se não fizer, alinhar a descrição de produto sem alterar os requisitos nesta tarefa.

**Critérios de aceite:** uma decisão de produto registrada em fonte oficial; critérios observáveis para a implementação ou confirmação de que PWA/offline não faz parte do escopo atual.

## Itens concluídos retirados da lista ativa

- CRUD de Tasks autenticado e atribuição de colaboradores da equipe foram implementados; não resta trabalho de construção da tela. Homologação real permanece em FE-01.
- Exibição e cópia do código de associação na sessão do gestor estão implementadas. A associação ponta a ponta depende do cliente Agent e não é tarefa de implementação do Frontend.
- F-04 antigo, correção da rota POST demonstrativa de Task, foi encerrado em 21/10/2026 e vale somente para MSW de desenvolvimento.
