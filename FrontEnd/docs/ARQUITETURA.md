# Arquitetura do Frontend

Este documento descreve a arquitetura revalidada em **10/12/2026**, branch `main`, commit inicial `688c03fcc36ae850269c273b4ead4d27a33ea30f`. Registros anteriores ficam preservados em [Alterações](ALTERACOES.md). Para comportamento funcional, consulte [Funcionalidades](FUNCIONALIDADES.md); para formatos e rotas, [Contratos da API](CONTRATOS_API.md).

## Plataforma e entrada

- React 18 com JavaScript/JSX, Vite 6 e Tailwind CSS 3.
- [main.jsx](../src/main.jsx) monta a aplicação sob StrictMode e ErrorBoundary. O app usa rotas próprias por hash, sem React Router.
- [App.jsx](../src/app/App.jsx) compõe o menu, conteúdo e limites de erro por página. [routes.js](../src/app/routes.js) declara rótulos, menu e componentes; páginas são carregadas sob demanda.
- [ManagerSession.jsx](../src/shared/auth/ManagerSession.jsx) controla sessão do gestor. O JWT fica em sessionStorage, é validado por /auth/me na recarga e removido no logout ou em 401. Guardas React melhoram a navegação, enquanto a autorização real é feita pelo Backend.
- O tema usa localStorage; formulários, filtros e carregamento usam hooks locais. Não há Redux nem biblioteca externa de roteamento.

## Camadas

| Camada        | Responsabilidade                                                                                          |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| app           | Entrada, rotas, layout, tema, erros e composição transversal                                              |
| features      | Páginas, hooks, componentes e lógica de auth, dashboard, colaboradores, relatórios, configurações e Tasks |
| shared/api    | Cliente HTTP, timeout, cancelamento, Bearer e validação das respostas                                     |
| shared/lib    | Datas, duração, equipe, status e estado de falha                                                          |
| dev-mocks     | Cliente e handlers de demonstração isolados do build de produção                                          |
| testing / e2e | Vitest/Testing Library e Playwright                                                                       |

Dependências permitidas: app pode compor features e shared; features podem usar shared e seu próprio módulo; shared não depende de app nem de features. O ESLint contém regras de fronteira de arquitetura.

## Comunicação com a API

[api.js](../src/shared/api/api.js) é o cliente HTTP de produção. Ele valida `VITE_API_URL`, impede mixed content quando a página usa HTTPS, define timeout de 15 segundos, AbortController, mensagens seguras para falhas HTTP, validação de payload/resposta e leitura 204 sem corpo. Sessão ausente gera erro 401 local; resposta 401 em rota autenticada encerra a sessão. 403 permanece distinto de 401. Uma base inválida produz erro local sem enviar a requisição nem repetir o valor configurado.

As telas solicitam dados independentes em paralelo e preservam respostas parciais quando outra fonte falha. Hooks cancelam consultas ao trocar filtros ou sair da página e descartam respostas antigas. Cancelar no cliente não desfaz uma mutação já processada pelo servidor.

As rotas reais do CRUD de Tasks, usuários, realtime, resumo e exportações exigem JWT de gestor e filtram pelo gestor no Backend local. /config/* e /categories/* permanecem globais e não exigem token, embora o cliente web envie Bearer para /config/. O Frontend não consome /categories/*. Ver [Pendências Backend](PENDENCIAS_BACKEND.md) para decisões e lacunas de segurança.

## Autenticação e tarefas

O cadastro e login usam /auth/register e /auth/login. Depois do login, o Frontend valida o JWT em /auth/me antes de expor as páginas. A sessão contém o perfil do gestor e o código de associação. A audiência de gestor é diferente da audiência do Agent.

Tasks em produção usam CRUD autenticado da API e carregam colaboradores por /users/. O seletor só oferece IDs UUID da equipe retornada; o Backend confere os IDs novamente no salvamento. Associar colaborador a uma Task não inicia a captura do Agent.

## Dados do Dashboard

Dashboard consulta resumo diário, colaboradores e atividade realtime como fontes separadas. As rotas autenticadas `GET /dashboard/attendance` e `GET /dashboard/tasks-summary` estão implementadas; `VITE_ENABLE_ATTENDANCE` e `VITE_ENABLE_TASK_ANALYTICS` habilitam cada consulta separadamente por ambiente. Os catálogos de usuários e Tasks atualizam a cada cinco minutos; métricas operacionais atualizam a cada 30 segundos, com pausa em aba oculta. Attendance atualiza periodicamente somente para o dia atual. O hook de polling compartilhado fica em `src/shared/lib/useAutoRefresh.js`; chamadas em voo não são duplicadas. `VITE_BUSINESS_TIMEZONE` valida um fuso IANA, usa `America/Sao_Paulo` por padrão e precisa corresponder a `BUSINESS_TIMEZONE` no Backend. Respostas analíticas incompatíveis com data, username, Task ou fuso são rejeitadas com erro visível. A jornada formata os timestamps pelo fuso retornado pela API e não apresenta primeiro/último `captured_at` como entrada, saída ou horas trabalhadas.

Os estados online, ausente e offline são recebidos do Backend; o navegador não converte inatividade em offline. Sem linha realtime, a aplicação apresenta “Sem dados”, sem transformar ausência em zero. O Backend usa limites fixos de 300 e 900 segundos; aplicar a configuração salva continua pendente da issue #156.

## Mocks e Service Worker

Mocks iniciam somente quando o build é de desenvolvimento e `VITE_USE_MOCKS=true`. O bundle real exclui handlers e o próprio worker; inclui apenas o módulo mínimo de cleanup, que procura exatamente `/mockServiceWorker.js`. Ao iniciar sem mocks, remove somente esse registro. Se o worker ainda controla a página, o cliente encerra e a página recarrega uma vez; se o cleanup falhar, a aplicação não monta nem inicia consultas reais. Os mocks não comprovam persistência nem contrato real.

O verificador de produção [verify-production-bundle.mjs](../scripts/verify-production-bundle.mjs) impede handlers, arquivo do worker, fixtures e rotas demonstrativas no bundle. Com flags desligadas, os cards explicam que a integração não está habilitada naquele ambiente; com flags ligadas, consomem os endpoints autenticados. As fixtures de MSW continuam exclusivas de desenvolvimento e não comprovam integração real.

```mermaid
flowchart LR
  Entry[src/main.jsx] --> App[src/app/App.jsx]
  App --> Routes[src/app/routes.js]
  Routes --> Features[features React]
  Features --> Api[src/shared/api/api.js]
  Api --> Backend[Backend FastAPI]
  Entry -->|desenvolvimento e VITE_USE_MOCKS=true| Startup[src/dev-mocks/start.js]
  Startup --> Worker[MSW]
  Features -->|devApi| DevClient[src/dev-mocks/client.js]
  DevClient --> Worker --> Handlers[src/dev-mocks/handlers.js]
```

## Interface e qualidade

O layout adapta menu e tabelas a telas estreitas, inclui navegação por teclado, foco visível, link para pular conteúdo e preferência por movimento reduzido. Playwright cobre fluxos e larguras configuradas; axe-core procura violações automatizáveis. Leitor de tela, zoom nativo, dispositivos reais e API real exigem validação manual ou homologação; consulte [Testes](TESTES.md) e [Pendências Frontend](PENDENCIAS_FRONTEND.md).

Não há manifest nem service worker de produto; a aplicação não é PWA nem oferece política offline.
