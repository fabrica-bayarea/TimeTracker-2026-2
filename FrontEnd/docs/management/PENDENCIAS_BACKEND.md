# Pendências do Backend que impactam o Frontend

Fonte canônica do trabalho ainda necessário no Backend e das decisões externas indispensáveis à sua implementação. Revisada em **10/12/2026**, contra o commit-base `8174d47061fce04fc3305d4a73ecb53c2c240bfa`. Backend, Agent e requisitos foram consultados somente para leitura; não foi executada API real nem teste do Backend nesta revisão. As notas datadas de 04/12 e anteriores são históricas.

Estado das issues consultado no GitHub em 10/12/2026: [#141 aberta](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/141), [#156 em Backlog](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/156) e [#157 em Backlog](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157). O estado técnico abaixo não encerra essas issues.

“Pendente” descreve código/requisito ausente; “Parcialmente implementado” indica lacunas verificáveis; “Implementado, não homologado” indica código presente sem validação integrada; “Bloqueado” depende de decisão ou trabalho externo. A lista contém somente itens acionáveis. BE-01 e BE-02 da documentação anterior foram implementados no código local pelo PR #148 e saíram da lista ativa; o histórico está em [Alterações](ALTERACOES.md).

## Resumo

| ID    | Estado                                                  | Prioridade | Tema                                              |
| ----- | ------------------------------------------------------- | ---------: | ------------------------------------------------- |
| BE-03 | Implementado em código (`cors.py`); deploy HTTPS externo|         P1 | CORS e deploy HTTPS                               |
| BE-04 | Resolvido                                               |          — | Seed de configuração com UUID                     |
| BE-05 | Resolvido                                               |          — | Aplicação do limite de inatividade no realtime    |
| BE-06 | Resolvido no código local; testes do Backend existentes |          — | Idempotência e desempate realtime                 |
| BE-07 | Resolvido no código local; integração externa pendente  |          — | Capturas futuras e fuso de negócio                |
| BE-08 | Correção local implementada; homologação pendente       |         P2 | Segurança e semântica das exportações             |
| BE-09 | Resolvido                                               |          — | Unicidade (singleton) e limites da configuração   |
| BE-10 | Resolvido no Backend (`GET /agents/status`)             |          — | Conectividade do Agent separada de inatividade    |
| BE-11 | Resolvido no código local; testes do Backend existentes |          — | Consulta de Tasks pelo Agent                      |
| BE-12 | Analytics completos (resumo, produtividade, timeline); falta Agent | P1 | Vínculo de atividades com Tasks e homologação     |
| BE-13 | Resolvido                                               |          — | Política de acesso para configuração e categorias |
| BE-14 | Implementado; homologação real pendente                 |         P2 | Consulta diária de primeiro e último registro     |

### BE-03 — Configurar CORS e deploy HTTPS por ambiente

**Responsável:** Backend/DevOps. **Issues:** [#132](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/132), [#141](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/141). **Evidências:** [main.py](../../../backend/app/main.py), [api.js](../../src/shared/api/api.js), [teste opt-in da API real](../../e2e/real-api.spec.js).

**Estado atual:** CORS local usa origem ampla e credenciais habilitadas. O Frontend aceita VITE_API_URL; o fallback de desenvolvimento é localhost e, em build sem configuração, usa a mesma origem. Não há evidência de ambiente publicado em HTTPS ou teste entre redes neste workspace.

**Contrato/configuração esperada:** Backend lê `CORS_ALLOWED_ORIGINS` como origens explícitas (scheme/host/porta), permite `Authorization` e preflight `OPTIONS` para essas origens com credenciais e recusa origem não listada. Frontend define `VITE_API_URL` no build para a origem HTTPS da API quando separada; vazio em produção exige proxy same-origin. Rotas privadas continuam com `Authorization: Bearer <JWT de gestor>`. A resposta de API deve manter os status HTTP e contratos já documentados; CORS não deve converter erro em sucesso.

**Causa, impacto e correção sugerida:** o código local do Backend ainda usa `allow_origins=["*"]` com credenciais, e não há ambiente HTTPS público identificado. Sem CORS explícito e origem HTTPS, o browser pode bloquear preflight/chamadas ou rejeitar conteúdo misto. Backend/Infra devem configurar a lista por ambiente e publicar o ambiente de homologação; o Frontend já aceita `VITE_API_URL` e inclui Bearer.

**Trabalho restante:** configurar origens explícitas por ambiente, publicar API e Frontend sob HTTPS e validar preflight de Authorization. A configuração local não comprova a política nem a conectividade de produção.

**Impacto no Frontend:** login, chamadas autenticadas e uso pelo Agent fora da rede local não estão homologados.

**Critérios de aceite:** ambiente de homologação identificado; origem HTTPS permitida; origem não autorizada recusada; preflight e chamadas Bearer bem-sucedidos; fluxo do Agent testado de uma rede externa. Usar contas e dados descartáveis.

### BE-04 — Corrigir o seed de SystemSettings

**Status:** Pendente. **Prioridade:** P1. **Responsável:** Backend. **Issue:** não identificada. **Evidências:** [seed.py](../../../backend/seed.py), [models.py](../../../backend/app/models.py).

O modelo declara chave primária UUID, mas o seed consulta e cria a linha com id inteiro 1. A rotina não foi executada nesta auditoria; a incompatibilidade foi identificada por inspeção. Criar a configuração usando o gerador UUID e tornar o seed idempotente.

**Impacto:** a preparação de ambiente pode falhar antes de Configurações consultar os valores. **Aceite:** seed executado duas vezes em banco limpo sem erro, UUID válido e uma configuração acessível por GET /config/; incluir teste de seed/inicialização.

### BE-05 — Aplicar o limite salvo de inatividade ao realtime

**Status:** Pendente. **Prioridade:** P2. **Responsável:** Backend/produto. **Issue:** RF-21; a semântica do estado depende de decisão. **Evidências:** [crud.py](../../../backend/app/crud.py), [config.py](../../../backend/app/routers/config.py), [schemas.py](../../../backend/app/schemas.py).

GET/PUT /config/ leem e gravam idle_timeout_seconds, mas a classificação realtime usa constantes de 300 e 900 segundos e não consulta a configuração salva. O Agent também consulta /config/ para o comportamento próprio.

**Trabalho restante:** definir qual parâmetro governa a inatividade exibida e se é global ou por gestor; separar essa regra da conectividade, tratada em BE-10. **Impacto:** salvar o limite mostrado pela tela não garante alteração dos estados recebidos em /activities/realtime. **Aceite:** regra/unidade documentadas, valor salvo aplicado e testes de limite, ausência de eventos, is_idle e status.

### BE-06 — Ingestão idempotente e realtime determinístico (resolvido localmente)

**Estado:** Implementado no código local; casos de regressão existem no Backend. **Responsáveis:** Backend e Agent. **Evidências:** [activities.py](../../../backend/app/routers/activities.py), [models.py](../../../backend/app/models.py), [crud.py](../../../backend/app/crud.py), [teste de ingestão/realtime](../../../backend/tests/test_ingestion_and_realtime.py) e [testes de sync](../../../backend/tests/test_activity_sync.py).

Além da idempotência de POST /activities/sync, a rota avulsa POST /activities/ passou a devolver 200 com o registro já gravado em reenvio da mesma máquina, processo e captured_at. A primeira gravação prevalece. O realtime seleciona uma entrada por colaborador, desempata captured_at pelo maior ID e ordena por username.

**Reclassificação:** não permanece como pendência ativa de Backend no código observado. A suite do Backend não foi executada nesta revisão; sua existência é evidência de teste local, não resultado de execução nem homologação. O envio de task_id pelo DTO atual do Agent continua registrado em BE-12.

### BE-07 — Captura futura e fuso do dia de negócio (resolvido localmente)

**Estado:** Regras presentes no código e cobertas por testes do Backend e do Frontend; homologação do ambiente publicado continua em FE-01. **Evidências:** [schemas.py](../../../backend/app/schemas.py), [crud.py](../../../backend/app/crud.py), [utils.py](../../../backend/app/utils.py), [date.js](../../src/shared/lib/date.js) e [validators.js](../../src/shared/api/validators.js).

O Backend interpreta timestamp sem fuso como UTC, converte instantes para UTC e recusa captura além da tolerância configurada em MAX_CLOCK_SKEW_SECONDS. O campo ended_at do sync também é validado. BUSINESS_TIMEZONE define o dia civil de /dashboard/summary, attendance e tasks-summary; VITE_BUSINESS_TIMEZONE deve coincidir com o Backend. O cliente recusa resposta analítica com timezone incompatível.

**Reclassificação:** regra temporal e fuso estão implementados no código local; não permanece uma lacuna documental de captura futura ou cálculo do dia. A configuração coordenada e teste no serviço publicado são validação de integração/ambiente, rastreada em [FE-01](PENDENCIAS_FRONTEND.md#fe-01--homologar-sessão-e-operações-de-equipe-com-api-real), não uma nova implementação de contrato nesta pendência.

### BE-08 — Corrigir segurança e semântica das exportações

**Status:** Correção de conteúdo implementada no Backend local; homologação real ainda pendente. **Prioridade:** P2. **Responsável:** Backend para conteúdo/escopo e equipe de integração para homologação. **Issue:** RF-25/CA-07. **Evidências:** [dashboard.py](../../../backend/app/routers/dashboard.py), [utils.py](../../../backend/app/utils.py), [testes de exportação](../../../backend/tests/test_dashboard_tasks_attendance.py).

CSV/PDF exigem JWT de gestor e reutilizam o resumo diário escopado pela equipe. O CSV neutraliza texto iniciado por =, +, -, @, tab ou CR. O PDF local agora usa o título “Resumo diario por colaborador e categoria - {data}” e a descrição “Tempo registrado no dia (horas), por colaborador e categoria.” O título e a descrição correspondem à duração diária por colaborador/categoria; não chamam a duração de produtividade.

**Evidência de testes:** o Backend contém testes para neutralização de fórmulas, preservação de valores comuns, conteúdo/título do PDF, dia sem registros e nome fora de Latin-1. Esses testes foram inspecionados, não executados nesta auditoria. O código do checkout também declara autenticação/escopo nas rotas.

**Trabalho restante:** homologar o conteúdo e o escopo em API real autorizada, incluindo 401/403, usuário fora da equipe, MIME/download e amostra de CSV/PDF. **Impacto:** o Frontend valida HTTP/MIME, mas não corrige conteúdo nem autorização do serviço. **Reclassificação:** a inconsistência do título está resolvida no código e possui regressão local; BE-08 continua na lista ativa até comprovar o critério de aceite ponta a ponta. Não alterar o Backend nesta atividade.

### BE-09 — Garantir uma configuração única e limites operáveis

**Status:** Pendente. **Prioridade:** P2. **Responsável:** Backend. **Issue:** não identificada. **Evidências:** [models.py](../../../backend/app/models.py), [crud.py](../../../backend/app/crud.py), [schemas.py](../../../backend/app/schemas.py).

SystemSettings usa UUID sem restrição de singleton; get_settings consulta a primeira linha e cria uma se não encontrar. Os schemas aceitam inteiros positivos sem máximo definido.

**Trabalho restante:** estabelecer estratégia transacional/constraint de singleton e limites máximos compatíveis com Agent e servidor. **Impacto:** duplicatas podem tornar leitura/gravação não determinísticas e valores extremos podem não ser operáveis. **Aceite:** inicializações concorrentes deixam uma linha canônica; mínimos/máximos testados no servidor.

### BE-10 — Separar inatividade de conexão do Agent

**Status:** Parcialmente implementado; conectividade de máquina não é comprovada por heartbeat. **Prioridade:** P2. **Responsável:** Backend, Agent e produto. **Issue:** RF-16/#131. **Evidências:** [crud.py](../../../backend/app/crud.py), [schemas.py](../../../backend/app/schemas.py), [AgentOrchestrator.cs](../../../agent/Services/AgentOrchestrator.cs).

O Backend separa inatividade reportada (is_idle) de status derivado da idade de captured_at. Uma leitura recente com is_idle pode resultar em ausente; offline deriva da falta de leitura recente segundo os limiares do servidor. O schema documenta os três valores. Porém, captured_at é timestamp do evento, não instante de recebimento nem heartbeat independente.

**Trabalho restante:** se o produto precisar afirmar conectividade do Agent, definir heartbeat/received_at e identidade por máquina, separados da inatividade de uso. **Impacto:** os rótulos atuais descrevem estado inferido da última leitura, não conexão de rede comprovada. **Aceite:** regra aprovada e documentada; Agent inativo com sinal de presença recente não é classificado como desconectado; teste por máquina. Não atribuir esse cálculo ao Frontend.

### BE-11 — Tasks atribuídas ao Agent (resolvido localmente)

**Estado:** Rota do Backend e consumo pelo Agent presentes no checkout. **Evidências:** [tasks.py](../../../backend/app/routers/tasks.py), [AppConfig.cs](../../../agent/Config/AppConfig.cs) e [ApiClient.cs](../../../agent/Services/ApiClient.cs).

GET /tasks/my-tasks é declarado antes de /{task_id}, exige token de Agent e retorna apenas Tasks atribuídas ao colaborador do token dentro do gestor dele. O Agent configurado chama esse caminho e desserializa id, title e description. A implementação inclui o escopo necessário no código.

**Reclassificação:** BE-11 sai da lista de trabalho ativo; código e testes existentes foram inspecionados, mas os testes do Backend/Agent não foram executados nesta revisão. A integração ponta a ponta publicada continua dependente de FE-01 e não é reaberta como lacuna de rota local.

### BE-12 — Alinhar ingestão de TaskId e homologar analytics por Task

**Status:** Endpoints de leitura implementados; fluxo de dados do Agent e homologação ponta a ponta pendentes. **Prioridade:** P1. **Responsáveis:** Backend (deploy/semântica de `/dashboard/summary`), Agent (envio de atividade vinculada), produto (eventual produtividade/timeline). **Issues:** [#157](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157), [#140](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/140) e [#141](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/141). **Evidências:** [schemas.py](../../../backend/app/schemas.py), [dashboard.py](../../../backend/app/routers/dashboard.py), [crud.py](../../../backend/app/crud.py), [activities.py](../../../backend/app/routers/activities.py), [QueueSenderService.cs](../../../agent/Services/QueueSenderService.cs), [api.js](../../src/shared/api/api.js), [validators.js](../../src/shared/api/validators.js).

**Contrato implementado no PR #165:** `GET /dashboard/tasks-summary` exige token de gestor e `date`; `username` e `task_id` são opcionais. O schema coincide com `validTaskSummary`: `date`, `timezone`, `tasks`; cada item tem `task_id` UUID ou nulo, `title`, `total_seconds` inteiro não negativo e `collaborators`. A consulta filtra `User.manager_id` e `Task.manager_id`, agrega os segundos no dia civil de São Paulo, ordena alfabeticamente e coloca atividades gerais ao final. A ausência de atividade retorna lista vazia; erro HTTP continua sendo erro. O código inclui filtros, isolamento entre gestores e exemplos compatíveis com os validadores do Frontend.

**Limitação do fluxo de ingestão:** o Backend aceita `task_id` opcional tanto em `POST /activities/` quanto em `POST /activities/sync`; o sync também recebe `scope`, `started_at`, `ended_at` e calcula duração. O Agent deste checkout usa a rota avulsa, mas `ActivityLogCreateDto` não declara `TaskId`. Portanto, o Agent pode enviar o vínculo pela rota existente após alinhar seu DTO; migrar para sync não é requisito exclusivo para persistir `task_id`. Responsável pela alteração do DTO: equipe Agent.

**Produtividade e timeline:** não há contrato aprovado. Produto/Backend precisam definir o significado de `productive_seconds` (não inferir de `is_idle`), período/filtros, eventos e identificadores estáveis antes de qualquer integração.

**Impacto e pendência:** o Frontend integra o resumo real sob flag separada e não fabrica dados; uma resposta vazia pode refletir ausência de registros vinculados pelo Agent. A falta de API implantada e de ingestão do DTO atual limitam a homologação ponta a ponta. Conclusão requer vínculo de Task no fluxo Agent aprovado, isolamento real entre gestores e execução em ambiente descartável autorizado.

### BE-13 — Definir acesso a Configurações e Categorias

**Status:** Bloqueado por decisão de produto. **Prioridade:** P1. **Responsável:** Produto e Backend. **Issue:** limite identificado durante #131; requisito específico não confirmado. **Evidências:** [config.py](../../../backend/app/routers/config.py), [categories.py](../../../backend/app/routers/categories.py), [api.js](../../src/shared/api/api.js).

As rotas /config/* e /categories/* não exigem token nem têm escopo de gestor. O cliente Frontend envia Bearer para /config/, mas o Backend não o exige. O Frontend não consome /categories/*.

**Trabalho restante:** decidir se configurações/categorias são globais ou por gestor. Se forem por gestor, definir autorização, migração e isolamento; se forem globais, registrar a decisão e manter contrato compatível. **Impacto:** Configurações altera valores globais consultados pelo Agent. **Aceite:** decisão aprovada; testes de acesso sem token e escopo/globalidade conforme política; Frontend e contrato alinhados.

### BE-14 — Fornecer resumo diário de primeiro e último registro

**Status:** Endpoint e schema implementados no PR #165; homologação real pendente. **Prioridade:** P2. **Responsável pela publicação/configuração:** Backend/DevOps; Frontend mantém integração e testes locais. **Issues/requisitos:** [#157](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157), RF-27 e RF-24. **Evidências:** [dashboard.py](../../../backend/app/routers/dashboard.py), [schemas.py](../../../backend/app/schemas.py), [crud.py](../../../backend/app/crud.py), [AttendanceSummary.jsx](../../src/features/dashboard/components/AttendanceSummary.jsx), [useAttendanceData.js](../../src/features/dashboard/hooks/useAttendanceData.js).

`GET /dashboard/attendance?date=AAAA-MM-DD&username=...` exige Bearer de gestor. `date` é obrigatório e `username` opcional. A resposta contém `{date, timezone, as_of, users:[{username, first_activity_at, last_activity_at}]}`; os horários usam `America/Sao_Paulo` e todos os colaboradores da equipe permanecem na lista, com ambos os horários nulos quando não há registros. Uma busca por colaborador de outra equipe retorna lista vazia. `as_of` representa o instante da consulta no servidor.

O Frontend valida o contrato, apresenta primeiro/último registro e o instante `as_of`, cancela chamadas antigas e não infere entrada, saída ou jornada trabalhada. Falta validar a rota publicada em ambiente autorizado, inclusive CORS, 401/403, fuso, filtros e isolamento entre gestores. O resumo geral e esta rota usam o dia civil de `BUSINESS_TIMEZONE`; o Frontend exige que `VITE_BUSINESS_TIMEZONE` corresponda a esse valor.

## Dependências externas que não são tarefas do Backend

| ID anterior                   | Responsável                 | Estado observado                                                                                                                                                                                                                                    |
| ----------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AG-01 — associação do Agent   | Agent                       | O Agent chama /associate/ com code, username e hostname; o Backend implementa POST /collaborators/associate com association_code, username e machine_name. O Agent aceita access_token. A correção do cliente pertence ao Agent.                    |
| Agent — vínculo de Task       | Agent                       | O Backend aceita task_id em POST /activities/ e /activities/sync. O cliente atual envia POST /activities/, mas ActivityLogCreateDto não declara TaskId. O Agent precisa incluir e enviar o vínculo; a migração para sync não é exclusiva para isso. |
| I-02 — homologação real       | Frontend/Backend/Infra      | Não há ambiente e credenciais descartáveis configurados. A ação do Frontend está em [FE-01](PENDENCIAS_FRONTEND.md#fe-01--homologar-sessão-e-operações-de-equipe-com-api-real).                                                                     |
| PWA — conflito nos requisitos | Produto/requisitos/Frontend | visao.md chama o Dashboard de PWA; responsividade.md afirma que não é instalável e não tem manifest/service worker. A decisão está em [FE-04](PENDENCIAS_FRONTEND.md#fe-04--resolver-o-requisito-conflitante-de-pwa); não é tarefa do Backend.      |

## Mapeamento dos registros anteriores

- BE-01 e BE-02 anteriores: resolvidos no código local pelo PR #148; removidos da lista ativa. O PR #148 também fecha a Issue #137.
- BE-03 a BE-10: IDs preservados e status reavaliado contra o código local; BE-06 e BE-07 foram resolvidos localmente; BE-08 permanece ativo apenas para homologação integral; BE-10 foi melhorado, mas não comprova presença de rede.
- BE-11: lista autenticada do Agent existe no Backend e é consumida pelo Agent; saiu da lista ativa após inspeção do checkout.
- AG-02: consolidado em BE-11.
- AG-03 e I-01: consolidados em BE-06 (idempotência) e BE-12 (TaskId e analytics).
- ANALYTICS-140: consolidado em BE-12 e FE-02.
- DEPLOY-132: consolidado em BE-03.
- GLOBAL-01: preservado como BE-13.
- Jornada diária: GET /dashboard/attendance foi implementado no PR #165; BE-14 registra a homologação externa pendente.
- Propostas GET /dashboard/task-hours e GET /agents/status: mantidas no catálogo candidato abaixo; não são tarefas de produção até aprovação de escopo/uso.

## Outras propostas contratuais não aprovadas

As propostas antigas são contexto para decisões futuras e não estão implementadas no Backend. Não devem ser chamadas pelo cliente de produção sem aprovação e publicação.

| Caminho candidato         | Parâmetros/forma sugerida no documento histórico                                                                          | Estado e decisões pendentes                                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| GET /dashboard/task-hours | start_date e end_date inclusivas, username e task_id opcionais; timezone e tasks com task_id, description e total_seconds | Não é consumido pela UI atual; decidir o que conta como duração, limite do intervalo, Tasks sem duração e atividade sem vínculo         |
| GET /agents/status        | username opcional; lista por máquina com username, hostname, last_record_at e connection_status                           | Relacionado a BE-10; last_record_at deveria refletir recebimento do servidor; regra/status e identidade por máquina dependem de decisão |

Na proposta de GET /agents/status, offline após mais de 900 segundos e unknown sem registro foram valores candidatos, não comportamento vigente. Em GET /dashboard/attendance, first_activity_at/last_activity_at são registros capturados, não ponto formal. A duração por Task não deve ser ordenada como ranking nem inferida por categoria.

Os documentos de requisitos consultados definem CA-10, mas não foi encontrado CA-11 nem CA-12 em requisitos/requisitos/ca.md. As menções a esses IDs em registros antigos não foram usadas como aceite vigente; confirmar a fonte oficial se forem necessários.
