# Arquitetura do Frontend

Descrição do código existente no commit-base 5aa0947e8bc580e0c8c5158f0704edba9b2469dd, auditado em 10/12/2026. O sistema web usa módulos por funcionalidade (Feature-Based Architecture). A classificação descreve a estrutura observável; não afirma a implementação de Clean Architecture, DDD, arquitetura hexagonal ou microfrontends.

Diagramas C4 e de sequência estão em [DIAGRAMAS.md](DIAGRAMAS.md). A visão de comportamento está em [Funcionalidades](FUNCIONALIDADES.md); os payloads da rede estão em [Contratos da API](CONTRATOS_API.md).

## Visão arquitetural

A aplicação separa composição e navegação em src/app/, módulos da interface em src/features/ e recursos reutilizados em src/shared/. A entrada src/main.jsx valida a configuração de fuso, escolhe entre demonstração e API e monta a árvore React. Cada funcionalidade mantém páginas, componentes, hooks, serviços e funções auxiliares quando necessário.

A composição usa pontos de injeção presentes no código: App recebe o cliente de demonstração e opções; o provider de sessão e alguns hooks aceitam clientes/sources; componentes podem receber dados e callbacks. Isso facilita testar e trocar a origem de dados em fluxos específicos. Não existe container ou framework geral de injeção.

## Camadas e diretórios

| Caminho                | Responsabilidade                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| src/main.jsx           | Valida VITE_BUSINESS_TIMEZONE; inicia MSW só em desenvolvimento quando explicitamente habilitado; em modo real faz limpeza restrita do worker conhecido; monta StrictMode e ErrorBoundary global. |
| src/app/               | Composição, hash routing, layout/menu, tema, limites de erro e lazy loading.                                                                                                                      |
| src/features/          | Funcionalidades auth, collaborators, dashboard, reports, settings e tasks, com código organizado por domínio.                                                                                     |
| src/shared/auth/       | Contexto/sessão do gestor e leitura/gravação de sessionStorage.                                                                                                                                   |
| src/shared/api/        | Cliente HTTP de produção, contratos JSDoc, validadores e mensagens de erro.                                                                                                                       |
| src/shared/components/ | Componentes transversais de feedback, cabeçalho, indicadores e status.                                                                                                                            |
| src/shared/lib/        | Datas, duração, filtros, status, polling, falhas e guarda de saída.                                                                                                                               |
| src/dev-mocks/         | Inicialização MSW, cliente e handlers de demonstração; carregados dinamicamente no modo de desenvolvimento.                                                                                       |
| src/testing/           | Configuração e testes transversais Vitest/Testing Library.                                                                                                                                        |
| e2e/                   | Testes Playwright locais, casos opt-in de API real e runner para build/preview.                                                                                                                   |
| lint/                  | Regra local de fronteiras arquiteturais consumida pelo ESLint.                                                                                                                                    |
| scripts/               | Verificador do bundle e testes independentes/smoke.                                                                                                                                               |

Dentro de features/<módulo>/, pages/ compõe a tela; components/ contém blocos de interface; hooks/ coordena estado e efeitos; lib/ e services/ agrupam lógica auxiliar ou fontes. Nem todo módulo possui todas as pastas.

## Direção das dependências

| Origem            | Dependências locais permitidas |
| ----------------- | ------------------------------ |
| app               | app, features e shared         |
| features/<módulo> | o mesmo módulo e shared        |
| shared            | shared                         |

eslint.config.js registra lint/architecture.js como regra local para arquivos JS/JSX de src/. A regra classifica imports relativos resolvidos sob src/ e visita imports estáticos, reexports e imports dinâmicos literais. Recusa imports de shared para app/features, imports cruzados entre features e caminhos relativos para fora de src/ quando originados pelas camadas monitoradas.

Essa proteção não resolve aliases de pacote, imports não relativos, referências em runtime, import dinâmico calculado nem fechamento transitivo de dependências. Ela reduz violações diretas detectáveis; não prova a ausência de todos os ciclos ou dependências indiretas.

## Módulos funcionais

### Autenticação

- **Responsabilidade:** cadastro/login de gestor e validação de identidade antes de liberar rotas.
- **Arquivos principais:** features/auth/pages/AuthPage.jsx; shared/auth/ManagerSession.jsx e sessionStorage.js.
- **Integração:** POST /auth/register, POST /auth/login, GET /auth/me.
- **Estados:** formulário, validação local, envio, falha, restauração da sessão e sessão autenticada.
- **Regra local:** o perfil validado fornece association_code como string de seis dígitos; o Frontend confirma /auth/me antes de persistir o token como sessão aceita.
- **Limites:** não há recuperação de senha; homologação real de credenciais continua pendente.
- **Testes:** AuthPage.test.jsx, ManagerSession.test.jsx, api.test.js e cenários de autenticação Playwright.

