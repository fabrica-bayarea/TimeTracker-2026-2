# Guia do usuário

Este guia apresenta as telas web disponíveis para o gestor. Algumas consultas dependem da configuração do ambiente e da disponibilidade da API. A demonstração de desenvolvimento pode usar dados fictícios.

## Acesso, cadastro e saída

1. Abra o endereço web fornecido pela equipe responsável pelo ambiente.
2. Para criar uma conta, escolha “Criar conta”, informe email e senha e envie o formulário. O Backend exige senha com pelo menos oito caracteres.
3. Para entrar, informe email e senha. A tela valida a sessão antes de abrir o Painel.
4. Use “Sair” no menu para encerrar sua sessão.

Se o acesso falhar, confira email, senha e conexão e tente novamente. Se a conta não for aceita, procure a equipe responsável pelo serviço. A interface atual não oferece recuperação de senha. Se a sessão expirar, entre novamente.

## Código de associação

Depois de entrar, o Painel pode exibir o código de associação da equipe. Use o botão para copiá-lo e informe esse código no Agent Desktop conforme as instruções da equipe. O código tem seis dígitos e zeros à esquerda fazem parte dele. A interface web não associa colaboradores por conta própria.

## Painel

O Painel resume registros recebidos pela API. Os filtros disponíveis podem incluir data, colaborador e Task. Alguns cards só consultam dados quando a equipe habilitou a respectiva integração no ambiente. Se um card indicar indisponibilidade, isso não significa necessariamente que não existem registros.

Use “Atualizar” para pedir novos dados. O Painel também atualiza informações periodicamente. A atualização automática pausa quando a aba fica oculta e é retomada quando volta a ficar visível. Mensagens de erro indicam quando uma fonte não respondeu; dados anteriores podem continuar aparecendo com aviso de que estão desatualizados.

### Como interpretar os indicadores

- **Total/tempo registrado:** duração calculada dos registros recebidos. Não comprova produtividade, trabalho contínuo ou atividade produtiva.
- **Por categoria:** agrupamento dos registros segundo categorias fornecidas pelo sistema.
- **Online:** estado que o Backend classificou como comunicação recente e atividade.
- **Ausente:** estado fornecido pelo Backend para colaborador comunicando, mas inativo ou sem leitura recente.
- **Offline:** estado fornecido pelo Backend quando não há leitura recente de comunicação dentro do limite usado pelo servidor.
- **Sem dados:** a consulta atual não trouxe uma linha realtime para aquela pessoa. Não significa offline, inativo ou ausência de trabalho.
- **Dados desatualizados:** a atualização mais recente falhou e a interface preservou uma resposta válida anterior. Consulte o horário mostrado e atualize novamente depois.
- **Primeiro/último registro do dia:** horários de registros recebidos, não horário formal de entrada ou saída e não confirmação de jornada cumprida.
- **Resumo por Task:** duração agregada atribuída aos registros associados à Task. Não representa produtividade comprovada nem ranking.

Os estados de presença são classificados pelo Backend; o Frontend não os calcula. Ausência de registro de atividade não prova ausência de trabalho.

## Colaboradores

A tela lista colaboradores retornados para a equipe autenticada e pode mostrar status/atividade recente quando há dados realtime. Use busca e filtros para localizar pessoas. Se uma pessoa estiver sem linha de atividade, a interface pode exibir “Sem dados”. A página não cria contas nem realiza associação pelo código.

## Tasks

Na página Tasks você pode criar, editar, procurar, ordenar, atribuir pessoas da equipe e excluir uma Task. O formulário carrega colaboradores disponíveis da API. Em caso de erro, revise os campos ou tente novamente quando a conexão voltar.

A interface avisa se você tentar sair com alterações não salvas. Confirme o descarte somente quando não precisar manter o rascunho. Sair da conta ou expirar a sessão encerra os dados protegidos da sessão.

Atribuir uma pessoa a uma Task não inicia automaticamente o monitoramento pelo Agent. O Agent Desktop é o responsável por selecionar/iniciar uma Task e enviar atividade; esse vínculo ainda depende da integração entre Agent e API.

## Relatórios

Escolha a data e, se a lista de pessoas estiver disponível, um colaborador. Selecione CSV ou PDF para baixar o resumo diário. A exportação atual resume tempo registrado por pessoa e categoria. Não oferece relatório completo por período, produtividade por Task, jornada formal, horas extras ou timeline.

Se o download falhar, confirme que a API está acessível e tente novamente. Se a equipe não habilitou a exportação no ambiente, procure o suporte responsável.

## Configurações

A tela consulta configurações globais do sistema, como intervalo de captura e limite de inatividade. Dependendo do ambiente, ela pode ser somente leitura. A gravação pode estar desabilitada por configuração e a página não controla parâmetros individuais de jornada. As alterações disponíveis não significam que a API ou o Agent já as aplicou ao monitoramento.

## Tema e telas menores

O menu oferece tema claro/escuro. O menu e os componentes se adaptam a larguras menores; alguns dados extensos podem exigir rolagem dentro da tabela. A validação automatizada não substitui a experiência em todo aparelho ou navegador.

## Limitações conhecidas

- As integrações reais dependem de API, conta e configuração válidas.
- Alguns cards analíticos podem ficar desativados por padrão.
- A associação de colaborador acontece no Agent Desktop, não nesta interface.
- Primeiro/último registro não equivale a jornada contratual.
- Duração registrada não é indicador comprovado de produtividade.
- A página não fornece recuperação de senha.
- Não há relatório completo por período, produtividade, timeline ou cálculo de horas extras.

Para descrição técnica de cada tela, consulte [Funcionalidades](../integration/FUNCIONALIDADES.md). Problemas de acesso, dados ou download estão em [Troubleshooting](../operations/TROUBLESHOOTING.md).
