# ADR-004 — Cliente HTTP centralizado e validação

- **Estado:** observada; registro retrospectivo em 10/12/2026.
- **Contexto:** Fetch, Bearer, timeout, cancelamento, erros e validação são concentrados em src/shared/api/.
- **Decisão observada:** compartilhar cliente HTTP, contratos JSDoc e validadores de requisição/resposta entre módulos.
- **Motivação:** a motivação histórica não está registrada. Retrospectivamente, concentrar comportamento evita que cada tela interprete erros e sessões de forma diferente.
- **Consequências:** autenticação, base URL e status de erro têm um ponto comum; hooks podem receber fontes específicas nos fluxos que aceitam injeção.
- **Limitações:** validação do cliente não comprova o contrato do serviço em produção; cancelamento local não desfaz mutação no servidor.
- **Referências:** [Contratos da API](../integration/CONTRATOS_API.md); src/shared/api/api.js.