### Dashboard

- **Responsabilidade:** resumo diário, catálogo, estado realtime, Attendance e resumo por Task quando habilitados.
- **Arquivos principais:** DashboardPage.jsx; DashboardMetrics, CategorySummary, LastActivityTable, DashboardFilters, AttendanceSummary e TaskSummaryCard; hooks useDashboardData, useAttendanceData e useTaskAnalytics.
- **Integração:** GET /dashboard/summary, /users/, /activities/realtime, /tasks/, /dashboard/attendance, /dashboard/tasks-summary e /auth/me para o código de associação.
- **Estados:** carregamento, vazio, falha por fonte, resposta parcial, retry, indisponível por flag e resposta anterior identificada como desatualizada.
- **Regras locais:** data, username e task_id são validados; as flags analíticas são independentes e desligadas por padrão. O estado de presença é recebido da API e não calculado pelo browser.
- **Limites:** Attendance mostra primeiro/último registro, não jornada formal. Tempo registrado por Task não prova produtividade. Timeline e produtividade não têm contrato.
- **Testes:** hooks, funções de resumo, componentes, integração simulada e Playwright local.

### Colaboradores

- **Responsabilidade:** unir GET /users/ e GET /activities/realtime, com pesquisa, filtros e ordenação.
- **Arquivos principais:** CollaboratorsPage.jsx, CollaboratorsTable.jsx, CollaboratorCard.jsx, CollaboratorFilters.jsx, useCollaboratorsData.js e agentFilters.js.
- **Estados:** carregamento, falha parcial, catálogo vazio, ausência de linha realtime e última resposta válida preservada com aviso de desatualização.
- **Regra local:** “Sem dados” significa que não há entrada realtime disponível para a pessoa; não significa offline ou ausência de trabalho.
- **Limites:** não cria usuário nem faz associação do Agent; apresenta os registros que a API retornou.
- **Testes:** página, hook, filtros, badges e estados de falha em Vitest; navegação em Playwright.

### Tasks

- **Responsabilidade:** CRUD das Tasks do gestor, atribuição de colaboradores e filtro local da lista.
- **Arquivos principais:** TasksPage.jsx, TaskForm.jsx, TaskList.jsx, useTasks.js e taskList.js.
- **Integração:** GET/POST /tasks/, PUT/DELETE /tasks/{task_id}; GET /users/ para seleção segura da equipe.
- **Estados:** carregamento, vazio, erro/retry, edição/criação, mutação em andamento e rascunho não salvo.
- **Regras locais:** valida UUID antes de enviar; backend valida novamente associação à equipe. Guarda de navegação protege rascunho. Logout/expiração tem prioridade e limpa a sessão.
- **Limites:** atribuir pessoa não inicia monitoramento. A captura do Agent e vínculo de atividade seguem fora do Frontend.
- **Testes:** hooks, limites de sessão, lista, formulário e tela em Vitest; CRUD demonstrativo em Playwright.

### Relatórios

- **Responsabilidade:** filtrar resumo diário por data/colaborador e baixar CSV ou PDF.
- **Arquivos principais:** ReportsPage.jsx, ReportFilters.jsx, ReportUsersState.jsx, ExportActions.jsx, useReportUsers.js, useReportExport.js e exportFilename.js.
- **Integração:** GET /users/, /dashboard/export/csv e /dashboard/export/pdf.
- **Estados:** lista de usuários, erro/retry, exportação, falha e confirmação de download.
- **Regra local:** valida status HTTP e MIME esperado; o Backend é responsável pelo conteúdo e pelo escopo do gestor.
- **Limites:** não gera relatório completo por período, Task, produtividade, jornada formal ou hora extra.
- **Testes:** filtros, hooks, feedback e arquivos de resposta simulada no Playwright.

### Configurações

- **Responsabilidade:** ler configuração global e, por opt-in de build, solicitar gravação.
- **Arquivos principais:** SettingsPage.jsx, SettingsForm.jsx e useSettings.js.
- **Integração:** GET/PUT /config/.
- **Estados:** carregamento, leitura, edição condicionada, salvamento, sucesso e falha.
- **Regra local:** VITE_ENABLE_SETTINGS_WRITES=1 habilita o botão e o método PUT.
- **Limites:** a rota é global e o Backend atual não exige autenticação. A flag não é autorização; o limite de inatividade salvo não governa o status realtime.
- **Testes:** hook, tela e cliente API; o E2E simulado não comprova acesso seguro no servidor.

## Estado e consistência

