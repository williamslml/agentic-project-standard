# 0008. Commits del 2026-12-11 unificados en uno

| Status | Date |
|---|---|
| Accepted | 2026-12-11 |

## Contexto

El 2026-12-11 entraron en `main` trece commits, de `fix(init): corregir el plan, el README y la instalación` a `chore(main): release 0.1.3`, con las versiones 0.1.1, 0.1.2 y 0.1.3. La persona pidió de forma explícita unificarlos en un solo commit, como permite [git.md](../../references/git.md#merge) cuando se pide y queda escrito en un ADR.

## Decisión

Los trece commits pasan a ser uno solo, encima de la 0.1.0, con el mismo contenido que tenía `main`. La etiqueta `v0.1.3` apunta a ese commit.

## Alternativas

- Dejar los trece commits: era lo que pedía la regla por defecto, pero la persona prefirió un historial de un commit por día.

## Consecuencias

- El detalle de cada cambio sigue en sus solicitudes de cambios, de la #28 a la #42.
- Las etiquetas `v0.1.1` y `v0.1.2` y sus publicaciones se conservan, pero sus commits ya no están en `main`.
- Quien tenga una copia de `main` anterior a la reescritura tiene que actualizarla con `git fetch` y `git reset --hard origin/main`.
