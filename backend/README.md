# Time Tracker — Backend (FastAPI)

Backend do projeto Time Tracker, conforme o SRS v1.0.0 (seções 6 e 7).

## Rodando com Docker (recomendado — RNF06)

```bash
cp .env.example .env   # preencha JWT_SECRET_KEY (obrigatória) e as senhas
docker compose up --build
```

- API: http://localhost:8000
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- OpenAPI JSON: http://localhost:8000/openapi.json

O serviço `seed` roda sozinho depois que a API fica saudável (a API cria as
tabelas primeiro). Para repetir o seed:

```bash
docker compose run --rm seed
```

O `docker compose up` recusa iniciar sem `JWT_SECRET_KEY`, `DATABASE_URL` e as
variáveis do Postgres no `.env`. A `JWT_SECRET_KEY` precisa ser **fixa**:
trocá-la invalida os tokens já emitidos. O banco só é publicado em
`127.0.0.1:5432` (não na rede) e a API tem healthcheck (`GET /`).

## Rodando localmente (sem Docker)

```bash
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Suba um Postgres local e ajuste DATABASE_URL (veja .env.example)
export DATABASE_URL=postgresql://timetracker:timetracker@localhost:5432/timetracker
# Obrigatória (a API não inicia sem ela); mantenha a mesma entre reinícios
export JWT_SECRET_KEY=$(python -c "import secrets; print(secrets.token_urlsafe(64))")

python seed.py
uvicorn app.main:app --reload
```

## CORS e publicação com HTTPS

O navegador só deixa o Dashboard chamar a API se a origem dele estiver em
`CORS_ALLOWED_ORIGINS` (veja `.env.example`):

```bash
# origens separadas por vírgula: esquema://host[:porta], sem barra final nem caminho
CORS_ALLOWED_ORIGINS=https://dashboard.exemplo.com
```

- **Vazio**: vale só o desenvolvimento local (`http://localhost` e `http://127.0.0.1` nas portas 5173 e 4173), que é onde a suíte E2E do Dashboard roda.
- **Curinga `*` não é aceito**, porque a API responde com credenciais; um valor com curinga ou mal formado impede a API de iniciar, com mensagem clara.
- Para as origens listadas, o preflight `OPTIONS` com `Authorization` é aceito; para as demais, recusado (400) e sem cabeçalhos CORS.
- Para publicar: aponte o túnel (Cloudflare Tunnel, ngrok) ou o proxy reverso com TLS para a porta 8000 da API, coloque a origem **HTTPS** do Dashboard em `CORS_ALLOWED_ORIGINS` e gere o Frontend com `VITE_API_URL` apontando para a URL HTTPS da API (o Dashboard em HTTPS recusa uma API em HTTP).
- Atrás de um túnel ou proxy, todos os clientes chegam com o mesmo IP, e o limite de tentativas inválidas de `POST /associate/` conta por IP: as falhas de um cliente passam a valer para todos.
- Para homologação use somente banco e contas descartáveis.

## Estrutura do projeto

```
app/
  main.py          # cria o app FastAPI, inclui routers, configura Swagger
  cors.py          # origens do CORS (CORS_ALLOWED_ORIGINS)
  database.py      # engine/session SQLAlchemy
  models.py        # entidades: User, Manager, Category, CategorizationRule, ActivityLog, SystemSettings
  schemas.py       # schemas Pydantic (request/response)
  crud.py          # lógica de acesso a dados + motor de categorização (RF07)
  security.py      # hash de senha (bcrypt), JWT (gestor e agente) e dependência get_current_manager
  rate_limit.py    # limite de tentativas inválidas do código de associação
  routers/
    auth.py        # POST /auth/register, POST /auth/login, GET /auth/me (RF-02)
    activities.py  # POST /activities (RF01/RF02), POST /activities/sync (RF-13/RF-19) e GET /activities/realtime (RF09)
    dashboard.py   # GET /dashboard/summary (RF10), /tasks-summary, /attendance e exportações CSV/PDF (RF11)
    categories.py  # categorias e regras de categorização (RF07/RF08)
    config.py      # GET/PUT /config (RF06 - config remota do agente)
    users.py       # listagem de colaboradores e POST /collaborators/associate e /associate/ (RF-04)
seed.py            # popula categorias/regras/config padrão
tests/             # testes automatizados (pytest)
```

## Endpoints principais

