# Atualização incremental — integração analítica e segurança de sessão

Base de aplicação: `d331e2928531af2cb5d392329395fcde268243c0` do fork CarlosEduardoLemos/TimeTracker-2026-2. Referências: issues #140, #141, #157 e PR #163. Esta entrega não foi publicada no GitHub. Todos os arquivos do pacote pertencem a `FrontEnd/`.

## Mudanças

- `api.js` e `contracts.js`: métodos autenticados `attendance(date, username, signal)` e `taskSummary(date, username, taskId, signal)` com os validadores e o construtor de URLs existentes. Erro 404 não se confunde com resultado vazio; respostas de outra data, Task ou colaborador (jornada) são rejeitadas.
- O token usado no início da chamada é comparado ao token atual antes de notificar 401. Uma resposta bem-sucedida de token anterior também é descartada. A autorização propriamente dita continua responsabilidade do servidor.
- `useTaskAnalytics`, `AttendanceSummary` e `DashboardPage`: conectam a fonte autenticada com controles independentes, preservam o modo demo apenas em desenvolvimento e isolam estado por gestor/filtros. Os cards continuam indisponíveis por padrão.
- `DashboardFilters` atualiza a descrição quando o resumo real estiver habilitado; `DashboardStatusNotice` deixa de afirmar incorretamente que as consultas de equipe são públicas e globais (PR #148).
- `duration.test.js` cobre nulos, vazio, espaços, booleanos e arrays. O código de `duration.js` já estava corrigido no commit base.
- Testes de cliente e hooks incluem Bearer, filtros, contratos, valores inválidos, respostas atrasadas, troca de sessão e apresentação de 5.400 segundos e de horários no fuso de Brasília.
- E2E real agora exige configuração explícita; verifica login/logout, perfil, Bearer, rotas existentes, catálogo, exportações e, quando autorizado, CRUD com atribuição, isolamento de dois gestores e confronto de analytics com a UI.
- A verificação de bundle deixa de tratar os novos caminhos candidatos de jornada/resumo como prova de mock, mas continua rejeitando workers, handlers, marcadores de mocks e rotas exclusivamente demonstrativas. O build real ainda precisa ser reexecutado.

## Contratos e ativação

| Método candidato | Filtros                                        | Validador          | Ativação                       |
| ---------------- | ---------------------------------------------- | ------------------ | ------------------------------ |
| `attendance`     | date, username opcional                        | `validAttendance`  | `VITE_ENABLE_ATTENDANCE=1`     |
| `taskSummary`    | date obrigatório; username e task_id opcionais | `validTaskSummary` | `VITE_ENABLE_TASK_ANALYTICS=1` |

Os endpoints esperados são GET `/dashboard/attendance` e GET `/dashboard/tasks-summary`, ambos com Bearer de gestor. A jornada esperada representa primeiro e último `captured_at` observado no dia civil de `America/Sao_Paulo`, conforme #140, e não ponto formal. O resumo recebe `total_seconds` como inteiro não negativo; não multiplica pelo número de pessoas. O validador de jornada exige data e timestamps com fuso; o resumo exige o fuso de Brasília e o schema candidato existente.

Os métodos estão disponíveis no cliente, mas chamadas automáticas do Dashboard só ocorrem com a respectiva flag igual a `1` e gestor autenticado. Ambas as flags são de configuração de build, não controles de autorização. Não as habilite até confirmar as rotas e contratos em homologação. Refaça o build após alterar a configuração. O modo demo permanece isolado do ambiente de produção.

## Como aplicar

1. Verifique `git status --short` e `git rev-parse --short HEAD`; preserve mudanças locais. Use uma branch de revisão.
2. Extraia o ZIP em uma pasta separada. Mescle a pasta `FrontEnd/` do ZIP à pasta homônima do projeto, substituindo somente os arquivos incluídos. Não apague a pasta existente: o pacote é incremental, não um projeto completo.
3. Revise `git diff --stat`, `git diff --name-only` e `git status --short`. Nenhum arquivo fora de `FrontEnd/` deve ser alterado por esta entrega.
4. Execute os testes locais com as flags desativadas. Se Prettier indicar arquivos fora do padrão, formate apenas os arquivos desta entrega e revise o diff; a formatação oficial não pôde ser executada neste ambiente.

```powershell
cd FrontEnd
npm.cmd run check
npm.cmd run test:e2e
node --test scripts/real-api-config.test.mjs
node --experimental-vm-modules --test scripts/analytics-smoke.test.mjs
```

Se necessário, instale as dependências usando o lockfile oficial (`npm.cmd ci`). Não faça upgrade indiscriminado. Não altere Backend ou Agent para fazer os testes passarem.

## Resultados desta revisão

Base de validação: arquivos alterados do pacote mais dependências originais recuperadas do GitHub e conferidas por hash Git. Ambiente independente: Node.js 22.16.0, TypeScript 5.8.3. O acesso ao GitHub pelo conector funcionou, mas o DNS do ambiente de execução impediu clonar o repositório e consultar o registry npm.

| Verificação                                                | Resultado              | Limite                                                            |
| ---------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------- |
| HTTP local simulado, contratos, sessão, duração e timezone | 15 aprovados, 0 falhas | Servidor HTTP de teste; sem Backend do projeto                    |
| Proteções de configuração E2E                              | 5 aprovados, 0 falhas  | Node test runner                                                  |
| Verificador de bundle                                      | 5 aprovados, 0 falhas  | Testa a função de verificação; não um build real                  |
| Tipos do cliente HTTP e validadores                        | Aprovado               | TS 5.8.3 com declaração de ambiente Vite mínima                   |
| Sintaxe JS/JSX                                             | Verificada             | Transpilação estática; não prova renderização                     |
| Vitest/ESLint/Prettier/build/Playwright                    | Não executados         | Checkout completo e dependências indisponíveis                    |
| API real                                                   | Não executada          | URL, ambiente descartável e credenciais autorizadas indisponíveis |

Os resultados históricos de 384 Vitest e 34 E2E locais não são resultados deste pacote. Os novos testes React/Vitest e Playwright foram escritos, mas ainda precisam ser executados no projeto completo. Não considere FE-01 ou FE-02 resolvidas com base nesta validação parcial.

## Homologação com API real (somente ambiente descartável)

Não use produção. `REAL_API_AUTHORIZED=1` é uma declaração explícita de que o ambiente e as contas são autorizados; não é uma detecção automática de produção. Use credenciais descartáveis. O runner recusa HTTP fora do loopback, URLs com credenciais ou query/fragmento e configuração ausente. A execução real é exclusiva, para evitar que a suíte de mocks seja executada sobre um ambiente real.

```powershell
$env:RUN_REAL_API = '1'
$env:REAL_API_AUTHORIZED = '1'
$env:VITE_API_URL = 'https://api-homologacao.example.test'
# Substitua a URL de exemplo. Defina credenciais descartáveis de forma segura na sessão.
# REAL_API_EMAIL e REAL_API_PASSWORD são obrigatórios.
# Opcional: REAL_API_SECOND_EMAIL e REAL_API_SECOND_PASSWORD (outra equipe com Task própria).
# Opcional: REAL_API_ALLOW_WRITES=1 somente para CRUD em banco descartável com colaborador.
npm.cmd run test:e2e:real
```

Após a entrega e verificação de cada endpoint, habilite sua flag explicitamente. Use uma data histórica estável, anterior ou igual à data atual, com registros de teste e uma Task ainda existente no catálogo. Não utilize dados pessoais reais. Por exemplo:

```powershell
$env:VITE_ENABLE_TASK_ANALYTICS = '1'
$env:VITE_ENABLE_ATTENDANCE = '1'
$env:REAL_API_ANALYTICS_DATE = '2026-11-30'
npm.cmd run test:e2e:real
```

A data e o endereço acima são exemplos. Os testes de CRUD e isolamento requerem as precondições descritas; os testes de analytics verificam o retorno do servidor e a UI, não a captura original do Agent. Cadastro real de gestor e execução do Agent ainda exigem procedimento autorizado adicional; não são declarados homologados. Traces, screenshots e vídeos da suíte real são desativados para reduzir exposição de dados. Não comite variáveis de ambiente nem compartilhe logs contendo credenciais.

## Dependências externas que continuam abertas

- Backend: implementar e homologar GET `/dashboard/tasks-summary` e `/dashboard/attendance`, publicar schemas e regras de fuso e filtros; concluir BE-12/BE-14/#140.
- Agent: ajustar associação, obter `/tasks/my-tasks` (depende de rota Backend), enviar `task_id`, `scope`, `started_at`, `ended_at` por `/activities/sync` e tratar `confirmed_ids`.
- Backend/produto: definir produtividade, timeline, regras para registros sem Task, dia civil e agregação temporal. Não inferir horas de trabalho a partir do realtime.
- Backend/Infra: disponibilizar CORS por origem, HTTPS e ambiente descartável para #141. Validar autorização cruzada, persistência e comunicação externa.
- Frontend: executar regressão completa, corrigir eventuais falhas demonstradas, validar contratos publicados antes de ativar e homologar os valores reais. Acessibilidade manual e decisão sobre PWA continuam em FE-03/FE-04.
