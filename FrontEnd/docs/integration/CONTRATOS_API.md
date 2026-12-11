# Contratos da API usados pelo Frontend

Contratos conferidos em 10/12/2026 contra a fachada `src/shared/api/api.js`, os serviços de domínio em `src/shared/api/services/`, `contracts.js`, os validadores agrupados em `src/shared/api/validators/` e os routers/schemas locais do Backend no checkout-base `8174d47061fce04fc3305d4a73ecb53c2c240bfa`. O Frontend não acessa o banco diretamente. Os exemplos abaixo são fictícios e servem para ilustrar formato; não são dados de homologação.

## Convenções

- “Autenticado” indica Bearer JWT de gestor no cliente e dependência de identidade no router do Backend. Isso não prova autorização de um ambiente publicado.
- POST /auth/register e POST /auth/login são públicos. GET /auth/me valida token de gestor.
- GET/PUT /config/ é global no Backend local e não exige autenticação ou escopo. O cliente envia Bearer, mas o header não protege a rota.
- Datas de filtro usam AAAA-MM-DD. Attendance e resumo por Task retornam timezone; VITE_BUSINESS_TIMEZONE precisa coincidir com BUSINESS_TIMEZONE.
- Campos documentados como opcionais aceitam omissão conforme schema; campos nulláveis aceitam null quando indicado. Validadores do Frontend podem exigir o subconjunto utilizado pela interface.
- As rotas analíticas implementadas no Backend são consultadas somente quando a flag correspondente está em 1. As flags vêm desligadas no .env.example.

## Endpoints do Frontend

| Método e caminho             | HTTP (sucesso; erros esperados) | Autenticação/escopo no Backend local        | Parâmetros ou payload                          | Resposta usada            | Consumidor/estado                                                                         |
| ---------------------------- | ------------------------------- | ------------------------------------------- | ---------------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------- |
| POST /auth/register          | 201; 409; 422; 503              | Público                                     | JSON ManagerCreate                             | ManagerOut                | AuthPage; consumido                                                                       |
| POST /auth/login             | 200; 401; 422                   | Público                                     | JSON LoginRequest                              | Token                     | AuthPage; consumido                                                                       |
| GET /auth/me                 | 200; 401; 503                   | Bearer de gestor                            | Sem parâmetro                                  | ManagerProfileOut         | ManagerSession/código de associação; consumido                                            |
| GET /users/                  | 200; 401                        | Bearer de gestor; equipe do gestor          | Sem parâmetros                                 | UserOut[]                 | Dashboard, Colaboradores, Relatórios e Tasks; consumido                                   |
| GET /activities/realtime     | 200; 401                        | Bearer de gestor; equipe do gestor          | Sem parâmetros                                 | RealtimeEntry[]           | Dashboard e Colaboradores; consumido                                                      |
| GET /dashboard/summary       | 200; 401; 422                   | Bearer de gestor; equipe do gestor          | date obrigatório; username opcional            | DailySummaryResponse      | Dashboard; consumido                                                                      |
| GET /dashboard/attendance    | 200; 401; 422                   | Bearer de gestor; equipe do gestor          | date obrigatório; username opcional            | AttendanceResponse        | Dashboard; cliente/Backend presentes, flag 0 por padrão, API externa não homologada       |
| GET /dashboard/tasks-summary | 200; 401; 422                   | Bearer de gestor; equipe do gestor          | date obrigatório; username e task_id opcionais | TaskSummaryResponse       | Dashboard; cliente/Backend presentes, flag 0 por padrão, API externa não homologada       |
| GET /dashboard/export/csv    | 200; 401; 422                   | Bearer de gestor; equipe do gestor          | date obrigatório; username opcional            | CSV, MIME text/csv        | Relatórios; título/conteúdo do PDF não se aplica                                          |
| GET /dashboard/export/pdf    | 200; 401; 422                   | Bearer de gestor; equipe do gestor          | date obrigatório; username opcional            | PDF, MIME application/pdf | Relatórios; título/descrição do PDF corrigidos no código local, homologação real pendente |
| GET /config/                 | 200                             | Sem autenticação ou escopo no Backend atual | Sem parâmetros                                 | SystemSettingsOut         | Configurações; leitura consumida                                                          |
| PUT /config/                 | 200; 422                        | Sem autenticação ou escopo no Backend atual | SystemSettingsUpdate                           | SystemSettingsOut         | Configurações; UI e cliente somente gravam com opt-in; risco externo permanece            |
| GET /tasks/                  | 200; 401                        | Bearer de gestor; Tasks do gestor           | Sem parâmetros                                 | TaskResponse[]            | Tasks e filtro analítico; consumido                                                       |
| GET /tasks/{task_id}         | 200; 401; 404; 422              | Bearer de gestor; item do gestor            | task_id UUID no path                           | TaskResponse              | Método existente no cliente; detalhe pode ser chamado fora da tela principal              |
| POST /tasks/                 | 201; 401; 422                   | Bearer de gestor; valida equipe             | TaskCreate                                     | TaskResponse              | Tasks; consumido                                                                          |
| PUT /tasks/{task_id}         | 200; 401; 404; 422              | Bearer de gestor; valida item/equipe        | task_id UUID; TaskUpdate parcial               | TaskResponse              | Tasks; consumido                                                                          |
| DELETE /tasks/{task_id}      | 204; 401; 404; 422              | Bearer de gestor                            | task_id UUID                                   | Sem corpo                 | Tasks; consumido                                                                          |