O estado da interface inclui filtros, formulários, diálogos, loading e feedback. O estado da sessão inclui identidade/contexto e token. Dados da API são mantidos nos hooks de cada tela, não em um store global. A aplicação usa hooks React; não há Redux ou cache global externo.

Os módulos expõem carregamento, sucesso, vazio, erro/retry e, onde existe dado anterior válido, frescor/desatualização. Dashboard combina chamadas independentes e pode preservar fontes válidas quando outra falha. Hooks cancelam requisições em mudança de filtro/rota, evitam chamadas duplicadas em voo e descartam resultados fora de ordem ou associados a token anterior.

Tasks protege alterações não salvas em navegação/fechamento. Logout e expiração da sessão têm prioridade sobre essa proteção, pois dados locais não devem permanecer acessíveis após sair. Abortar uma requisição de mutação no browser não reverte uma operação já processada no servidor.

## Navegação e limites de erro

O hash router próprio lê location.hash em app/hooks/useHashRoute.js. app/routes.js declara rótulos, visibilidade no menu, rotas públicas de login/cadastro, e páginas protegidas. As páginas são lazy loaded e exibidas sob Suspense. Caminho desconhecido retorna à rota inicial definida pela aplicação.

Há ErrorBoundary global na montagem e Error Boundary por página. A guarda de saída considera formulário com alterações pendentes. Logout ou expiração prevalecem e encerram a sessão. Não há React Router.

## Cliente HTTP e contratos

shared/api/api.js centraliza Fetch, paths, query strings, Bearer, timeout de 15 segundos, AbortController, tradução segura de erros e leitura de respostas. contracts.js descreve tipos selecionados por JSDoc; validators.js valida payloads e respostas críticas em runtime. POST/PUT enviam JSON. Exclusão de Task espera 204 sem corpo.

VITE_API_URL aceita URL HTTP(S) absoluta sem credenciais, query ou fragmento, ou caminho que começa com uma barra. Se vazia, desenvolvimento usa http://localhost:8000 e produção usa same-origin. Uma base HTTP é recusada quando a página é HTTPS. Erros de rede, timeout, cancelamento, resposta inválida e erros HTTP são distinguidos; status 401 da sessão atual inicia encerramento, enquanto 403 continua erro de autorização.

Chamadas autenticadas com token anterior são descartadas depois de uma troca/logout. As telas e hooks também verificam as chaves/ordem das consultas. Os JSONs são validados conforme o endpoint; arquivos verificam MIME e retornam Blob. A validação cliente não substitui autenticação/escopo no servidor.

## Polling e consistência temporal

shared/lib/useAutoRefresh.js usa 30 segundos por padrão, para com a aba oculta e atualiza quando volta a ficar visível. O resumo diário, realtime, Attendance e resumo por Task atualizam em 30 segundos; listas de usuário e Task são atualizadas ou reutilizadas por até cinco minutos. Attendance só repete consulta se a data selecionada for o dia corrente do fuso de negócio.

As consultas não são duplicadas enquanto a anterior está ativa. Filtros novos cancelam a consulta anterior. Erros não devem ser silenciosamente convertidos em zero; quando um dado válido anterior é preservado, a interface mostra que está desatualizado e o horário local da consulta. Idade da última atividade é exibida a partir de seconds_since_last_activity; status online/ausente/offline é fornecido pelo Backend e não recalculado no Frontend.

VITE_BUSINESS_TIMEZONE é validado como fuso IANA no início da aplicação. O padrão documentado é America/Sao_Paulo e deve coincidir com BUSINESS_TIMEZONE do Backend. Attendance e tasks-summary retornam fuso; o cliente rejeita divergência. Dia de negócio e horário local da consulta são referências diferentes.

## Mocks e build

VITE_USE_MOCKS=true só liga MSW em desenvolvimento. O worker, handlers e cliente demonstrativo são carregados dinamicamente por main.jsx. Algumas respostas MSW simulam rotas não implementadas, como /dashboard/task-hours e /agents/status; não são contratos reais.

vite.config.js usa copyPublicDir=false. O build chama scripts/verify-production-bundle.mjs, que examina caminhos e texto do bundle para bloquear worker/handlers e caminhos demonstrativos selecionados. Em modo real, main.jsx tenta limpar apenas o worker MSW desta aplicação. O Frontend não registra worker próprio, não inclui manifest PWA e não se declara funcional offline.

## Decisões arquiteturais observadas

React/Vite, módulos por função, JavaScript com JSDoc/checkJs, hash routing, cliente HTTP central, estado React e isolamento de mocks são escolhas comprovadas pelo código. A motivação original não está registrada em todos os casos. Justificativas como reduzir dependências, agrupar mudanças por módulo e simplificar a navegação são análises retrospectivas, não atas de decisão. Consulte [ADRs](adr/README.md).
