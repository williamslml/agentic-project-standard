# @plataforma/money

Perfil: **Librería / SDK**. `src/` con un único punto de entrada público, `src/index.js`; el resto es interno. Solo el punto de entrada es contrato público: romperlo es un cambio incompatible y exige ADR y versión mayor.

Lo usan `@plataforma/api` y `@plataforma/web`.

| Acción | Comando |
|---|---|
| Probar | `pnpm --filter @plataforma/money test` |

- Pruebas junto al código, `<modulo>.test.js`, con `node:test`.
