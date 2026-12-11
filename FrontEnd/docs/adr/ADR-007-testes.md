# ADR-007 — Testes e controles locais

- **Estado:** observada; registro retrospectivo em 10/12/2026.
- **Contexto:** Vitest/Testing Library cobrem módulos sob src/; Playwright cobre navegação de navegador; há smoke tests e verificador do bundle.
- **Decisão observada:** combinar testes de unidade/componente, verificações independentes, E2E local simulado e um conjunto opt-in para API real.
- **Motivação:** não há registro histórico completo de alternativas. Retrospectivamente, suites separadas ajudam a distinguir comportamento local de integração externa.
- **Consequências:** os scripts npm reúnem verificações e thresholds de cobertura protegem módulos críticos.
- **Limitações:** Playwright simulado não prova CORS, TLS, persistência ou escopo real; não foi identificada GitHub Action para estes comandos.
- **Referências:** [Testes](../quality/TESTES.md); package.json; vitest.config.js; playwright.config.js.
