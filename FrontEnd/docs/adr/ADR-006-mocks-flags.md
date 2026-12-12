# ADR-006 — Isolamento de mocks e flags

- **Estado:** observada; registro retrospectivo em 10/12/2026.
- **Contexto:** MSW inicia apenas em desenvolvimento com VITE_USE_MOCKS=true; analytics e gravação de Settings têm flags VITE_*.
- **Decisão observada:** separar demonstração de chamadas reais, controlar analytics por flags independentes e exigir opt-in para gravações de Settings.
- **Motivação:** a motivação histórica não está registrada. Retrospectivamente, os mocks viabilizam telas sem API; as flags deixam integrações em código inativas até configuração explícita.
- **Consequências:** interfaces podem ser exercitadas com fixtures; o build executa verificação de artefatos demonstrativos.
- **Limitações:** flags são públicas e não autorizam no servidor; fixtures não comprovam persistência. Settings é global e o Backend atual não exige autenticação.
- **Referências:** [Deploy](../operations/DEPLOY.md); scripts/verify-production-bundle.mjs; src/main.jsx.
