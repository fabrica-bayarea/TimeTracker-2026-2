# Contratos da API usados pelo Frontend

Este documento foi revalidado em **10/12/2026** contra o Backend local, branch `main`, commit inicial `688c03fcc36ae850269c273b4ead4d27a33ea30f`. As notas de datas anteriores são históricas. Consulte [Atualização de analytics](ATUALIZACAO_ANALYTICS.md) e [Relatório de homologação](RELATORIO_HOMOLOGACAO_FRONTEND.md) para resultados desta execução.

## Convenções

- “Backend implementado” significa que a rota está declarada no código atual do checkout.
- “Consumido” indica que api.js chama essa rota em produção. Chamadas do cliente MSW não contam como integração de produção.
- O cliente valida formatos relevantes em validators.js e envia Bearer nas operações marcadas como autenticadas.
- `VITE_API_URL` vazio usa `http://localhost:8000` em desenvolvimento e same-origin no build de produção. Um valor configurado pode ser uma URL HTTP(S) absoluta sem credenciais, query ou fragmento, ou um caminho iniciado por `/`; configuração inválida gera erro local antes de enviar `fetch`. Barras finais são removidas. Em uma página HTTPS, uma base HTTP é bloqueada antes da requisição para evitar mixed content; API HTTP permanece disponível em desenvolvimento local HTTP.
- `VITE_BUSINESS_TIMEZONE` deve corresponder a `BUSINESS_TIMEZONE` no Backend. O padrão é `America/Sao_Paulo`; o Frontend valida fusos IANA antes de montar a aplicação e compara o valor com o timezone de Attendance e TaskSummary.
- As rotas privadas de gestores validam JWT/audiência e escopam usuários, atividades, resumo, exportações e Tasks pelo gestor. Isso foi implementado localmente pelo PR #148, mas não foi homologado contra ambiente real nesta auditoria.
- `/config/*` é uma exceção: o cliente envia Bearer, mas os routers atuais do Backend não exigem token nem escopam a configuração. A UI mantém PUT desabilitado por padrão; `VITE_ENABLE_SETTINGS_WRITES=1` é opt-in operacional para ambiente autorizado e não substitui autorização do servidor.

## Endpoints consumidos

