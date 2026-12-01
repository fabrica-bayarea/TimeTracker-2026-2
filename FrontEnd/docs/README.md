# Documentação do Frontend

Índice da documentação técnica do TimeTracker Frontend. Esta revisão partiu do commit `99957592f03f816bc0bc0abe0974bb3023de2dfa`, branch `main`, com working tree limpo. O `upstream/main` está em `db4f38331acba911247d7c25bc02898c52f3ce25`, merge do PR #163; o checkout está quatro commits à frente e zero atrás. O pacote Frontend é `1.1.0`.

## Estado geral

Login JWT do gestor, sessão, rotas protegidas, CRUD de Tasks, seleção de colaboradores, Dashboard, realtime, configurações e exportações estão implementados e passaram pela regressão local. `npm run check:full` passou com 416 testes Vitest em 70 arquivos, cobertura de 94,04% statements, 91,13% branches, 95,23% functions e 96,46% lines; Playwright aprovou 35 testes e ignorou 7 casos opt-in de API real. Consulte [Testes](TESTES.md) para baseline, comandos e limites.

Os métodos candidatos de jornada e resumo por Task usam autenticação, validação de resposta e flags independentes, desativadas por padrão. O Backend consultado não declara `/dashboard/attendance` nem `/dashboard/tasks-summary`; a homologação real, CORS e HTTPS aguardam ambiente autorizado. Produtividade e timeline permanecem sem contratos publicados. O PR #163 implementou persistência no novo endpoint de sincronização, mas o Agent consultado continua usando a rota legada. Consulte [Atualização de analytics](ATUALIZACAO_ANALYTICS.md) e [Pendências](PENDENCIAS_FRONTEND.md) para o estado preciso.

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
| [Atualização de analytics](ATUALIZACAO_ANALYTICS.md) | Integrações candidatas, status e validação desta revisão         |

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
