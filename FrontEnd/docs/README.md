# Documentação do Frontend

Índice técnico do TimeTracker 2026.2. Base de código auditada: main, commit 5aa0947e8bc580e0c8c5158f0704edba9b2469dd, em 10/12/2026. Consulte [Testes](TESTES.md) e o [relatório de homologação](RELATORIO_HOMOLOGACAO_FRONTEND.md) para distinguir dados históricos de execuções desta revisão.

## Introdução

| Documento                                      | Finalidade                                    |
| ---------------------------------------------- | --------------------------------------------- |
| [README do Frontend](../README.md)             | Instalação, modos, comandos e visão geral     |
| [Guia do usuário](GUIA_USUARIO.md)             | Uso das telas sem exigir conhecimento técnico |
| [Guia do desenvolvedor](GUIA_DESENVOLVEDOR.md) | Preparação do ambiente e contribuição         |

## Arquitetura

| Documento                     | Finalidade                                            |
| ----------------------------- | ----------------------------------------------------- |
| [Arquitetura](ARQUITETURA.md) | Camadas, módulos, estado, navegação e integrações     |
| [Diagramas](DIAGRAMAS.md)     | C4 e sequências dos fluxos efetivamente implementados |
| [ADRs](adr/README.md)         | Decisões observadas, registradas retrospectivamente   |

## Integrações

| Documento                                            | Finalidade                                               |
| ---------------------------------------------------- | -------------------------------------------------------- |
| [Contratos da API](CONTRATOS_API.md)                 | Endpoints consumidos, parâmetros, payloads e respostas   |
| [Funcionalidades](FUNCIONALIDADES.md)                | Comportamento, limites e estado de cada módulo           |
| [Rastreabilidade](RASTREABILIDADE.md)                | Requisitos oficiais relacionados à evidência do Frontend |
| [Atualização de analytics](ATUALIZACAO_ANALYTICS.md) | Flags, contratos analíticos e histórico de integração    |

## Qualidade e segurança

| Documento                                                     | Finalidade                                        |
| ------------------------------------------------------------- | ------------------------------------------------- |
| [Testes](TESTES.md)                                           | Suítes, comandos, cobertura, resultados e limites |
| [Segurança](SEGURANCA.md)                                     | Limites de confiança, controles e riscos          |
| [Relatório de homologação](RELATORIO_HOMOLOGACAO_FRONTEND.md) | Evidências da auditoria e dependências externas   |

## Operação

| Documento                             | Finalidade                                   |
| ------------------------------------- | -------------------------------------------- |
| [Deploy e ambientes](DEPLOY.md)       | Build, configuração e preparação operacional |
| [Troubleshooting](TROUBLESHOOTING.md) | Diagnóstico por sintoma                      |

## Gestão técnica

| Documento                                        | Finalidade                                                     |
| ------------------------------------------------ | -------------------------------------------------------------- |
| [Histórico de alterações](ALTERACOES.md)         | Histórico cronológico; registros antigos permanecem históricos |
| [Pendências do Frontend](PENDENCIAS_FRONTEND.md) | Itens locais e validações ainda necessárias                    |
| [Pendências do Backend](PENDENCIAS_BACKEND.md)   | Dependências de Backend, Agent, produto e infraestrutura       |

## Ordem de leitura sugerida

- **Novo desenvolvedor:** [README](../README.md) → [guia do desenvolvedor](GUIA_DESENVOLVEDOR.md) → [arquitetura](ARQUITETURA.md) → [contratos](CONTRATOS_API.md) → [testes](TESTES.md).
- **Avaliador acadêmico:** [funcionalidades](FUNCIONALIDADES.md) → [rastreabilidade](RASTREABILIDADE.md) → [arquitetura](ARQUITETURA.md) → [relatório de homologação](RELATORIO_HOMOLOGACAO_FRONTEND.md).
- **Arquiteto:** [arquitetura](ARQUITETURA.md) → [diagramas](DIAGRAMAS.md) → [ADRs](adr/README.md) → [contratos](CONTRATOS_API.md).
- **QA:** [funcionalidades](FUNCIONALIDADES.md) → [testes](TESTES.md) → [pendências Frontend](PENDENCIAS_FRONTEND.md) → [relatório](RELATORIO_HOMOLOGACAO_FRONTEND.md).
- **Backend:** [contratos](CONTRATOS_API.md) → [rastreabilidade](RASTREABILIDADE.md) → [pendências Backend](PENDENCIAS_BACKEND.md).
- **Infraestrutura:** [deploy](DEPLOY.md) → [segurança](SEGURANCA.md) → [troubleshooting](TROUBLESHOOTING.md).
- **Usuário final:** [guia do usuário](GUIA_USUARIO.md).

## Convenções de estado

- **Implementado:** comportamento presente no Frontend ou no serviço indicado.
- **Parcial:** parte do requisito existe, mas faltam critérios ou áreas funcionais.
- **Implementado, não homologado:** código e testes locais existem; integração com API implantada não foi comprovada.
- **Demonstração:** fixtures/MSW locais, sem prova de persistência.
- **Pendente externo:** depende de Backend, Agent, produto, infraestrutura ou ambiente de homologação.
- **Histórico:** estado válido apenas para a data e o commit indicados.

A situação da Issue no GitHub e o estado técnico do código são fatos distintos. Esta revisão consultou as issues #141, #156 e #157; nenhum item foi encerrado automaticamente.

## Manutenção documental

Cada assunto tem uma fonte principal: contratos em CONTRATOS_API.md; arquitetura em ARQUITETURA.md; comportamento em FUNCIONALIDADES.md; requisitos em RASTREABILIDADE.md; resultados em TESTES.md. Os demais documentos devem apontar para essas fontes e registrar apenas o que lhes é específico.

Requisitos, Backend e Agent foram consultados somente para leitura. O escopo de escrita desta revisão limita-se a FrontEnd/.
