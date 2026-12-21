# El asistente instala dependencias

| Status | Date | Occurrences |
|---|---|---|
| Adopted | 2026-12-09 | 3 |

## Cuándo aplica

Cuando la skill aplica el estándar en un proyecto al que le falta un linter, un formateador o el contrato OpenAPI.

## Problema

Sin una prohibición explícita, el asistente "completa" el proyecto: añade Biome al `package.json`, genera `package-lock.json`, ejecuta `uv sync` o las pruebas del proyecto. Cambia dependencias y ejecuta código que nadie pidió.

## Solución

La skill no toca el código, no ejecuta nada del proyecto y no añade dependencias. Lo que falta se propone en el resumen con su comando. Quedó como regla 2 de [references/rules.md](../../references/rules.md).

## Prueba

`tests/scripts/hooks.test.js`: al aplicar, el filtro bloquea instalar y ejecutar el proyecto.

## Evidencia

- 2026-12-09: prueba en una API Node con Claude Code (añadió Biome).
- 2026-12-09: prueba en un monorepo pnpm con Claude Code (añadió Biome).
- 2026-12-09: prueba en una API FastAPI con Codex (ejecutó `uv sync` y las pruebas).
