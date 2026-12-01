# Atualização de analytics, regressão e homologação do Frontend

**Data:** 01/12/2026. **Branch:** `main`. **Commit base:** `99957592f03f816bc0bc0abe0974bb3023de2dfa`. **Pacote:** `timetracker-dashboard@1.1.0`. As alterações desta revisão ainda estão no working tree.

O `upstream/main` consultado aponta para `db4f38331acba911247d7c25bc02898c52f3ce25`, merge do PR #163. O checkout está quatro commits à frente e nenhum atrás; não há atualização oficial posterior a essa base. O PR #163 persiste Task e intervalos por `POST /activities/sync`, mas isso não publica endpoints de leitura de analytics. Na consulta atual, #157 está no backlog, #141 permanece aberta e #163 está integrada.

## Estado do Frontend

- Login JWT, perfil, logout, rotas protegidas, Tasks autenticadas, atribuição de colaboradores, Dashboard, relatórios, configurações e cliente HTTP existentes foram preservados.
- `api.attendance(date, username, signal)` e `api.taskSummary(date, username, taskId, signal)` continuam sendo integrações candidatas com Bearer e validação de contrato. `VITE_ENABLE_ATTENDANCE=0` e `VITE_ENABLE_TASK_ANALYTICS=0` permanecem como padrões seguros.
- O botão **Atualizar** do Dashboard agora também reconsulta Attendance. Uma regressão verifica a nova chamada.
- O runner de API real agora aceita somente `e2e/real-api.spec.js` e opções seguras de seleção/execução. Arquivos locais adicionais, caminhos de configuração, saída e atualização de snapshots são rejeitados.
- Testes independentes de configuração da API real e do cliente analítico foram incorporados a `npm run check` por meio de `npm run test:independent`.
- Durações, isolamento de sessão durante a leitura do JSON, renderização de títulos/nomes como texto e quatro combinações independentes de flags têm expectativas controladas.

## Disponibilidade externa

O Backend neste checkout inclui `POST /activities/sync`, `GET /activities/realtime`, `GET /dashboard/summary`, exportações e CRUD de Tasks. Ainda não declara `GET /dashboard/attendance` ou `GET /dashboard/tasks-summary`; também não declara `GET /tasks/my-tasks`. O Agent consultado continua enviando por `POST /activities/` e não envia `task_id`, `scope`, `started_at` ou `ended_at` no caminho de sincronização novo.

Por isso, jornada e resumo por Task permanecem desativados em produção; produtividade e timeline seguem indisponíveis até publicação de contratos e regras aprovadas. Não se infere tempo trabalhado do realtime nem se converte resposta ausente em zero.

## Evidência desta revisão

`npm run check:full` passou em Node.js 24.22.3 e npm 11.19.1:

- ESLint, Prettier e typecheck aprovados.
- Vitest: 416 testes em 70 arquivos; cobertura de 94,04% statements, 91,13% branches, 95,23% functions e 96,46% lines.
- Build de produção e cinco testes do verificador de bundle aprovados.
- Testes independentes: 7 de configuração do runner e 15 de integração HTTP local simulada aprovados.
- Playwright local: 35 aprovados, 0 falhas e 7 testes reais ignorados por ausência de ambiente configurado.
- Builds com as quatro combinações de flags aprovados; a configuração final foi restaurada para `0/0`.
- `npm audit`: zero vulnerabilidades após atualização pontual de Vite, Vitest e dependências transitivas vulneráveis. `npm audit --omit=dev` também não encontrou vulnerabilidades.

O build principal ficou em 175,39 kB (56,14 kB gzip); a auditoria do bundle não encontrou MSW, worker demonstrativo, handlers ou rotas exclusivas de mocks. O relatório detalhado, incluindo baseline, contagem de skips e limites, está em [Testes](TESTES.md).

## Homologação real

Não há `VITE_API_URL`, credenciais descartáveis nem `REAL_API_AUTHORIZED=1` no ambiente. `npm run test:e2e:real` foi verificado sem essas precondições e encerrou antes do build ou de qualquer chamada de rede. Nenhum CRUD real, endpoint externo, CORS, TLS ou isolamento entre gestores foi homologado. FE-01 aguarda ambiente; FE-02 aguarda endpoints e contratos do Backend.

## Reexecução

```powershell
cd FrontEnd
npm.cmd run check:full
npm.cmd run test:independent
```

Para homologação real, configure apenas ambiente descartável autorizado e siga o fluxo de [Pendências do Frontend](PENDENCIAS_FRONTEND.md). Não habilite as flags de analytics em produção antes de confirmar e homologar os endpoints.
