# 0009. ESLint y Prettier para los filtros en JavaScript

| Status | Date |
|---|---|
| Accepted | 2026-12-15 |

## Contexto

El estándar pide un linter y un formateador por lenguaje ([structure.md](../../references/structure.md#formateador-y-linter)). Python usaba Ruff, pero los filtros de `scripts/` y sus pruebas no tenían ninguno.

## Decisión

Se añaden ESLint y Prettier como dependencias de desarrollo, con versiones fijadas, y la CI los ejecuta. El plugin sigue sin dependencias para funcionar.

## Alternativas

- Biome: una sola dependencia para las dos cosas, pero se prefirieron las herramientas más conocidas.
- `node --check`: solo detecta errores de sintaxis.

## Consecuencias

- Aparecen `package.json` y `package-lock.json`; quien revise el código ejecuta antes `npm ci`.
- Dependabot mantiene al día las dos herramientas.