Os códigos listados são respostas de sucesso e erros esperados documentados ou gerados por autenticação/validação nas rotas locais. Um erro 5xx inesperado pode ocorrer por falha de serviço ou infraestrutura e não é um contrato de resposta funcional. Parâmetros de query e UUIDs inválidos normalmente resultam em 422.

## Autenticação e perfil do gestor

Cadastro e login usam {email, password}. O schema de cadastro normaliza email e exige senha com pelo menos oito caracteres, limitada pelo máximo em bytes UTF-8 configurado no Backend. Cadastro retorna id UUID, email e created_at, mas não inicia sessão. Login devolve access_token, token_type e expires_in; o Frontend valida o formato do JWT e chama /auth/me antes de estabelecer a identidade.

Exemplo fictício de requisição:

    {
      "email": "gestor@example.invalid",
      "password": "Exemplo-ficticio-123"
    }

Exemplo de resposta de login, com token ilustrativo não utilizável:

    {
      "access_token": "token.jwt.ficticio",
      "token_type": "bearer",
      "expires_in": 3600
    }

ManagerProfileOut inclui id, email, created_at e association_code como string de seis dígitos. A string preserva zeros à esquerda. O Frontend não usa token do Agent.

| Endpoint            | Códigos relevantes                                                                 |
| ------------------- | ---------------------------------------------------------------------------------- |
| POST /auth/register | 201; 409 quando email já cadastrado; 422 para corpo inválido                       |
| POST /auth/login    | 200; 401 para credenciais inválidas; 422 para corpo inválido                       |
| GET /auth/me        | 200; 401 para token inválido/expirado; 503 se não puder obter código de associação |

## Colaboradores, realtime e resumo diário

GET /users/ não aceita filtros no cliente; retorna os usuários vinculados ao gestor autenticado. Campos usados incluem id UUID, username, full_name opcional/nulo, department opcional/nulo e created_at.

GET /activities/realtime retorna uma entrada por colaborador com username, hostname, process_name, window_title nulo ou texto, category nula ou texto, is_idle, seconds_since_last_activity não negativo e status: online, ausente ou offline. O servidor fornece status e limite operacional. Sem uma entrada, o Frontend apresenta “Sem dados”; não converte esse caso em offline.

GET /dashboard/summary?date=AAAA-MM-DD&username=... devolve {date, users:[...]}. Cada usuário tem username, total_seconds e by_category; cada categoria tem category, total_seconds e color opcional. Este resumo não inclui intervalo, jornada nem produtividade por Task. O dia civil depende do fuso de negócio configurado no Backend.

Status comuns: 200; 401 sem sessão válida; 422 para filtro inválido. Erros de serviço podem retornar 5xx.

## Attendance

GET /dashboard/attendance?date=AAAA-MM-DD&username=... é autenticado. date é obrigatório e username opcional. A resposta inclui date, timezone IANA, as_of e users. Cada usuário tem username, first_activity_at e last_activity_at, ambos string de data/hora com offset ou null quando não há registros.

Exemplo fictício:

    {
      "date": "2026-12-10",
      "timezone": "America/Sao_Paulo",
      "as_of": "2026-12-10T16:00:00-03:00",
      "users": [
        {
          "username": "ana",
          "first_activity_at": "2026-12-10T09:02:00-03:00",
          "last_activity_at": "2026-12-10T15:58:00-03:00"
        },
        {
          "username": "bia",
          "first_activity_at": null,
          "last_activity_at": null
        }
      ]
    }

O cliente valida o schema, a data, o username filtrado e a coincidência do fuso. Os timestamps são registros observados; não representam entrada, saída, jornada contratual ou confirmação de trabalho.

## Resumo por Task

GET /dashboard/tasks-summary?date=AAAA-MM-DD&username=...&task_id=... é autenticado. date é obrigatório; username e task_id são opcionais. task_id deve ser UUID válido. A resposta é {date, timezone, tasks:[...]}; cada linha contém task_id UUID ou null, title, total_seconds e collaborators. task_id null representa atividade geral não vinculada. Cada colaborador tem id UUID, username e full_name opcional/nulo.

Exemplo fictício:

    {
      "date": "2026-12-10",
      "timezone": "America/Sao_Paulo",
      "tasks": [
        {
          "task_id": "6e7b94da-5651-46a0-bf28-fcb8f4f14c04",
          "title": "Revisar cadastro",
          "total_seconds": 7200,
          "collaborators": [
            {
              "id": "d94f79a0-c004-4bd7-96ad-56349772879c",
              "username": "ana",
              "full_name": null
            }
          ]
        },
        {
          "task_id": null,
          "title": "Sem Task / Atividades Gerais",
          "total_seconds": 600,
          "collaborators": []
        }
      ]
    }

