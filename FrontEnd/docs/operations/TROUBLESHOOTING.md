# Solução de problemas

Use os sintomas abaixo para localizar falhas do ambiente. Não publique credenciais, tokens, URLs privadas ou dados reais de atividade em logs e capturas de tela.

## Instalação de dependências falha

**Causa provável:** rede indisponível, registry inacessível, runtime incompatível ou lockfile alterado.

**Diagnóstico:**

    node --version
    npm --version
    npm.cmd --version
    git status --short

**Solução:** confirme acesso ao registry configurado e instale usando o lockfile com npm ci em FrontEnd/. O pacote não declara versão mínima de Node/npm; compare versões com o ambiente em que a suíte foi executada. Não use npm audit fix --force para contornar falha de instalação.

## PowerShell informa que npm.ps1 está bloqueado

**Causa provável:** política do PowerShell bloqueia o wrapper npm.ps1.

**Diagnóstico:** a mensagem cita execução de script ou política de execução.

**Solução:** execute o comando equivalente com npm.cmd, por exemplo:

    npm.cmd run lint

Não é necessário desabilitar a política de segurança.

## API indisponível

**Causa provável:** backend não iniciado, URL errada, DNS/rede ou CORS.

**Diagnóstico:** veja a mensagem da interface e confira o endereço configurado sem expor credenciais. Com VITE_API_URL vazia no modo dev, o Frontend tenta http://localhost:8000. Verifique somente a disponibilidade da origem aprovada:

    Invoke-WebRequest -Method Head http://localhost:8000/

    curl -I http://localhost:8000/

**Solução:** inicie ou solicite acesso ao serviço autorizado, confirme VITE_API_URL e reinicie o Vite após alteração de .env. Para API em outra origem, a equipe Backend/infraestrutura deve configurar CORS. Um erro CORS não se corrige desativando segurança do navegador.

## URL da API inválida

**Causa provável:** valor relativo sem barra inicial, esquema incorreto, usuário/senha embutidos, query ou fragmento.

**Diagnóstico:** a aplicação mostra mensagem de VITE_API_URL inválida antes da chamada.

**Solução:** use URL absoluta HTTP(S) sem usuário, senha, query ou fragmento; ou caminho same-origin começado por uma única barra. Deixe vazia para o padrão local ou same-origin adequado ao ambiente.

## Mixed content

**Causa provável:** página servida por HTTPS com VITE_API_URL HTTP.

**Diagnóstico:** a aplicação informa que a URL deve usar HTTPS.

**Solução:** refaça o build com URL HTTPS da API ou same-origin configurado por proxy. Não ignore avisos nem certificados TLS.

## CORS bloqueia o navegador

**Causa provável:** origem do Frontend não autorizada pelo Backend ou preflight Authorization não tratado.

**Diagnóstico:** console do navegador menciona CORS/OPTIONS apesar de a API responder diretamente.

**Solução:** peça à equipe Backend/infraestrutura para permitir explicitamente a origem, os métodos e o header Authorization. O checkout do Backend ainda usa origem wildcard com credenciais; configure uma origem autorizada por ambiente. Não desabilite a segurança do navegador.

## HTTP 401 ou sessão inválida

**Causa provável:** credencial incorreta, JWT expirado/inválido ou token incompatível com a audiência de gestor.

**Diagnóstico:** tela volta para autenticação ou informa que precisa entrar novamente.

**Solução:** entre de novo com a conta de gestor apropriada. Se persistir, equipe do Backend deve revisar o estado do serviço/conta. O Frontend não oferece renovação automática de token.

## HTTP 403

**Causa provável:** servidor recusou autorização para a operação.

**Diagnóstico:** mensagem de permissão negada, sem encerramento automático da sessão.

**Solução:** confirme se a conta tem acesso à operação e peça revisão ao responsável do Backend. A guarda visual do React não concede permissão.

## Fuso inválido ou incompatível

**Causa provável:** VITE_BUSINESS_TIMEZONE não é um identificador IANA ou diverge de BUSINESS_TIMEZONE no Backend.

**Diagnóstico:** erro de inicialização para valor inválido; cards de Attendance/Task podem indicar divergência de fuso.

**Solução:** configure um fuso IANA válido igual ao Backend, por exemplo America/Sao_Paulo, e gere/reinicie o build/app para aplicar. Verifique timezone retornado nas respostas analíticas.

