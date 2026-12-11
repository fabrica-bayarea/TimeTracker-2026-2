# Funcionalidades do Frontend

Inventário do comportamento observado no commit-base 8174d47061fce04fc3305d4a73ecb53c2c240bfa (10/12/2026). “Implementado” descreve o código deste Frontend e não representa, sozinho, homologação com serviço publicado nem atendimento integral de um requisito do sistema.

## Autenticação e código de associação

**Estado:** interface e fluxo de sessão implementados; homologação real pendente.

O gestor pode criar conta e entrar. O Frontend envia credenciais, valida o token e consulta GET /auth/me antes de liberar as rotas protegidas. A sessão é armazenada em sessionStorage e termina no logout ou quando a sessão atual recebe 401. Login e cadastro abandonados são cancelados e respostas tardias não reabrem a sessão.

O perfil autenticado fornece um código de associação de seis dígitos, que pode ser copiado. O código é usado pelo Agent Desktop. O Frontend não associa diretamente colaboradores, não recupera senha e não aceita token do Agent como sessão web.

## Dashboard

**Estado:** resumo diário, catálogo, realtime e filtros integrados; Attendance e resumo por Task integrados ao contrato local e desligados por padrão; API publicada ainda não homologada.

O Painel combina resumo por categoria, catálogo de colaboradores, atividade realtime, filtro por data/colaborador e catálogo/filtro por Task. A atualização manual atualiza as fontes habilitadas. Métricas e realtime são consultados em ciclo; catálogos são renovados em ciclo mais longo. Aba oculta pausa polling e a retomada atualiza os dados.

- GET /dashboard/summary retorna duração diária por colaborador/categoria.
- GET /activities/realtime retorna o estado calculado no Backend.
- GET /dashboard/attendance retorna primeiro e último registro do dia e as_of; exige VITE_ENABLE_ATTENDANCE=1.
- GET /dashboard/tasks-summary retorna duração registrada agregada por Task e atividade sem Task; exige VITE_ENABLE_TASK_ANALYTICS=1.

**Estados alternativos:** carregando, falhas por fonte, retry, resposta vazia, card indisponível por flag, filtros sem resultado e dados preservados com aviso de desatualização. O filtro Task fica disponível quando o catálogo analítico foi carregado com sucesso, ainda que o resumo atual falhe.

**Limites:** flag desligada significa consulta não solicitada. Realtime sem entrada é “Sem dados”, não “offline”. Attendance não é jornada formal. Tempo registrado não é produtividade. Ausência de atividade não prova ausência de trabalho. Produtividade e timeline não têm contrato implementado.

## Colaboradores

**Estado:** leitura de catálogo e realtime implementada; integração real externa pendente de homologação.

A tela consulta usuários e as últimas informações de atividade da equipe do gestor, permitindo pesquisar e filtrar por nome, status e idade da atividade. A lista pode mostrar cartão ou tabela conforme a largura da tela. A atualização manual consulta novamente as fontes.

**Estados alternativos:** carregamento, catálogo vazio, erro de uma fonte, sem dados realtime para uma pessoa e última resposta válida preservada com indicação de desatualização.

**Limites:** a tela não cria usuário nem completa associação do Agent. Os rótulos online, ausente e offline são recebidos do Backend. “Sem dados” não equivale a desconectado, inativo ou sem trabalho.

## Tasks

**Estado:** CRUD autenticado e atribuição de IDs de colaboradores da equipe implementados localmente; integração ponta a ponta com Agent não homologada.

A lista permite criar, buscar, ordenar, editar, atribuir colaboradores e excluir Tasks. O formulário usa GET /users/ autenticado para oferecer pessoas da equipe. Os IDs precisam ser UUIDs e o Backend valida o escopo novamente. Respostas de salvamento atualizam a lista; erros mantêm o contexto e o rascunho quando aplicável.

A interface avisa antes de abandonar alterações não salvas. Logout e expiração limpam a sessão mesmo diante de um rascunho. Excluir Task não inicia nem encerra captura no Agent; atribuir uma pessoa também não significa que ela iniciou monitoramento.

O cliente demonstrativo mantém alterações em memória. O Agent local não envia o campo task_id no DTO de atividade atual, apesar de o Backend aceitar vínculo na ingestão; isso permanece dependência externa.

## Relatórios

