# 0010. Commits de las versiones 0.1.4 a 0.1.7 unificados en uno

| Status | Date |
|---|---|
| Accepted | 2026-12-15 |

## Contexto

Después de la reescritura del [ADR 0008](0008-commits-del-2026-12-11-unificados.md), en `main` entraron ocho commits, de `feat(standard): instalar linter y preparar la solicitud de versión` a `chore(main): release 0.1.7`. La persona pidió de forma explícita unificarlos en uno solo, como permite [git.md](../../references/git.md#merge).

## Decisión

Los ocho commits pasan a ser uno, con el mismo contenido que tenía `main`. La etiqueta `v0.1.7` apunta a ese commit.

## Alternativas

- Usar el historial "por día": evita reescribir, y queda como opción en `docs/preferences.md`.

## Consecuencias

- El detalle de cada cambio sigue en las solicitudes de la #43 a la #50.
- Las etiquetas `v0.1.4`, `v0.1.5` y `v0.1.6` y sus publicaciones se conservan, pero sus commits ya no están en `main`.
- Quien tenga una copia anterior de `main` tiene que actualizarla con `git fetch` y `git reset --hard origin/main`.