| Método e caminho             | Autenticação no Backend            | Parâmetros/payload                                               | Resposta validada                                                     | Consumidor                                  | Estado                                                               |
| ---------------------------- | ---------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------- |
| POST /auth/register          | Pública                            | JSON {email, password}                                           | ManagerOut: id, email, created_at                                     | AuthPage                                    | Backend implementado; consumido                                      |
| POST /auth/login             | Pública                            | JSON {email, password}                                           | Token: access_token, token_type, expires_in                           | AuthPage                                    | Backend implementado; consumido                                      |
| GET /auth/me                 | Bearer de gestor                   | Sem parâmetros                                                   | Perfil do gestor, incluindo association_code de 6 dígitos             | ManagerSession, código de associação        | Backend implementado; consumido                                      |
| GET /users/                  | Bearer de gestor                   | Sem parâmetros                                                   | Lista de UserOut; uso em Tasks exige UUID, username e full_name       | Dashboard, Colaboradores, Relatórios, Tasks | Backend implementado; gestor-escopado                                |
| GET /activities/realtime     | Bearer de gestor                   | Sem parâmetros                                                   | Lista de RealtimeEntry                                                | Dashboard, Colaboradores                    | Backend implementado; gestor-escopado                                |
| GET /dashboard/summary       | Bearer de gestor                   | date obrigatório; username opcional                              | DailySummaryResponse: date e usuários com total_seconds e by_category | Dashboard                                   | Backend implementado; gestor-escopado                                |
| GET /dashboard/tasks-summary | Bearer de gestor                   | date obrigatório; username e task_id opcionais                   | TaskSummaryResponse; validado por validTaskSummary                    | Dashboard                                   | Backend e cliente integrados; flag por ambiente; API real pendente   |
| GET /dashboard/attendance    | Bearer de gestor                   | date obrigatório; username opcional                              | AttendanceResponse; validado por validAttendance                      | Dashboard                                   | Backend e cliente integrados; flag por ambiente; API real pendente   |
| GET /dashboard/export/csv    | Bearer de gestor                   | date obrigatório; username opcional                              | CSV, MIME text/csv                                                    | Relatórios                                  | Backend implementado; gestor-escopado; sanitização básica no Backend |
| GET /dashboard/export/pdf    | Bearer de gestor                   | date obrigatório; username opcional                              | PDF, MIME application/pdf                                             | Relatórios                                  | Backend implementado; gestor-escopado; título requer ajuste BE-08    |
| GET /config/                 | Rota atual sem autenticação/escopo | Sem parâmetros                                                   | SystemSettingsOut                                                     | Configurações                               | Backend implementado globalmente; cliente envia Bearer               |
| PUT /config/                 | Rota atual sem autenticação/escopo | JSON com capture_interval_seconds e idle_timeout_seconds         | SystemSettingsOut                                                     | Configurações                               | Backend implementado globalmente; cliente envia Bearer               |
| GET /tasks/                  | Bearer de gestor                   | Sem parâmetros                                                   | Lista de TaskResponse                                                 | Tasks, filtro por Task no Dashboard         | Backend implementado; gestor-escopado                                |
| GET /tasks/{task_id}         | Bearer de gestor                   | UUID no caminho                                                  | TaskResponse                                                          | Cliente api.getTask                         | Backend implementado; gestor-escopado                                |
| POST /tasks/                 | Bearer de gestor                   | TaskCreate: title, description opcional, collaborator_ids UUID[] | TaskResponse; HTTP 201                                                | Tela de Tasks                               | Backend implementado; gestor-escopado                                |
| PUT /tasks/{task_id}         | Bearer de gestor                   | TaskUpdate parcial: title, description, collaborator_ids         | TaskResponse                                                          | Tela de Tasks                               | Backend implementado; gestor-escopado                                |
| DELETE /tasks/{task_id}      | Bearer de gestor                   | UUID no caminho                                                  | HTTP 204 sem corpo                                                    | Tela de Tasks                               | Backend implementado; gestor-escopado                                |

## Payloads e respostas relevantes

### Autenticação do gestor

Cadastro e login recebem email e password em JSON. O Backend normaliza email; a senha de cadastro deve ter ao menos 8 caracteres e obedecer ao limite em bytes do schema. Cadastro retorna somente o perfil básico; não cria sessão no Frontend. Login retorna access_token, token_type e expires_in. O Frontend valida /auth/me antes de considerar a sessão pronta.

GET /auth/me exige JWT de gestor e inclui association_code como string de seis dígitos. A string preserva zeros à esquerda. Os tokens de gestor e Agent têm audiências diferentes; o Frontend web não usa token de Agent.

### Equipe e atividade

GET /users/ retorna colaboradores filtrados pela identidade do gestor. O Frontend valida os registros usados em Tasks por UUID; uma resposta inválida ou sem consulta autenticada bloqueia a seleção para evitar atribuições arbitrárias.

GET /activities/realtime não recebe filtros. RealtimeEntry contém username, hostname, process_name, window_title, category, is_idle, seconds_since_last_activity e status (`online`, `ausente`, `offline`). Conforme o PR #167, inatividade não equivale automaticamente a offline; o servidor classifica status com limites fixos de 300 e 900 segundos. O valor representa atividade aproximada e não confirma conexão da máquina. Aplicar os limites configurados segue pendente da issue #156.

