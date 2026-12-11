# Alterações do frontend

## 10/12/2026

### Reorganização estrutural do Frontend

**Base:** branch `main`, commit inicial `8174d47061fce04fc3305d4a73ecb53c2c240bfa`; checkout limpo; 203 arquivos rastreados em `FrontEnd/`. A reorganização está no commit local `059e2b59f81418820f0d0ca2b697d11d964b7358`, e o registro foi incluído em `0acd191a4f99bd47fcba2f1291e490589f0d934b`. Escritas mantidas dentro de `FrontEnd/`; sem push, merge, PR, mudança de dependência ou chamada real à API.

- **App e navegação:** `routes.js` e `useHashRoute.js` passaram a `src/app/routing/`; `ErrorBoundary` e `PageErrorBoundary` com seus testes passaram a `src/app/errors/`. Hash routing, lazy loading, página de rota desconhecida, guardas, tema e limites de erro foram mantidos.
- **API e validação:** `api.js` continua a fachada pública. Fetch, URL, Bearer, timeout, cancelamento, erros e validação de respostas ficam em `shared/api/core/httpClient.js`; operações existentes foram separadas em `services/` por auth, users, dashboard, tasks, reports e settings. Validadores foram agrupados em `validators/` por responsabilidade, com `validators.js` mantendo os exports de compatibilidade. `contracts.js` permaneceu como módulo JSDoc central para preservar um único destino dos imports de tipos; não houve alteração de tipos nem endpoint.
- **Funcionalidades e hooks:** componentes de Overview e Analytics do Dashboard e respectivos testes foram agrupados; `TaskCollaboratorSelector.jsx` foi extraído de `TaskForm.jsx`; o hook transversal `useAutoRefresh` foi movido para `shared/hooks/` com seu teste. Os testes unitários continuam junto aos módulos.
- **Mocks:** handlers foram separados em auth, users, tasks e dashboard; estado/fixtures demonstrativos foram agrupados em `dev-mocks/fixtures/`. `dev-mocks/handlers.js` permanece a entrada compatível usada pelo start e testes. O scanner existente detecta arquivos aninhados sob `dev-mocks/` e continuou aprovado.
- **Documentação:** 16 documentos deixaram a raiz de `docs/` e foram organizados em architecture, guides, integration, quality, operations e management; os oito ADRs foram preservados. Índices, links locais, âncoras e caminhos para código externo foram revistos. A arquitetura registra a estrutura resultante e as distinções de polling entre Dashboard, Colaboradores e Tasks.
- **Contratos revisados:** `contracts.js` permaneceu central; os tipos são JSDoc e pequenos em comparação aos validadores e operações extraídos. `tsconfig.contracts.json` inclui o núcleo, os serviços e os grupos de validadores, sem reduzir o escopo de `checkJs`. A suíte E2E manteve o caminho protegido `e2e/real-api.spec.js` para preservar as barreiras do runner.
- **Baseline e regressão:** antes das mudanças, `npm ci` passou, `check:full` passou com 466 testes/72 arquivos, cobertura 93,53% / 91,10% / 94,78% / 96,19%, 38 E2E locais aprovados e 7 casos reais ignorados. Depois, `check:full` passou com os mesmos 466/72, cobertura 93,61% / 91,15% / 94,84% / 96,29%, 38 E2E locais aprovados e 7 casos reais ignorados. O bundle seguro principal passou de 178,42 kB (56,95 kB gzip) para 177,44 kB (56,81 kB gzip). As quatro combinações de flags analíticas passaram; o build seguro `0/0` foi restaurado e `VITE_ENABLE_SETTINGS_WRITES=0` foi mantido.
- **Qualidade e segurança:** `npm audit` e `npm audit --omit=dev` reportaram zero vulnerabilidades antes e depois. Nenhuma dependência ou lockfile foi alterado. Bearer, proteção de respostas de sessões antigas, cancelamento, timeout, erros 401/403, validação de MIME/timezone, feature flag de Settings, ausência de retry de mutação e isolamento do MSW foram preservados e cobertos pela suíte existente.
- **Pendências externas:** os sete cenários reais seguem não executados por falta das precondições de ambiente/credenciais/autorização. Issues #141 e #157 não foram fechadas.

**Estado observado no fechamento:** HEAD `0acd191a4f99bd47fcba2f1291e490589f0d934b` contém o registro da reorganização e seu código está em `059e2b59f81418820f0d0ca2b697d11d964b7358`. Ajustes finais em `ALTERACOES.md`, no relatório de homologação e em `TESTES.md` permanecem no worktree. Não houve push, merge ou abertura de Pull Request nesta revisão.

**Pull Request sugerido:** `refactor(frontend): reorganiza módulos, serviços, componentes, testes e documentação` — descrever modularização da API, organização de validadores e mocks, movimentações de App/Dashboard/Tasks, estrutura documental, preservação dos contratos e resultados acima; usar `Refs #141` e `Refs #157` quando pertinente.

## 10/12/2026

### Consolidação final da documentação e arquitetura

**Base de código auditada:** branch `main`, commit `5aa0947e8bc580e0c8c5158f0704edba9b2469dd`; checkout limpo antes das edições. Escritas limitadas a `FrontEnd/`. Nenhum código funcional, dependência, lockfile, workflow ou infraestrutura foi modificado.

- Reescritos o README de entrada, o índice, a arquitetura e o inventário funcional para refletir módulos, responsabilidades, modos e limites atuais.
- Atualizados os contratos da API, incluindo autenticação, dados de colaboradores, Dashboard, Tasks, configurações e exportações. Criadas rastreabilidade de RF/RNF, guias de desenvolvedor/usuário, segurança, deploy e troubleshooting.
- Criado DIAGRAMAS.md com C4, dependências, autenticação, Tasks, Dashboard, exportação, ambientes e qualidade; criados oito ADRs retrospectivos sem autoria ou decisão histórica inventada.
- Corrigidas referências de analytics integrados com flags desligadas por padrão e homologação real pendente. Primeiro/último registro e duração registrada não são descritos como jornada formal ou produtividade.
- Corrigido o estado do PDF em CONTRATOS_API.md, FUNCIONALIDADES.md e pendências: o código Backend contém título/descrição alinhados ao resumo por categoria e testes locais de regressão; BE-08 continua ativa para homologação real de conteúdo e autorização.
- Corrigidos os estados antigos de BE-06 (idempotência e desempate realtime existentes) e BE-11 (GET /tasks/my-tasks consumido pelo Agent). BE-07 foi marcado resolvido localmente; BE-10 permanece parcial porque captured_at não comprova heartbeat.
- Consultadas no GitHub as issues #141 (aberta), #156 (Backlog) e #157 (Backlog); nenhuma issue foi encerrada.
- Validação local: npm ci passou; npm run check:full passou após formatação dos Markdown; Vitest 466/72, cobertura 93,53% / 91,10% / 94,78% / 96,19%, 38 E2E locais aprovados e 7 casos reais ignorados; npm audit e npm audit --omit=dev reportaram zero vulnerabilidades. Nenhuma API real foi chamada.
- Diagramas Mermaid foram revisados estaticamente; não havia validador Mermaid instalado no ambiente. Nenhuma dependência foi adicionada para essa verificação.

**Documentos:** [índice](../README.md), [arquitetura](../architecture/ARQUITETURA.md), [testes](../quality/TESTES.md), [relatório de homologação](../quality/RELATORIO_HOMOLOGACAO_FRONTEND.md).

## 10/12/2026 — histórico do código

### Correções residuais e validação final

**Base:** branch `main`, commit inicial `fe0eac8df88dbf1bf3f268ba91cce0bebea8de8e` (commit anterior `688c03fcc36ae850269c273b4ead4d27a33ea30f`); working tree limpo. Escritas limitadas a `FrontEnd/`; sem commit, push, merge, PR ou operação em API externa.

- **Autenticação:** login e cadastro agora recebem `AbortSignal` ligado à tela/rota; respostas tardias de operações abandonadas não alteram sessão, não armazenam token e não redirecionam. Logout cancela ambas. O cancelamento de uma requisição de cadastro no navegador não desfaz uma criação que o servidor já tenha processado. Restauração de sessão, expiração 401 e preservação em 403 continuam cobertas.
- **Tasks:** o estado dirty é sincronizado no evento de edição. Confirmar descarte só limpa o rascunho após exclusão concluída; falha mantém formulário, valores e proteção. Logout e expiração podem chegar ao login sem prompt e removem o conteúdo protegido da sessão anterior.
- **Filtro por Task:** disponibilidade deriva do resumo analítico e do catálogo válido. Analytics reais desligados mantêm o filtro indisponível com explicação; fonte demo habilitada e API habilitada podem usá-lo. Erro de catálogo preserva seleção e consulta válida reconcilia Task removida. `task_id` permanece restrito ao resumo por Task.
- **Colaboradores:** falha preserva instante e valores da última resposta válida, mas marca fonte como desatualizada; a interface identifica realtime antigo de forma acessível, mostra sua idade e remove a indicação após recuperação. Polling de 30 segundos e pausa em aba oculta foram mantidos.
- **Fusos:** horários de recebimento usam utilitários centralizados; a consulta é identificada no fuso local do navegador e horários de negócio continuam no fuso configurado. Rótulos fixos de Brasília foram removidos. Runner e build usam o mesmo `VITE_BUSINESS_TIMEZONE`; E2E real compara com o valor do ambiente e usa navegador em outro fuso.
- **Validação desta rodada:** 466 testes Vitest em 72 arquivos; cobertura 93,53% statements, 91,10% branches, 94,78% functions e 96,19% lines; Playwright local 38 aprovados e 7 reais ignorados. Builds `VITE_ENABLE_TASK_ANALYTICS`/`VITE_ENABLE_ATTENDANCE` `0/0`, `1/0`, `0/1`, `1/1` aprovados; build seguro `0/0` restaurado. Auditorias npm com 0 vulnerabilidades.
- **Limitações:** homologação real segue bloqueada por API autorizada, URL, ambiente descartável, credenciais e condições externas de CORS/HTTPS. Referências #157 e #141 permanecem sem fechamento nesta rodada; produtividade, timeline, jornada formal, PWA e pendências de Agent/Backend não foram implementadas.

## 10/12/2026

### Auditoria final anterior às correções residuais (registro histórico)

**Base:** branch `main`, commit inicial `688c03fcc36ae850269c273b4ead4d27a33ea30f`; checkout limpo no início. Escritas somente em `FrontEnd/`; Backend, Agent e requisitos consultados em modo somente leitura.

