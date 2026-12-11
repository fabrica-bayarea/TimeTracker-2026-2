# Documentação do Frontend

Índice técnico do TimeTracker 2026.2. Base de código reorganizada: branch `main`, commit `8174d47061fce04fc3305d4a73ecb53c2c240bfa`, em 10/12/2026. Consulte [Testes](quality/TESTES.md) e o [relatório de homologação](quality/RELATORIO_HOMOLOGACAO_FRONTEND.md) para distinguir resultados desta execução dos registros históricos.

## Introdução

| Documento                                             | Finalidade                                    |
| ----------------------------------------------------- | --------------------------------------------- |
| [README do Frontend](../README.md)                    | Instalação, modos, comandos e visão geral     |
| [Guia do usuário](guides/GUIA_USUARIO.md)             | Uso das telas sem exigir conhecimento técnico |
| [Guia do desenvolvedor](guides/GUIA_DESENVOLVEDOR.md) | Preparação do ambiente e contribuição         |

## Arquitetura

| Documento                                  | Finalidade                                            |
| ------------------------------------------ | ----------------------------------------------------- |
| [Arquitetura](architecture/ARQUITETURA.md) | Camadas, módulos, estado, navegação e integrações     |
| [Diagramas](architecture/DIAGRAMAS.md)     | C4 e sequências dos fluxos efetivamente implementados |
| [ADRs](adr/README.md)                      | Decisões observadas, registradas retrospectivamente   |

## Integrações

| Documento                                                        | Finalidade                                               |
| ---------------------------------------------------------------- | -------------------------------------------------------- |
| [Contratos da API](integration/CONTRATOS_API.md)                 | Endpoints consumidos, parâmetros, payloads e respostas   |
| [Funcionalidades](integration/FUNCIONALIDADES.md)                | Comportamento, limites e estado de cada módulo           |
| [Rastreabilidade](integration/RASTREABILIDADE.md)                | Requisitos oficiais relacionados à evidência do Frontend |
| [Atualização de analytics](integration/ATUALIZACAO_ANALYTICS.md) | Flags, contratos analíticos e histórico de integração    |

## Qualidade e segurança

| Documento                                                             | Finalidade                                        |
| --------------------------------------------------------------------- | ------------------------------------------------- |
| [Testes](quality/TESTES.md)                                           | Suítes, comandos, cobertura, resultados e limites |
| [Segurança](quality/SEGURANCA.md)                                     | Limites de confiança, controles e riscos          |
| [Relatório de homologação](quality/RELATORIO_HOMOLOGACAO_FRONTEND.md) | Evidências da auditoria e dependências externas   |

## Operação

| Documento                                        | Finalidade                                   |
| ------------------------------------------------ | -------------------------------------------- |
| [Deploy e ambientes](operations/DEPLOY.md)       | Build, configuração e preparação operacional |
| [Troubleshooting](operations/TROUBLESHOOTING.md) | Diagnóstico por sintoma                      |

## Gestão técnica

| Documento                                                   | Finalidade                                                     |
| ----------------------------------------------------------- | -------------------------------------------------------------- |
| [Histórico de alterações](management/ALTERACOES.md)         | Histórico cronológico; registros antigos permanecem históricos |
| [Pendências do Frontend](management/PENDENCIAS_FRONTEND.md) | Itens locais e validações ainda necessárias                    |
| [Pendências do Backend](management/PENDENCIAS_BACKEND.md)   | Dependências de Backend, Agent, produto e infraestrutura       |

## Ordem de leitura sugerida

- **Novo desenvolvedor:** [README](../README.md) → [guia do desenvolvedor](guides/GUIA_DESENVOLVEDOR.md) → [arquitetura](architecture/ARQUITETURA.md) → [contratos](integration/CONTRATOS_API.md) → [testes](quality/TESTES.md).
- **Avaliador acadêmico:** [funcionalidades](integration/FUNCIONALIDADES.md) → [rastreabilidade](integration/RASTREABILIDADE.md) → [arquitetura](architecture/ARQUITETURA.md) → [relatório de homologação](quality/RELATORIO_HOMOLOGACAO_FRONTEND.md).
- **Arquiteto:** [arquitetura](architecture/ARQUITETURA.md) → [diagramas](architecture/DIAGRAMAS.md) → [ADRs](adr/README.md) → [contratos](integration/CONTRATOS_API.md).
- **QA:** [funcionalidades](integration/FUNCIONALIDADES.md) → [testes](quality/TESTES.md) → [pendências Frontend](management/PENDENCIAS_FRONTEND.md) → [relatório](quality/RELATORIO_HOMOLOGACAO_FRONTEND.md).
- **Backend:** [contratos](integration/CONTRATOS_API.md) → [rastreabilidade](integration/RASTREABILIDADE.md) → [pendências Backend](management/PENDENCIAS_BACKEND.md).
- **Infraestrutura:** [deploy](operations/DEPLOY.md) → [segurança](quality/SEGURANCA.md) → [troubleshooting](operations/TROUBLESHOOTING.md).
- **Usuário final:** [guia do usuário](guides/GUIA_USUARIO.md).

## Convenções de estado

- **Implementado:** comportamento presente no Frontend ou no serviço indicado.
- **Parcial:** parte do requisito existe, mas faltam critérios ou áreas funcionais.
- **Implementado, não homologado:** código e testes locais existem; integração com API implantada não foi comprovada.
- **Demonstração:** fixtures/MSW locais, sem prova de persistência.
- **Pendente externo:** depende de Backend, Agent, produto, infraestrutura ou ambiente de homologação.
- **Histórico:** estado válido apenas para a data e o commit indicados.

A situação da Issue no GitHub e o estado técnico do código são fatos distintos. Esta revisão consultou as issues #141, #156 e #157; nenhum item foi encerrado automaticamente.

## Manutenção documental

Cada assunto tem uma fonte principal: [contratos](integration/CONTRATOS_API.md), [arquitetura](architecture/ARQUITETURA.md), [comportamento](integration/FUNCIONALIDADES.md), [requisitos](integration/RASTREABILIDADE.md) e [resultados de qualidade](quality/TESTES.md). Os demais documentos apontam para essas fontes e registram apenas o que lhes é específico.

Requisitos, Backend e Agent foram consultados somente para leitura. O escopo de escrita desta revisão limita-se a FrontEnd/.