| Método | Rota | Descrição | RF |
|---|---|---|---|
| POST | `/auth/register` | Cria a conta do gestor (e-mail e senha) | RF-02 |
| POST | `/auth/login` | Login do gestor; retorna token JWT | RF-02 |
| GET | `/auth/me` | Gestor autenticado e seu código de associação (rota protegida) | RF-02, RF-03 |
| POST | `/collaborators/associate` | Agente associa o colaborador ao gestor pelo código de 6 dígitos e recebe o token do Agente | RF-01, RF-04 |
| POST | `/associate/` | Mesma associação, na rota e com os campos (`code`, `hostname`) que o Agente usa | RF-01, RF-04 |
| GET | `/tasks/my-tasks` | Agente lista as tasks atribuídas a ele | RF-07 |
| POST | `/activities/` | Agente envia leitura da janela ativa | RF01, RF02, RF05 |
| POST | `/activities/sync` | Agente sincroniza um lote de atividades (autenticado e idempotente) | RF-13, RF-19 |
| GET | `/activities/realtime` | Painel em tempo real | RF09 |
| GET | `/dashboard/summary?date=` | Sumário diário por categoria | RF10 |
| GET | `/dashboard/tasks-summary?date=` | Tempo registrado por task (filtros `username`, `task_id`) | RF-27 |
| GET | `/dashboard/attendance?date=` | Primeiro e último registro do dia por colaborador | RF-27 |
| GET | `/dashboard/export/csv` | Exporta relatório em CSV | RF11 |
| GET | `/dashboard/export/pdf` | Exporta relatório em PDF | RF11 |
| GET/POST | `/categories/` | Lista/cria categorias | RF07 |
| GET/POST/PUT/DELETE | `/categories/rules` | Regras de palavra-chave | RF07, RF08 |
| GET/PUT | `/config/` | Intervalo de captura e tempo de inatividade | RF06 |
| GET | `/users/` | Lista colaboradores | RF05 |

## Autenticação do gestor (JWT)

Variáveis de ambiente (veja `.env.example`):

| Variável | Padrão | Descrição |
|---|---|---|
| `JWT_SECRET_KEY` | *(obrigatória)* | Chave de assinatura dos tokens, mínimo de 32 caracteres. Gere com `python -c "import secrets; print(secrets.token_urlsafe(64))"`. **Sem ela a API não inicia.** Mantenha a mesma chave entre reinicializações: trocá-la invalida todos os tokens (gestores e Agentes). |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Validade do token de acesso, em minutos. |
| `AGENT_TOKEN_EXPIRE_MINUTES` | `525600` (365 dias) | Validade do token do Agente Desktop, em minutos. |

### Contrato (para o Frontend)

```http
POST /auth/register   {"email": "gestor@empresa.com", "password": "mínimo 8 caracteres"}
→ 201 {"id": "<uuid>", "email": "gestor@empresa.com", "created_at": "..."}
→ 409 e-mail já cadastrado · 422 dados inválidos

POST /auth/login      {"email": "gestor@empresa.com", "password": "..."}
→ 200 {"access_token": "<jwt>", "token_type": "bearer", "expires_in": 3600}
→ 401 {"detail": "E-mail ou senha inválidos."}   (mensagem igual para e-mail inexistente e senha errada)

GET /auth/me          Authorization: Bearer <jwt>
→ 200 {"id": "...", "email": "...", "created_at": "...", "association_code": "048215"}
→ 401 token ausente, inválido ou expirado
→ 503 não foi possível gerar o código de associação (muito improvável; tente de novo)
```

- `association_code` é o código de **6 dígitos** (string, com zeros à esquerda) que o colaborador informa no Agente. É gerado no cadastro, único no sistema e **não muda** entre logins. Cada gestor só enxerga o próprio código.
- O `POST /auth/register` **não** devolve o código; o Dashboard o obtém em `GET /auth/me` após o login.
- Bancos criados antes desta funcionalidade são atualizados na inicialização (`schema_upgrades.py`): a coluna é adicionada e cada gestor existente recebe um código único.

- O corpo do login é **JSON** (não `x-www-form-urlencoded`).
- E-mails são normalizados para minúsculas e domínios reservados (`.test`, `.local`, `localhost`) são recusados com `422`; a senha tem no máximo 72 bytes (limite do bcrypt).
- O token **não é renovado**: ao expirar (`401`), o gestor precisa fazer login novamente.
- Erros `422` em campos de senha não devolvem o valor enviado.
- No Swagger (`/docs`), use **Authorize** e cole o `access_token` para testar rotas protegidas.

### Associação do colaborador (Agente Desktop)