`POST /activities/` aceita atividade avulsa com vínculo opcional de Task quando `task_id` é enviado. `POST /activities/sync`, autenticado por token de Agent, também aceita lotes com `task_id?`, `scope`, `started_at` e `ended_at`; o Backend calcula `duration_seconds`, define `captured_at` como `ended_at` e confirma IDs/quantidades. `GET /activities/realtime` não expõe histórico e `/dashboard/summary` agrega por categoria. O Agent deste checkout usa a rota avulsa, mas `ActivityLogCreateDto` não declara `TaskId`; a integração Agent → Backend → Dashboard ainda não está homologada.

GET /dashboard/summary exige `date` no formato AAAA-MM-DD e aceita `username` opcional. A resposta contém total diário e categorias, não Task, jornada nem período arbitrário. O dia civil é definido pelo `BUSINESS_TIMEZONE` do Backend, com padrão `America/Sao_Paulo`; `VITE_BUSINESS_TIMEZONE` deve corresponder a ele. Não agrupe por dia UTC.

### Tasks

TaskCreate usa `title` (máximo 200), `description` opcional/nula (máximo 5.000) e `collaborator_ids` (lista de até 500 UUIDs da equipe). Título é limpo e não pode ficar vazio; descrição em branco vira nula. TaskUpdate é parcial; `collaborator_ids` omitido preserva atribuições e lista vazia remove todas. A resposta inclui id, title, description, collaborators, created_at e updated_at.

As rotas ocultam Tasks de outros gestores. O Backend valida que cada colaborador pertença à equipe autenticada; se um UUID for inválido ou de outra equipe, a mutação inteira é recusada. DELETE retorna 204. O Frontend valida UUID, payload, resposta e corpo vazio do DELETE.

### Configurações e categorias

SystemSettingsOut contém `capture_interval_seconds` e `idle_timeout_seconds`. GET/PUT `/config/` é global e não usa dependência de gestor no Backend atual. O cliente inclui Bearer, mas isso não torna a rota protegida. A interface é somente leitura por padrão; opt-in `VITE_ENABLE_SETTINGS_WRITES=1` habilita PUT apenas em build de ambiente autorizado. O limite salvo ainda não governa a classificação realtime (BE-05).

