# Segurança do Frontend

Este documento descreve controles observados no código do Frontend no commit-base 8174d47061fce04fc3305d4a73ecb53c2c240bfa e suas dependências. Não é avaliação normativa nem declaração de conformidade integral com LGPD, OWASP ou outro padrão.

## Limites de confiança

O navegador é um cliente não confiável. Guardas React, flags Vite, validação de formulário e validadores JSON melhoram a experiência e limitam erros de integração, mas não concedem acesso a dados. A autenticação, a autorização por gestor, o isolamento de registros e a validação final de mutações precisam ser aplicados no Backend.

O Frontend consulta a API FastAPI por HTTP(S). O Agent Desktop envia dados de atividade ao Backend; esta aplicação não acessa banco diretamente. Navegador, servidor web, API, Agent e infraestrutura têm limites de confiança distintos.

## Sessão e autenticação

- Login recebe um token de gestor e consulta GET /auth/me antes de aceitar o perfil.
- O JWT é mantido em sessionStorage. A sessão deixa de persistir ao fechar a aba/sessão do navegador, conforme comportamento do navegador.
- O cliente envia Authorization: Bearer nas chamadas autenticadas.
- O Backend define a validade do token. O Frontend não oferece renovação de token; um 401 da sessão atual encerra e limpa a sessão. Um 403 é tratado como falta de permissão e não como expiração.
- Logout limpa token/identidade. Respostas autenticadas que chegam de sessão anterior são descartadas; o código também cancela login/cadastro abandonados e impede respostas tardias de reabrir uma sessão descartada.
- sessionStorage reduz duração da persistência em relação a armazenamento permanente, mas scripts executados por XSS ainda podem ler o token. Não elimina riscos de XSS.
- Senhas não são armazenadas pelo Frontend após o envio; proteção de credenciais e hash pertencem ao Backend.

## Requisições e dados

O cliente central aplica timeout de 15 segundos, AbortController, validação de payloads/respostas e descarte de respostas obsoletas. Erros apresentados ao usuário são normalizados. Timeout/cancelamento no cliente não reverte mutação já processada no servidor.

Os filtros e UUIDs de Tasks são validados antes da chamada. O Backend precisa revalidar cada entrada, verificar escopo do gestor e autorização do recurso. Testes simulados do Frontend não provam isolamento entre contas no servidor.

Realtime pode incluir nome da janela, processo, categoria e idade da atividade. Trate screenshots, logs de depuração e exportações como dados potencialmente sensíveis. Use apenas dados demonstrativos em materiais de treinamento e homologação.

## Transporte, origem e configuração

Em página HTTPS, o cliente bloqueia base API HTTP para evitar mixed content. Isso não cria TLS: certificado, terminação HTTPS, headers, origem e proxy pertencem à infraestrutura. CORS é aplicado pelo Backend/navegador; o checkout local ainda declara origem wildcard com allow_credentials, que precisa ser substituída por origens explícitas antes da implantação entre origens.

Valores VITE_* são incorporados no bundle e visíveis ao usuário. Não use VITE_* para segredos, credenciais, chaves de assinatura ou tokens. VITE_API_URL contém apenas endereço público do serviço. Configuração inválida é rejeitada antes da requisição e o valor configurado não é repetido em mensagem de erro.

## Settings global

O endpoint GET/PUT /config/ é global e não exige autenticação no Backend local. O Frontend inicia em somente leitura e VITE_ENABLE_SETTINGS_WRITES=1 habilita o botão e a chamada PUT no build. Isso é uma trava operacional do cliente, não autorização do endpoint. Mantenha a gravação desligada em qualquer ambiente compartilhado sem proteção/autorização de servidor.

## Mocks, Service Worker e bundle

MSW e handlers só são iniciados quando Vite está em desenvolvimento e VITE_USE_MOCKS é literalmente true. O build desativa cópia geral da pasta public e executa scripts/verify-production-bundle.mjs para examinar os arquivos gerados e recusar caminhos/textos de demonstração selecionados. Em modo real, o cliente tenta remover somente o Service Worker MSW conhecido por este app. Essa limpeza não desregistra workers desconhecidos nem constitui controle geral de navegador.

## Exportações e dependências

O cliente verifica sucesso HTTP e MIME antes de baixar Blob. Escopo por gestor, conteúdo correto e sanitização de fórmulas CSV dependem do Backend. A UI não substitui autorização nem sanitização de dados no servidor.

Use npm audit e npm audit --omit=dev para revisar advisories do lockfile e dependências de produção. A auditoria deve ser registrada com data; ausência de vulnerabilidades conhecidas em uma execução não garante ausência futura.

## Matriz simplificada de riscos

| Risco                          | Controle existente                                                                | Limitação                                                                                                     | Responsável principal             |
| ------------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Leitura de token por XSS       | JWT fica em sessionStorage e a tela limpa no logout/401                           | JavaScript da mesma origem pode acessar sessionStorage; exige controles de conteúdo e revisão do app/servidor | Frontend e infraestrutura         |
| Acesso cruzado a dados         | Bearer e filtros de gestor no Backend local; cliente valida entradas/respostas    | Testes simulados não comprovam autorização e isolamento em serviço publicado                                  | Backend                           |
| Tráfego em texto claro         | Cliente recusa mixed content quando página usa HTTPS                              | TLS real, certificados e proxy não são configurados pelo Frontend                                             | Infraestrutura                    |
| Origem não autorizada          | Navegador verifica CORS                                                           | Configuração do Backend local usa wildcard com credenciais; origens de produção não foram homologadas         | Backend/infraestrutura            |
| Gravação global de Settings    | UI inicia leitura; PUT exige opt-in                                               | A flag não protege a API; a rota global não exige autenticação no Backend                                     | Backend e responsável operacional |
| Respostas de sessão antiga     | Tokens comparados; operações abortadas; hooks descartam resultados obsoletos      | Cancelamento no browser não desfaz uma mutação que já chegou ao servidor                                      | Frontend e Backend                |
| Bundle conter mocks            | Imports dinâmicos de desenvolvimento, copyPublicDir=false e verificador do bundle | Verificador busca artefatos selecionados; revisão do bundle ainda é uma etapa útil                            | Frontend                          |
| Exposição de atividade pessoal | Interface limita o que apresenta e usa escopo fornecido pela API                  | Captura, minimização, retenção e acesso à janela/processo são controles externos                              | Agent, Backend e gestão           |
| Download incorreto ou inseguro | Verificação de status/MIME; backend sanitiza CSV                                  | Conteúdo, autorização e comportamento do visualizador do arquivo dependem do servidor/cliente                 | Backend e Frontend                |
| Vulnerabilidade em pacote      | Lockfile e npm audit executável                                                   | Auditoria representa o momento da consulta e pode exigir triagem humana                                       | Equipe do projeto                 |

## Limitações de conformidade

Guardas de rota React não substituem autorização; sessionStorage não elimina XSS; CORS e TLS reais dependem da infraestrutura; a flag de Settings não protege o endpoint; testes interceptados não demonstram isolamento de servidor. Uma conclusão sobre LGPD, OWASP, retenção, base legal ou política de monitoramento requer avaliação específica além desta revisão técnica.

Consulte também [Deploy](../operations/DEPLOY.md), [Contratos da API](../integration/CONTRATOS_API.md) e [Pendências externas](../management/PENDENCIAS_BACKEND.md).