- **Proteção operacional:** Configurações permanece global e é somente leitura por padrão. PUT exige `VITE_ENABLE_SETTINGS_WRITES=1`; o cliente preserva Bearer e não afirma autorização que o Backend não aplica. A produção remove somente `/mockServiceWorker.js` e falha fechada se a limpeza do worker de demonstração falhar.
- **Integrações e consistência:** timezone de negócio validado e configurável via `VITE_BUSINESS_TIMEZONE`; validadores analíticos aceitam fusos IANA e recusam divergência. Analytics validam data, username e Task. Relatórios descrevem escopo da equipe autenticada. O contrato atual aceita `task_id` na rota avulsa e sync; DTO do Agent ainda não o envia.
- **Atualização e filtros:** utilitário `useAutoRefresh` movido para `src/shared/lib/`; métricas atualizam em 30s, catálogos em 5min, a aba oculta pausa polling e respostas válidas de catálogo reconciliam seleções. Em voo, consultas lentas não são canceladas por retry duplicado.
- **Tasks:** proteção contra navegação/fechamento com rascunhos, confirmação de troca/cancelamento, limite explícito de 500 colaboradores, explicação do histórico em exclusão e atualização da lista para resultado ambíguo sem retry automático.
- **Responsividade:** matriz E2E ampliada para 640px e 1280px, além de 320, 360, 375, 390, 768, 1024, 1366 e 1920px; zoom CSS 200% validado.
- **Validação final:** `npm.cmd run check:full` passou com 438 testes Vitest em 72 arquivos; cobertura 93,70% statements, 91,04% branches, 94,98% functions e 96,27% lines; build 177,23 kB (56,66 kB gzip), bundle, 7 testes do runner, 15 smoke HTTP locais e 37 E2E locais aprovados, com 7 casos reais ignorados. `npm.cmd audit` e `npm.cmd audit --omit=dev` encontraram zero vulnerabilidades.
- **Combinações:** builds `VITE_ENABLE_TASK_ANALYTICS`/`VITE_ENABLE_ATTENDANCE` em `0/0`, `1/0`, `0/1` e `1/1` passaram com verificação do bundle; o build final foi restaurado para `0/0`. `npm.cmd test` separado também passou com 438 testes.
- **Comparação com baseline:** início em 419 testes/71 arquivos e 94,10% / 91,18% / 95,25% / 96,53% de cobertura. O resultado final permanece acima dos thresholds existentes; eles não foram alterados. Nenhuma dependência ou lockfile foi modificada nesta rodada.
- **Bloqueios:** homologação de API real aguarda ambiente autorizado, credenciais descartáveis, CORS explícito e HTTPS. Issue #156, Agent TaskId, produtividade/timeline e decisão de PWA permanecem externos. Não houve commit, push, merge, issue, PR ou escrita fora de `FrontEnd/`.

**Relatório A–S:** [Relatório de homologação](../quality/RELATORIO_HOMOLOGACAO_FRONTEND.md). **Evidências:** [Testes](../quality/TESTES.md), [Contratos da API](../integration/CONTRATOS_API.md), [Pendências Frontend](PENDENCIAS_FRONTEND.md) e [Pendências Backend](PENDENCIAS_BACKEND.md).

## 04/12/2026

### Integração, correção temporal e homologação local

**Base:** `main`, commit `0e050fb8685bcd9597409b3f558c0090ee9058ac`; working tree limpo no início. `origin/main` e `upstream/main` apontavam para o mesmo commit. Backend e Agent foram consultados somente para leitura.

- Confirmadas no Backend as rotas autenticadas `/dashboard/tasks-summary` e `/dashboard/attendance`, com schemas/filtros compatíveis com `validTaskSummary` e `validAttendance`. Atualizados comentários, mensagens dos cards e documentação que ainda afirmavam que as rotas não existiam.
- Corrigido `todayIso()` para usar o dia civil `America/Sao_Paulo`, independente do fuso do navegador. O card de jornada passou a apresentar o instante `as_of` da resposta; títulos e mensagens deixam claro que primeiro/último registro não representam ponto ou jornada concluída.
- Mantidas as flags analíticas independentes em `0` no `.env.example`: o Backend local tem contrato compatível, mas não há API implantada, CORS adequado nem contas autorizadas para homologação real. As quatro combinações foram compiladas e verificadas sem consultas externas.
- `npm audit` encontrou uma vulnerabilidade crítica em `cross-spawn` e uma alta em `ws`, ambas de dependências de desenvolvimento. `npm audit fix` atualizou apenas versões compatíveis no lockfile; `npm ci`, `npm audit` e `npm audit --omit=dev` terminaram sem vulnerabilidades.
- `npm run check:full` passou: 419 testes Vitest em 71 arquivos; cobertura de 94,10% statements, 91,23% branches, 95,25% functions e 96,53% lines; Playwright local com 35 aprovados, zero falhas e 7 casos reais ignorados. Os testes de contrato/HTTP simulados (15), configuração do runner (7) e bundle (5) passaram.
- CORS com wildcard e credenciais, diferença temporal do `/dashboard/summary`, fluxo legado do Agent e ausência de ambiente real foram documentados como dependências externas. Nenhum arquivo fora de `FrontEnd/` foi alterado; nenhum commit, push, merge, publicação ou chamada de API real foi executado.

**Escopo detalhado, critérios e PR sugerido:** [Relatório de homologação](../quality/RELATORIO_HOMOLOGACAO_FRONTEND.md). **Evidências:** [Testes](../quality/TESTES.md) e [Pendências Frontend](PENDENCIAS_FRONTEND.md).

## 01/12/2026

### Finalização, regressão e homologação local do Frontend

