# Atualização de analytics, regressão e homologação do Frontend

**Atualização atual:** 10/12/2026. **Branch/commit-base:** `main` / `8174d47061fce04fc3305d4a73ecb53c2c240bfa`.

## Estado atual após consolidação — 10/12/2026

- `GET /dashboard/attendance` e `GET /dashboard/tasks-summary` têm cliente autenticado, validadores e integração de interface no código. As flags VITE_ENABLE_ATTENDANCE e VITE_ENABLE_TASK_ANALYTICS continuam independentes e em 0 por padrão.
- Attendance apresenta primeiro/último registro, não entrada/saída ou jornada formal. O resumo por Task apresenta duração registrada, não produtividade comprovada. Produtividade e timeline ainda não têm contrato.
- O cliente valida BUSINESS_TIMEZONE retornado contra VITE_BUSINESS_TIMEZONE; ambos os valores precisam ser coordenados por ambiente. API publicada continua sem homologação externa.
- O Backend aceita task_id em POST /activities/ e /activities/sync; o DTO atual do Agent não envia TaskId. Essa dependência externa limita o conteúdo do resumo por Task.
- A suíte local desta revisão passou: 466 Vitest em 72 arquivos, 38 E2E locais aprovados e 7 casos reais ignorados. Cobertura: 93,61% / 91,15% / 94,84% / 96,29%. Consulte [Testes](../quality/TESTES.md) para comandos e avisos.
- Estado consultado no GitHub em 10/12/2026: #141 aberta; #156 e #157 em Backlog. Esses estados não substituem homologação.

## Registro anterior — commit 688c03f (histórico)

- `GET /dashboard/attendance` e `GET /dashboard/tasks-summary` existem no Backend consultado. O Frontend envia Bearer, valida schema, data, timezone e correspondência dos filtros; `VITE_ENABLE_ATTENDANCE` e `VITE_ENABLE_TASK_ANALYTICS` permanecem em `0` por padrão.
- `VITE_BUSINESS_TIMEZONE` é validado via fuso IANA antes de montar a aplicação; o padrão é `America/Sao_Paulo` e precisa corresponder a `BUSINESS_TIMEZONE`. O Backend consultado aplica o dia civil de negócio também ao resumo geral; os documentos históricos que descreviam divergência com `date(captured_at)` foram atualizados.
- A rota avulsa `POST /activities/` e `POST /activities/sync` aceitam `task_id` opcional no Backend. O DTO `ActivityLogCreateDto` do Agent não declara `TaskId`, portanto a captura atual pelo Agent ainda não vincula Tasks. A migração exclusiva para sync não é requisito para esse vínculo.
- Atualização de métricas usa 30 segundos; catálogos de Tasks e usuários usam 5 minutos. A atualização pausa com a aba oculta, retoma ao voltar e ignora duplicatas em voo. Attendance é atualizada somente para a data civil atual.
- Builds das flags analíticas `0/0`, `1/0`, `0/1` e `1/1` passaram com verificação do bundle; o build seguro final foi restaurado a `0/0`.
- Settings continua global e sem autenticação no Backend atual. A tela é somente leitura por padrão; `VITE_ENABLE_SETTINGS_WRITES=1` é opt-in de build para ambiente isolado/autorizado, sem substituir autorização do servidor.
- A validação local final passou: 438 testes Vitest em 72 arquivos; cobertura 93,70% / 91,04% / 94,98% / 96,27%; 7 testes do runner, 15 smoke HTTP locais e 37 E2E locais passaram; 7 E2E reais foram ignorados. `npm audit` e a auditoria de produção encontraram 0 vulnerabilidades.

## Dependências externas atuais

Não havia API publicada/configurada, autorização nem contas descartáveis. A homologação real segue bloqueada. O Backend local ainda usa CORS com origem `*` e credenciais; Backend/DevOps precisam publicar origens explícitas e ambiente HTTPS autorizado antes da validação entre domínios. A issue #156 ainda cobre autorização/escopo da configuração e aplicação do limite salvo. Produtividade e timeline continuam sem contrato aprovado.

## Reexecução

```powershell
cd FrontEnd
npm.cmd run check:full
npm.cmd run test:e2e
npm.cmd audit
npm.cmd audit --omit=dev
```

Habilite flags analíticas apenas em build destinado a homologação autorizada. Não defina `VITE_ENABLE_SETTINGS_WRITES=1` em ambiente compartilhado sem aprovação operacional explícita. Para API real, use os guardas do runner e siga [Pendências do Frontend](../management/PENDENCIAS_FRONTEND.md).

## Registro histórico — 04/12/2026

**Data:** 04/12/2026. **Branch:** `main`. **Commit auditado:** `0e050fb8685bcd9597409b3f558c0090ee9058ac`. **Pacote:** `timetracker-dashboard@1.1.0`. `origin/main` e `upstream/main` apontaram para o mesmo commit; o working tree estava limpo antes da auditoria.

## Estado do Frontend

