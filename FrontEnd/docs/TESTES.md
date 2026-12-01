# Testes e validação do Frontend

Este guia reúne a estratégia e o resultado funcional mais recente registrado. Histórico de execuções anteriores fica em [Alterações](ALTERACOES.md), na data e no commit correspondente.

## Suítes e comandos

| Comando               | Escopo                                                                              |
| --------------------- | ----------------------------------------------------------------------------------- |
| npm run lint          | ESLint no código e nas regras locais de arquitetura                                 |
| npm run format:check  | Prettier nos arquivos do Frontend                                                   |
| npm run typecheck     | Verificação dos contratos JavaScript documentados em JSDoc                          |
| npm run test:coverage | Vitest, React Testing Library e limites mínimos de cobertura                        |
| npm run build         | Build Vite de produção e verificação de exclusão dos mocks                          |
| npm run test:bundle   | Verificações do conteúdo do bundle de produção                                      |
| npm run test:e2e      | Playwright no navegador, com respostas interceptadas                                |
| npm run test:e2e:real | E2E opt-in contra API real; exige RUN_REAL_API, VITE_API_URL e credenciais de teste |
| npm run check:full    | lint, formatação, typecheck, cobertura, build, bundle e E2E                         |

Os testes Vitest ficam próximos ao código em src/; src/testing/ contém cobertura transversal. Playwright fica em e2e/. No PowerShell com política que bloqueia npm.ps1, use npm.cmd.

## Última execução registrada

**Data:** 30/11/2026. **Branch:** `main`. **Base:** `da8a590`; as alterações deste ciclo ainda estão no working tree. **Ambiente:** Node.js 24.22.3, npm 11.19.1, Chromium do Playwright.

| Verificação         | Resultado                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `npm.cmd run check` | Passou: ESLint, Prettier, typecheck, 384 testes Vitest em 64 arquivos, build e 4 verificações de bundle      |
| Cobertura Vitest    | 94,04% statements; 90,95% branches; 95,20% functions; 96,46% lines                                           |
| Build de produção   | Passou; bundle principal de 173,68 kB (55,60 kB gzip); handlers, worker e rotas de mocks ausentes            |
| Playwright local    | 36 cenários; 34 passaram, 0 falharam e 2 opt-in de API real foram ignorados; execução em 32,0 s              |
| API real            | Não executada; não havia URL/ambiente autorizado nem `RUN_REAL_API`, `REAL_API_EMAIL` ou `REAL_API_PASSWORD` |
| Avisos              | Playwright/Node informou que `NO_COLOR` foi ignorada por `FORCE_COLOR`; nenhum teste falhou por esse aviso   |

### Comparação com a baseline deste ciclo

| Verificação | Baseline antes das alterações        | Resultado final                      |
| ----------- | ------------------------------------ | ------------------------------------ |
| Vitest      | 372 testes em 64 arquivos            | 384 testes em 64 arquivos            |
| Statements  | 93,99%                               | 94,04%                               |
| Branches    | 90,85%                               | 90,95%                               |
| Functions   | 95,17%                               | 95,20%                               |
| Lines       | 96,39%                               | 96,46%                               |
| Playwright  | 34 passaram, 0 falharam, 2 ignorados | 34 passaram, 0 falharam, 2 ignorados |

Os testes focados `npm.cmd test -- src/shared/api/api.test.js src/shared/lib/duration.test.js` passaram com 64 testes. A verificação final `npm.cmd run check` passou; o Vitest levou 60,75 s e o build 3,90 s.

O E2E interceptado confirma fluxos do Frontend e respostas simuladas, incluindo autenticação, envio Bearer, CRUD de Tasks, acessibilidade automatizada e larguras responsivas. Ele não comprova autorização, persistência, CORS ou isolamento no servidor. Os dois testes reais foram ignorados pelas próprias precondições; nenhuma API, Backend, Agent ou banco foi iniciado ou alterado nesta validação.

## O que cada teste comprova

- **Unitário/componente:** funções, validadores, hooks e interação da interface com respostas controladas.
- **MSW/desenvolvimento:** cliente e handlers de demonstração; Tasks são mantidas em memória e analytics candidatos podem responder vazio ou fixtures.
- **Playwright interceptado:** fluxo no navegador e integração do Frontend com respostas HTTP simuladas.
- **API real:** somente quando ambiente de teste autorizado e credenciais estão configurados. O teste atual cobre login/sessão, navegação em Configurações e download CSV/PDF, mas não comprova sozinho isolamento entre dois gestores ou fluxos do Agent. Nesta execução não foi iniciado.
- **Backend:** há testes em backend/tests, inclusive segurança, equipe e Tasks. Eles não foram executados nesta revisão documental.
- **Validação manual:** leitor de tela, zoom nativo, CORS/HTTPS externo, uso em redes distintas e navegadores/dispositivos reais dependem de homologação; acompanhe [Pendências Frontend](PENDENCIAS_FRONTEND.md) e [Pendências Backend](PENDENCIAS_BACKEND.md).

## Limites e critérios de registro

Testes simulados não comprovam contrato ou integração real. Testes do Frontend não validam migração, banco ou regras de autorização do Backend. Teste de status 200/MIME de exportação não verifica segurança contra fórmulas nem a correção do título do PDF.

Ao registrar uma nova execução, indique data, commit, comando, ambiente, resultados e cenários ignorados. Marque explicitamente se a resposta foi simulada ou veio da API real. Não reaproveite números de um commit para descrever outro.