total_seconds representa duração registrada segundo a agregação do Backend. Não é tempo produtivo nem medida de desempenho. O cliente valida data, fuso e compatibilidade com os filtros. A rota existe localmente; habilite somente em ambiente autorizado e validado.

## CRUD de Tasks

TaskCreate exige title (texto não vazio após trim, máximo 200 caracteres); description é opcional/nula, máximo 5.000 caracteres; collaborator_ids é lista opcional de UUIDs, até 500 itens, padrão vazio. Descrição em branco vira null. O Backend valida que cada ID pertença à equipe; uma atribuição inválida faz a operação falhar.

Exemplo fictício de criação:

    {
      "title": "Revisar cadastro",
      "description": "Exemplo de descrição.",
      "collaborator_ids": [
        "d94f79a0-c004-4bd7-96ad-56349772879c"
      ]
    }

TaskResponse inclui id, title, description nula ou texto, collaborators, created_at e updated_at. Cada colaborador inclui id, username e full_name nulo ou texto.

TaskUpdate é parcial. Campos omitidos ficam como estão; collaborator_ids enviado como [] remove todas as atribuições. O schema não aceita collaborator_ids nulo. title não pode ser nulo/vazio.

| Endpoint                | Códigos relevantes                                                            |
| ----------------------- | ----------------------------------------------------------------------------- |
| GET /tasks/             | 200; 401                                                                      |
| GET /tasks/{task_id}    | 200; 401; 404 para item inexistente ou fora do escopo; 422 para UUID inválido |
| POST /tasks/            | 201; 401; 422 para payload, UUID ou colaboradores fora do escopo              |
| PUT /tasks/{task_id}    | 200; 401; 404; 422                                                            |
| DELETE /tasks/{task_id} | 204; 401; 404; 422                                                            |

## Configurações

GET e PUT /config/ usam SystemSettings com capture_interval_seconds e idle_timeout_seconds, inteiros maiores ou iguais a 1; resposta também pode incluir updated_at nulo. O schema atual não define máximo. Exemplo fictício:

    {
      "capture_interval_seconds": 10,
      "idle_timeout_seconds": 300
    }

O router local não exige JWT nem escopa os valores por gestor. O cliente inclui Bearer quando há sessão, mas VITE_ENABLE_SETTINGS_WRITES=1 é somente uma trava operacional no bundle. A gravação deve ficar desabilitada fora de ambiente isolado e autorizado. O Frontend não valida se esses valores foram efetivamente aplicados ao comportamento do Agent/realtime.

## Exportações CSV e PDF

GET /dashboard/export/csv?date=AAAA-MM-DD&username=... e /dashboard/export/pdf usam o filtro diário do resumo e Bearer de gestor. A resposta é um arquivo, não JSON: text/csv e application/pdf, respectivamente. A interface valida sucesso HTTP e MIME antes de gerar download; o nome do arquivo é local.

CSV possui colunas de usuário, categoria e segundos registrados. O Backend executa a sanitização básica contra fórmula CSV. PDF apresenta resumo diário por colaborador e categoria, com título local atual “Resumo diario por colaborador e categoria - {date}” e descrição “Tempo registrado no dia (horas), por colaborador e categoria.” O código está corrigido no checkout; testes locais e validação real do conteúdo/exportação são evidências diferentes. A classificação residual de BE-08 está em [Pendências Backend](../management/PENDENCIAS_BACKEND.md#be-08--corrigir-segurança-e-semântica-das-exportações).

## Erros, cancelamento e validação

O cliente central aplica timeout de 15 segundos, AbortController, autenticação Bearer quando requerida e validadores de formato. Status 401 na sessão atual termina a sessão; 403 permanece falta de permissão. Mensagens visíveis são normalizadas; o texto bruto do servidor não é apresentado como mensagem.

O cliente valida UUIDs e payloads de Task antes de enviar e valida respostas de JSON relevantes. JSON inválido, MIME inesperado, erro de rede, timeout e cancelamento têm tipos distintos. Respostas de sucesso associadas a token anterior são descartadas. Cancelamento no navegador não desfaz mutação já confirmada no Backend.

## Rotas demonstrativas e fora do consumo web

O diretório src/dev-mocks contém fixtures MSW para testar apresentação. /dashboard/task-hours e /agents/status são somente rotas de demonstração, não endpoints consumidos pelo cliente de produção. /categories/* existe no Backend, mas não é consumido pelo Frontend. Endpoints de associação, coleta, sync e tasks/my-tasks pertencem ao Agent e não são chamados pela interface web.

As propostas históricas de CRUD e associação foram substituídas pelos caminhos atuais descritos neste documento. Não use dados MSW como evidência de API, persistência, produtividade ou autorização.