- `GET /dashboard/attendance` e `GET /dashboard/tasks-summary` estão implementados no Backend de referência e no checkout local. Os schemas em `backend/app/schemas.py`, filtros em `backend/app/routers/dashboard.py` e agregações em `backend/app/crud.py` coincidem com `validAttendance` e `validTaskSummary`.
- `api.attendance(date, username, signal)` e `api.taskSummary(date, username, taskId, signal)` enviam Bearer, serializam os filtros, validam respostas estritas e respeitam AbortSignal. Os hooks descartam resultados obsoletos e isolam estados por sessão.
- Os cards consomem respostas da API quando as flags independentes estão ativadas. O `.env.example` mantém os valores `0` como proteção para implantações não homologadas; em ambiente de desenvolvimento/homologação autorizado, cada rota pode ser ligada com valor literal `1`.
- Os filtros de data usam o dia civil `America/Sao_Paulo`, mesmo quando o navegador está em outro fuso. O card de jornada mostra primeiro/último registro e o `as_of` retornado pelo servidor, sem chamar esses horários de entrada, saída ou jornada cumprida.
- O resumo por Task usa `total_seconds` do Backend e mostra colaboradores sem somar o total novamente. Atividade sem Task é identificada separadamente; não há ranking.
- Produtividade e timeline continuam indisponíveis por falta de contrato e regra de negócio. O Agent local ainda usa `POST /activities/`, não `POST /activities/sync`, então registros vinculados a Task podem não chegar ao novo resumo.

## Dependências externas

Não há API local escutando em `localhost:8000`, `VITE_API_URL`, autorização real nem credenciais descartáveis configuradas. Os testes E2E reais não foram iniciados. O Backend ainda configura `allow_origins=["*"]` com `allow_credentials=True` em `backend/app/main.py`; Backend/DevOps precisam configurar origens explícitas por ambiente e publicar HTTPS antes de homologar entre domínios.

Há ainda uma diferença de fuso no Dashboard: os endpoints novos usam limites do dia civil de São Paulo, enquanto o endpoint legado `/dashboard/summary` aplica `date(captured_at)`. Backend deve alinhar o resumo geral. A equipe Agent precisa migrar o envio para `/activities/sync`; produto/Backend devem definir contratos antes de habilitar produtividade/timeline.

## Evidência desta revisão

## Evidência desta revisão

`npm run check:full` passou em Node.js 24.22.3 e npm 11.19.1:

- `npm ci`, ESLint, Prettier e typecheck aprovados.
- Vitest: 419 testes em 71 arquivos; cobertura de 94,10% statements, 91,23% branches, 95,25% functions e 96,53% lines.
- Build de produção e cinco testes do verificador de bundle aprovados; bundle principal de 175,50 kB (56,13 kB gzip).
- Testes independentes: 7 de configuração do runner e 15 de integração HTTP local simulada aprovados.
- Playwright local: 35 aprovados, 0 falhas e 7 testes reais ignorados por ausência de ambiente configurado.
- Builds com as quatro combinações de flags aprovados; o build final seguro foi restaurado para `0/0`.
- `npm audit` inicial apontou 1 vulnerabilidade crítica e 1 alta em dependências de desenvolvimento. `npm audit fix` aplicou atualizações compatíveis; após `npm ci`, `npm audit` e `npm audit --omit=dev` reportaram zero vulnerabilidades.

O build final seguro ficou em 175,50 kB (56,13 kB gzip); a auditoria do bundle não encontrou MSW, worker demonstrativo, handlers ou rotas exclusivas de mocks. O relatório detalhado, incluindo baseline, contagem de skips e limites, está em [Testes](../quality/TESTES.md) e [Relatório de homologação](../quality/RELATORIO_HOMOLOGACAO_FRONTEND.md).

## Homologação real

Não há listener em `localhost:8000`, `VITE_API_URL`, credenciais descartáveis nem `REAL_API_AUTHORIZED=1` no ambiente. Os testes E2E reais ficaram **BLOQUEADOS e não foram executados**; os testes locais do runner confirmaram que ele exige autorização, URL HTTPS (ou loopback) e credenciais antes de iniciar. Nenhum CRUD real, endpoint externo, CORS, TLS ou isolamento entre gestores foi homologado. As rotas e schemas já existem no Backend local, então FE-02 está integrada e validada localmente; a homologação real continua pendente junto com FE-01.

## Reexecução

```powershell
cd FrontEnd
npm.cmd run check:full
npm.cmd run test:independent
```

Para homologação real, configure ambiente descartável autorizado e siga o fluxo de [Pendências do Frontend](../management/PENDENCIAS_FRONTEND.md). Defina `VITE_ENABLE_TASK_ANALYTICS=1` e `VITE_ENABLE_ATTENDANCE=1` somente no build de homologação autorizado; flags não concedem autorização e não substituem Bearer. Mantenha os valores `0` em implantações sem evidência real de compatibilidade. O procedimento e riscos restantes estão em [Relatório de homologação](../quality/RELATORIO_HOMOLOGACAO_FRONTEND.md).
