# Diagramas do Frontend

Diagramas Mermaid baseados no código local auditado em 10/12/2026. Blocos tracejados representam demonstração ou dependência sem homologação real. A existência de uma rota no código do Backend não significa que esteja aprovada para produção.

## Legenda

- Azul: componente do Frontend.
- Cinza: serviço externo ao bundle do Frontend.
- Amarelo tracejado: demonstração/fixtures MSW.
- Vermelho tracejado: dependência ou validação externa pendente.

## C4 — Nível 1: contexto

O limite TimeTracker abrange a interface web, a API, o Agent Desktop e a persistência. Os atores confirmados são gestor e colaborador. Não foi confirmado outro sistema externo relevante para este diagrama.

```mermaid
flowchart LR
  manager[Gestor]
  collaborator[Colaborador]
  subgraph system["Sistema TimeTracker"]
    tt[TimeTracker]
  end
  manager -->|consulta a equipe e relatórios| tt
  collaborator -->|associa o Agent e envia atividade| tt
  classDef actor fill:#f3f4f6,stroke:#6b7280,color:#111827
  classDef product fill:#dbeafe,stroke:#2563eb,color:#111827
  class manager,collaborator actor
  class tt product
```

## C4 — Nível 2: containers

PostgreSQL foi confirmado pela configuração DATABASE_URL padrão do Backend local. O navegador comunica com a API; não acessa o banco diretamente. HTTPS é exigido para implantação externa segura, mas a infraestrutura não foi homologada.

```mermaid
flowchart LR
  manager[Gestor]
  collaborator[Colaborador]
  browser[Navegador]
  web[Frontend React e Vite]
  agent[Agent Desktop]
  api[Backend FastAPI]
  db[(PostgreSQL)]
  manager --> browser
  browser --> web
  web -->|HTTP local ou HTTPS no ambiente publicado; Bearer| api
  collaborator --> agent
  agent -->|API do Agent; token do Agent| api
  api --> db
  classDef frontend fill:#dbeafe,stroke:#2563eb,color:#111827
  classDef external fill:#f3f4f6,stroke:#6b7280,color:#111827
  classDef pending fill:#fee2e2,stroke:#dc2626,stroke-dasharray:5 5,color:#111827
  class web frontend
  class manager,collaborator,browser,agent,api,db external
```

## C4 — Nível 3: componentes do Frontend

```mermaid
flowchart TB
  main[src/main.jsx]
  app[App Layer: rotas, layout, tema, Error Boundaries]
  features[Features Layer: auth, dashboard, colaboradores, Tasks, relatórios e Settings]
  shared[Shared Layer]
  session[ManagerSession e sessionStorage]
  hooks[Hooks de domínio]
  components[Componentes compartilhados]
  client[Cliente HTTP Fetch]
  contracts[Contratos JSDoc]
  validators[Validadores de payload e resposta]
  api[Backend FastAPI]
  mocks[dev-mocks: MSW, handlers e fixtures]
  main --> app
  app --> features
  app --> shared
  features --> shared
  shared --> session
  shared --> hooks
  shared --> components
  shared --> client
  client --> contracts
  client --> validators
  client -->|Bearer| api
  main -. habilita somente em desenvolvimento .-> mocks
  mocks -. respostas demonstrativas .-> features
  classDef frontend fill:#dbeafe,stroke:#2563eb,color:#111827
  classDef external fill:#f3f4f6,stroke:#6b7280,color:#111827
  classDef demo fill:#fef3c7,stroke:#d97706,stroke-dasharray:5 5,color:#111827
  class main,app,features,shared,session,hooks,components,client,contracts,validators frontend
  class api external
  class mocks demo
```

## Dependências entre camadas

```mermaid
flowchart TB
  app[App Layer]
  features[Features: módulo atual]
  shared[Shared Layer]
  eslint[ESLint local/architecture]
  app --> features
  app --> shared
  features --> shared
  app -. pode reutilizar app .-> app
  features -. import permitido no próprio módulo .-> features
  eslint -. verifica imports relativos diretos .-> app
  eslint -. verifica imports relativos diretos .-> features
  eslint -. verifica imports relativos diretos .-> shared
  classDef layer fill:#dbeafe,stroke:#2563eb,color:#111827
  classDef tool fill:#f3f4f6,stroke:#6b7280,color:#111827
  class app,features,shared layer
  class eslint tool
```