## Cards analíticos indisponíveis

**Causa provável:** VITE_ENABLE_TASK_ANALYTICS ou VITE_ENABLE_ATTENDANCE está em 0/ausente, ou API não disponível.

**Diagnóstico:** card indica integração desativada/indisponível; rede não mostra chamada quando flag está desligada.

**Solução:** confirme o valor literal 1 somente em ambiente de desenvolvimento/homologação autorizado, com contrato e rota acessíveis. Valores são incorporados no build; reinicie Vite ou reconstrua dist/. Não habilite por padrão em publicação sem homologação.

## Dados desatualizados

**Causa provável:** atualização mais recente falhou e a interface preservou uma resposta anterior válida.

**Diagnóstico:** aviso de desatualização e horário da última resposta aparecem no Painel/Colaboradores.

**Solução:** use Atualizar e confira API, rede e filtros. A mensagem informa que a resposta preservada não é a atual. Não interprete dado antigo como atividade em tempo real.

## Não há registros realtime

**Causa provável:** colaborador não enviou leitura recente, não está associado, API não tem linha, ou endpoint falhou.

**Diagnóstico:** diferencie erro da fonte, lista vazia e “Sem dados” por pessoa.

**Solução:** verifique associação/Agent e conectividade com a equipe responsável. Sem dados não significa offline ou ausência de trabalho; somente o Backend define os status retornados.

## Service Worker de demonstração falha

**Causa provável:** worker de demonstração não iniciou em modo MSW ou sua limpeza restrita não concluiu no modo real.

**Diagnóstico:** a página informa falha ao iniciar; consulte console apenas em desenvolvimento.

**Solução:** em demonstração local, confirme que VITE_USE_MOCKS=true e npm run dev estão ativos. Para API real, remova o opt-in de mocks e reinicie. A aplicação interrompe a inicialização se não puder confirmar a limpeza do worker MSW conhecido. Não apague caches ou workers sem confirmar que pertencem ao projeto.

## Build, lint, formatação ou typecheck falha

**Causa provável:** erro de sintaxe/configuração, formatação pendente, contrato JSDoc incompatível ou artefato de mock detectado no bundle.

**Diagnóstico e solução:**

    npm.cmd run lint
    npm.cmd run format:check
    npm.cmd run typecheck
    npm.cmd run build
    npm.cmd run test:bundle

Leia a primeira mensagem de erro e corrija a causa no arquivo relacionado. Não reduza thresholds nem desligue verificações para obter sucesso.

## Testes Vitest falham

**Causa provável:** regressão local, teste instável ou ambiente de dependências incompleto.

**Diagnóstico:**

    npm.cmd run test
    npm.cmd run test:coverage

**Solução:** execute a suíte indicada, confira o teste e o módulo afetado e registre se a cobertura permaneceu acima dos thresholds de vitest.config.js.

## Playwright não encontra navegador

**Causa provável:** Chromium gerenciado ainda não instalado.

**Solução:**

    npx.cmd playwright install chromium

O projeto usa canal Chrome local quando PLAYWRIGHT_CHANNEL=chrome. Essa opção requer Chrome instalado.

## Testes de API real aparecem ignorados

**Causa provável:** execução local normal. Casos reais são opt-in e ignorados sem precondições.

**Diagnóstico:** npm run test:e2e roda cenários simulados; os cenários reais em e2e/real-api.spec.js verificam RUN_REAL_API, REAL_API_AUTHORIZED, URL e credenciais descartáveis antes de acessar a rede.

**Solução:** execute testes reais somente em ambiente autorizado, isolado e descartável, com variáveis protegidas fora do bundle. Leia [TESTES.md](../quality/TESTES.md). Skip não significa aprovação da API.

## Exportação indisponível ou arquivo inválido

**Causa provável:** filtro de data inválido, sessão expirada, API indisponível, MIME diferente ou endpoint sem acesso.

**Diagnóstico:** observe a mensagem do Frontend e, em ambiente permitido, o status e content-type da resposta sem compartilhar o conteúdo pessoal.

**Solução:** entre novamente se receber 401, verifique data/filtro e tente de novo quando serviço voltar. 403 requer revisão de autorização no Backend. Confirme que o endpoint retorna text/csv ou application/pdf. O Frontend não corrige arquivo malformado do servidor.