```http
POST /collaborators/associate   (sem autenticação)
{"association_code": "048215", "username": "joao", "machine_name": "PC-JOAO-01"}
→ 200 {"access_token": "<jwt>", "token_type": "bearer", "expires_in": 31536000,
       "collaborator_id": "<uuid>", "username": "joao", "machine_name": "PC-JOAO-01",
       "manager_id": "<uuid>", "already_associated": false}
→ 404 código inexistente (nada é gravado e nenhum token é emitido)
→ 409 colaborador já pertence a outro gestor (o vínculo não é transferido)
→ 422 formato inválido (código com 6 dígitos; usuário e máquina obrigatórios)
→ 429 muitas tentativas inválidas da mesma origem (cabeçalho Retry-After)
```

O Agente Desktop usa **`POST /associate/`** com `{"code": "048215", "username": "joao", "hostname": "PC-JOAO-01"}`. Ela é a mesma operação de `/collaborators/associate`: mesma lógica, mesmas respostas e **o mesmo limite de tentativas** (as falhas de uma rota contam para a outra). Em ambas, `code` vale como `association_code` e `hostname` como `machine_name`; enviar o nome canônico e o alias com valores diferentes responde 422.

- É **idempotente**: repetir com o mesmo gestor responde 200 com `already_associated: true`, atualiza `machine_name` e emite um novo token.
- O colaborador é identificado por `username` (único). O token do Agente tem audiência própria (`time-tracker:agent`) e **não** vale como sessão de gestor, nem o contrário.
- Após 10 tentativas com código inexistente em 15 minutos, a origem recebe 429. O contador é por processo e usa o IP da conexão; atrás de proxy/túnel, configure o proxy para repassar o IP real (ex.: `uvicorn --proxy-headers`).
- O token do Agente só vale em `POST /activities/`, `POST /activities/sync` e `GET /tasks/my-tasks` (veja "Quem acessa o quê").

### Sincronização de atividades (`POST /activities/sync`)

Rota do Agente para enviar os registros pendentes do JSON local (RF-18/RF-19). Exige o token do Agente; sem ele (ou com token de gestor, expirado ou de colaborador sem gestor) responde **401** e nada é gravado.

```
POST /activities/sync
Authorization: Bearer <token do Agente>
{"activities": [{
  "client_id": "<uuid do registro no JSON local>",
  "hostname": "PC-JOAO-01", "process_name": "code.exe",
  "window_title": null, "task_id": "<uuid da task ou null>",
  "scope": "in_scope",                       // ou "out_of_scope"
  "started_at": "2026-11-20T13:00:00Z",      // com fuso horário
  "ended_at":   "2026-11-20T13:01:30Z"
}]}
→ 200 {"confirmed_ids": ["<client_id>"], "created": 1, "duplicates": 0, "rejected": []}
→ 401 token ausente/inválido/expirado, ou token que não é de Agente
→ 409 lotes simultâneos disputaram os mesmos registros (reenvie o lote)
→ 422 corpo inválido (lote vazio ou com mais de 500 itens, data sem fuso, fim antes do início, escopo desconhecido...); nada é gravado
```

- **Idempotente:** a chave de deduplicação é *colaborador + máquina + processo + `started_at`* (índice único `uq_activity_dedup`). Reenviar o lote após uma queda de rede não gera linhas novas; o registro já gravado é mantido e continua listado em `confirmed_ids`.
- **Confirmação:** o Agente só deve marcar como sincronizados os registros cujo `client_id` esteja em `confirmed_ids`.
- **Task:** `task_id` é opcional, mas se informado precisa ser de uma task do gestor do colaborador. Registros com task inexistente ou de outro gestor voltam em `rejected` (`task_not_found`) e não são gravados; o restante do lote é processado.
- `duration_seconds` é calculado a partir de `started_at`/`ended_at`; `captured_at` recebe `ended_at`, então o painel em tempo real e o sumário diário já enxergam os registros sincronizados.
- Bancos existentes recebem as colunas `task_id`, `scope`, `started_at`, `ended_at` e o índice único na inicialização (`schema_upgrades`). Linhas antigas ficam com `NULL` e não colidem no índice.

### Leituras avulsas, tempo real e fuso de negócio

