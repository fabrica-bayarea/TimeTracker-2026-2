# Pendências do Backend que impactam o Frontend

Fonte canônica do trabalho ainda necessário no Backend e das decisões externas indispensáveis à sua implementação. Revisada em **01/12/2026**, com o PR [#163](https://github.com/fabrica-bayarea/TimeTracker-2026-2/pull/163) integrado no `upstream/main` em **db4f383**; o checkout Frontend está em `9995759`, quatro commits à frente. Backend, Agent e requisitos foram consultados somente para leitura; não foi executada API real nem teste do Backend nesta revisão.

“Pendente” descreve código/requisito ausente; “Parcialmente implementado” indica lacunas verificáveis; “Implementado, não homologado” indica código presente sem validação integrada; “Bloqueado” depende de decisão ou trabalho externo. A lista contém somente itens acionáveis. BE-01 e BE-02 da documentação anterior foram implementados no código local pelo PR #148 e saíram da lista ativa; o histórico está em [Alterações](ALTERACOES.md).

## Resumo

| ID    | Estado                    | Prioridade | Tema                                              |
| ----- | ------------------------- | ---------: | ------------------------------------------------- |
| BE-03 | Bloqueado                 |         P1 | CORS e deploy HTTPS                               |
| BE-04 | Pendente                  |         P1 | Seed de configuração com UUID                     |
| BE-05 | Pendente                  |         P2 | Aplicação do limite de inatividade                |
| BE-06 | Parcialmente implementado |         P1 | Idempotência de sync e desempate de eventos       |
| BE-07 | Parcialmente implementado |         P1 | Capturas futuras e fuso de negócio                |
| BE-08 | Parcialmente implementado |         P2 | Segurança e semântica das exportações             |
| BE-09 | Pendente                  |         P2 | Unicidade e limites da configuração               |
| BE-10 | Bloqueado                 |         P2 | Conectividade do Agent separada de inatividade    |
| BE-11 | Pendente                  |         P1 | Consulta de Tasks pelo Agent                      |
| BE-12 | Parcialmente implementado |         P1 | Persistência e analytics reais por Task           |
| BE-13 | Bloqueado                 |         P1 | Política de acesso para configuração e categorias |
| BE-14 | Bloqueado                 |         P2 | Consulta diária de primeiro e último registro     |

### BE-03 — Configurar CORS e deploy HTTPS por ambiente

**Responsável:** Backend/DevOps. **Issues:** [#132](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/132), [#141](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/141). **Evidências:** [main.py](../../backend/app/main.py), [api.js](../src/shared/api/api.js), [teste opt-in da API real](../e2e/real-api.spec.js).

**Estado atual:** CORS local usa origem ampla e credenciais habilitadas. O Frontend aceita VITE_API_URL; o fallback de desenvolvimento é localhost e, em build sem configuração, usa a mesma origem. Não há evidência de ambiente publicado em HTTPS ou teste entre redes neste workspace.

**Contrato/configuração esperada:** Backend lê `CORS_ALLOWED_ORIGINS` como origens explícitas (scheme/host/porta), permite `Authorization` e preflight `OPTIONS` para essas origens com credenciais e recusa origem não listada. Frontend define `VITE_API_URL` no build para a origem HTTPS da API quando separada; vazio em produção exige proxy same-origin. Rotas privadas continuam com `Authorization: Bearer <JWT de gestor>`. A resposta de API deve manter os status HTTP e contratos já documentados; CORS não deve converter erro em sucesso.

**Causa, impacto e correção sugerida:** o código local do Backend ainda usa `allow_origins=["*"]` com credenciais, e não há ambiente HTTPS público identificado. Sem CORS explícito e origem HTTPS, o browser pode bloquear preflight/chamadas ou rejeitar conteúdo misto. Backend/Infra devem configurar a lista por ambiente e publicar o ambiente de homologação; o Frontend já aceita `VITE_API_URL` e inclui Bearer.

**Trabalho restante:** configurar origens explícitas por ambiente, publicar API e Frontend sob HTTPS e validar preflight de Authorization. A configuração local não comprova a política nem a conectividade de produção.

**Impacto no Frontend:** login, chamadas autenticadas e uso pelo Agent fora da rede local não estão homologados.

**Critérios de aceite:** ambiente de homologação identificado; origem HTTPS permitida; origem não autorizada recusada; preflight e chamadas Bearer bem-sucedidos; fluxo do Agent testado de uma rede externa. Usar contas e dados descartáveis.

### BE-04 — Corrigir o seed de SystemSettings

**Status:** Pendente. **Prioridade:** P1. **Responsável:** Backend. **Issue:** não identificada. **Evidências:** [seed.py](../../backend/seed.py), [models.py](../../backend/app/models.py).

O modelo declara chave primária UUID, mas o seed consulta e cria a linha com id inteiro 1. A rotina não foi executada nesta auditoria; a incompatibilidade foi identificada por inspeção. Criar a configuração usando o gerador UUID e tornar o seed idempotente.

**Impacto:** a preparação de ambiente pode falhar antes de Configurações consultar os valores. **Aceite:** seed executado duas vezes em banco limpo sem erro, UUID válido e uma configuração acessível por GET /config/; incluir teste de seed/inicialização.

### BE-05 — Aplicar o limite salvo de inatividade ao realtime

**Status:** Pendente. **Prioridade:** P2. **Responsável:** Backend/produto. **Issue:** RF-21; a semântica do estado depende de decisão. **Evidências:** [crud.py](../../backend/app/crud.py), [config.py](../../backend/app/routers/config.py), [schemas.py](../../backend/app/schemas.py).

GET/PUT /config/ leem e gravam idle_timeout_seconds, mas a classificação realtime usa constantes de 300 e 900 segundos e não consulta a configuração salva. O Agent também consulta /config/ para o comportamento próprio.

**Trabalho restante:** definir qual parâmetro governa a inatividade exibida e se é global ou por gestor; separar essa regra da conectividade, tratada em BE-10. **Impacto:** salvar o limite mostrado pela tela não garante alteração dos estados recebidos em /activities/realtime. **Aceite:** regra/unidade documentadas, valor salvo aplicado e testes de limite, ausência de eventos, is_idle e status.

### BE-06 — Tornar a ingestão idempotente e o realtime determinístico

**Status:** Parcialmente implementado. **Prioridade:** P1. **Responsável:** Backend e Agent. **Referência:** [PR #163](https://github.com/fabrica-bayarea/TimeTracker-2026-2/pull/163); critério de negócio adicional a confirmar. **Evidências:** [activities.py](../../backend/app/routers/activities.py), [models.py](../../backend/app/models.py), [crud.py](../../backend/app/crud.py), [QueueSenderService.cs](../../agent/Services/QueueSenderService.cs).

O PR #163 adicionou `POST /activities/sync`, com deduplicação por colaborador, máquina, processo e `started_at`, e resposta que confirma IDs repetidos sem recriar as linhas. A rota antiga `POST /activities/` continua sem essa chave de idempotência. O realtime seleciona o maior `captured_at` por colaborador e ainda pode devolver várias linhas quando há empate. O Agent deste checkout ainda envia por `POST /activities/` e não chama a rota nova.

**Causa e impacto:** idempotência está disponível somente no novo caminho de sync e o fluxo atual do Agent não o usa; empates no realtime permanecem ambíguos. O Frontend rejeita usernames duplicados em vez de escolher uma linha arbitrariamente.

**Trabalho restante e correção sugerida:** alinhar o Agent ao contrato de `/activities/sync` ou tornar a rota legada segura a retries; definir desempate/granularidade do realtime por máquina. **Contrato do sync:** Bearer de Agent; 1–500 itens com `client_id`, `hostname`, `process_name`, `window_title?`, `task_id?`, `scope`, `started_at` e `ended_at`; resposta com `confirmed_ids`, `created`, `duplicates` e `rejected`. **Aceite:** retry e concorrência não duplicam duração, o Agent confirma apenas IDs aceitos e o realtime tem saída determinística. Backend é responsável pela rota; Agent pelo cliente e pela fila.

### BE-07 — Definir captura futura e fuso do dia de negócio

**Status:** Parcialmente implementado. **Prioridade:** P1. **Responsável:** Backend/produto, com Agent e Frontend. **Issues:** RF-27, RF-24, RF-25; relacionado à [#157](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157). **Evidências:** [schemas.py](../../backend/app/schemas.py), [crud.py](../../backend/app/crud.py), [models.py](../../backend/app/models.py), [date.js](../src/shared/lib/date.js), [validators.js](../src/shared/api/validators.js).

No caminho de sync do PR #163, `started_at` e `ended_at` exigem fuso e são normalizados para UTC. A rota legada ainda aceita `captured_at` sem limite futuro e sem exigir fuso; a idade realtime pode ficar negativa. O sumário agrupa com `date(captured_at)` sem declarar fuso ou referência da data civil. No Frontend, `todayIso()` usa o fuso local do navegador; a forma candidata de jornada valida `America/Sao_Paulo`.

**Trabalho restante e correção sugerida:** manter validação de instante zonado e UTC nos fluxos; definir limite de relógio futuro e um fuso de negócio comum para filtro, sumário e jornada; aplicar a referência de dia ao query do Backend e alinhar `todayIso()`/máximo de data no Frontend após aprovação. **Impacto:** em navegador fora do fuso de negócio, a data inicial pode divergir da data esperada pela API; hoje não é possível garantir que o resumo representa o dia de Brasília. **Aceite:** fuso e referência temporal publicados; testes de offset, meia-noite, data futura, clock skew e banco suportado; filtros FE/BE usam o mesmo dia civil. Backend define persistência/consulta; Frontend alinha o seletor depois do contrato; produto aprova a regra.

### BE-08 — Corrigir segurança e semântica das exportações

**Status:** Parcialmente implementado. **Prioridade:** P2. **Responsável:** Backend. **Issue:** RF-25/CA-07. **Evidências:** [dashboard.py](../../backend/app/routers/dashboard.py), [crud.py](../../backend/app/crud.py).

CSV e PDF já exigem JWT de gestor e usam o resumo escopado pela equipe, conforme PR #148. CSV usa csv.writer, mas não neutraliza explicitamente células que podem ser interpretadas como fórmulas. O título do PDF diz “Relatorio de Produtividade” embora o conteúdo liste duração por categoria.

**Trabalho restante:** definir/aplicar neutralização CSV e alinhar título/rótulos do PDF ao conteúdo exportado. **Impacto:** o Frontend baixa e valida MIME, mas não corrige a semântica do arquivo. **Aceite:** testes com conteúdo que começa por caracteres de fórmula, nomes Unicode/acentuados, título coerente e autorização cruzada negada.

### BE-09 — Garantir uma configuração única e limites operáveis

**Status:** Pendente. **Prioridade:** P2. **Responsável:** Backend. **Issue:** não identificada. **Evidências:** [models.py](../../backend/app/models.py), [crud.py](../../backend/app/crud.py), [schemas.py](../../backend/app/schemas.py).

SystemSettings usa UUID sem restrição de singleton; get_settings consulta a primeira linha e cria uma se não encontrar. Os schemas aceitam inteiros positivos sem máximo definido.

**Trabalho restante:** estabelecer estratégia transacional/constraint de singleton e limites máximos compatíveis com Agent e servidor. **Impacto:** duplicatas podem tornar leitura/gravação não determinísticas e valores extremos podem não ser operáveis. **Aceite:** inicializações concorrentes deixam uma linha canônica; mínimos/máximos testados no servidor.

### BE-10 — Separar inatividade de conexão do Agent

**Status:** Bloqueado por decisão de produto e sinal do Agent. **Prioridade:** P2. **Responsável:** Backend, Agent e produto. **Issue:** RF-16/#131. **Evidências:** [crud.py](../../backend/app/crud.py), [schemas.py](../../backend/app/schemas.py), [AgentOrchestrator.cs](../../agent/Services/AgentOrchestrator.cs).

O status realtime deriva de captured_at e is_idle. is_idle=true pode emitir offline com captura recente; não existe last_received_at por máquina. O comentário do schema lista online/ausente, enquanto a implementação também emite offline.

**Trabalho restante:** decidir se a interface precisa de presença/conexão; se sim, definir heartbeat ou instante de recebimento e identidade estável, separado de inatividade de uso. **Impacto:** os rótulos do Frontend descrevem atividade aproximada, não desconexão comprovada. **Aceite:** estados documentados no schema; usuário inativo com heartbeat recente não é marcado desconectado; limite aprovado testado por máquina.

### BE-11 — Disponibilizar Tasks atribuídas ao Agent autenticado

**Status:** Pendente. **Prioridade:** P1. **Responsável:** Backend e Agent. **Issue:** funcionalidade adicionada ao Agent pela PR #144; issue Backend específica não identificada. **Evidências:** [tasks.py](../../backend/app/routers/tasks.py), [AppConfig.cs](../../agent/Config/AppConfig.cs), [ApiClient.cs](../../agent/Services/ApiClient.cs).

O Agent chama GET /tasks/my-tasks com token de Agent. O Backend oferece GET /tasks/ para gestor e GET /tasks/{task_id}; não há lista para colaborador autenticado. O caminho my-tasks é interpretado como UUID pela rota de item.

**Trabalho restante:** definir resposta mínima e regra de atribuição; implementar listagem autenticada pelo token do Agent e alinhar o cliente ao caminho/schema aprovados. **Impacto:** o gestor cria e atribui Tasks, mas essa atribuição não chega à bandeja do Agent. **Aceite:** listar somente Tasks atribuídas ao colaborador do token; testar equipe cruzada, lista vazia, token ausente/expirado e token de gestor.

### BE-12 — Persistir TaskId e fornecer analytics reais por Task

**Status:** Parcialmente implementado; analytics de leitura bloqueados por dependência do Backend e decisões de produto. **Prioridade:** P1. **Responsável:** Backend e produto; Agent precisa alinhar a captura/sync. **Issues:** [#157](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157), [#140](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/140) e [#141](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/141). **Evidências:** [models.py](../../backend/app/models.py), [schemas.py](../../backend/app/schemas.py), [activities.py](../../backend/app/routers/activities.py), [dashboard.py](../../backend/app/routers/dashboard.py), [QueueSenderService.cs](../../agent/Services/QueueSenderService.cs), [taskAnalyticsSource.js](../src/features/dashboard/services/taskAnalyticsSource.js), [contracts.js](../src/shared/api/contracts.js).

**Evidência do PR #163 (somente leitura):** `ActivityLog` agora persiste `task_id`, `scope`, `started_at` e `ended_at`; `duration_seconds` é calculado no sync e `captured_at` recebe `ended_at`. Esses campos entram pelo `POST /activities/sync`, que exige token de Agent. A resposta do sync contém somente confirmação/contagens/rejeições, sem os registros. O Agent neste checkout continua enviando `POST /activities/` e não envia `task_id`, `scope`, `started_at` ou `ended_at` por esse fluxo.

| Campo persistido   | Escrita identificada no PR #163                                             | Disponível nos endpoints de leitura consumíveis pelo Frontend                                           |
| ------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `task_id`          | Coluna/FK; campo opcional de `/activities/sync`                             | Não                                                                                                     |
| `scope`            | Coluna; campo obrigatório (`in_scope`/`out_of_scope`) de `/activities/sync` | Não                                                                                                     |
| `started_at`       | Coluna; campo com fuso obrigatório de `/activities/sync`                    | Não                                                                                                     |
| `ended_at`         | Coluna; campo com fuso obrigatório de `/activities/sync`                    | Não; usado para definir `captured_at`                                                                   |
| `duration_seconds` | Calculado como diferença entre `ended_at` e `started_at` no sync            | Só há retorno em evento individual do endpoint Agent legado; o Dashboard agrega por categoria, sem Task |
| `captured_at`      | Definido como `ended_at` nos registros sincronizados                        | Realtime não o retorna; summary não retorna eventos nem Task                                            |

**Disponibilidade pela API:** `GET /activities/realtime` retorna usuário, máquina, processo, título, categoria, inatividade, idade e status; não expõe os seis campos de atividade. `GET /dashboard/summary` expõe segundos agrupados por categoria, sem Task nem eventos. `POST /activities/` devolve `duration_seconds` e `captured_at`, mas aceita token de Agent e não é uma leitura de analytics para o gestor. Não há `GET /dashboard/tasks-summary`, rota de produtividade por Task, nem timeline no router `dashboard.py`.

**Causa e impacto no Frontend:** persistir colunas não as disponibiliza em rotas de leitura. O catálogo de Tasks é real e autenticado, mas resumo, produtividade e timeline permanecem indisponíveis em produção; filtros de Task/data/colaborador não podem produzir analytics reais.

**Contrato esperado para a #157 — proposta a aprovar, não contrato publicado:** `GET /dashboard/tasks-summary?date=AAAA-MM-DD&username=...&task_id=...`; JWT Bearer de gestor, escopo da equipe; data obrigatória, filtros `username` e `task_id` opcionais. Resposta 200 com `{date, timezone, tasks:[{task_id: UUID|null, title, total_seconds, collaborators:[{id: UUID, username, full_name?}]}]}`, segundos inteiros não negativos e timezone IANA explícito. Definir cálculo por intervalos persistidos, dia civil/fuso, regras de `scope`, Task removida/sem eventos e se atividade sem Task entra no resultado. Esperar 401 sem sessão, 422 para filtros inválidos e lista vazia válida quando não houver dados; erros HTTP não devem ser convertidos em vazio.

**Produtividade e timeline:** não há contrato aprovado. Antes de conectar, produto/Backend devem definir o significado de `productive_seconds` (não inferir de `is_idle`), período/filtros, eventos e identificadores estáveis. A forma candidata existente no Frontend para produtividade é `{task_id,title,registered_seconds,productive_seconds}`; a timeline precisa de `task_id` e eventos com identificador, usuário, processo, `captured_at` zonado e duração, além da semântica de `scope`/inatividade.

**Correção sugerida e aceite:** Backend publica schemas/OpenAPI e leituras autenticadas/escopadas; Agent envia os vínculos pela rota de sync; produto aprova semântica temporal e produtividade. Critério de aceite: dados retornados conferem com registros persistidos, filtros são aplicados no servidor, equipe cruzada é isolada e Tasks sem atividade/atividade sem Task seguem regras explícitas. O Frontend permanece sem chamadas de produção até haver rota implementada e contrato validado.

### BE-13 — Definir acesso a Configurações e Categorias

**Status:** Bloqueado por decisão de produto. **Prioridade:** P1. **Responsável:** Produto e Backend. **Issue:** limite identificado durante #131; requisito específico não confirmado. **Evidências:** [config.py](../../backend/app/routers/config.py), [categories.py](../../backend/app/routers/categories.py), [api.js](../src/shared/api/api.js).

As rotas /config/* e /categories/* não exigem token nem têm escopo de gestor. O cliente Frontend envia Bearer para /config/, mas o Backend não o exige. O Frontend não consome /categories/*.

**Trabalho restante:** decidir se configurações/categorias são globais ou por gestor. Se forem por gestor, definir autorização, migração e isolamento; se forem globais, registrar a decisão e manter contrato compatível. **Impacto:** Configurações altera valores globais consultados pelo Agent. **Aceite:** decisão aprovada; testes de acesso sem token e escopo/globalidade conforme política; Frontend e contrato alinhados.

### BE-14 — Fornecer resumo diário de primeiro e último registro

**Status:** Bloqueado por dependência do Backend e decisão de produto. **Prioridade:** P2. **Responsável:** Backend/produto. **Issues/requisitos:** [#157](https://github.com/fabrica-bayarea/TimeTracker-2026-2/issues/157), RF-27 e RF-24. **Evidências:** [dashboard.py](../../backend/app/routers/dashboard.py) não declara GET /dashboard/attendance; [schemas.py](../../backend/app/schemas.py) não tem resposta de jornada; [AttendanceSummary.jsx](../src/features/dashboard/components/AttendanceSummary.jsx) mantém a fonte indisponível em produção; [useAttendanceData.js](../src/features/dashboard/hooks/useAttendanceData.js) é usado pela demonstração.

**Problema e estado atual:** o resumo existente retorna duração por categoria, não os registros inicial e final do dia. A interface contém a tabela de jornada, mas só a disponibiliza quando recebe devApi em desenvolvimento. Não há contrato real de jornada; o Frontend não deriva horários do realtime.

**Contrato esperado pela #157 — proposta a aprovar, não contrato publicado:** `GET /dashboard/attendance?date=AAAA-MM-DD&username=...`; JWT Bearer de gestor e escopo da equipe; `date` obrigatório e `username` opcional. Resposta 200 com `{date, timezone, as_of, users:[{username, first_activity_at, last_activity_at}]}`; timestamps RFC 3339 com fuso explícito, `timezone` IANA, e o par de horários nulo quando não houver registro. Definir se pessoas sem registros são incluídas, datas futuras e semântica de dia civil/fuso. Esperar 401 sem sessão, 422 para data/filtro inválido e lista vazia válida para filtro sem correspondência.

**Causa e trabalho restante:** há registros `captured_at`, mas nenhum endpoint seleciona primeiro/último do dia para o gestor; o resumo atual é agregado por categoria e não substitui essa consulta. Backend deve publicar a rota, filtrar gestor/username e documentar fuso, dia civil, pessoas sem registros e datas futuras; produto confirma que os valores representam registros observados, não ponto formal.

**Impacto no Frontend:** jornada permanece indisponível em produção; o Frontend não infere horários do realtime. **Critérios de aceite:** timestamp representa primeiro/último registro persistido, não entrada/saída nem jornada cumprida; fuso/data civil e usuário sem registro são explícitos; filtro de gestor/username e respostas 401/422 são testados; erro não vira lista vazia.

## Dependências externas que não são tarefas do Backend

| ID anterior                   | Responsável                 | Estado observado                                                                                                                                                                                                                                                       |
| ----------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AG-01 — associação do Agent   | Agent                       | O Agent chama /associate/ com code, username e hostname; o Backend implementa POST /collaborators/associate com association_code, username e machine_name. O Agent aceita access_token. A correção do cliente pertence ao Agent.                                       |
| Agent — captura/sync de Task  | Agent                       | O PR #163 adiciona POST /activities/sync com task_id/scope/started_at/ended_at; o cliente neste checkout ainda envia POST /activities/ e não manda esses campos. A fila e o DTO precisam ser alinhados ao contrato do sync antes de dados de Task chegarem ao Backend. |
| I-02 — homologação real       | Frontend/Backend/Infra      | Não há ambiente e credenciais descartáveis configurados. A ação do Frontend está em [FE-01](PENDENCIAS_FRONTEND.md#fe-01--homologar-sessão-e-operações-de-equipe-com-api-real).                                                                                        |
| PWA — conflito nos requisitos | Produto/requisitos/Frontend | visao.md chama o Dashboard de PWA; responsividade.md afirma que não é instalável e não tem manifest/service worker. A decisão está em [FE-04](PENDENCIAS_FRONTEND.md#fe-04--resolver-o-requisito-conflitante-de-pwa); não é tarefa do Backend.                         |

## Mapeamento dos registros anteriores

- BE-01 e BE-02 anteriores: resolvidos no código local pelo PR #148; removidos da lista ativa. O PR #148 também fecha a Issue #137.
- BE-03 a BE-10: IDs preservados e status reavaliado no código atual; BE-06 recebeu idempotência parcial no PR #163.
- AG-02: consolidado em BE-11.
- AG-03 e I-01: consolidados em BE-06 (idempotência) e BE-12 (TaskId e analytics).
- ANALYTICS-140: consolidado em BE-12 e FE-02.
- DEPLOY-132: consolidado em BE-03.
- GLOBAL-01: preservado como BE-13.
- Proposta de jornada diária: preservada como BE-14, sem promover GET /dashboard/attendance a contrato oficial.
- Propostas GET /dashboard/task-hours e GET /agents/status: mantidas no catálogo candidato abaixo; não são tarefas de produção até aprovação de escopo/uso.

## Outras propostas contratuais não aprovadas

As propostas antigas são contexto para decisões futuras e não estão implementadas no Backend. Não devem ser chamadas pelo cliente de produção sem aprovação e publicação.

| Caminho candidato            | Parâmetros/forma sugerida no documento histórico                                                                          | Estado e decisões pendentes                                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| GET /dashboard/attendance    | date obrigatório, username opcional; date, timezone, as_of e users com username, first_activity_at e last_activity_at     | BE-14; decidir inclusão de pessoas sem registros, dia futuro e semântica do primeiro/último registro                                    |
| GET /dashboard/task-hours    | start_date e end_date inclusivas, username e task_id opcionais; timezone e tasks com task_id, description e total_seconds | Não é consumido pela UI atual; decidir o que conta como duração, limite do intervalo, Tasks sem duração e atividade sem vínculo         |
| GET /agents/status           | username opcional; lista por máquina com username, hostname, last_record_at e connection_status                           | Relacionado a BE-10; last_record_at deveria refletir recebimento do servidor; regra/status e identidade por máquina dependem de decisão |
| GET /dashboard/tasks-summary | date obrigatório; username e task_id opcionais conforme #157; proposta descrita em BE-12                                  | Sem rota Backend ou schema publicado; não chamado pelo cliente de produção                                                              |

Na proposta de GET /agents/status, offline após mais de 900 segundos e unknown sem registro foram valores candidatos, não comportamento vigente. Na proposta de jornada, first_activity_at/last_activity_at são registros capturados, não ponto formal. A duração por Task não deve ser ordenada como ranking nem inferida por categoria.

Os documentos de requisitos consultados definem CA-10, mas não foi encontrado CA-11 nem CA-12 em requisitos/requisitos/ca.md. As menções a esses IDs em registros antigos não foram usadas como aceite vigente; confirmar a fonte oficial se forem necessários.