A regra não resolve aliases, referências em runtime ou todos os ciclos transitivos. A relação exata está em [Arquitetura](ARQUITETURA.md).

## Sequência de autenticação

```mermaid
sequenceDiagram
  actor Gestor
  participant UI as AuthPage
  participant API as Cliente HTTP
  participant Backend
  participant Sessao as ManagerSession
  Gestor->>UI: envia credenciais
  UI->>API: POST /auth/login
  API->>Backend: credenciais JSON
  Backend-->>API: JWT de gestor
  API-->>UI: token validado
  UI->>Sessao: inicia validação de identidade
  Sessao->>API: GET /auth/me com Bearer
  API->>Backend: consulta perfil
  Backend-->>Sessao: perfil e código de associação
  Sessao->>Sessao: grava token após identidade válida
  Sessao-->>UI: sessão autenticada
  UI-->>Gestor: Dashboard
  alt operação abandonada ou logout antes da resposta
    Sessao->>API: aborta pedido pendente
    Backend-->>Sessao: resposta tardia pode chegar
    Sessao->>Sessao: descarta resposta da operação antiga
  else token expirado
    API-->>Sessao: HTTP 401 da sessão atual
    Sessao->>Sessao: limpa token e identidade
    Sessao-->>UI: rota pública de login
  end
  Gestor->>Sessao: logout
  Sessao->>Sessao: aborta operações e limpa sessão
```

## Sequência de Tasks

```mermaid
sequenceDiagram
  actor Gestor
  participant UI as TasksPage e TaskForm
  participant Hook as useTasks
  participant Cliente as Cliente HTTP
  participant Backend
  Gestor->>UI: abre Tasks
  UI->>Hook: carregar lista e colaboradores
  Hook->>Cliente: GET /tasks/ e GET /users/
  Cliente->>Backend: Bearer de gestor
  Backend-->>Cliente: listas dentro do escopo
  Cliente-->>Hook: respostas validadas
  Hook-->>UI: atualiza lista e seleção
  Gestor->>UI: cria ou edita Task e atribuições
  UI->>Hook: envia title, description e UUIDs
  Hook->>Cliente: POST /tasks/ ou PUT /tasks/{id}
  Cliente->>Backend: Bearer e JSON
  Backend->>Backend: valida UUIDs e escopo da equipe
  Backend-->>Cliente: Task persistida
  Cliente-->>Hook: resposta validada
  Hook-->>UI: atualiza lista
  Gestor->>UI: exclui Task
  UI->>Cliente: DELETE /tasks/{id}
  Cliente->>Backend: Bearer
  Backend-->>Cliente: 204 sem corpo
  Cliente-->>UI: remove item
  Note over UI,Backend: Falhas mantêm feedback e contexto local; atribuir Task não inicia captura pelo Agent.
```

## Dashboard e atualizações

```mermaid
flowchart TD
  filters[Filtros: data e colaborador]
  validate[Validar filtros]
  summary[GET /dashboard/summary]
  users[GET /users/]
  realtime[GET /activities/realtime]
  taskCatalog[GET /tasks/]
  flagAttendance{VITE_ENABLE_ATTENDANCE = 1?}
  attendance[GET /dashboard/attendance]
  flagTasks{VITE_ENABLE_TASK_ANALYTICS = 1?}
  taskSummary[GET /dashboard/tasks-summary]
  cards[Cards, indicadores e filtros]
  state[Loading, parcial, vazio, erro/retry ou desatualizado]
  poll[Polling: 30 s; pausa em aba oculta]
  catalog[Catálogos: 5 min]
  filters --> validate
  validate --> summary
  validate --> users
  validate --> realtime
  validate --> taskCatalog
  validate --> flagAttendance
  flagAttendance -->|sim| attendance
  flagAttendance -->|não| state
  validate --> flagTasks
  flagTasks -->|sim| taskSummary
  flagTasks -->|não| state
  summary --> cards
  users --> cards
  realtime --> cards
  taskCatalog --> cards
  attendance --> cards
  taskSummary --> cards
  cards --> state
  poll -. atualiza métricas .-> summary
  poll -. atualiza estado .-> realtime
  catalog -. renova .-> users
  catalog -. renova .-> taskCatalog
  classDef frontend fill:#dbeafe,stroke:#2563eb,color:#111827
  classDef external fill:#f3f4f6,stroke:#6b7280,color:#111827
  classDef pending fill:#fee2e2,stroke:#dc2626,stroke-dasharray:5 5,color:#111827
  class filters,validate,cards,state,poll,catalog frontend
  class summary,users,realtime,taskCatalog,attendance,taskSummary external
```