**Estado:** exportação diária CSV/PDF do resumo por categoria implementada; relatório amplo previsto nos requisitos permanece parcial.

A tela permite escolher data, selecionar colaborador quando a lista de usuários está disponível e exportar CSV ou PDF. Se a lista falha, a falha é indicada e a exportação geral continua disponível. Um filtro removido só é limpo depois de confirmação da fonte válida. O cliente verifica HTTP e MIME; a interface trata progresso, falha e confirmação do download.

O CSV contém usuário, categoria e segundos registrados. O PDF apresenta o resumo diário por colaborador/categoria. O Backend já usa o título **“Resumo diario por colaborador e categoria - {data}”** e descreve **“Tempo registrado no dia (horas), por colaborador e categoria.”** Isso corrige a inconsistência antiga relacionada ao título; a semântica revisada está registrada em [BE-08](../management/PENDENCIAS_BACKEND.md#be-08--corrigir-segurança-e-semântica-das-exportações).

**Limites:** não há consulta geral por intervalo, produtividade, jornada formal, hora extra nem timeline. Relatórios locais simulados não comprovam que arquivos reais do Backend estejam corretos ou isolados por gestor.

## Configurações

**Estado:** leitura das configurações globais implementada; escrita depende de opt-in do build e decisão de autorização do Backend.

A tela apresenta capture_interval_seconds e idle_timeout_seconds. Quando VITE_ENABLE_SETTINGS_WRITES=1, permite enviar atualização para PUT /config/. O padrão é leitura. A rota é global e o Backend local atual não exige autenticação; a flag é uma proteção operacional da interface e não concede nem substitui autorização. O Frontend não edita dias/horários/carga horária por colaborador. O Backend ainda não aplica o limite de inatividade salvo ao status realtime.

## Tema, navegação e responsividade

A interface oferece tema claro/escuro e rotas por hash. As telas são carregadas sob demanda; rotas protegidas exigem sessão validada. O menu se adapta a telas menores. Há estilos para foco e movimento reduzido e verificações automatizadas de acessibilidade. A validação manual com leitores de tela e navegadores/dispositivos adicionais continua pendente.

## Matriz resumida de requisitos

A matriz detalhada está em [Rastreabilidade](RASTREABILIDADE.md). A classificação para o escopo do Frontend é:

| Área                                 | Requisitos oficiais                            | Estado observado                                                                                                             |
| ------------------------------------ | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Login e perfil                       | RF-02, RF-03; CA-01                            | Tela de acesso e código implementados; associação ponta a ponta pertence ao Agent e não está homologada.                     |
| Colaboradores                        | RF-05, RF-16; CA-01/04                         | Catálogo e status recebidos da API; criação/associação e conectividade real dependem de serviços externos.                   |
| Tasks                                | RF-06; CA-02                                   | CRUD e atribuição no gestor implementados. RF-07 a RF-11 descrevem fluxos do Agent, não implementados por esta interface.    |
| Atividade e presença                 | RF-13, RF-14, RF-15, RF-16, RF-19; CA-03/04/05 | Frontend exibe respostas recebidas; coleta e sincronização são responsabilidades externas.                                   |
| Configurações, jornada e inatividade | RF-20, RF-21; CA-06                            | Configurações globais parciais; jornada por pessoa não tem contrato e limite salvo ainda não governa realtime.               |
| Horas extras                         | RF-22; CA-06                                   | Sem cálculo/contrato no Frontend.                                                                                            |
| Consultas e relatórios               | RF-23, RF-24, RF-25; CA-07                     | Resumo e exportação diária por categoria parciais; relatório completo por período e Task ainda não existe.                   |
| Histórico TXT                        | RF-26; CA-08                                   | Fluxo da System Tray do Agent, fora do Frontend web.                                                                         |
| Dashboard analítico                  | RF-27; RN-19; CA-10                            | Resumo por Task e Attendance integrados em código, com flags independentes desligadas por padrão; homologação real pendente. |
| Privacidade e segurança              | RNF-03 a RNF-10; CA-09                         | Controles do cliente documentados, com dependências essenciais de Backend/infraestrutura.                                    |

O código atual não apresenta primeiro e último registro como entrada/saída formal, nem chama duração registrada de produtividade comprovada. Consulte [Rastreabilidade](RASTREABILIDADE.md), [Segurança](../quality/SEGURANCA.md) e [Pendências](../management/PENDENCIAS_FRONTEND.md).
