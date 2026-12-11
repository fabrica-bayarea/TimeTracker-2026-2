# ADR-003 — Hash routing próprio

- **Estado:** observada; registro retrospectivo em 10/12/2026.
- **Contexto:** src/app/routing/useHashRoute.js interpreta location.hash e src/app/routing/routes.js declara rotas.
- **Decisão observada:** usar navegação por hash implementada no próprio projeto, com páginas lazy loaded.
- **Motivação:** não há justificativa histórica registrada. Retrospectivamente, o hash permite navegação cliente sem depender de fallback de rota do servidor.
- **Consequências:** URLs usam fragmentos; rotas e proteção são mantidas no módulo app.
- **Limitações:** é uma solução local, não tem recursos de biblioteca de roteamento e guardas React não substituem autorização de servidor.
- **Referências:** [Arquitetura](../architecture/ARQUITETURA.md); src/app/routing/routes.js.