O Backend classifica status realtime. Attendance usa primeiro/último registro do dia e não é jornada formal. Resumo por Task é duração registrada e não produtividade. Erros de uma fonte não transformam silenciosamente resultado em zero; resposta anterior válida pode permanecer identificada como desatualizada.

## Exportação de relatórios

```mermaid
sequenceDiagram
  actor Gestor
  participant UI as ReportsPage
  participant Hook as useReportExport
  participant Cliente as Cliente HTTP
  participant Backend
  Gestor->>UI: escolhe data e colaborador opcional
  Gestor->>UI: seleciona CSV ou PDF
  UI->>Hook: iniciar exportação
  Hook->>Cliente: GET /dashboard/export/{csv ou pdf}
  Cliente->>Backend: Bearer e filtros
  Backend->>Backend: aplica o escopo do gestor
  Backend-->>Cliente: arquivo e Content-Type
  Cliente->>Cliente: valida HTTP e MIME; lê Blob
  Cliente-->>Hook: Blob
  Hook-->>UI: inicia download e informa resultado
  UI-->>Gestor: arquivo CSV ou PDF
  Note over Backend: PDF atual resume tempo registrado por colaborador/categoria; não é produtividade.
```

## Ambientes

```mermaid
flowchart LR
  devAPI[Desenvolvimento com API]
  vite[Vite DEV]
  msw[MSW e fixtures]
  build[Build de produção]
  verify[Verificador de bundle]
  dist[dist/ sem handlers e rotas demonstrativas selecionadas]
  homolog[Homologação autorizada]
  api[API real]
  devAPI --> vite
  vite -->|VITE_USE_MOCKS ausente| api
  vite -->|VITE_USE_MOCKS=true| msw
  vite -->|configuração de build| build
  build --> verify --> dist
  dist --> homolog --> api
  classDef frontend fill:#dbeafe,stroke:#2563eb,color:#111827
  classDef demo fill:#fef3c7,stroke:#d97706,stroke-dasharray:5 5,color:#111827
  classDef external fill:#f3f4f6,stroke:#6b7280,color:#111827
  classDef pending fill:#fee2e2,stroke:#dc2626,stroke-dasharray:5 5,color:#111827
  class vite,build,verify,dist frontend
  class msw demo
  class api external
  class homolog pending
```

## Qualidade e entrega

```mermaid
flowchart LR
  install[npm ci]
  lint[ESLint]
  format[Prettier]
  types[Typecheck JSDoc]
  vitest[Vitest e cobertura]
  build[Build Vite]
  bundle[Verificação do bundle]
  independent[Testes independentes]
  playwright[Playwright local]
  audit[npm audit]
  real[API real autorizada]
  review[Pull Request]
  install --> lint
  install --> format
  install --> types
  install --> vitest
  install --> build --> bundle
  install --> independent
  install --> playwright
  install --> audit
  bundle --> review
  independent --> review
  playwright --> review
  audit --> review
  review -. homologação externa independente .-> real
  classDef local fill:#dbeafe,stroke:#2563eb,color:#111827
  classDef pending fill:#fee2e2,stroke:#dc2626,stroke-dasharray:5 5,color:#111827
  class install,lint,format,types,vitest,build,bundle,independent,playwright,audit,review local
  class real pending
```

O diagrama representa comandos locais disponíveis, não uma GitHub Action ou pipeline externo. API real autorizada e Pull Request são etapas distintas e não foram executados nesta documentação.
