# Pendências do Frontend

Fonte para trabalho ainda necessário na aplicação web. Revisada em **10/12/2026**, branch local `main`, commit-base auditado `8174d47061fce04fc3305d4a73ecb53c2c240bfa`; checkout limpo antes desta consolidação. Nenhum commit foi criado. Os registros anteriores são históricos. Consulte [Atualização de analytics](../integration/ATUALIZACAO_ANALYTICS.md), [Testes](../quality/TESTES.md) e [Relatório de homologação](../quality/RELATORIO_HOMOLOGACAO_FRONTEND.md). Testes locais não comprovam autorização, persistência, CORS ou TLS de uma API implantada.

Na rodada residual de 10/12/2026, os defeitos locais de cancelamento de autenticação, estado dirty em exclusões, disponibilidade do filtro Task, identificação de realtime antigo e apresentação de timezone foram corrigidos e cobertos. A validação local pós-correções passou com 466 testes Vitest e 38 E2E locais; cobertura, skips reais e limitações estão em [Testes](../quality/TESTES.md). A homologação de API real continua bloqueada pelas precondições externas abaixo.

Estado consultado no GitHub em 10/12/2026: [#157](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157) em Backlog, [#141](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/141) aberta e [#156](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/156) em Backlog. Os registros anteriores preservam o estado histórico; o status oficial não substitui a classificação técnica abaixo.

## Resumo

| ID    | Status                                   | Prioridade | Trabalho restante                                              |
| ----- | ---------------------------------------- | ---------: | -------------------------------------------------------------- |
| FE-01 | Bloqueado por ambiente externo           |         P1 | Homologar sessão, equipe e Tasks com API real autorizada       |
| FE-02 | Integrado localmente; API real bloqueada |         P1 | Homologar Attendance e resumo por Task em ambiente descartável |
| FE-03 | Bloqueado por definição de escopo        |         P3 | Concluir validação humana de acessibilidade e navegadores alvo |
| FE-04 | Bloqueado por conflito de requisitos     |         P2 | Confirmar se a aplicação deve ser PWA e o que isso exige       |

## Correções residuais locais — 10/12/2026

- **FE-01:** cancelamento de login/cadastro ao abandonar a tela, invalidação de respostas tardias e proteção contra token de operação cancelada foram cobertos localmente. A suíte de API real continua bloqueada por ambiente e autorização externos.
- **Tasks:** falha de exclusão mantém rascunho sujo e confirmação; sucesso efetiva o descarte. Logout e expiração têm precedência sobre a guarda e removem conteúdo da sessão anterior.
- **FE-02:** filtro Task segue catálogo válido e `source.summary`; falha temporária preserva a seleção. O parâmetro continua exclusivo do endpoint de resumo por Task.
- **Colaboradores:** última resposta realtime, instante de recebimento e idade são preservados em falha; dados existentes ficam identificados como antigos e a recuperação remove o marcador.
- **Fuso:** o horário local de consulta é distinto do fuso de negócio. Runner e suíte real usam `VITE_BUSINESS_TIMEZONE` do build; o E2E local testou navegador em outro fuso.

Validação pós-correções: 466 Vitest aprovados, 38 E2E locais aprovados e 7 reais ignorados. A cobertura e os resultados detalhados estão em [Testes](../quality/TESTES.md). Nenhuma pendência externa foi fechada.

## FE-01 — Homologar sessão e operações de equipe com API real

**Status:** Bloqueado por ambiente externo. **Prioridade:** P1. **Responsável:** Frontend com Backend/Infra. **Issues:** [#131](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/131), [#132](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/132), [#141](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/141). **Evidências:** [ManagerSession](../../src/shared/auth/ManagerSession.jsx), [api.js](../../src/shared/api/api.js), [teste de API real](../../e2e/real-api.spec.js), [BE-03](PENDENCIAS_BACKEND.md#be-03--configurar-cors-e-deploy-https-por-ambiente).

**Estado atual:** login, validação via /auth/me, logout, Bearer, guardas de página, CRUD de Tasks e atribuição usando /users/ estão implementados. O cliente impede URL inválida e conteúdo misto e protege a sessão atual de respostas de tokens anteriores. A suíte real exige ativação literal, URL explícita, autorização declarada e credenciais descartáveis; inclui cenários de login/logout, Bearer, exportações, catálogo, CRUD autorizado, isolamento entre gestores e analytics condicionais. Esses cenários ainda não foram executados contra uma API real. CORS com `allow_origins=["*"]` e credenciais habilitadas no Backend e a ausência de ambiente HTTPS comprovado permanecem dependências de Backend/Infra, descritas em [BE-03](PENDENCIAS_BACKEND.md#be-03--configurar-cors-e-deploy-https-por-ambiente).

**Trabalho restante:** a regressão oficial local foi executada e passou nesta revisão. Aguardar URL HTTPS, API, banco e gestores descartáveis autorizados; então executar o E2E real e completar verificações de cadastro, autorização cruzada, 401/403, CORS externo e fluxos do Agent após o alinhamento do cliente desktop.

**Dependências externas:** URL HTTPS, CORS, banco de homologação e credenciais autorizadas. O alinhamento do Agent está descrito em [Dependências externas do Backend](PENDENCIAS_BACKEND.md#dependências-externas-que-não-são-tarefas-do-backend).

**Critérios de aceite:** registrar resultado real com commit, ambiente e escopo; confirmar isolamento entre gestores; não usar produção nem gravar fora de banco descartável.

## FE-02 — Homologar Attendance e resumo por Task

**Status:** Integração implementada e validada localmente; homologação real bloqueada por ambiente externo. **Prioridade:** P1. **Responsável pelo Frontend:** integração, filtros, estados e testes; Backend/DevOps: ambiente e CORS; Agent: envio de atividades vinculadas; produto: eventuais contratos de produtividade/timeline. **Issues:** [#157](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157), relacionada à [#140](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/140) e [#132](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/132). **Evidências:** [taskAnalyticsSource.js](../../src/features/dashboard/services/taskAnalyticsSource.js), [useTaskAnalytics.js](../../src/features/dashboard/hooks/useTaskAnalytics.js), [AttendanceSummary.jsx](../../src/features/dashboard/components/AttendanceSummary.jsx), [TaskSummaryCard.jsx](../../src/features/dashboard/components/analytics/TaskSummaryCard.jsx), `api.js`, `validators.js` e testes de contrato/integração.

**Estado atual:** os contratos locais declaram `GET /dashboard/tasks-summary` e `GET /dashboard/attendance`; o cliente envia Bearer, valida a resposta e respeita AbortSignal. O Dashboard aplica data/colaborador aos endpoints compatíveis e Task somente ao resumo por Task; estados de vazio, erro, retry, cancelamento e respostas antigas são tratados. As flags seguem independentes e em `0` no `.env.example`. `VITE_BUSINESS_TIMEZONE` deve corresponder a `BUSINESS_TIMEZONE`, e respostas com fuso incompatível são recusadas. A API real não foi exercitada nesta auditoria. Produtividade e timeline seguem sem contrato/regra. O Backend aceita `task_id` tanto em `POST /activities/` quanto em `POST /activities/sync`; o `ActivityLogCreateDto` do Agent atual não declara `TaskId`, então atividade capturada pelo Agent não chega vinculada por esse caminho.

**Fuso horário:** `todayIso()` e o limite do seletor usam `VITE_BUSINESS_TIMEZONE`, com padrão `America/Sao_Paulo`, independente do fuso do navegador. O Frontend valida o fuso IANA antes de montar, compara configuração com as respostas de jornada e resumo por Task, e converte os horários e `as_of` pelo timezone retornado. O resumo diário também usa o dia civil de `BUSINESS_TIMEZONE` no Backend consultado.

**Trabalho restante:** obter URL HTTPS, autorização e contas/dados descartáveis; corrigir CORS com origens explícitas; executar E2E real com ambas as flags habilitadas; comparar API e interface, testar isolamento entre gestores, filtros, 401/403, exportações e falhas. Agent precisa incluir `TaskId` no DTO/caminho aprovado de captura para que o resumo reflita atividades vinculadas. Produto define produtividade/timeline, se fizerem parte do escopo. Sem ambiente real, estas integrações permanecem bloqueadas e não podem ser tratadas como homologadas.

**Critérios de aceite:** Frontend não infere métrica nem jornada formal; horários de Attendance continuam descritos como primeiro/último registro; filtros enviados seguem os contratos aprovados; vazio, erro e demonstração são distinguidos; testes de cliente, hooks, componentes e E2E passam com os contratos publicados e o serviço real é homologado em ambiente autorizado.

## FE-03 — Validar acessibilidade manual e navegadores alvo

**Status:** Bloqueado pela definição de escopo e dispositivos alvo. **Prioridade:** P3. **Responsável:** Frontend/produto. **Issue:** não confirmada. **Evidências:** [accessibility.spec.js](../../e2e/accessibility.spec.js), [accessibility-auth.spec.js](../../e2e/accessibility-auth.spec.js), [Testes](../quality/TESTES.md).

**Estado atual:** Playwright e axe-core cobrem os cenários automatizados documentados. Leitor de tela, zoom nativo e execução manual em dispositivos/navegadores não foram homologados nesta revisão. Não foi localizado aceite que exija PWA/offline.

**Trabalho restante:** aprovar navegadores, dispositivos, larguras e leitor de tela; executar o roteiro manual após a definição e registrar os resultados.

**Critérios de aceite:** matriz aprovada; leitor de tela, zoom nativo, teclado e navegadores alvo verificados; achados e correções registrados por data.

## FE-04 — Resolver o requisito conflitante de PWA

**Status:** Bloqueado por conflito entre documentos de requisitos. **Prioridade:** P2. **Responsável:** Produto/requisitos com Frontend. **Issue:** não confirmada. **Evidências:** [visao.md](../../../requisitos/visao.md), que chama o Dashboard de PWA; [responsividade.md](../../../requisitos/responsividade.md), que afirma que o Dashboard não tem manifest/service worker nem é instalável como PWA; o código também não contém esses recursos.

**Estado atual:** a aplicação não oferece instalação PWA nem política offline. Os dois documentos de requisito divergem entre uma descrição de produto PWA e a diretriz de responsividade que nega a instalação.

**Trabalho restante:** obter decisão dos responsáveis pelos requisitos. Se PWA fizer parte do escopo, definir critérios para instalação, cache, dados sensíveis, sessão e comportamento offline antes da implementação. Se não fizer, alinhar a descrição de produto sem alterar os requisitos nesta tarefa.

**Critérios de aceite:** uma decisão de produto registrada em fonte oficial; critérios observáveis para a implementação ou confirmação de que PWA/offline não faz parte do escopo atual.

## Itens concluídos retirados da lista ativa

- CRUD de Tasks autenticado e atribuição de colaboradores da equipe foram implementados; não resta trabalho de construção da tela. Homologação real permanece em FE-01.
- Exibição e cópia do código de associação na sessão do gestor estão implementadas. A associação ponta a ponta depende do cliente Agent e não é tarefa de implementação do Frontend.
- F-04 antigo, correção da rota POST demonstrativa de Task, foi encerrado em 21/10/2026 e vale somente para MSW de desenvolvimento.
