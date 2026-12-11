# TimeTracker 2026.2 — Frontend

O Frontend é a aplicação web React usada pelo gestor para consultar colaboradores, atividade recebida pela API, Tasks, configurações e exportações diárias. Este documento é a entrada para preparação do ambiente; o índice da documentação está em [docs/README.md](docs/README.md).

## Estado desta revisão

Base de trabalho: branch `main`, commit `8174d47061fce04fc3305d4a73ecb53c2c240bfa` (10/12/2026); checkout limpo antes da reorganização. As mudanças desta rodada reorganizam o código e a documentação somente em `FrontEnd/`, mantendo contratos, rotas e comportamento observável. A documentação diferencia implementação, testes simulados e integração real.

A interface possui autenticação de gestor, painel, colaboradores, CRUD de Tasks, relatórios diários, configurações e tema. Attendance e resumo diário por Task têm clientes reais e contratos correspondentes no Backend local, com flags desligadas por padrão. A homologação ponta a ponta contra API publicada continua pendente. Jornada formal, horas extras, produtividade por Task e timeline não têm contrato aprovado.

## Tecnologias

React 18.2.0, JavaScript/JSX, Vite 6.4.6, Tailwind CSS 3.4.17, PostCSS, Fetch API, React Context e Hooks. O projeto usa hash routing próprio, lazy loading, Error Boundaries, JSDoc com TypeScript checkJs em contratos selecionados, ESLint, Prettier, Vitest, React Testing Library, Playwright, MSW e axe-core. Não há React Router nem biblioteca externa de gerenciamento de estado.

As versões exatas instaladas estão em package.json e package-lock.json. O pacote não declara engines; não há versão mínima formalmente definida para Node.js ou npm. Baseline e validação final desta reorganização foram executados com Node.js 24.22.3 e npm 11.19.1; isso registra um ambiente validado, não um requisito mínimo.

## Pré-requisitos e instalação

Instale Node.js e npm compatíveis com as dependências travadas no lockfile. Use a instalação reproduzível:

PowerShell:

    cd FrontEnd
    npm.cmd ci
    Copy-Item .env.example .env

Bash:

    cd FrontEnd
    npm ci
    cp .env.example .env

No PowerShell, use npm.cmd se a política local bloquear npm.ps1. Não é necessário alterar a política de execução.

## Modos de execução

| Modo                    | Como iniciar                                                             | Origem dos dados e limites                                                                                                |
| ----------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Desenvolvimento com API | npm run dev, VITE_USE_MOCKS ausente ou diferente de true                 | API configurada por VITE_API_URL; vazia usa http://localhost:8000.                                                        |
| Demonstração MSW        | Defina VITE_USE_MOCKS=true e execute npm run dev                         | Disponível somente quando Vite está em desenvolvimento. Fixtures e mutações em memória não comprovam persistência da API. |
| Produção                | npm run build e hospede dist/                                            | MSW, handlers e rotas exclusivas de demonstração são excluídos do bundle e verificados pelo script de build.              |
| Homologação             | Build/configuração autorizados e testes reais com precondições do runner | Exige API autorizada, URL apropriada, credenciais descartáveis e CORS/TLS válidos. Não equivale a preview local.          |

## Variáveis de ambiente

Vite incorpora valores VITE_* no build. Eles são públicos no navegador e não podem conter senhas, chaves privadas ou outros segredos.

| Variável                    | Valor de exemplo/padrão | Uso                                                                                                                |
| --------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| VITE_API_URL                | vazio                   | API. Vazia: localhost:8000 em desenvolvimento e mesma origem no build de produção.                                 |
| VITE_BUSINESS_TIMEZONE      | America/Sao_Paulo       | Fuso IANA de negócio; deve corresponder a BUSINESS_TIMEZONE no Backend.                                            |
| VITE_USE_MOCKS              | ausente/desligado       | Só ativa MSW quando o valor é literalmente true e o app está em desenvolvimento. Não está listado no .env.example. |
| VITE_ENABLE_TASK_ANALYTICS  | 0                       | Ativa a consulta real de resumo por Task apenas com valor 1.                                                       |
| VITE_ENABLE_ATTENDANCE      | 0                       | Ativa a consulta real de Attendance apenas com valor 1.                                                            |
| VITE_ENABLE_SETTINGS_WRITES | 0                       | Ativa PUT da tela Configurações apenas com valor 1; não protege a rota do Backend.                                 |

As flags são configurações de build e não concedem autorização no servidor. Mantenha as flags analíticas em 0 em builds não homologados. Mantenha gravação de Settings em 0, pois /config/ é global e o Backend local não exige autenticação nessa rota. Exemplos seguros e limites estão em [Deploy e ambientes](docs/operations/DEPLOY.md) e [Segurança](docs/quality/SEGURANCA.md).

## Execução local

Desenvolvimento com API:

PowerShell:

    cd FrontEnd
    npm.cmd run dev

Bash:

    cd FrontEnd
    npm run dev

Demonstração:

PowerShell:

    cd FrontEnd
    $env:VITE_USE_MOCKS = 'true'
    npm.cmd run dev

Bash:

    cd FrontEnd
    VITE_USE_MOCKS=true npm run dev

