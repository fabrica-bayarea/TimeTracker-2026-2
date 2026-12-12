# Guia do desenvolvedor

Este guia prepara o ambiente local do Frontend e aponta para as fontes técnicas principais. A arquitetura por diretório está em [ARQUITETURA.md](../architecture/ARQUITETURA.md); os contratos reais usados pela aplicação estão em [CONTRATOS_API.md](../integration/CONTRATOS_API.md).

## Preparar o ambiente

Use uma versão instalada de Node.js e npm compatível com as dependências do package-lock.json. O package.json não define uma versão mínima em engines. Não há uma versão mínima formal do projeto.

PowerShell:

    cd FrontEnd
    npm.cmd ci
    Copy-Item .env.example .env
    npm.cmd run dev

Bash:

    cd FrontEnd
    npm ci
    cp .env.example .env
    npm run dev

Se PowerShell bloquear npm.ps1, chame npm.cmd. Não é necessário mudar a política de execução do sistema.

## Escolher a origem dos dados

Para trabalhar com a API, defina VITE_API_URL no arquivo .env ou use o padrão de desenvolvimento http://localhost:8000. A URL precisa apontar para um serviço autorizado e acessível. O cliente aceita base HTTP(S) absoluta sem credenciais/query/fragmento ou caminho de mesma origem iniciado por /.

Para demonstração isolada, defina VITE_USE_MOCKS=true. O valor deve ser literalmente true e só é respeitado com Vite em desenvolvimento. MSW usa fixtures e memória local. Não considere esses dados como persistidos pela API.

Flags de analytics usam valor literal 1; mantenha ambas em 0 até que haja API e ambiente autorizados. Evite VITE_ENABLE_SETTINGS_WRITES=1 fora de ambiente isolado: /config/ é global e não exige autenticação no Backend atual. VITE_* são publicados no JavaScript gerado e nunca devem armazenar segredos.

## Navegar pelo código

- src/main.jsx decide o modo, valida o fuso e monta a aplicação.
- src/app/ compõe a interface; routing/ mantém hash routing e tabela, enquanto errors/ contém os limites de erro.
- src/features/<módulo>/ agrupa tela, hooks e componentes da funcionalidade.
- src/shared/api/api.js é a fachada HTTP; core/ implementa o transporte, services/ agrupa chamadas por domínio e validators/ contém validação por grupo.
- src/shared/auth/ concentra sessão do gestor.
- src/shared/components/ e src/shared/lib/ contêm recursos transversais.
- src/dev-mocks/ contém a demonstração MSW.
- Testes Vitest ficam perto do código sob src/.
- e2e/ contém Playwright; lint/ implementa a regra de arquitetura; scripts/ verifica bundle e integrações simuladas.

Não coloque integração HTTP nova fora do cliente compartilhado sem uma justificativa arquitetural. Esta é uma recomendação de manutenção baseada no código existente, não uma política publicada da equipe.

## Executar verificações

    npm run lint
    npm run format:check
    npm run typecheck
    npm run test:coverage
    npm run build
    npm run test:bundle
    npm run test:independent
    npm run test:e2e
    npm run check
    npm run check:full

check reúne lint, Prettier, checkJs, Vitest/cobertura, build, verificador de bundle e smoke tests independentes. check:full adiciona Playwright local. Rode comandos dentro de FrontEnd/.

O E2E local constrói e inicia preview em 127.0.0.1:5173 e usa respostas de API interceptadas pelo Playwright. Pode configurar PLAYWRIGHT_CHANNEL=chrome para Chrome instalado localmente. Para instalar Chromium gerenciado pelo Playwright:

PowerShell:

    npx.cmd playwright install chromium

Bash:

    npx playwright install chromium

## Teste de API real

Os casos em e2e/real-api.spec.js são opt-in. A execução requer URL configurada, ambiente autorizado, credenciais descartáveis e as variáveis de guarda que real-api-config.mjs valida. Leia [Testes](../quality/TESTES.md) e [Segurança](../quality/SEGURANCA.md) antes de configurar. Não execute contra contas ou dados reais. A auditoria documental desta revisão não usa credenciais nem abre mutações em API externa.

## Alterações e Pull Requests

Recomendação prática: mantenha uma alteração compreensível por diff, atualize testes quando alterar comportamento e execute as verificações que cobrem o caminho alterado. Confirme limites de API e mensagens com [Contratos](../integration/CONTRATOS_API.md); atualize [Funcionalidades](../integration/FUNCIONALIDADES.md) se o usuário perceber uma mudança.

Essas recomendações refletem o fluxo de desenvolvimento observado, mas este repositório não contém um guia oficial de contribuição do Frontend. Esta consolidação não cria regras formais de aprovação, revisão ou nomes de branch.

Para problemas de ambiente, consulte [Troubleshooting](../operations/TROUBLESHOOTING.md). Resultados e limites das execuções estão em [Testes](../quality/TESTES.md).