- **`POST /activities/` é idempotente.** A chave do reenvio é *colaborador (do token) + máquina + processo + `captured_at`*. Repetir a mesma leitura (ex.: a resposta se perdeu e o Agente reenviou) responde **200** com o registro já gravado, sem duplicá-lo nem somar a duração de novo; a primeira gravação prevalece. Uma leitura nova responde 201. Sem `captured_at` o servidor usa o horário de recebimento e não há como reconhecer reenvio. No banco, o índice único `uq_activity_capture` garante isso (vale só para leituras avulsas, não para as de `/activities/sync`).
- **Banco existente com leituras duplicadas:** o índice não é criado, nada é apagado e a API registra um aviso no log; as duplicatas precisam ser revisadas por quem administra o banco. Depois disso, reiniciar a API cria o índice.
- **Relógio do Agente:** `captured_at` (e o `ended_at` de `/activities/sync`) até **300 s** à frente do servidor é aceito; além disso responde **422** e nada é gravado. Horário sem fuso vale como UTC. O tempo real nunca devolve idade negativa e ignora leituras antigas muito no futuro.
- **`GET /activities/realtime`** devolve **no máximo uma entrada por colaborador**: a leitura mais recente; em empate de `captured_at` (ou com duas máquinas do mesmo colaborador) vale a de maior `id`. Inatividade e falta de comunicação são estados diferentes:

| `status` | Quando |
| --- | --- |
| `online` | A última leitura é recente e o colaborador não está inativo |
| `ausente` | O Agente comunica, mas reportou inatividade (`is_idle`) ou a última leitura passou de 5 min |
| `offline` | Nenhuma leitura há mais de 15 min (falta de comunicação; prevalece sobre `is_idle`) |

- **Dia de negócio:** `GET /dashboard/summary` e as exportações CSV/PDF contam o dia civil de `America/Sao_Paulo` (00:00 a 23:59:59.999999 no fuso, convertido para UTC na consulta), e não o dia UTC. Para outro fuso, defina `BUSINESS_TIMEZONE` com um nome IANA (ex.: `Europe/Lisbon`); um valor inválido impede a API de iniciar, com mensagem clara.

### Dashboard: tasks e jornada diária

Ambas exigem o token do gestor e só consideram colaboradores e tasks da equipe dele. O **dia** é o dia civil de `America/Sao_Paulo` (campo `timezone` da resposta), não o dia UTC. Um `username` ou `task_id` que não seja do gestor devolve lista vazia, não 404.

```
GET /dashboard/tasks-summary?date=2026-11-20[&username=ana][&task_id=<uuid>]
→ {"date": "2026-11-20", "timezone": "America/Sao_Paulo",
   "tasks": [{"task_id": "<uuid>", "title": "Revisar PRs", "total_seconds": 3720,
              "collaborators": [{"id": "<uuid>", "username": "ana", "full_name": "Ana Souza"}]},
             {"task_id": null, "title": "Sem Task / Atividades Gerais", "total_seconds": 90,
              "collaborators": [{"id": "<uuid>", "username": "ana", "full_name": "Ana Souza"}]}]}

GET /dashboard/attendance?date=2026-11-20[&username=ana]
→ {"date": "2026-11-20", "timezone": "America/Sao_Paulo",
   "as_of": "2026-11-20T17:05:11-03:00",
   "users": [{"username": "ana",
              "first_activity_at": "2026-11-20T08:30:00-03:00",
              "last_activity_at":  "2026-11-20T18:45:00-03:00"},
             {"username": "carla", "first_activity_at": null, "last_activity_at": null}]}
```

- O formato de cada item de `tasks-summary` é o que o Dashboard valida (`validTaskSummary`), que **rejeita campos extras**: só `task_id`, `title`, `total_seconds` e `collaborators`. Não acrescente campos sem alinhar com o Frontend.
- `total_seconds` soma o tempo registrado; `collaborators` são quem registrou tempo naquela linha no dia (respeita o filtro `username`).
- A atividade **sem task** vem em uma linha própria com `task_id: null` e título fixo `Sem Task / Atividades Gerais`; ela some quando se filtra por `task_id`. Atividade vinculada a task de outro gestor não aparece em nenhuma linha.
- Sem ranking (RN-19): tasks em ordem alfabética, a linha geral por último e colaboradores em ordem alfabética.
- `attendance` lista **toda** a equipe (ordem alfabética); quem não registrou nada no dia tem os dois horários nulos. Os horários são o menor e o maior `captured_at` do dia, no fuso do Dashboard.
- `POST /activities/` aceita `task_id` e só o grava se a task for do gestor do colaborador **e** estiver atribuída a ele; caso contrário a leitura é gravada sem task (`task_id: null` na resposta) em vez de ser recusada. Já o lote de `/activities/sync` valida apenas o gestor dono da task (veja acima).
- Excluir uma task (`DELETE /tasks/{id}`) **não** apaga atividades: elas ficam com `task_id` nulo.
- `export/csv` prefixa com `'` textos que começam com `=`, `+`, `-`, `@`, tab ou CR (CSV Formula Injection). `export/pdf` traz o título "Resumo diario por colaborador e categoria".
- O fuso usa o banco de dados IANA; o pacote `tzdata` está no `requirements.txt` para funcionar também em imagens sem `/usr/share/zoneinfo`.

