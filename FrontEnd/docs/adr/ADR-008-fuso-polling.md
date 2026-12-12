# ADR-008 — Fuso de negócio e atualização periódica

- **Estado:** observada; registro retrospectivo em 10/12/2026.
- **Contexto:** resumo diário e endpoints analíticos são orientados a uma data civil; realtime e catálogos são renovados periodicamente.
- **Decisão observada:** validar VITE_BUSINESS_TIMEZONE, alinhar com BUSINESS_TIMEZONE do Backend e pausar polling em aba oculta.
- **Motivação:** a motivação original não está registrada. Retrospectivamente, explicitar fuso evita calcular dia de negócio pelo timezone implícito do navegador.
- **Consequências:** respostas analíticas com timezone incompatível são rejeitadas; a retomada de aba visível pede atualização.
- **Limitações:** os tempos de atividade/status vêm do Backend; atualizações periódicas não são garantia de tempo real contínuo.
- **Referências:** [Arquitetura](../architecture/ARQUITETURA.md); src/shared/lib/date.js; src/shared/hooks/useAutoRefresh.js.
