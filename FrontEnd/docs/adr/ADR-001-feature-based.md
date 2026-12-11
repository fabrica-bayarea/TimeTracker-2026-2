# ADR-001 — Organização por funcionalidades

- **Estado:** observada; registro retrospectivo em 10/12/2026.
- **Contexto:** páginas e lógica de auth, colaboradores, Dashboard, relatórios, configurações e Tasks ficam agrupadas em src/features/.
- **Decisão observada:** cada funcionalidade mantém seus componentes, páginas, hooks e lógica local; composição transversal fica em app/ e recursos compartilhados em shared/.
- **Motivação:** não foi registrada historicamente. Retrospectivamente, a estrutura mantém lógica de interface próxima do domínio e separa reutilização transversal.
- **Consequências:** alterações de uma área tendem a ficar localizadas; shared e app precisam ser mantidos como fronteiras claras.
- **Limitações:** organização de pastas não implementa por si só DDD, Clean Architecture, arquitetura hexagonal ou isolamento completo.
- **Referências:** [Arquitetura](../architecture/ARQUITETURA.md); lint/architecture.js.
