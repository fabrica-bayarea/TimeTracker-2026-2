# Documentação do Frontend

Índice da documentação técnica do TimeTracker Frontend. Auditoria atual em **10/12/2026**, branch local `main`, commit inicial `688c03fcc36ae850269c273b4ead4d27a33ea30f`; checkout limpo antes da execução. O pacote Frontend é `1.1.0`. Os registros de 04/12 e anteriores permanecem como histórico.

## Estado geral

Login JWT do gestor, sessão, rotas protegidas, CRUD de Tasks, seleção de colaboradores, Dashboard, realtime, configurações e exportações estão implementados. Esta rodada estabiliza proteção de gravação global, limpeza específica do worker MSW, timezone configurável, filtros após atualização de catálogos, polling e proteção contra perda de rascunhos. Os resultados do baseline executado em 10/12 e da validação final estão em [Testes](TESTES.md) e no [relatório de homologação](RELATORIO_HOMOLOGACAO_FRONTEND.md).

`GET /dashboard/attendance` e `GET /dashboard/tasks-summary` têm contratos no Backend consultado; o cliente envia Bearer, valida respostas e filtros, e mantém flags independentes desligadas por padrão. `VITE_BUSINESS_TIMEZONE` é validado antes da montagem e deve corresponder a `BUSINESS_TIMEZONE`. `/config/` continua global e sem autenticação no Backend; a interface é somente leitura por padrão e o PUT exige opt-in explícito no build. A homologação real está bloqueada pela falta de URL, autorização e contas descartáveis; CORS com origem `*` e credenciais ainda requer correção por Backend/DevOps. A rota avulsa `/activities/` também aceita `task_id`, mas o DTO atual do Agent não envia o campo. Produtividade e timeline seguem sem contratos aprovados. Consulte [Atualização de analytics](ATUALIZACAO_ANALYTICS.md), [Pendências](PENDENCIAS_FRONTEND.md) e o [relatório](RELATORIO_HOMOLOGACAO_FRONTEND.md).

## Índice

| Documento                                            | Fonte principal para                                             |
| ---------------------------------------------------- | ---------------------------------------------------------------- |
| [Pendências Backend](PENDENCIAS_BACKEND.md)          | Trabalho do Backend e decisões externas que bloqueiam o Frontend |
| [Pendências Frontend](PENDENCIAS_FRONTEND.md)        | Trabalho, integração ou validação atribuídos ao Frontend         |
| [Alterações](ALTERACOES.md)                          | Histórico cronológico do projeto                                 |
| [Arquitetura](ARQUITETURA.md)                        | Camadas, fluxos e limites técnicos vigentes                      |
| [Contratos da API](CONTRATOS_API.md)                 | Endpoints consumidos, payloads, respostas e status               |
| [Funcionalidades](FUNCIONALIDADES.md)                | Inventário do comportamento visível por módulo                   |
| [Testes](TESTES.md)                                  | Suítes, comandos, evidências atuais e limites de validação       |
| [Atualização de analytics](ATUALIZACAO_ANALYTICS.md) | Integração real, flags, estado e limites da homologação          |

## Convenções de estado

- **Pendente:** requisito necessário ainda sem implementação.
- **Parcialmente implementado:** parte do comportamento está presente, com lacunas verificáveis.
- **Implementado, não homologado:** código e testes locais existem, mas a integração real não foi comprovada.
- **Bloqueado:** depende de contrato, decisão ou ambiente externo identificado.
- **Resolvido:** requisitos do item foram comprovados; sai da lista ativa e, quando relevante, vai para Alterações.
- **Demonstração:** comportamento sustentado por fixtures/MSW, sem prova de persistência ou API real.
- **Histórico:** estado válido para a data e o commit indicados, não necessariamente para o checkout atual.

O estado oficial de uma Issue no GitHub não equivale ao estado técnico. Uma implementação local não fecha a Issue por si só, e testes interceptados não comprovam comportamento do servidor.

## Manutenção

1. Registre novas dependências do Backend em [Pendências Backend](PENDENCIAS_BACKEND.md) e trabalho exclusivo da aplicação em [Pendências Frontend](PENDENCIAS_FRONTEND.md).
2. Registre mudanças efetivas em [Alterações](ALTERACOES.md), com data, base e evidências.
3. Mantenha contratos, arquitetura e funcionalidades em seus documentos principais.
4. Atualize em [Testes](TESTES.md) somente resultados realmente executados, com commit e ambiente.
5. Retire da lista ativa itens comprovadamente concluídos; preserve decisões relevantes no histórico.
6. Diferencie código, testes locais, homologação e dependências externas.

## Fontes e escopo

O código atual e seus testes têm precedência para descrever implementação; requisitos definem comportamento esperado. Backend, Agent e requisitos podem ser consultados para auditoria, mas esta documentação não altera arquivos desses diretórios. Consulte [requisitos](../../requisitos/README.md) para os documentos de origem.
