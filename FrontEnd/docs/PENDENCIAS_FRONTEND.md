# Pendências do Frontend

Fonte para trabalho ainda necessário na aplicação web. Revisada em **04/12/2026** sobre `main`, commit `0e050fb8685bcd9597409b3f558c0090ee9058ac`; `origin/main` e `upstream/main` estavam sincronizados nesse commit. Consulte [Atualização de analytics](ATUALIZACAO_ANALYTICS.md), [Testes](TESTES.md) e [Relatório de homologação](RELATORIO_HOMOLOGACAO_FRONTEND.md). Testes locais não comprovam autorização, persistência, CORS ou TLS de uma API implantada.

Status informado na referência de 04/12/2026: [#157](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157) aberta, [#141](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/141) aberta, [#140](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/140) encerrada, [#132](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/132) aberta e PR [#165](https://github.com/fabrica-bayarea/TimeTracker-2026-2/pull/165) integrado. Esse estado oficial não substitui a classificação técnica abaixo.

## Resumo

| ID    | Status                                              | Prioridade | Trabalho restante                                              |
| ----- | --------------------------------------------------- | ---------: | -------------------------------------------------------------- |
| FE-01 | Bloqueado por ambiente externo                      |         P1 | Homologar sessão, equipe e Tasks com API real autorizada       |
| FE-02 | Integrado e validado localmente; API real bloqueada |         P1 | Homologar jornada e resumo por Task em ambiente descartável    |
| FE-03 | Bloqueado por definição de escopo                   |         P3 | Concluir validação humana de acessibilidade e navegadores alvo |
| FE-04 | Bloqueado por conflito de requisitos                |         P2 | Confirmar se a aplicação deve ser PWA e o que isso exige       |

## FE-01 — Homologar sessão e operações de equipe com API real

**Status:** Bloqueado por ambiente externo. **Prioridade:** P1. **Responsável:** Frontend com Backend/Infra. **Issues:** [#131](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/131), [#132](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/132), [#141](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/141). **Evidências:** [ManagerSession](../src/shared/auth/ManagerSession.jsx), [api.js](../src/shared/api/api.js), [teste de API real](../e2e/real-api.spec.js), [BE-03](PENDENCIAS_BACKEND.md#be-03--configurar-cors-e-deploy-https-por-ambiente).

**Estado atual:** login, validação via /auth/me, logout, Bearer, guardas de página, CRUD de Tasks e atribuição usando /users/ estão implementados. O cliente impede URL inválida e conteúdo misto e protege a sessão atual de respostas de tokens anteriores. A suíte real exige ativação literal, URL explícita, autorização declarada e credenciais descartáveis; inclui cenários de login/logout, Bearer, exportações, catálogo, CRUD autorizado, isolamento entre gestores e analytics condicionais. Esses cenários ainda não foram executados contra uma API real. CORS com `allow_origins=["*"]` e credenciais habilitadas no Backend e a ausência de ambiente HTTPS comprovado permanecem dependências de Backend/Infra, descritas em [BE-03](PENDENCIAS_BACKEND.md#be-03--configurar-cors-e-deploy-https-por-ambiente).

**Trabalho restante:** a regressão oficial local foi executada e passou nesta revisão. Aguardar URL HTTPS, API, banco e gestores descartáveis autorizados; então executar o E2E real e completar verificações de cadastro, autorização cruzada, 401/403, CORS externo e fluxos do Agent após o alinhamento do cliente desktop.

**Dependências externas:** URL HTTPS, CORS, banco de homologação e credenciais autorizadas. O alinhamento do Agent está descrito em [Dependências externas do Backend](PENDENCIAS_BACKEND.md#dependências-externas-que-não-são-tarefas-do-backend).

**Critérios de aceite:** registrar resultado real com commit, ambiente e escopo; confirmar isolamento entre gestores; não usar produção nem gravar fora de banco descartável.

## FE-02 — Conectar jornada e analytics reais do Dashboard

**Status:** Integração implementada e validada localmente; homologação real bloqueada por ambiente externo. **Prioridade:** P1. **Responsável pelo Frontend:** integração, filtros, estados e testes; Backend/DevOps: ambiente e CORS; Agent: envio de atividades vinculadas; produto: eventuais contratos de produtividade/timeline. **Issues:** [#157](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157), relacionada à [#140](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/140) e [#132](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/132). **Evidências:** [taskAnalyticsSource.js](../src/features/dashboard/services/taskAnalyticsSource.js), [useTaskAnalytics.js](../src/features/dashboard/hooks/useTaskAnalytics.js), [AttendanceSummary.jsx](../src/features/dashboard/components/AttendanceSummary.jsx), [TaskSummaryCard.jsx](../src/features/dashboard/components/TaskSummaryCard.jsx), `api.js`, `validators.js` e testes de contrato/integração.

**Estado atual:** o Backend local e os dois remotes no commit auditado declaram `GET /dashboard/tasks-summary` e `GET /dashboard/attendance`; schemas, filtros e regras foram comparados com `validTaskSummary` e `validAttendance`. O cliente envia Bearer, valida a resposta e respeita AbortSignal. O Dashboard atualiza ambos os cards manualmente, aplica data/colaborador aos endpoints compatíveis e aplica Task somente ao resumo por Task; estados de vazio, erro, retry, cancelamento e respostas antigas são tratados. As flags seguem independentes e em `0` no `.env.example` até existir uma implantação homologada; em desenvolvimento/homologação autorizada, habilite a rota necessária com valor literal `1`. A API real não foi exercitada nesta auditoria. Produtividade e timeline seguem sem contrato/regra. O PR #163 oferece leitura analítica, mas o Agent local ainda envia `POST /activities/` em vez de `POST /activities/sync`, o que pode limitar registros com `task_id`.

**Fuso horário:** `todayIso()` e o limite do seletor usam agora o dia civil `America/Sao_Paulo`, independente do fuso do navegador. As duas novas rotas analíticas também usam esse fuso e a interface converte os horários e `as_of` pelo timezone da resposta. O endpoint legado `/dashboard/summary` ainda agrupa `date(captured_at)`; próximo à meia-noite, seus totais podem divergir dos novos cards. Essa correção exige Backend.

**Trabalho restante:** obter URL HTTPS, autorização e contas/dados descartáveis; corrigir CORS com origens explícitas; executar E2E real com ambas as flags habilitadas; comparar API e interface, testar isolamento entre gestores, filtros, 401/403, exportações e falhas. Agent alinha envio de atividade ao sync; Backend unifica o dia civil do resumo geral; produto define produtividade/timeline, se fizerem parte do escopo. Sem ambiente real, estes itens permanecem bloqueados e não podem ser tratados como homologados.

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