### Tasks do colaborador (`GET /tasks/my-tasks`)

Exige o token do Agente; sem ele, ou com token de gestor ou expirado, responde **401**. Devolve só as tasks **atribuídas ao colaborador do token** e que pertencem ao gestor atual dele, da mais nova à mais antiga:

```
GET /tasks/my-tasks
Authorization: Bearer <token do Agente>
→ 200 [{"id": "<uuid>", "title": "Revisar PRs", "description": "…" }]
```

- O item traz só `id`, `title` e `description`: a lista de colaboradores **não** é exposta ao Agente, para o colaborador não ver quem mais está atribuído.
- Tasks de colegas, de outras equipes ou de um gestor anterior não aparecem; sem tasks atribuídas, a resposta é `[]`.
- A rota é declarada antes de `GET /tasks/{task_id}`; inverter a ordem faria `my-tasks` ser lido como UUID e responder 422.

### Protegendo rotas

`get_current_manager` (em `app/security.py`) valida o JWT e devolve o gestor autenticado, ou responde `401`:

```python
from fastapi import APIRouter, Depends
from .. import models, security

# uma rota
@router.get("/exemplo")
def exemplo(manager: models.Manager = Depends(security.get_current_manager)):
    ...

# um router inteiro
router = APIRouter(
    prefix="/config",
    dependencies=[Depends(security.get_current_manager)],
)
```

### Quem acessa o quê

| Rota | Credencial | Observação |
|---|---|---|
| `POST /auth/register`, `POST /auth/login`, `POST /collaborators/associate`, `POST /associate/`, `GET /` | nenhuma | Públicas por necessidade (o `associate` tem limite de tentativas). |
| `POST /activities/`, `POST /activities/sync` | **token do Agente** | O registro é gravado no colaborador dono do token; o `username` do corpo é ignorado. |
| `GET /tasks/my-tasks` | **token do Agente** | Somente as tasks atribuídas ao colaborador do token. |
| `GET /activities/realtime`, `GET /dashboard/*`, `GET /users/`, `/tasks/*` (exceto `my-tasks`), `GET /auth/me` | **token do gestor** | Os dados retornados são somente os da equipe do gestor logado. |
| `/config/*`, `/categories/*` | nenhuma (por enquanto) | Dados globais, ainda abertos; pendente de decisão. |

- Sem `Authorization: Bearer ...` válido, as rotas protegidas respondem **401**.
- Os dois tokens têm audiências diferentes: o token do Agente não acessa rotas de gestor e o do gestor não envia atividades.
- O Agente é revalidado a cada chamada: se o colaborador for removido ou ficar sem gestor, o token deixa de funcionar mesmo antes de expirar.
- Um colaborador nunca enxerga dados de outro; um gestor nunca enxerga dados de outra equipe (consultas inexistentes ou de outra equipe voltam vazias ou 404, sem revelar a diferença).

### Resetar o banco (desenvolvimento)

```bash
docker compose down -v        # apaga o volume do Postgres (todos os dados)
docker compose up --build
docker compose exec api python seed.py
```

Depois do reset, as contas de gestor e os colaboradores deixam de existir. Os tokens antigos (de gestor e de Agente) passam a responder 401, mesmo com `JWT_SECRET_KEY` igual: os gestores precisam se cadastrar de novo e os Agentes precisam ser associados novamente com o novo código. Para só invalidar tokens sem apagar dados, troque a `JWT_SECRET_KEY`.

## Testes

```bash
pip install -r requirements-dev.txt
pytest
```

Os testes usam um SQLite temporário (não tocam no Postgres) e exigem Python 3.14, o mesmo do `Dockerfile` (`uuid.uuid7`).

## Próximos passos sugeridos

- Proteger as rotas de escrita (`config`, `categories/rules`) e as de leitura com `get_current_manager` e isolar os dados por equipe (B-01).
- Trocar `Base.metadata.create_all` por migrações com Alembic antes de produção.
- Adicionar índice único em `(user_id, captured_at)` se o agente puder reenviar duplicados.