O Backend declara rotas /categories/*, mas o Frontend de produção não as consome. Sua política atual de autenticação/escopo está em [BE-13](PENDENCIAS_BACKEND.md#be-13--definir-acesso-a-configurações-e-categorias).

### Exportações

CSV devolve as colunas username, category e total_seconds; PDF apresenta total por usuário e categorias. Ambos reutilizam o resumo diário escopado pelo gestor. A UI verifica status, MIME e resposta não vazia. O Backend tem sanitização básica contra Formula Injection no CSV; essa responsabilidade permanece no servidor. O título do PDF ainda requer ajuste em [BE-08](PENDENCIAS_BACKEND.md#be-08--corrigir-segurança-e-semântica-das-exportações).

## Erros e validação no cliente

O cliente mapeia falhas HTTP comuns para mensagens seguras e preserva status/detalhes em ApiError sem exibir texto cru do servidor. 401 em chamada autenticada notifica o encerramento somente quando o token usado ainda pertence à sessão atual; respostas de sucesso de tokens anteriores são descartadas. 403 não é tratado como token expirado. 400/422 indicam entrada inválida; 404 recurso ausente ou não acessível; 409 conflito; 429 muitas requisições; 5xx indisponibilidade do serviço.

As respostas de JSON passam por validadores de formato. Chamadas têm timeout, AbortController e tratamento separado para cancelamento, timeout, falha de rede, JSON inválido e resposta incompatível. Exportações validam content-type e leem Blob. A validação de cliente não substitui teste de autorização ou persistência no servidor.

## Demonstrações e propostas

As respostas de jornada e resumo por Task dos arquivos `dev-mocks/client.js` e `handlers.js` são fixtures de desenvolvimento. O cliente de produção também oferece as rotas autenticadas listadas acima; as flags independentes definem se o Dashboard as solicita. Os demais caminhos abaixo continuam exclusivamente demonstrativos:

| Caminho candidato            | Uso de desenvolvimento                           | Situação do Backend                                                     |
| ---------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------- |
| GET /dashboard/tasks-summary | Retorna resumo simulado vazio; filtros validados | Implementado no Backend; uso real depende da flag e homologação externa |
| GET /dashboard/attendance    | Exercita estados de presença com fixtures        | Implementado no Backend; uso real depende da flag e homologação externa |
| GET /dashboard/task-hours    | Exercita schema de horas com lista vazia         | Não implementado                                                        |
| GET /agents/status           | Demonstra estados fixos de Agent                 | Não implementado                                                        |

As respostas MSW exercitam estados da interface, não produtividade, presença, persistência nem integração real. Consulte os contratos efetivos abaixo para distinguir fixtures de chamadas reais.

### Analytics implementados no Backend

As duas rotas estão declaradas em `backend/app/routers/dashboard.py`, com schemas em `backend/app/schemas.py` e filtros escopados pelo gestor em `backend/app/crud.py`. O cliente aplica Bearer, validação estrita, filtros e cancelamento. Flags desligadas não alteram autenticação/autorização. As respostas descritas foram comparadas ao Backend local; ainda não houve homologação contra serviço implantado.

- **GET /dashboard/attendance?date=AAAA-MM-DD&username=...**: `api.attendance(date, username, signal)` envia Bearer e valida `validAttendance`, incluindo fuso IANA, data e username. Resposta `{date, timezone, as_of, users:[{username, first_activity_at, last_activity_at}]}`; pessoas sem registros aparecem com ambos os horários nulos. Os timestamps são apresentados pelo fuso retornado pela API, que precisa corresponder a `VITE_BUSINESS_TIMEZONE`. Primeiro/último `captured_at` são registros observados, não início/fim formal da jornada. `VITE_ENABLE_ATTENDANCE=1` habilita a consulta.
- **GET /dashboard/tasks-summary?date=AAAA-MM-DD&username=...&task_id=...**: `api.taskSummary(date, username, taskId, signal)` envia Bearer de gestor e valida `validTaskSummary`, fuso, data, Task e colaboradores em relação aos filtros. Resposta `{date, timezone, tasks:[{task_id, title, total_seconds, collaborators}]}`. `total_seconds` representa a soma de duração registrada; `task_id: null` representa atividade geral. Colaboradores são informativos e não multiplicam o total. O Backend usa o dia civil definido por `BUSINESS_TIMEZONE`, ordenação alfabética e atividades gerais ao final; não há ranking. `VITE_ENABLE_TASK_ANALYTICS=1` habilita a consulta.
- **GET /dashboard/task-hours?start_date=...&end_date=...&username=...&task_id=...**: sugestão histórica de intervalo inclusivo, timezone e tasks com task_id, description e total_seconds; sem ordenação por produtividade ou ranking. O limite de datas, quais eventos contam como duração, Tasks sem registros e eventos sem task_id permanecem decisões de produto/Backend.
- **GET /agents/status?username=...**: sugestão de lista por máquina com username, hostname, last_record_at e connection_status. offline após mais de 900 segundos era uma hipótese da proposta, dependente de instante de recebimento do servidor; não é regra implementada.

Produtividade por Task e timeline não têm rotas/leitura aprovadas. Os componentes apresentam a dependência sem chamar endpoints fictícios. `productive_seconds` exige regra explícita; não é derivado de `is_idle`. O Backend aceita `task_id` também em `POST /activities/`, mas o DTO atual do Agent não o envia; a alteração cabe à equipe do Agent. Veja [Pendências Backend](PENDENCIAS_BACKEND.md#dependências-externas-que-não-são-tarefas-do-backend).

As propostas antigas de CRUD autenticado e de associação foram substituídas pelos contratos atuais /tasks/* e POST /collaborators/associate. GET /auth/association-code e POST /associate/ não são rotas atuais do Backend.
