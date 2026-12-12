# Deploy e ambientes

Este guia descreve como produzir e configurar o bundle do Frontend. Não há infraestrutura de deploy confirmada neste repositório e nenhum deploy foi realizado nesta revisão.

## Pré-requisitos e build

package.json não define engines nem uma versão mínima formal de Node.js/npm. Use ferramentas compatíveis com o lockfile.

PowerShell:

    cd FrontEnd
    npm.cmd ci
    npm.cmd run lint
    npm.cmd run format:check
    npm.cmd run typecheck
    npm.cmd run test:coverage
    npm.cmd run build
    npm.cmd run test:bundle

Bash:

    cd FrontEnd
    npm ci
    npm run lint
    npm run format:check
    npm run typecheck
    npm run test:coverage
    npm run build
    npm run test:bundle

Vite escreve o bundle em dist/. O script build também executa scripts/verify-production-bundle.mjs. Para visualizar o build localmente, use npm run preview. Preview local é inspeção do bundle, não homologação em HTTPS nem teste de rede externo.

## Variáveis no momento do build

Vite substitui as variáveis durante o build; trocar variáveis do processo do servidor estático depois de compilar não reconfigura o JavaScript já produzido. Faça um build por ambiente. Valores VITE_* ficam públicos.

| Variável                    | Desenvolvimento com API                               | Demonstração                                         | Build para produção ainda sem homologação                    |
| --------------------------- | ----------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------ |
| VITE_API_URL                | URL de API local/autorizada; vazio usa localhost:8000 | vazio usa localhost:8000                             | vazio usa mesma origem, adequado a proxy reverso configurado |
| VITE_BUSINESS_TIMEZONE      | America/Sao_Paulo, alinhado ao Backend                | America/Sao_Paulo ou fixture testada                 | deve coincidir com BUSINESS_TIMEZONE no Backend              |
| VITE_USE_MOCKS              | vazio ou false                                        | true, somente npm run dev                            | vazio ou false; produção ignora MSW                          |
| VITE_ENABLE_TASK_ANALYTICS  | 0 por padrão; 1 somente contra rota autorizada        | pode ser 0 para limitar a demonstração               | 0 até contrato/ambiente ser homologado                       |
| VITE_ENABLE_ATTENDANCE      | 0 por padrão; 1 somente contra rota autorizada        | pode ser 0 para limitar a demonstração               | 0 até contrato/ambiente ser homologado                       |
| VITE_ENABLE_SETTINGS_WRITES | 0                                                     | 0 ou habilitado apenas em demonstração local isolada | 0; endpoint do Backend não exige autenticação                |

As flags analíticas ligam chamadas reais em produção; não são um modo de mock. A documentação do [contrato](../integration/CONTRATOS_API.md) descreve as respostas. Não publique gravação de Settings sem autorização aplicada no servidor e aprovação operacional.

## API same-origin

Quando VITE_API_URL está vazio em build de produção, o cliente chama os caminhos da API na mesma origem do Frontend. Essa opção pressupõe que servidor ou proxy esteja configurado para encaminhar esses caminhos ao FastAPI. O proxy reverso é uma opção arquitetural, não uma infraestrutura existente confirmada.

Exemplo ilustrativo de configuração de build:

PowerShell:

    $env:VITE_API_URL = ''
    $env:VITE_BUSINESS_TIMEZONE = 'America/Sao_Paulo'
    $env:VITE_ENABLE_TASK_ANALYTICS = '0'
    $env:VITE_ENABLE_ATTENDANCE = '0'
    $env:VITE_ENABLE_SETTINGS_WRITES = '0'
    npm.cmd run build

Bash:

    VITE_API_URL='' VITE_BUSINESS_TIMEZONE='America/Sao_Paulo' VITE_ENABLE_TASK_ANALYTICS=0 VITE_ENABLE_ATTENDANCE=0 VITE_ENABLE_SETTINGS_WRITES=0 npm run build

## API em outra origem

Configure VITE_API_URL com a origem HTTPS pública da API no momento do build, por exemplo https://api.example.invalid. A página e API devem usar HTTPS para evitar mixed content. O Backend deve permitir explicitamente a origem do Frontend e os headers/métodos necessários, inclusive Authorization e preflight OPTIONS. O Backend local ainda precisa de configuração explícita de CORS; não use wildcard com credenciais em produção.

Um certificado válido, DNS, política de headers, CORS, proxy/firewall e segredos da API pertencem à infraestrutura/Backend, fora do escopo desta aplicação. Não inclua JWT_SECRET_KEY, senhas ou credenciais em variáveis VITE_*.

## Smoke checks antes de publicar

1. Gere o bundle do ambiente usando o lockfile.
2. Confirme que dist/ contém a aplicação esperada e que build/verificador terminaram com código zero.
3. Inspecione a configuração pública e confirme que não há segredos.
4. Confirme flags de analytics e Settings para o ambiente.
5. Sirva o bundle com HTTPS na origem planejada e confira o carregamento da página, rota de login e ausência de mixed content.
6. Teste autenticação, listagem do gestor, consulta de Dashboard e download apenas em ambiente descartável autorizado.
7. Confirme CORS, escopo de gestor, comportamento de 401/403, MIME dos downloads e timezone.
8. Registre navegador, ambiente, data, commit, resultado e dados de teste usados.

Checklist automatizado disponível: lint, format:check, typecheck, test:coverage, build, test:bundle, test:independent e test:e2e. Playwright local intercepta respostas; para smoke real use os guardas e limites em [Testes](../quality/TESTES.md).

## Homologação e rollback

Homologação externa não foi realizada nesta revisão. A issue #141 acompanha infraestrutura/CORS/HTTPS e a execução real E2E; o relatório de homologação registra as precondições que faltam.

Como recomendação operacional, publique uma versão identificável do diretório dist/ e mantenha artefato anterior para retorno rápido. Um rollback pode restaurar o bundle anterior e a configuração correspondente, desde que o contrato da API continue compatível. Isso é uma estratégia recomendada, não um processo de deploy existente no projeto.

Não há workflow, Dockerfile ou configuração de infraestrutura do Frontend criada por este guia. Veja [Segurança](../quality/SEGURANCA.md), [Troubleshooting](TROUBLESHOOTING.md) e [Pendências Backend](../management/PENDENCIAS_BACKEND.md).
