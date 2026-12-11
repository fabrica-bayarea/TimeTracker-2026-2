# ADR-002 — React, Vite e JavaScript com JSDoc

- **Estado:** observada; registro retrospectivo em 10/12/2026.
- **Contexto:** package.json e configurações indicam React 18, Vite 6, JavaScript/JSX e TypeScript checkJs para contratos selecionados.
- **Decisão observada:** manter a aplicação em React/Vite e JavaScript; usar anotações JSDoc e tsc em vez de migrar todo o código para TypeScript.
- **Motivação:** não há registro histórico confirmado. Retrospectivamente, a checagem seletiva adiciona validação estática sem mudar os módulos existentes para TS.
- **Consequências:** o bundle permanece baseado em JS/JSX; contratos centrais têm checagem, mas cobertura de tipos não é integral.
- **Limitações:** package.json não formaliza versão mínima de Node.js/npm.
- **Referências:** package.json; tsconfig.contracts.json; [README](../../README.md).