A demonstração usa o worker MSW incluído em public/ apenas durante o desenvolvimento. Em modo real, a aplicação tenta remover somente o worker conhecido desta aplicação antes de iniciar chamadas à API. Consulte [Troubleshooting](docs/operations/TROUBLESHOOTING.md) se a inicialização falhar.

## Build e comandos de qualidade

Execute dentro de FrontEnd/:

    npm run dev
    npm run build
    npm run preview
    npm run lint
    npm run format:check
    npm run typecheck
    npm run test
    npm run test:coverage
    npm run test:bundle
    npm run test:independent
    npm run test:e2e
    npm run test:e2e:real
    npm run check
    npm run check:full

No PowerShell, substitua npm por npm.cmd se necessário. check reúne lint, formatação, typecheck, cobertura, build, bundle e testes independentes. check:full também executa Playwright local. Testes reais são opt-in e dependem de ambiente autorizado; leia [Testes](docs/quality/TESTES.md) antes de executá-los. A saída de build é dist/.

Os thresholds de cobertura atuais são 85% statements/lines/functions e 80% branches no agregado, com mínimos mais altos para áreas críticas. Nesta reorganização, `check:full` passou com 466 testes em 72 arquivos e cobertura de 93,61% statements, 91,15% branches, 94,84% functions e 96,29% lines. Resultados e comparações de bundle estão em [Testes](docs/quality/TESTES.md).

## Estrutura

    FrontEnd/
    ├── README.md
    ├── docs/
    │   ├── architecture/
    │   ├── guides/
    │   ├── integration/
    │   ├── quality/
    │   ├── operations/
    │   ├── management/
    │   └── adr/
    ├── e2e/                       # Playwright e runner de API real
    ├── lint/                      # Regra local de fronteiras arquiteturais
    ├── public/
    │   └── mockServiceWorker.js   # Worker demonstrativo de desenvolvimento
    ├── scripts/                   # Verificação de bundle e smoke tests
    ├── src/
    │   ├── main.jsx
    │   ├── app/                   # composição, layout, tema, rotas e erros
    │   │   ├── routing/           # hash router e tabela de rotas
    │   │   └── errors/            # limites globais e por página
    │   ├── dev-mocks/             # MSW isolado em desenvolvimento
    │   │   ├── handlers/          # respostas agrupadas por domínio
    │   │   └── fixtures/          # dados e estado da demonstração
    │   ├── features/
    │   │   ├── auth/
    │   │   ├── collaborators/
    │   │   ├── dashboard/
    │   │   ├── reports/
    │   │   ├── settings/
    │   │   └── tasks/
    │   ├── shared/
    │   │   ├── api/
    │   │   │   ├── core/          # Fetch, sessão, timeout e tratamento de resposta
    │   │   │   ├── services/      # operações por domínio atrás de api.js
    │   │   │   └── validators/    # validações agrupadas por domínio
    │   │   ├── auth/
    │   │   ├── components/
    │   │   ├── hooks/
    │   │   └── lib/
    │   └── testing/               # setup e testes transversais Vitest
    ├── .env.example
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    ├── vitest.config.js
    ├── playwright.config.js
    ├── tsconfig.contracts.json
    └── eslint.config.js

Testes unitários e de componentes ficam próximos dos módulos sob src/; `src/testing/` contém setup e testes arquiteturais transversais. Os casos E2E reais mantêm o caminho validado pelo runner em `e2e/real-api.spec.js`. Arquivos gerados como dist/, coverage/ e test-output/ são saídas locais.

## Limitações e dependências externas

O Frontend depende da API FastAPI para autenticação e dados persistidos, do Agent Desktop para captura e envio de atividade, e da configuração de rede/infraestrutura para HTTPS e CORS. A tecnologia do banco do Backend no checkout é PostgreSQL, mas o navegador não acessa o banco diretamente.

A tela de colaboradores mostra dados recebidos da API; associar um colaborador é um fluxo do Agent. Associar alguém a uma Task no painel não inicia captura. Os estados de presença são classificados pelo Backend. Duração registrada não prova produtividade, primeiro/último registro não define jornada formal e ausência de atividade não comprova ausência de trabalho.

Não há build implantado, infraestrutura de produção, homologação externa ou confirmação de conformidade normativa nesta revisão. Veja [Pendências](docs/management/PENDENCIAS_FRONTEND.md) e [relatório de homologação](docs/quality/RELATORIO_HOMOLOGACAO_FRONTEND.md).

## Contribuição e leitura complementar

Mantenha mudanças de interface junto aos testes do módulo, execute os comandos adequados e atualize primeiro o documento principal do assunto afetado. Esta revisão reorganizou código e documentação exclusivamente em `FrontEnd/`.

Comece pelo [índice técnico](docs/README.md). Desenvolvedores: [guia do desenvolvedor](docs/guides/GUIA_DESENVOLVEDOR.md) e [arquitetura](docs/architecture/ARQUITETURA.md). Usuários: [guia do usuário](docs/guides/GUIA_USUARIO.md). Consulte também [contratos](docs/integration/CONTRATOS_API.md), [funcionalidades](docs/integration/FUNCIONALIDADES.md), [rastreabilidade](docs/integration/RASTREABILIDADE.md), [segurança](docs/quality/SEGURANCA.md), [deploy](docs/operations/DEPLOY.md) e [solução de problemas](docs/operations/TROUBLESHOOTING.md).