**Base inicial:** branch `main`, commit `99957592f03f816bc0bc0abe0974bb3023de2dfa`, working tree limpo. `upstream/main` consultado por `git ls-remote` aponta para `db4f38331acba911247d7c25bc02898c52f3ce25` (PR #163); o fork está quatro commits à frente e zero atrás. Pacote Frontend `1.1.0`. Backend e Agent foram somente leitura.

- Corrigido o refresh manual do Dashboard para também recarregar a jornada; adicionada regressão de componente.
- O runner real passou a aceitar exclusivamente `e2e/real-api.spec.js` com opções seguras. Testes negativos rejeitam arquivos de suíte extra, `--config`, `--test-dir`, caminhos de saída e atualização de snapshots. Os testes independentes de configuração e smoke analítico entraram em `npm run check`.
- Ampliadas expectativas de duração, fusos e rollover. Adicionados testes para troca de gestor durante leitura do JSON e renderização segura de títulos e nomes externos.
- Prettier corrigiu os dez arquivos apontados pela baseline. `npm audit` encontrou seis vulnerabilidades em dependências de desenvolvimento; Vite foi atualizado para 6.4.6, Vitest e coverage-v8 para 4.1.12, e as correções transitivas foram aplicadas sem `--force`. Auditoria final: zero vulnerabilidades.
- `npm run check:full` passou: 416 testes em 70 arquivos; cobertura 94,04% statements, 91,13% branches, 95,23% functions e 96,46% lines; build, cinco testes de bundle, sete testes de configuração, 15 smoke tests e Playwright com 35 aprovações, zero falhas e sete skips da API real.
- Os quatro builds de flags analíticas passaram, sem consultas externas; o padrão `0/0` foi restaurado. Bundle principal: 175,39 kB (56,14 kB gzip). O preview encerrou sem deixar listener na porta 5173.
- Não havia URL, credenciais descartáveis ou declaração de autorização. `npm run test:e2e:real` foi recusado na checagem de precondições, sem build ou rede. Nenhuma integração real, CORS, TLS, persistência ou isolamento do Backend foi homologado.
- Reconfirmado no GitHub: #157 no backlog, #141 aberta e PR #163 integrado. O Backend no checkout persiste intervalos pelo sync, mas ainda não publica `/dashboard/attendance`, `/dashboard/tasks-summary` ou `/tasks/my-tasks`; o Agent ainda envia por `/activities/`.

**Escopo:** todas as mudanças desta revisão pertencem a `FrontEnd/`. Nenhum commit, push, merge, publicação ou operação de API real foi executado. Evidências atuais em [Testes](../quality/TESTES.md) e dependências remanescentes em [Pendências Frontend](PENDENCIAS_FRONTEND.md).

## 30/11/2026

### Auditoria do PR #163 e issues #157/#141

**Registro histórico:** os estados e resultados abaixo descrevem a inspeção anterior à finalização desta mesma data.

- Consultados PR #163, issues #157 e #141 e os diretórios Backend e Agent somente para leitura. O PR #163 persiste `task_id`, `scope`, `started_at`, `ended_at`, calcula `duration_seconds` e grava `captured_at` no sync; os endpoints de leitura continuam sem expor eventos por Task. O Agent ainda envia pela rota legada e não inclui os novos campos.
- Confirmado que `/dashboard/tasks-summary` e `/dashboard/attendance` não estão declarados no Backend. A integração de analytics foi classificada como bloqueada por dependência; o Frontend não passa a chamar essas rotas em produção. Produtividade e timeline também ficam indisponíveis até existir contrato e regra de negócio.
- Atualizada a mensagem do card Tempo por Task para distinguir persistência no sync de exposição em endpoints de leitura. Atualizados os contratos candidatos e as pendências Backend/Frontend com parâmetros, campos, autenticação, respostas esperadas, equipes responsáveis e critérios de aceite.
- Revisados `VITE_API_URL`, envio Bearer, erros HTTP/rede, filtros, validadores e fusos. A URL configurada está vazia no ambiente local; o fallback de desenvolvimento é localhost e o build de produção usa mesma origem. CORS com wildcard/credenciais no Backend e falta de ambiente HTTPS/E2E real seguem externos.
- O teste de API real permaneceu sem execução: RUN_REAL_API, credenciais descartáveis e VITE_API_URL não estão configurados. Nenhum endpoint real foi chamado e nenhuma integração real foi declarada como concluída.

**Arquivos alterados:** `src/features/dashboard/components/TaskSummaryCard.jsx` e teste; `src/shared/api/contracts.js`; `e2e/real-api.spec.js`; `docs/README.md`, `docs/CONTRATOS_API.md`, `docs/PENDENCIAS_BACKEND.md`, `docs/PENDENCIAS_FRONTEND.md` e este histórico.

**Testes desta revisão:** `npm run check` passou (lint, Prettier, typecheck, 372 testes Vitest, cobertura 93,99% statements, 90,9% branches, 95,17% functions e 96,39% lines, build e 4 verificações de bundle). `npm run test:e2e` passou com 34 cenários aprovados e 2 testes de API real ignorados por ausência de `RUN_REAL_API`/credenciais. Nenhuma API real foi chamada.

### Correção de URL da API e homologação local do Frontend

**Registro histórico:** resultados e quantidades desta etapa são válidos para aquela execução, não para a regressão final abaixo.

- A inspeção inicial encontrou branch `main` limpa em `da8a590`, alinhada ao `origin/main`. A consulta ao GitHub confirmou que o fork está um commit à frente e zero atrás do oficial (`db4f383`), sem PR aberto; o PR #163 está integrado. A issue #157 permanece aberta e a #141 foi reaberta. As novas issues #158–#162 são filhas do trabalho de interface/configuração do Agent.
- A inspeção das rotas do Backend confirmou que `/dashboard/attendance` e `/dashboard/tasks-summary` seguem ausentes. A rota `POST /activities/sync` do PR #163 persiste intervalos e TaskId, mas não publica agregação analítica; o Agent neste checkout ainda usa a rota legada. FE-02 continua bloqueada por contrato e FE-01 por ambiente real.
- `resolveApiBaseUrl` agora aceita somente URLs HTTP(S) absolutas válidas ou caminhos same-origin iniciados por `/`. Rejeita URL malformada, esquema não HTTP(S), query/fragmento e credenciais; a chamada mostra erro de configuração antes do `fetch`, sem repetir o valor configurado. O cliente também impede API HTTP em uma página HTTPS, sem alterar a segurança do navegador. O fallback de desenvolvimento e o build same-origin permanecem válidos.
- Foram adicionados testes para URL inválida, garantia de que requisições com configuração inválida ou mixed content não são enviadas e apresentação de 5.400, 86.400 e 90.000 segundos como `1h 30min`, `24h 00min` e `25h 00min`.
- Baseline local: 372 testes, 93,99% statements, 90,85% branches, 95,17% functions, 96,39% lines; E2E 34 aprovados e 2 ignorados. Resultado final: 384 testes em 64 arquivos, 94,04% statements, 90,95% branches, 95,20% functions e 96,46% lines; E2E local 34 aprovados, 0 falhas e 2 ignorados. Lint, formatação, typecheck, build e quatro verificações de bundle passaram.
- Não havia URL de API autorizada, ambiente de homologação nem credenciais descartáveis configuradas. Nenhuma API real foi chamada; os testes E2E reais permaneceram ignorados. CORS/HTTPS, autorização entre gestores e dados reais continuam não homologados.

**Arquivos alterados neste ciclo:** `src/shared/api/api.js`, `src/shared/api/api.test.js`, `src/shared/lib/duration.test.js`, `docs/README.md`, `docs/PENDENCIAS_FRONTEND.md`, `docs/CONTRATOS_API.md`, `docs/ARQUITETURA.md`, `docs/FUNCIONALIDADES.md`, `docs/TESTES.md` e este histórico. Todas as alterações pertencem a `FrontEnd/`.

## 07/11/2026

### Consolidação documental

- Reorganizados os documentos em oito arquivos: índice, arquitetura, contratos, funcionalidades, pendências separadas por responsável, testes e este histórico. O README do Frontend aponta para o índice e os novos guias.
- Os cinco documentos redundantes foram absorvidos e removidos depois da migração do conteúdo útil. Datas e registros históricos foram mantidos; apenas os cabeçalhos repetidos foram agrupados.
- As contagens agregadas antigas da matriz e do plano divergiam: uma versão registrava 13 itens parciais e 12 pendentes; a outra, 12 parciais e 13 pendentes. Esses totais não foram reaproveitados como estado atual; as listas usam IDs acionáveis e evidência por item.
- A conferência documental usa o código em c47346a como última base com resultados de testes registrados. Esta consolidação não executou testes de aplicação e não alterou código de produto.
- Validados os nove Markdown vigentes: nenhum link local quebrado; o Prettier passou para os oito documentos e para `FrontEnd/README.md`; `git diff --check` passou. A busca não encontrou links para os cinco arquivos removidos. Não foram executados testes de aplicação nem criado commit ou push.

### reauditoria final pós-commit

**Base revalidada:** branch `main`, HEAD `c47346a53da65ef8cc9fa8bccf7b4106e1bbd545`; checkout limpo no início. A auditoria não encontrou falha adicional comprovada que exigisse alteração de código. Os documentos vigentes foram atualizados para apontar ao HEAD correto e registrar os resultados efetivamente reexecutados.

- Revisados os fluxos de sessão/401/403, proteção de rotas, chamadas Bearer, estado de Dashboard/Colaboradores/Tasks/Relatórios/Configurações e contrato de API local.
- Confirmado no Backend local que CRUD de Tasks e `/users/` exigem JWT de gestor e escopam a equipe. `/dashboard/tasks-summary` e `ActivityLog.task_id` continuam ausentes; o Agent também não envia `task_id`.
- `npm.cmd run check:full` passou: 372 testes Vitest em 64 arquivos; cobertura 93,99% statements, 90,85% branches, 95,17% functions e 96,39% lines; build e 4 verificações de bundle passaram; E2E com 34 aprovações, 0 falhas e 2 testes de API real ignorados.
- API real, Backend em execução, Agent e ambiente HTTPS não foram testados. Os pré-requisitos e as credenciais de homologação dos testes reais não estavam todos configurados; nenhuma API externa foi chamada.
- Documentos atualizados nesta reauditoria: `docs/ALTERACOES.md`, `docs/MATRIZ_ISSUES_FRONTEND.md`, `docs/PENDENCIAS.md`, `docs/PLANO_EXECUCAO_FRONTEND.md`, `docs/RELATORIO_EXECUCAO_FRONTEND.md` e `docs/TESTES.md`. Nenhum arquivo fora de `FrontEnd/` foi alterado.

### sincronização com o PR #148 e atribuição segura de Tasks

**Base auditada:** branch `main`, HEAD `e65caec77225d49c181c1ac46cc364468dd1bef4`, com o merge local do PR #148 (`db8f46c`); o checkout estava limpo antes das alterações. Esta rodada escreveu somente em `FrontEnd/`.

- Atualizado o cliente para consultar `/users/` com Bearer e validar UUIDs antes de oferecer integrantes da equipe na atribuição de Tasks. A seleção permanece bloqueada para clientes sem essa consulta segura; equipe vazia ainda permite criar Task sem atribuições.
- Atualizados o formulário, a página de Tasks e os avisos de Colaboradores/Dashboard para refletir o escopo por gestor e esclarecer que atribuir uma Task não inicia captura no Agent.
- Acrescentados testes para validação estrita dos colaboradores, Bearer e respostas inválidas, seleção/criação com equipe autenticada, equipe vazia, retry de sessão após falha temporária e descarte de identidade antiga após logout/troca de gestor.
- Atualizado o E2E para verificar `GET /users/` autenticado e atribuição via `POST /tasks/`. A fixture final usa somente os campos de colaborador definidos no contrato de Task.
- Reconciliados README e documentos de arquitetura, funcionalidades, contratos, matriz, pendências, plano, testes e relatório com o estado local observado depois do PR #148. Os registros anteriores foram mantidos como históricos.

**Arquivos desta rodada:** `README.md`; `docs/README.md`, `ARQUITETURA.md`, `CONTRATOS_API.md`, `FUNCIONALIDADES.md`, `MATRIZ_ISSUES_FRONTEND.md`, `PENDENCIAS.md`, `PLANO_EXECUCAO_FRONTEND.md`, `RELATORIO_EXECUCAO_FRONTEND.md`, `TESTES.md` e este arquivo; `e2e/app.spec.js`; `src/features/collaborators/pages/CollaboratorsPage.jsx`; `src/features/dashboard/components/DashboardMetrics.jsx`; `src/features/tasks/components/TaskForm.jsx`, `hooks/useTasks.session.test.jsx`, `pages/TasksPage.jsx` e `pages/TasksPage.test.jsx`; `src/shared/api/api.js`, `api.test.js`, `contracts.js`, `validators.js`, `validators.test.js`; `src/shared/auth/ManagerSession.test.jsx`.

**Validação final:** `npm.cmd run check:full` passou após as edições finais: lint, Prettier, typecheck, 372 testes Vitest em 64 arquivos, build, 4 verificações de bundle e Playwright com 34 aprovações, 0 falhas e 2 testes de API real ignorados. Cobertura Vitest: 93,99% statements, 90,85% branches, 95,17% functions e 96,39% lines. Nenhuma API real, Backend, Agent ou serviço externo foi executado.

**Estado das issues:** #131 permanece aberta e parcialmente atendida no escopo Frontend; a sessão local e os fluxos protegidos têm testes, mas a homologação real não foi feita. A atribuição da equipe agora usa o endpoint protegido disponível. #132 permanece parcial por falta de implantação externa/HTTPS e agregação real. #140 permanece parcialmente bloqueada pela ausência de `/dashboard/tasks-summary` e `ActivityLog.task_id` no Backend e de `task_id` enviado pelo Agent.

**Commit sugerido (não criado):** `fix(frontend): align task assignments with manager scope`. Descrição: consultar a equipe do gestor e validar UUIDs nas atribuições; cobrir sessão, atribuição e respostas antigas; documentar a integração do PR #148 e as dependências abertas de #131, #132 e #140. Nenhuma issue foi fechada automaticamente.

## 04/11/2026

### preparação do Dashboard analítico por Task

Este registro descreve somente a fotografia e os testes executados em 04/11. Sua afirmação de que `/users/`, realtime e resumo não tinham escopo de equipe foi superada pela auditoria local do PR #148 em 07/11; consulte a entrada vigente acima.

- `useTaskAnalytics` agora seleciona uma fonte explícita: em produção, lista Tasks por `GET /tasks/` usando cliente HTTP e JWT; resumo candidato continua somente no adaptador MSW de desenvolvimento. `useDashboardData` e `useTaskAnalytics` descartam o estado e as respostas antigas ao trocar/remover a sessão do gestor. Nenhuma rota analítica inexistente é chamada.
- O card de resumo valida o contrato candidato antes de apresentar dados. A formatação compartilhada aceita somente segundos inteiros não negativos e exibe segundos quando a duração é inferior a um minuto.
- Criados `TaskProductivityCard` e `TaskActivityTimeline`, junto com validadores de dados candidatos. Os componentes mostram dependência do Backend sem produzir números; a timeline ordena por instante explícito, não exibe título da janela e não calcula intervalos. Atualização manual está disponível quando um serviço de timeline for conectado.
- Filtros gerais permanecem separados do filtro de Task. O Dashboard informa que `/users/`, realtime e resumo ainda não têm escopo de equipe; a lista de Tasks usa a rota autenticada, mas não corrige autorização das demais consultas.
- Pendências, contratos candidatos, matriz RF-27/RN-19/CA-10/CA-11/CA-12 e registro de testes estão em `PENDENCIAS.md`, `CONTRATOS_API.md` e `TESTES.md`.

**Arquivos desta rodada:** `src/features/dashboard/services/taskAnalyticsSource.js`, hooks `useTaskAnalytics.js`/`useDashboardData.js`, seus testes, `src/features/dashboard/components/TaskSummaryCard.jsx`, `TaskProductivityCard.jsx`, `TaskActivityTimeline.jsx`, `DashboardPage.jsx`, `DashboardFilters.jsx`, validadores/contratos da API, `src/shared/lib/duration.js` e documentos do Dashboard em `docs/`.

**Verificação:** `npm.cmd run check` passou (365 testes Vitest; cobertura 93,25% statements, 90,58% branches, 94,96% functions e 95,68% lines; build e 4 verificações do bundle passaram). `npm.cmd run test:e2e` passou com 34 cenários aprovados, nenhum erro e 2 testes opt-in de API real ignorados. Nenhuma API real ou Backend/Agent foi executado.

## 30/10/2026

### resiliência e acessibilidade do frontend

**Base auditada:** branch `main`, HEAD `eec089a976cd2678473ad2f992269538fd1a4a57`; a árvore inicial estava limpa. Todas as alterações permaneceram em `FrontEnd/`.

- A camada HTTP agora traduz os status 400, 401, 403, 404, 409, 422, 429 e 5xx em mensagens seguras e compreensíveis, sem refletir `detail` do servidor na mensagem exibida. Os fluxos de autenticação continuam usando mensagens de contexto próprio.
- Atualizações parciais de Colaboradores mantêm a última resposta válida da fonte que falhou, com o estado parcial/erro e a hora válida já anunciados pela página.
- Axe passou a verificar WCAG 2.2 A/AA e passou a cobrir Tasks e login. E2E acrescentou reflow em 320 px e 1024 px.
- Adicionados testes de status HTTP seguros e de retenção de dados válidos em falha parcial.
- Nenhum contrato foi criado. O backend continua sem consulta autenticada de colaboradores por gestor; a seleção de colaboradores reais em Tasks permanece bloqueada. API real não foi homologada.

**Arquivos desta rodada:** `src/shared/api/api.js`, `src/shared/api/api.test.js`, `src/dev-mocks/client.test.js`, `src/features/collaborators/hooks/useCollaboratorsData.js`, `src/features/collaborators/hooks/useCollaboratorsData.test.js`, `e2e/accessibility.spec.js`, `e2e/accessibility-auth.spec.js`, `e2e/app.spec.js`, `docs/TESTES.md`, `docs/PENDENCIAS.md`, `docs/CONTRATOS_API.md` e este documento.

**Validação:** o baseline de `eec089a` foi confirmado em cópia temporária dentro de `FrontEnd/`: Vitest 338 aprovados e Playwright 30 aprovados + 2 testes de API real ignorados. Nesta rodada, lint, format:check, typecheck, build e test:bundle passaram; Vitest aprovou 348 testes em 61 arquivos (93,16% statements, 89,60% branches, 94,79% funções, 95,60% linhas). Playwright aprovou 34 cenários, falhou em 0 e ignorou 2 testes opt-in de API real. Axe não detectou violações nas oito varreduras executadas. Nenhuma API real foi chamada.

### auditoria de regressão após CRUD autenticado

**Base auditada:** HEAD e referência solicitada são `04a272798219dd56a424847e73fad02298a0b3e3`; a árvore inicial estava limpa. As alterações desta auditoria ficaram em `FrontEnd/`.

### Correções e verificações

- Corrigido o desempate da ordenação padrão de Tasks: datas iguais agora usam UUID decrescente, igual ao `order_by(created_at DESC, id DESC)` do backend. Não foi necessário refazer a listagem após mutações bem-sucedidas: POST/PUT retornam a Task validada e DELETE confirma `204`; o recarregamento permanece disponível para conciliar estado após falha ambígua de rede.
- Acrescentados testes de sessão que iniciam listagem e criação pendentes, fazem logout e login de outro gestor e confirmam cancelamento e descarte das respostas antigas. Testes do hook cobrem cancelamento de criação, edição e exclusão ao desmontar. Os fluxos de listagem e de todas as mutações percorrem `401`, remoção do token e desmontagem do conteúdo protegido.
- Confirmados por leitura os contratos backend de `/auth/*`, CRUD `/tasks/`, `GET /users/` e associação. A atribuição real segue bloqueada: `GET /users/` é global e não há endpoint autenticado de equipe.
- Reconfirmadas as divergências Agent/backend: associação do Agent usa `associate/` com `code` e `hostname`, enquanto o backend usa `/collaborators/associate` com `association_code` e `machine_name`; `GET /tasks/my-tasks` não existe no backend e o CRUD atual exige JWT de gestor. Pendências AG-01/AG-02 permanecem externas.

### Arquivos alterados

- `src/features/tasks/lib/taskList.js` e `taskList.test.js`.
- `src/features/tasks/hooks/useTasks.test.js` e `useTasks.session.test.jsx`.
- `src/shared/auth/ManagerSession.test.jsx`.
- `docs/PENDENCIAS.md`, `docs/CONTRATOS_API.md`, `docs/TESTES.md` e este documento.

`npm.cmd run check` passou: lint, Prettier, typecheck, 338 testes Vitest, build e 4 verificações de bundle. `npm.cmd run test:e2e` executou 32 cenários: 30 passaram e 2 testes de API real foram ignorados por não haver ambiente/credenciais autorizados configurados. Nenhuma API real foi chamada; backend, Agent e arquivos fora de `FrontEnd/` foram somente leitura. Nenhum commit, PR ou push foi criado.

### integração com os contratos atuais do Backend

**Base verificada:** branch main, HEAD cccc5ac2bf6f7482fc65ba28cb7443bc02a633de. Todos os arquivos alterados nesta tarefa pertencem a FrontEnd/.

### Integrações e correções

- Integração autenticada de Tasks com GET/POST /tasks/, GET/PUT/DELETE /tasks/{task_id}, validação de payload/resposta, UUID, cancelamento, prevenção de envios duplicados, concorrência e DELETE 204.
- Compatibilidade de schemas: título até 200 caracteres; descrição opcional/nula até 5.000 caracteres; criação sem colaboradores; update parcial por PUT; omissão preserva atribuições; lista vazia remove atribuições quando enviada.
- Interface de seleção de colaboradores mantida somente em desenvolvimento/testes. Em produção, o GET /users/ global não é usado para sugerir equipe; a Task pode ser criada sem colaboradores e as atribuições existentes ficam visíveis sem edição.
- Integração do association_code do ManagerProfileOut no fluxo de sessão. Código de seis dígitos é validado como string, zeros à esquerda são preservados, valor da sessão é reutilizado sem GET /auth/me redundante e o estado é descartado ao trocar identidade/sessão.
- Avisos de Dashboard, colaboradores, relatórios e configurações esclarecem que as rotas globais atuais não validam nem isolam dados por gestor. A interface não afirma que tais registros ou exportações representam a equipe do gestor autenticado.
- Mocks de desenvolvimento e testes atualizados para distinguir ManagerOut de cadastro e ManagerProfileOut de /auth/me, simular payload/response de Task coerentes e responder DELETE com 204. O verificador de produção continua excluindo handlers e rotas demonstrativas.
- Documentação atualizada com os contratos confirmados, pendências e resultados de execução, preservando snapshots históricos.

### Arquivos modificados nesta rodada

- src/shared/api/api.js, contracts.js, validators.js e testes correspondentes.
- src/shared/auth/ManagerSession.test.jsx.
- src/features/dashboard: DashboardPage, AssociationCodeCard, DashboardStatusNotice, useAssociationCode e testes.
- src/features/tasks: TaskForm, TaskList, TasksPage, useTasks e testes.
- src/features/collaborators/pages/CollaboratorsPage.jsx.
- src/features/reports/pages/ReportsPage.jsx.
- src/features/settings/pages/SettingsPage.jsx.
- src/dev-mocks/client.js, handlers.js e testes.
- src/app/App.test.jsx.
- e2e/app.spec.js e e2e/accessibility.spec.js.
- docs/PENDENCIAS.md, docs/CONTRATOS_API.md, docs/TESTES.md e este documento.

A lista exata de arquivos e os resultados automatizados estão registrados em TESTES.md e no diff desta alteração. Não foram alterados backend/, agent/, requisitos/ ou arquivos fora de FrontEnd/. Nenhum commit, push ou PR foi criado.

### Pendências que permanecem

- Backend: autorização e escopo por gestor em usuários, atividade, Dashboard, exportações e configuração; endpoint seguro da equipe; CORS/origem de implantação; timezone, idempotência, status por máquina, config singleton/seed e agregação por Task/jornada.
- Agent: caminho e campos de associação ainda não correspondem ao backend; listagem de Tasks via token do Agent e envio de task_id/idempotente para atividade não estão implementados ponta a ponta.
- Homologação real: depende de API, banco descartável, CORS e credenciais de teste autorizadas. Status e issues externas não confirmados nesta sessão.
- Detalhes, evidências e critérios de aceite estão em [pendências do Backend](PENDENCIAS_BACKEND.md) e [pendências do Frontend](PENDENCIAS_FRONTEND.md); contratos atuais e propostas estão separados em [CONTRATOS_API.md](../integration/CONTRATOS_API.md).

As entradas anteriores abaixo foram preservadas. Estados anteriores que descrevem Tasks como indisponíveis e /auth/me sem association_code são snapshots dos commits indicados e foram superados pela auditoria de 30/10/2026.
---

## 22/10/2026

### auditoria e validação da US-16.1

- **Contrato no registro histórico:** a leitura do backend local confirmou que `/dashboard/tasks-summary` não existia em `backend/app/routers/dashboard.py`; o schema de atividade também não recebia `task_id`. Naquela rodada, a forma de resposta e os parâmetros eram uma proposta; a reclassificação e o contrato implementado depois estão em [BE-12](PENDENCIAS_BACKEND.md#be-12--alinhar-ingestão-de-taskid-e-homologar-analytics-por-task). Nenhuma chamada de produção foi criada com o contrato candidato daquela rodada.
- **Frontend preservado:** a prévia por Task permanece identificada como demonstração e separada do Dashboard real. Filtros, barras acessíveis, atividade geral sem Task, estados assíncronos, cancelamento e descarte de respostas antigas continuam cobertos. O filtro de Task não altera indicadores sem vínculo confiável.
- **Regressão adicionada:** teste do cartão confirma que uma Task com duração de zero segundos permanece válida e expõe barra acessível em 0%, sem confundir valor zero com ausência de dados.
- **Validação:** teste focado 4/4; lint, format check, typecheck, build e teste E2E passaram; cobertura passou com 297 testes em 58 arquivos. Evidências completas e os dois testes de API real ignorados estão em [Testes](../quality/TESTES.md).
- **Limites:** não foi possível integrar dados reais sem endpoint, schema, vínculo `task_id`, regra de agregação e autorização/escopo fornecidos pelo Backend. Nenhuma API real foi chamada; não houve alteração fora de `FrontEnd/`, nem commit, push, PR ou mudança de issue.

## 21/10/2026

### formatação e revalidação dos contratos

- **Estado inicial:** branch `main`, HEAD `fc3132ab5133b2ad9ea12da1e8ce1bbb987822eb`, igual a `origin/main`; árvore de trabalho limpa. A primeira execução de `npm.cmd run format:check` apontou somente `docs/ARQUITETURA.md` e `docs/README.md`.
- **Formatação:** aplicados Prettier aos dois documentos indicados; títulos, tabelas, links, exemplos e blocos Mermaid foram preservados.
- **Contratos:** revalidados os endpoints reais de autenticação, dados, categorias e exportação; as rotas MSW de Tasks/jornada/Agent foram separadas dos contratos Backend; as propostas de CRUD, associação e agregação continuam marcadas como não implementadas.
- **F-04:** confirmados `GET/POST /tasks/` no cliente demonstrativo e nos handlers; `PUT/DELETE /tasks/{task_id}` também coincidem. Testes existentes cobrem o ciclo de CRUD demonstrativo e a integração do cliente com MSW. A pendência permanece resolvida apenas no Frontend local.
- **Issues:** consulta ao GitHub em 21/10/2026 confirmou #133, #134, #137, #138 e #140 abertas. #133 aguarda CRUD Backend; #134 tem interface parcial e depende da integração; #137 aguarda autorização/isolamento; #138 aguarda homologação da sessão com API real; #140 aguarda agregação Backend.
- **Documentos atualizados:** `ARQUITETURA.md`, `README.md`, `CONTRATOS_API.md`, `PENDENCIAS.md`, `MATRIZ_ISSUES_FRONTEND.md`, `PROPOSTA_CONTRATOS_BACKEND.md`, `TESTES.md`, este histórico e `RELATORIO_EXECUCAO_FRONTEND.md`.
- **Verificações:** Prettier, ESLint e typecheck passaram. `npm.cmd run check:full` passou: 296 testes em 58 arquivos, cobertura 93,30% statements / 89,55% branches / 95,06% functions / 95,49% lines, 4 verificações de bundle e E2E com 30 aprovados e 2 cenários de API real ignorados.
- **Limites:** não foi chamada API real nem executado teste do Backend/Agent. As rotas de dados continuam sem autorização por gestor no Backend; Tasks persistentes e associação seguem ausentes.
- **Permissões:** `git diff` contém alterações somente em `FrontEnd/docs/`; nenhum código-fonte ou arquivo externo foi alterado. `check:full` regenerou artefatos ignorados de build/cobertura nas pastas de saída já existentes de `FrontEnd/`. Não houve commit, push, PR, merge, alteração de issue ou deploy.

### correção e encerramento local de F-04

- **Diagnóstico:** em `a20750c` na branch `main`, `devApi.createTask()` enviava POST `/tasks`, enquanto o handler MSW declarava `/tasks/`. O teste integrado reproduziu a falha: o handler curinga respondeu 501.
- **Código e testes:** alinhado o POST do cliente a `/tasks/`; o teste de cliente agora fixa pathname, método, autenticação, Content-Type, payload, validação da resposta e erro HTTP. Os testes de handlers cobrem o ciclo demonstrativo, status HTTP, reset e integração cliente + MSW real de testes.
- **Documentação:** atualizado o status de F-04 e a descrição em Pendências, Contratos da API, Proposta de contratos do Backend, Matriz de issues, Funcionalidades, Testes, Plano e Relatório; o histórico do diagnóstico anterior foi preservado.
- **Validação focada:** `npm.cmd run test -- src/dev-mocks/client.test.js src/dev-mocks/handlers.test.js` — 2 arquivos e 18 testes passaram.
- **Verificações gerais:** lint, typecheck, cobertura (296 testes/58 arquivos), build, 4 verificações do bundle e E2E (30 aprovados/2 testes reais ignorados) passaram. O `format:check` global aponta somente `docs/ARQUITETURA.md` e `docs/README.md`, que não foram alterados nesta tarefa; por isso `check:full` parou nessa etapa. Os demais comandos foram executados separadamente.
- **Limites:** F-04 cobre somente a rota demonstrativa. Issues #133 e #134 continuam abertas; CRUD real, autorização por gestor e integração da interface dependem do Backend.

### auditoria e rastreabilidade documental

- **Objetivo:** confrontar os 11 documentos existentes em FrontEnd/docs com o código local, requisitos, Backend, Agent e estado oficial de issues/PRs, preservando o conteúdo anterior.
- **Documentos atualizados:** ALTERACOES, ARQUITETURA, CONTRATOS_API, FUNCIONALIDADES, MATRIZ_ISSUES_FRONTEND, PENDENCIAS, PLANO_EXECUCAO_FRONTEND, PROPOSTA_CONTRATOS_BACKEND, README, RELATORIO_EXECUCAO_FRONTEND e TESTES.
- **Natureza:** índice e trilha de leitura ampliados; mapa arquitetura/mock-prod adicionados; relações de funcionalidade, requisito, código, endpoint e teste explicitadas; catálogo de rotas do Backend e caminho /tasks versus /tasks/ documentados; propostas externas com riscos, efeitos e critérios conectados a IDs.
- **Motivo:** melhorar navegação e distinguir evidência atual, histórico, demonstração e contrato proposto; corrigir a fotografia de estado anterior ao HEAD f8556a1 e registrar a diferença de caminho de criação de Task.
- **Rastreabilidade:** issues oficiais consultadas: 38 (35 abertas, 3 fechadas); PR #128 aberta entre a branch pessoal e a main oficial; PRs #122/#123 integradas. Consulte o [índice](../README.md), as [Funcionalidades](../integration/FUNCIONALIDADES.md) e as listas de [Pendências do Backend](PENDENCIAS_BACKEND.md) e [Frontend](PENDENCIAS_FRONTEND.md).
- **Validação e limites:** testes de código não foram reexecutados nesta auditoria documental. A revisão local do estado, caminhos e documentos foi registrada em [Relatório](../quality/TESTES.md); nenhum endpoint real foi chamado.
- **Pendência adicionada:** F-04 registra divergência textual entre POST /tasks no cliente demonstrativo e POST /tasks/ no handler. Compatibilidade do matcher ainda precisa de validação; nenhum defeito foi declarado reproduzido.
- **Escopo:** todas as escritas ficaram dentro de FrontEnd/docs/. Nenhum código, arquivo externo, issue, PR ou remoto foi alterado; nenhum commit, push ou merge foi feito.

### conclusão da interface de Tasks e prévia analítica

- **Tasks (#134):** adicionados formulário e lista com título, descrição e seleção múltipla de colaboradores; CRUD da demonstração em memória, busca por título/descrição, ordenação por título/data, detalhes, confirmação antes da exclusão e estados acessíveis. Em produção, a prévia permanece desabilitada enquanto a API não oferece contrato.
- **Dashboard (#98/#140):** adicionado filtro e card de resumo por Task usando apenas `devApi` nos mocks de desenvolvimento. A rota demonstrativa responde com lista vazia; o filtro não altera os indicadores gerais ou categorias e não inventa tempo de trabalho.
- **Mocks e regressão de sessão:** adicionados handlers locais de cadastro/login/identidade e colaboradores demonstrativos para navegar pelas rotas protegidas em desenvolvimento. O aviso de mocks deixa explícito que auth, colaboradores, Tasks e jornada são dados simulados.
- **Contratos e rastreabilidade:** validadores e tipos da camada de demonstração foram adicionados; contratos candidatos estão centralizados em [Pendências do Backend](PENDENCIAS_BACKEND.md). Matriz e funcionalidades distinguem interface parcial de persistência/integração backend.
- **Validação:** resultados desta revisão estão em [Testes](../quality/TESTES.md).

### Autenticação real do gestor e proteção das páginas

- **Issues:** avanço de #112 e #138, em resposta à issue #138 aberta em 21/10. O checkout inicial estava limpo em `main` no commit `eb099637`; a PR #128 com cinco commits e alterações apenas em `FrontEnd/` permanecia aberta e não integrada a `upstream/main`.
- **Formulários:** `AuthPage` passou a enviar cadastro/login aos contratos existentes. Valida e-mail, mínimo de 8 caracteres e máximo de 72 bytes UTF-8 no cadastro; trata credencial inválida, e-mail já usado, 422, timeout/rede e prevenção de envio duplicado. Cadastro retorna confirmação e exige ação separada para entrar; não autentica automaticamente.
- **Sessão:** criado `ManagerSessionProvider` com armazenamento do token somente em `sessionStorage`, validação do token e identidade via `GET /auth/me`, restauração após refresh, logout e proteção das cinco páginas do gestor. Nenhum token ou senha é registrado.
- **Cliente HTTP:** chamadas a usuários, realtime, resumo, exportações e configurações enviam Bearer da sessão. HTTP 401 coordena limpeza da sessão e redirecionamento; HTTP 403 preserva a identidade. Cadastro/login permanecem públicos; o Bearer de `/auth/me` usa o token recebido explicitamente.
- **Navegação/testes:** Sidebar mostra e-mail validado e botão de saída. Foram adicionados testes de auth, API, sessão, guarda de rotas e E2E mockado. O fluxo real do servidor não foi executado.
- **Dependência crítica:** `/auth/me` é protegido no backend, mas rotas de dados atuais ainda não exigem token nem filtram por gestor. A guarda React e o envio de Bearer não oferecem autorização; ver B-01/#137 em [Pendências do Backend](PENDENCIAS_BACKEND.md#mapeamento-dos-registros-anteriores). O card de associação continua oculto porque falta contrato de código (#113).
- **Validação:** resultados de `check`, `check:full`, Playwright e auditoria npm estão em [Testes](../quality/TESTES.md). A auditoria npm atual não obteve conexão ao registry.
- **Escopo:** alterações persistentes nesta execução restritas a `FrontEnd/`. Nenhum commit, push, merge, issue, PR, deploy ou chamada à API real foi feito.

## 16/10/2026

### Atividade em tempo real, filtros do painel e busca de tarefas

- **Visualização:** a lista agora mostra o estado de atividade retornado pela API, o aplicativo mais recente e o tempo desde a captura. Essa idade não é apresentada como conexão ou sincronização confirmada.
- **Filtros:** adicionadas pesquisa por nome/usuário/departamento, filtros combináveis de estado e aplicativo, ordenação por nome/idade da captura, contagem de resultados e limpeza.
- **Atualização:** a ação manual reutiliza as chamadas já existentes para `/users/` e `/activities/realtime`; o hook mantém cancelamento e ignora respostas antigas. Não foi adicionado polling.
- **Arquitetura:** a normalização e o filtro exato de `process_name` foram movidos para `shared/lib` e são reutilizados por Dashboard e Colaboradores.
- **Privacidade:** `hostname` existe na resposta, mas não é exibido nem filtrável até o Backend aplicar autorização e escopo por gestor. `window_title` continua fora da interface.
- **Contratos externos:** `PENDENCIAS.md` já documenta as lacunas do status de conexão (B-10/I-05), associação (I-02), autorização (B-01) e interface desktop do Agent (A-01); esta revisão acrescenta o bloqueio explícito de exposição de máquina à pendência B-01.
- **Validação:** resultados desta revisão em [Testes](../quality/TESTES.md).
- **Dashboard:** adicionados seleção e contagem de aplicativos derivados do `process_name` realtime, combináveis com o usuário. O filtro atua somente na lista de última atividade; resumo diário e indicadores permanecem sem filtro de aplicativo. Nomes são formatados para leitura, mas o valor original continua sendo usado na filtragem.
- **Tasks:** a lista demonstrativa de desenvolvimento recebeu pesquisa por descrição com ação explícita para limpar, contagem que identifica a pesquisa ativa, ordenação por data/descrição e seleção local para consultar detalhes. A lista continua em memória mock; nenhum endpoint foi criado, e a seleção não inicia monitoramento.
- **Envios:** `useTasks` agora ignora novas chamadas de criação enquanto uma já está em andamento, evitando a criação duplicada por acionamentos rápidos.
- **Agent:** `PENDENCIAS.md` registra em A-01 o placeholder literal de usuário em `agent/UI/AssociationForm.cs:42` e recomenda correção e revisão visual pela equipe do Agent. Nenhum arquivo fora de `FrontEnd/` foi escrito.
- **Validação:** baseline e resultados finais constam em [Testes](../quality/TESTES.md). `npm.cmd run check:full` passou; nenhum contrato ou dependência de produção foi alterado.
- **Integração:** routers e schemas usados pelo frontend foram comparados em leitura. Os endpoints, métodos, parâmetros e payloads correspondem aos contratos atuais; não há ambiente real habilitado para uma chamada E2E autorizada. Validadores passaram a rejeitar tipos incorretos em `is_idle`, `CategorySummary.color` e `SystemSettingsOut.updated_at` quando presentes.
- **Colaboradores:** “Limpar filtros” restaura pesquisa, estado, aplicativo e ordenação por nome; alterar somente a ordenação também habilita a ação.
- **Aplicativos:** identificadores `process_name` seguem exatos para filtros. Espaços são normalizados só nos rótulos, e rótulos que colidem após a apresentação mostram o valor original para continuar distinguíveis; não foi encontrado catálogo confiável que justifique mapear processos a produtos.
- **Temporalidade:** o estado registra o momento em que cada resposta válida chegou ao navegador e distingue sucesso completo, parcial e falha. A idade da leitura realtime avança a cada minuto com relógio monotônico, sem nova requisição. A interface não apresenta esse horário como conexão do Agent.
- **Tasks:** nenhuma componentização adicional foi feita. A separação entre tela indisponível, demonstração em `TasksPage`, fluxo assíncrono em `useTasks` e filtro/ordenação em `taskList.js` já atende ao escopo; novas abstrações não trariam reuso neste momento.
- **Dependências externas:** B-10 em `PENDENCIAS.md` registra que status confiável de conexão depende de timestamp de recebimento e identidade de Agent/máquina no contrato autorizado do Backend.
- **Validação:** linha de base, resultados finais, cenários reais ignorados e limites do ambiente estão em [Testes](../quality/TESTES.md).

## 13/10/2026

### Atualização do frontend: autenticação, mocks e jornada simulada

- **Inicialização e isolamento:** MSW e cliente simulado só são importados em desenvolvimento quando `VITE_USE_MOCKS=true`. A aplicação aguarda o worker; falha apresenta alerta e não usa a API real. Rotas da API sem handler retornam `501`, e requests não tratados na origem da API são bloqueados pelo MSW. Ao desativar mocks em desenvolvimento, registros antigos do worker são removidos sem atingir outros Service Workers.
- **Produção:** ramificações de Tasks e jornada simuladas são removidas do build. O verificador do bundle também rejeita o marcador da interface mock, além dos handlers, worker e rotas simuladas.
- **Cliente e dados:** o cliente de desenvolvimento passou a reutilizar timeout de 15 segundos, `AbortSignal` e erros tipados do cliente compartilhado. Timestamps são construídos com o offset de São Paulo; schemas validam a data de negócio e a ordem dos registros. O filtro por colaborador também é aplicado ao status simulado do Agent.
- **Tasks e documentos:** a criação simulada é cancelada quando a página sai; os avisos continuam identificando os dados como temporários e sem integração no Backend. `FUNCIONALIDADES.md`, `PENDENCIAS.md` e `CONTRATOS_API.md` distinguem essa demonstração local dos contratos reais.
- **Validação:** resultados desta revisão estão em [Testes](../quality/TESTES.md).
- **Formatação:** os sete arquivos apontados pelo `format:check` foram formatados com Prettier. Nenhum comportamento ou lógica foi alterado nesses sete arquivos.
- **Contratos JWT:** `getCurrentManager` agora rejeita token ausente, vazio, malformado, com espaços ou caracteres de controle antes de criar o cabeçalho. A checagem valida somente a forma compacta de três segmentos; assinatura, expiração e autorização continuam no backend. Cadastro/login validam o tipo e presença de e-mail/senha, enviam apenas esses campos e não refletem credenciais em erros.
- **Validadores:** a resposta `Token` agora também precisa trazer token com forma compacta de JWT. Os schemas `ManagerOut` e `Token` continuam rejeitando propriedades extras; campos novos exigem revisão explícita do contrato.
- **Dependências:** Vite 6.4.3 foi atualizado para 6.4.4 com correções upstream no mesmo ramo; `source-map-js` 1.2.1 foi atualizado para 1.2.2 dentro das faixas existentes. O audit passou de 8 para 7 entradas. As pendências que exigem Tailwind 4 ou não têm versão corrigida estão em [Testes](../quality/TESTES.md).
- **Validação executada:** `npm.cmd run check` e `npm.cmd run check:full` passaram. Vitest: 171 testes em 41 arquivos; cobertura 95,98% statements, 94,62% branches, 96,31% functions e 97,69% lines. E2E: 27 passaram, 2 ignorados por dependerem da API real. `git diff --check` passou; nenhum teste de integração real foi configurado.
- **MVP e escopo:** acesso sem login, `AuthPage` informativa, card de associação oculto, dashboard, navegação, status e contratos de relatórios foram preservados. Não houve alteração fora de `FrontEnd/`, commit, push, PR ou merge.
- **Estado das integrações:** registrada a incorporação da PR #122 do Agent (`ed48ad7cfff9e724406ef9ffffeb6c0f132caf32`, merge `e43673b4dca212eaa991308d14c9dc25b6c64061`) e da PR #123 de autenticação (`c5a053916747751a3894b93e45c1f4e2dafc34b6`, merge `0fc4e7b7333ceb4fdd120f7f1f753f9836163e30`).
- **Contratos:** `CONTRATOS_API.md` agora documenta `POST /auth/register`, `POST /auth/login` e `GET /auth/me`, separa operações de tela de contratos disponíveis e esclarece que `ManagerOut` não contém `association_code`.
- **Código:** adicionados à camada isolada da API os métodos `registerManager`, `loginManager` e `getCurrentManager`, validadores para `ManagerOut`/`Token` e testes de contrato, 409/401, resposta inválida, Bearer, cancelamento e não exposição de detalhes de autenticação.
- **Documentação e MVP:** atualizados README, arquitetura, funcionalidades e pendências. O Agent tem o cliente de associação integrado, mas os routers/modelos/schemas/CRUD locais ainda não implementam geração/consulta de código, `POST /associate/` ou persistência/isolamento do vínculo. Login continua adiado no MVP; nenhuma sessão ou proteção de rota foi ativada. Mantidos os registros históricos de 09/10 e anteriores.
- **Validação em 13/10:** `npm.cmd ci` concluiu após a primeira tentativa no sandbox receber `EPERM` para remover `node_modules/nwsapi/dist/lint.log`; o arquivo vazio foi restaurado. Lint, typecheck, Vitest/cobertura (168 testes em 41 arquivos), build e E2E (27 passaram, 2 cenários reais ignorados) passaram quando executados. `format:check` global aponta sete arquivos preexistentes e intocados; os 15 arquivos desta revisão passam na checagem explícita do Prettier. O npm informou 8 vulnerabilidades e script do `esbuild` pendente; nenhuma correção automática foi aplicada. `git diff --check` passou. Detalhes em [Testes](../quality/TESTES.md).
- **Permissões:** nenhuma alteração foi feita fora de `FrontEnd/`; não houve commit, push, PR ou merge.

## 09/10/2026

### Adequação documental à PR externa #122

- **Alterações locais:** esclarecido em `PENDENCIAS.md`, `CONTRATOS_API.md`, `ARQUITETURA.md`, `FUNCIONALIDADES.md`, `README.md` e `docs/README.md` que o card de associação é apenas visual, está oculto no MVP e depende de contratos de backend e sessão do gestor. Registrada a separação entre rotas consumidas pelo frontend, caminhos previstos, rota consumida pelo Agent e rotas localizadas no backend deste checkout.
- **Referência externa:** documentada a PR #122 (`ed48ad7cfff9e724406ef9ffffeb6c0f132caf32`, `agent/association`) como implementação do lado Agent fornecida para análise, ainda não integrada neste checkout. A documentação registra `POST /associate/`, payload string com código de seis dígitos, tolerância do Agent a `token`/`access_token`, DPAPI, Bearer e bloqueio de monitoramento sem associação, sem afirmar suporte correspondente do servidor.
- **Segurança e limites:** explicitada a diferença entre token do Agent e futura sessão do gestor, a necessidade de autorização/isolamento no backend e a interpretação ambígua de 401/403 na PR. Não foi adicionada chamada HTTP nem alterada lógica de status ou filtragem de dados.
- **Testes do card:** adicionada cobertura para códigos ausentes/malformados/não string e ausência da Clipboard API. A execução ficou impedida pela ausência dos binários de ESLint/Vitest; detalhes constam em `TESTES.md`.
- **Fora do FrontEnd:** nenhum arquivo foi alterado. Não houve commit, push, abertura/aprovação de PR ou merge.

## 07/10/2026

### Revisão dos contratos e validação do MVP

- Reinspecionados backend, Agent e requisitos atuais em modo somente leitura. Não foram encontrados contratos de jornada diária nem consulta/criação persistente de Tasks; o Agent continua sem `task_id` e sem controle de Task.
- Confirmado que as adequações do PR #121 já estão na branch: acesso sem login, link de cadastro oculto, cartão de associação fora do Dashboard e tela de Tasks sem persistência simulada.
- Atualizados `PENDENCIAS.md`, `CONTRATOS_API.md` e `TESTES.md` com o estado do MVP, dependências externas e resultados desta execução. Nenhum arquivo fora de `FrontEnd/` foi alterado.
- O merge da `main` já estava presente no checkout (`bf124d2`), sem conflitos pendentes. Na tentativa de validação consolidada em 07/10, `npm ci` falhou com `EPERM` ao tentar remover um `lint.log` em `node_modules`; a instalação offline subsequente não encontrou `typescript@5.9.3` no cache. Os executáveis do frontend não ficaram disponíveis, então lint, formatação, typecheck, cobertura, build e E2E não puderam ser executados. Consulte os detalhes em `TESTES.md`; os números anteriores a esta incorporação permanecem apenas como histórico.

## 05/10/2026

### Preparação para o MVP de 13/10

- Revisados os contratos atuais de backend, Agent e requisitos disponíveis no checkout.
- Não foram encontrados modelo/schema de Task, consulta/criação persistente de Tasks, endpoint/campos de primeiro e último registro diário, configuração coordenada do fuso de Brasília na agregação nem `task_id` no payload do Agent. Nenhuma chamada HTTP sem contrato foi adicionada.
- Ocultados do Dashboard o `AssociationCodeCard` indisponível e, da navegação, o link “Criar conta”. Rotas e módulos existentes foram preservados; o acesso sem login continua direto.
- Atualizados testes unitários e E2E para verificar acesso sem login, ocultação dos elementos indisponíveis e navegação à tela informativa de Tasks. Criação de Tasks e jornada permanecem bloqueadas por contratos externos.
- A integração real não foi executada por falta de ambiente autorizado/configurado.

### Padronização de final de linha e validação

- `.editorconfig` define LF e `.gitattributes` aplica `text=auto eol=lf` somente dentro de `FrontEnd/`. A política mantém arquivos binários fora da conversão automática e alinha checkout local, Git e CI.
- `README.md`, `docs/TESTES.md` e a instrução de teste real em `docs/PENDENCIAS.md` usam `npm run`. A documentação informa que PowerShell com política restritiva pode exigir `npm.cmd`; os registros históricos mantêm o comando que foi executado em cada época.
- `src/shared/lib/duration.test.js` cobre valores padrão, limites de hora/minuto, strings numéricas, valores negativos e valores não finitos. Os testes existentes de `ReportsPage` já cobrem falha/retry, cancelamento e resultado fora de ordem.
- Na primeira execução, lint, `format:check`, typecheck, cobertura com 150 testes em 41 arquivos e build passaram. O E2E inicialmente não iniciou porque o Chromium do Playwright não estava instalado.
- Após instalar Chromium 153.0.8010.12, foram identificadas duas falhas: contraste insuficiente de `.eyebrow` no menu mobile escuro e expectativa desatualizada de `Sem leitura recente` em vez de `15min atrás`.
- `.dark .eyebrow` passou a usar `text-indigo-300`, corrigindo o contraste no tema escuro.
- `e2e/app.spec.js` passou a esperar `15min atrás` para a leitura simulada de 901 segundos.
- Após as correções, 26 testes E2E passaram, 2 cenários reais foram ignorados por opt-in e não houve falhas. `lint`, `format:check`, `typecheck`, `test:coverage`, `build` e `check` passaram; Vitest executou 150 testes em 41 arquivos, com 95,68% statements, 94% branches, 96,13% functions e 97,59% lines.

## 02/10/2026

### Issue #114 — apresentação do código de associação no Dashboard

- `features/dashboard/components/AssociationCodeCard.jsx` adiciona um card acessível e responsivo com estados de carregamento, erro e indisponibilidade, validação de seis dígitos como string, cópia via Clipboard API e feedback de sucesso/falha.
- `DashboardPage.jsx` apresenta o card junto ao conteúdo principal, sem vinculá-lo às consultas dos filtros analíticos.
- O backend local não oferece campo ou endpoint de associação, e a autenticação do gestor ainda está bloqueada. O card não usa dados de produção simulados nem cria uma chamada sem contrato; a dependência existente I-02 foi atualizada em `PENDENCIAS.md`.
- Os testes de interface do card e do Dashboard cobrem código com zeros iniciais, cópia, falhas, carregamento, indisponibilidade e renderização.
- Validação executada: Vitest com 148 testes em 40 arquivos, ESLint, Prettier nos arquivos alterados, build de produção e `git diff --check` passaram. Não foi executado E2E nem teste contra API real.

### Alinhamentos da liderança registrados nas pendências

- I-06: Dashboard sem rankings; apresentar somente horas gastas por task. A integração aguarda registros e consulta agregada por tarefa.
- I-05/B-10: considerar o Agent offline após mais de 15 minutos sem novo registro no banco daquela máquina. A regra ainda depende de implementação no backend e deve distinguir conexão de inatividade (`is_idle`).
- I-07: usar o fuso de Brasília e alinhar configuração do backend via variável de ambiente, com intenção de permitir outras regiões. Nome e contrato da variável seguem em aberto.
- I-01: JWT será avaliado; ainda não há decisão sobre estratégia de sessão.
- I-03: será solicitada a Danyyel uma task padrão para a Sprint 2; criação e forma de disponibilização ainda não confirmadas.
- B-03/B-06: os possíveis bugs de seed e duplicidade/reenvio serão alinhados com Danyyel; não há confirmação de correção.

## 01/10/2026

### Organização do código e da documentação

- `shared/lib/dashboard.js` foi dividido por responsabilidade entre `date.js`, `duration.js` e `team.js`; soma de duração e totais por categoria passaram para `features/dashboard/lib/summary.js`. Imports e testes existentes foram atualizados para os novos caminhos.
- Colaboradores agora separa carregamento/cancelamento em `useCollaboratorsData` e a apresentação responsiva em `CollaboratorCard` e `CollaboratorsTable`.
- Configurações agora separa ciclo de leitura/edição/gravação e proteção de saída em `useSettings`; `SettingsForm` contém a interface do formulário.
- `docs/README.md` passou a indexar a documentação, e os detalhes de endpoints, validação e cliente HTTP foram separados em `docs/CONTRATOS_API.md`.
- `ReportsPage` delega carregamento, retry e cancelamento de usuários a `features/reports/hooks/useReportUsers.js`; o histórico antigo de auditoria foi resumido para evitar duplicação com os guias atuais.
- Não foram alteradas regras de negócio.

## 30/09/2026

### Compatibilidade com o realtime atualizado

- `validRealtime` e o contrato JSDoc agora aceitam `offline`; o validator continua rejeitando estados desconhecidos. Testes de API, Dashboard, Colaboradores e E2E cobrem o novo estado.
- `deriveTeam` preserva `offline` retornado pelo backend e usa `no-data` quando o usuário não aparece no realtime. A interface mostra “Offline (API)” e “Sem dados” como situações distintas.
- O Dashboard explica os estados como valores calculados pela API, sem tratar `offline` como falha de conexão do Agent. A tabela formata a última leitura em segundos, minutos e horas.
- `PENDENCIAS.md` registra o consumo periódico de `/config/` pelo Agent, mantém B-04 como parcialmente normalizada com trabalho pendente no backend, mantém I-05 bloqueada e deixa I-08 pendente do ambiente real.
- Arquitetura, funcionalidades e roteiros de teste documentam os estados `online`/`ausente`/`offline`, retenção de até 24 horas e ausência de heartbeat autenticado.
- Os detalhes do Dashboard e de Colaboradores não atribuem limites fixos ou desconexão ao estado `offline`; B-10 registra a classificação de inatividade como pendência do backend.
- O `ActivityStatusBadge` usa o estilo de indisponibilidade como fallback para estados desconhecidos; o teste cobre esse caso.

## 28/09/2026

### Garantias automatizadas adicionais

- ESLint passou a impedir imports e reexports relativos que violam as camadas `app`, `features` e `shared`, inclusive imports dinâmicos literais; a regra tem testes próprios.
- Colaboradores e leitura de usuários dos Relatórios agora combinam cancelamento com identificador de sequência. Testes simulam respostas tardias que ignoram `AbortSignal`.
- `PageHeader` e `IntegrationNotice` ganharam testes diretos de conteúdo e ações, sem verificar classes de estilo.
- JSDoc documenta contratos consumidos da API em `shared/api/contracts.js`. `npm run typecheck` usa TypeScript com `checkJs` nessa camada e integra o script `check`.
- Vitest exige cobertura agregada maior para API, biblioteca compartilhada e hooks de Painel/Relatórios. O E2E opt-in com FastAPI real também verifica status, MIME e bytes básicos de CSV/PDF.
- O teste E2E de saída de Configurações passou a aguardar a aceitação ou recusa do diálogo antes de concluir a interação, eliminando uma corrida do Playwright.

### Adicionado

- Os scripts `check` e `check:full` reúnem lint, formatação, cobertura, build e, no segundo caso, Playwright. O Vitest passou a exigir cobertura global mínima de 85% para statements, functions e lines e 80% para branches.
- Testes diretos para `useReportExport`, componentes de Relatórios, `routeLeaveGuard`, `activityStatus`, filtros, indicadores, mensagens de erro, validação de respostas e fluxos de Colaboradores. O E2E cobre larguras de 375/768/1366 px, foco entre rotas, MIME ausente e pausa do temporizador.
- Metadados e componentes das rotas em `src/app/routes.js`, com barreira de erro por página. Os estados de atividade receberam formatação compartilhada e badges.
- `TESTES.md` ganhou roteiros manuais reproduzíveis para saída de Configurações, falha parcial do Painel, exportação real e menu móvel, além de uma tabela de problemas comuns. `ARQUITETURA.md` reúne os motivos das principais decisões de rota, estado, contratos, validação e cancelamento.
- As referências a RF, RN, RNF e CA em `FUNCIONALIDADES.md` e `PENDENCIAS.md` agora apontam para as seções de origem em `requisitos/`; os demais guias identificam as fontes de sitemap, Dashboard e responsividade.

### Alterado

- Configurações indicam alterações pendentes, permitem restauração, evitam `PUT` sem mudanças e pedem confirmação ao sair com valores alterados, inclusive ao atualizar ou fechar a aba.
- `ReportsPage` foi dividido em filtros, estados, ações e `useReportExport`. O download inclui o usuário filtrado no nome; o toast de sucesso fecha após cinco segundos.
- O painel foi dividido em filtros, indicadores, atividade, categorias e avisos. Atividade e colaboradores usam cards em telas pequenas; barras de categoria decorativas não repetem valores para leitores de tela.
- Validação de respostas passou para `src/shared/api/validators.js`; mensagens de erro e feedback de requisição usam componentes e helper compartilhados. `AsyncFeedback.jsx` mantém os imports de hooks React no início do arquivo.
- `useAutoRefresh` e seu teste foram movidos para `src/features/dashboard/hooks/`; o painel usa o hook, pausa a atualização de 30 segundos quando a aba fica oculta e a retoma ao voltar. `useDashboardData` deixou de agendar atualizações em paralelo.
- Rotas comuns e de autenticação mantêm um `<main>` focalizável, e a troca de rota direciona o foco ao novo conteúdo. Tasks e acesso exibem estados informativos sem simular contratos ausentes.
- A API rejeita CSV/PDF com `Content-Type` ausente ou incorreto. Helpers existentes passaram a filtrar usuários e contar status no painel. Botões desabilitados mantêm contraste no tema claro e escuro.
- O registro histórico de 25/09 foi separado dos guias atuais, e o histórico de alterações foi agrupado por data. Pendências ganharam resumo, status e registro da divergência em [responsividade.md](../../../requisitos/responsividade.md).
- `SettingsPage` compartilha a atualização dos campos com `setForm` funcional. Nomes locais no painel, em Configurações e na API ficaram mais explícitos; comentários curtos explicam o timeout e o foco do menu móvel.

### Removido

- `recharts` saiu de `package.json` e `package-lock.json` por não ter imports na aplicação.
- `src/legacy/` e seus testes isolados foram removidos após verificação de consumidores. Os helpers `formatDuration` e `formatDashboardReferenceDate` saíram do painel junto dos testes exclusivos.
- A prop `activeSection` saiu da `Sidebar`; o aplicativo e os testes usam `route`.

### Testes e validação

As rodadas de testes diretos, cobertura, lint, build, formatação e E2E estão registradas em [Testes](../quality/TESTES.md). O teste opt-in com API real exige `RUN_REAL_API` e ambiente disponível; a validação manual de leitor de tela e dispositivos reais continua em [FE-03](PENDENCIAS_FRONTEND.md#fe-03--validar-acessibilidade-manual-e-navegadores-alvo).

## 26/09/2026

### Revisão complementar

A revisão de 26/09 mantém os contratos e altera exclusivamente `FrontEnd`. O estado inicial estava limpo. Os resultados e inventário de 25/09 abaixo são históricos; os resultados mais recentes estão em [Testes](../quality/TESTES.md).

| Arquivos (relativos a FrontEnd)                                                    | Melhoria e justificativa                                                                                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/services/api.js`, `src/services/api.test.js`                                  | Não envia sinal já cancelado, descarta leitura após cancelamento, distingue timeout interno de motivo externo homônimo e confere MIME exato com parâmetros permitidos. Testes protegem esses limites.                                                                             |
| `src/utils/dashboard.js`, `src/utils/dashboard.test.js`                            | Compartilha validação real de data; valida campos de texto exibidos, identidades únicas e durações inteiras seguras. Rejeita realtime ambíguo/negativo sem inventar desempate ou normalizar dados defeituosos.                                                                    |
| `src/hooks/useDashboardData.js`, `src/hooks/useDashboardData.test.js`              | Exige que o usuário retornado corresponda ao filtro e limpa horário de atualização quando todas as fontes falham e os dados são removidos.                                                                                                                                        |
| `src/pages/DashboardPage.jsx`, `src/pages/DashboardPage.test.jsx`                  | Mantém visível o usuário selecionado se a lista ficar indisponível; evita aparência de filtro geral enquanto a consulta permanece individual.                                                                                                                                     |
| `src/pages/ReportsPage.jsx`, `src/pages/ReportsPage.test.jsx`                      | Bloqueio síncrono de envios duplicados, filtros desabilitados durante exportação, loading/vazio da lista, sucesso preciso de download iniciado, erros com contraste no tema escuro e limpeza de feedback ao alterar filtros. Preserva seleção ao perder a lista.                  |
| `src/pages/SettingsPage.jsx`, novo `src/pages/SettingsPage.test.jsx`               | Impede dois submits no mesmo evento antes do próximo render, libera bloqueio ao concluir, limpa erro ao editar e mantém fallback legível para rejeição sem objeto Error. Testa sucesso, falha e retry.                                                                            |
| `src/hooks/useTheme.js`, `src/hooks/useTheme.test.js`                              | Falha de leitura/escrita de localStorage deixa de interromper renderização e alternância do tema; permanece apenas preferência de apresentação em memória.                                                                                                                        |
| `src/components/Sidebar.jsx`                                                       | Rolagem vertical em menus de pouca altura e contraste da marca no tema escuro, confirmado por falha real de axe-core.                                                                                                                                                             |
| `e2e/app.spec.js`, `e2e/accessibility.spec.js`                                     | Confirma anúncio do download, acesso ao último link em orientação horizontal e contraste dos erros/retry de relatórios no tema escuro. Mantém os cenários existentes.                                                                                                             |
| `src/test/frontendRevision.test.jsx`                                               | Resposta simulada acompanha a data solicitada; remove dependência acidental do dia 25/09 sem afrouxar a validação de resposta divergente.                                                                                                                                         |
| `docs/PENDENCIAS.md`                                                               | Reorganiza todos os bloqueios em backend, integração e frontend futuro, com requisito, locais afetados, comportamento, impacto, alteração necessária, workaround, prioridade e motivo. Acrescenta captura futura/tempo negativo, exportação CSV/PDF e unicidade de configurações. |
| `docs/ARQUITETURA.md`, `docs/FUNCIONALIDADES.md`, `docs/TESTES.md`, este documento | Atualiza ciclos, testes, limites, resultados e inventário das mudanças.                                                                                                                                                                                                           |
| `README.md`, `src/index.css` e formatação dos documentos acima                     | Corrige falhas reais da checagem Prettier já presentes no checkout; sem alteração visual ou funcional no CSS. Nenhum arquivo foi excluído da checagem para fazê-la passar.                                                                                                        |

Não foram removidos componentes preservados pela auditoria anterior: não são importados pela aplicação ativa e vários possuem testes consumidores; não há economia de bundle ao excluí-los. Nenhum endpoint, campo, métrica, login ou task foi inventado. Mocks existem somente nos testes.

O healthcheck `GET http://localhost:8000/` não respondeu nesta revisão. Não foram iniciados backend, banco ou seeds. O E2E real permanece opt-in, e cancelamento de PUT no cliente não garante rollback de gravação processada pelo servidor.

### Refatoração da estrutura

Reorganizados 52 arquivos de código e testes por responsabilidade, preservando o comportamento e os contratos existentes:

| Destino         | Arquivos e responsabilidade                                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`      | `App`, `ErrorBoundary`, `layout/Sidebar`, hooks de rota e tema e `styles/index.css`                                                 |
| `src/features/` | Páginas de acesso, colaboradores, painel, relatórios, configurações e tasks; hook `useDashboardData` junto do painel                |
| `src/shared/`   | `api/api.js`, componentes `MetricCard`, `PageHeader`, `IntegrationNotice` e funções de `lib/` usadas por diferentes funcionalidades |
| `src/legacy/`   | Componentes, hook `useAutoRefresh` e constantes preservados fora da aplicação ativa, com seus testes                                |
| `src/testing/`  | Setup do Vitest e teste transversal `frontendRevision.test.jsx`                                                                     |

Atualizados imports relativos, imports dinâmicos das páginas, mocks e configuração de setup/cobertura do Vitest. Os testes específicos acompanham o código; os padrões recursivos de Vite, Tailwind e ESLint continuam abrangendo a nova árvore. README, arquitetura, inventário dos testes e pendências documentaram os novos locais à época. Não foram adicionadas dependências ou arquivos de reexportação. Consulte [Testes](../quality/TESTES.md) para a validação desta refatoração.

## 25/09/2026

### Escopo

Esta revisão alterou somente `FrontEnd/`. `backend/` e `requisitos/` foram consultados; nenhuma alteração foi feita neles. Dependências externas e verificações que exigem serviços ausentes estão em [Pendências do Backend](PENDENCIAS_BACKEND.md) e [Pendências do Frontend](PENDENCIAS_FRONTEND.md).

### Alterações funcionais e técnicas

| Arquivos                                                                                                                                | Motivo e implementação                                                                                                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `package.json`, `package-lock.json`, `eslint.config.js`                                                                                 | Instalados ESLint, `@eslint/js`, plugins React, Hooks e JSX a11y, `globals`, Prettier, Playwright e axe-core; criados `lint`, `format`, `format:check`, `test:e2e` e `test:e2e:real`. ESLint usa configuração plana. PropTypes, regra de estado em efeito e foco em contêiner não interativo foram ajustados às escolhas atuais do projeto, mantendo as demais regras recomendadas. |
| `.prettierrc.json`, `.prettierignore`                                                                                                   | Definido estilo consistente de código. Documentação e artefatos gerados ficam fora da formatação automática.                                                                                                                                                                                                                                                                        |
| `.gitignore`                                                                                                                            | Ignorados relatório e resultados do Playwright.                                                                                                                                                                                                                                                                                                                                     |
| `vite.config.js`, `vitest.config.js`, `package.json`                                                                                    | Vite usa `--configLoader runner` nos scripts para funcionar no Windows deste ambiente. Vitest inclui somente arquivos `src/**/*.test.{js,jsx}`, evitando recolher suites Playwright.                                                                                                                                                                                                |
| `playwright.config.js`, `e2e/run.mjs`                                                                                                   | Playwright usa Chrome/Chromium; o executor constrói o frontend, inicia o preview em `127.0.0.1:5173`, espera a porta, executa o navegador e encerra o servidor. E2E simulado fixa a origem da API em `localhost:8000`; com `RUN_REAL_API=1`, respeita `VITE_API_URL`. `PLAYWRIGHT_CHANNEL=chrome` permite o Chrome local.                                                           |
| `e2e/app.spec.js`                                                                                                                       | Testes de painel, filtros, navegação/404, erros 503 e de rede, retry, GET/PUT de configurações, downloads CSV/PDF, tema, menu móvel, larguras 375/390/768/1366/1920 px, outras telas em 390 px e ampliação CSS de 200%. A API é simulada na camada HTTP do navegador; os fluxos de download e layout usam Chrome real.                                                              |
| `e2e/accessibility.spec.js`                                                                                                             | axe-core verifica regras WCAG detectáveis em Painel, Colaboradores, Relatórios, Configurações e menu móvel no tema escuro. O teste também verifica foco inicial do diálogo.                                                                                                                                                                                                         |
| `e2e/real-api.spec.js`                                                                                                                  | Teste opt-in sem mocks, para leitura do painel e configurações com FastAPI real. Exige `RUN_REAL_API=1`, backend e banco em execução. Não grava configurações nem cria dados.                                                                                                                                                                                                       |
| `src/services/api.js`, `src/services/api.test.js`                                                                                       | Introduzido `ApiError` com `type`, `status`, `statusText`, `detail` e `cause`. Erros HTTP leem `detail` do FastAPI; timeout, cancelamento, rede, 4xx, 5xx e resposta inválida são diferenciados. Mantidos timeout durante leitura, validação de data e formato de exportação. Testes cobrem essas diferenças.                                                                       |
| `src/utils/requestFailure.js`, `src/hooks/useDashboardData.js`, `src/hooks/useDashboardData.test.js`, `src/pages/CollaboratorsPage.jsx` | Falhas parciais do painel e de Colaboradores passam a informar a fonte e o motivo, sem trocar lista vazia válida por erro nem perder dados ainda disponíveis. O helper reduz duplicação dos dois fluxos paralelos.                                                                                                                                                                  |
| `src/pages/ReportsPage.jsx`                                                                                                             | Falha na lista de usuários agora mostra motivo e botão de retry; exportação geral continua disponível. A consulta anterior é cancelada antes de nova tentativa.                                                                                                                                                                                                                     |
| `src/pages/DashboardPage.jsx`                                                                                                           | `min-w-0` no cartão da tabela mantém a rolagem dentro dele em 375/390 px, eliminando rolagem horizontal da página.                                                                                                                                                                                                                                                                  |
| `src/index.css`                                                                                                                         | Texto secundário mais escuro no tema claro e links com contraste maior no tema escuro; violações de contraste encontradas pelo axe-core foram eliminadas nos cenários cobertos.                                                                                                                                                                                                     |
| `src/components/Sidebar.jsx`                                                                                                            | Mantido fechamento por navegação/histórico; removido efeito redundante dependente de rota e marcado o fundo clicável do diálogo como apresentação para a regra JSX a11y.                                                                                                                                                                                                            |
| `README.md`, `docs/ARQUITETURA.md`, `docs/FUNCIONALIDADES.md`, `docs/TESTES.md`, `docs/PENDENCIAS.md`, este documento                   | Atualizados comandos, contratos de erro, resultados, limitações, pendências externas e decisões. Removida menção incorreta a ranking como recurso necessário.                                                                                                                                                                                                                       |

### Formatação de código

Prettier foi aplicado uma vez ao código existente para que `format:check` passe desde esta revisão. Além dos arquivos funcionais acima, foram modificados **somente na apresentação do código**:

- Raiz: `index.html`, `postcss.config.js`, `tailwind.config.js`, `vite.config.js`.
- Entrada e apoio: `src/App.jsx`, `src/App.test.jsx`, `src/main.jsx`, `src/constants/ui.js`, `src/test/setup.js`.
- Componentes e testes: `src/components/ActivityChart`, `Card`, `EmptyState`, `ErrorBoundary`, `Header`, `IntegrationNotice`, `MetricCard`, `PageHeader`, `PeopleCard`, `ReportsAndAgent`, `SectionHeading`, `Sidebar`, `TimelineCard` (arquivos `.jsx` e respectivos `.test.jsx` existentes). A mudança funcional de `Sidebar.jsx` está descrita acima.
- Hooks e testes: `src/hooks/useAutoRefresh`, `useHashRoute`, `useTheme` (arquivos `.js` e respectivos `.test.js`); `useDashboardData` também foi formatado, com mudança funcional descrita acima.
- Páginas e testes: `src/pages/AuthPage`, `DashboardPage`, `ReportsPage`, `TasksPage`, `CollaboratorsPage`, `SettingsPage` (arquivos `.jsx` e respectivos `.test.jsx` existentes), mais `src/test/frontendRevision.test.jsx`. As mudanças funcionais estão na tabela anterior.
- Serviço e utilitários: `src/services/api.js`, `src/services/api.test.js`, `src/utils/dashboard.js`, `src/utils/dashboard.test.js`; a alteração funcional do serviço está descrita acima.

Esta passagem de formatação amplia o diff, mas deixa os scripts de verificação utilizáveis para novas alterações.

### Verificação e limites

| Verificação                                            | Resultado                                                              |
| ------------------------------------------------------ | ---------------------------------------------------------------------- |
| `npm.cmd run lint`                                     | Passou                                                                 |
| `npm.cmd run format:check`                             | Passou                                                                 |
| `npm.cmd test`                                         | Passou na revisão histórica                                            |
| `npm.cmd run build`                                    | Passou                                                                 |
| `npm.cmd run test:e2e` com `PLAYWRIGHT_CHANNEL=chrome` | Passou; o teste de backend real opt-in foi ignorado sem `RUN_REAL_API` |

O endereço `http://localhost:8000/config/` não respondeu durante esta revisão. Por isso o teste sem mocks não foi executado; os E2E regulares interceptam respostas HTTP, e não comprovam CORS ou conteúdo do FastAPI. A ampliação de 200% usa CSS no Chrome e não equivale a zoom nativo. axe-core não substitui leitor de tela ou inspeção humana. Os componentes preservados fora da árvore ativa não foram removidos; a decisão permanece em [índice das pendências](../README.md).

### Referência da auditoria histórica — 25/09/2026

A revisão daquele ciclo cobriu a estrutura, os fluxos de interface, os contratos disponíveis, os testes e a documentação. Entre os problemas então corrigidos estavam limites de validação de respostas, cancelamento e estados de carregamento, rotas inválidas e telas que sugeriam integrações ainda inexistentes. As alterações e os caminhos usados na época estão resumidos nas entradas cronológicas acima; o histórico detalhado de versões permanece no Git.

Para entender o estado atual, consulte [Arquitetura](../architecture/ARQUITETURA.md), [Contratos da API](../integration/CONTRATOS_API.md), [Funcionalidades](../integration/FUNCIONALIDADES.md), [Testes](../quality/TESTES.md) e [Pendências do Backend](PENDENCIAS_BACKEND.md) e [Pendências do Frontend](PENDENCIAS_FRONTEND.md). Requisitos e backend foram consultados somente para compreender contexto e contratos; nenhum contrato foi criado pela auditoria.
