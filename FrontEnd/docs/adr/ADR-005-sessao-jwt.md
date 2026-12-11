# ADR-005 — Sessão do gestor com JWT

- **Estado:** observada; registro retrospectivo em 10/12/2026.
- **Contexto:** login fornece JWT; o Frontend confirma perfil por GET /auth/me e mantém o token em sessionStorage.
- **Decisão observada:** usar contexto React para estado de sessão e Bearer para chamadas autenticadas.
- **Motivação:** não há decisão histórica ou comparação de alternativas registrada.
- **Consequências:** sessão é validada antes de abrir rotas; logout e 401 limpam estado; respostas vinculadas a token anterior podem ser descartadas.
- **Limitações:** sessionStorage continua legível por JavaScript na origem e não mitiga XSS; não há renovação automática; autorização pertence ao Backend.
- **Referências:** [Segurança](../quality/SEGURANCA.md); src/shared/auth/ManagerSession.jsx.
