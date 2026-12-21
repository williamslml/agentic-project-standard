# Destino ignorado por Git

| Status | Date | Occurrences |
|---|---|---|
| Adopted | 2026-12-11 | 1 |

## Cuándo aplica

Al mover o crear un documento del estándar en un proyecto que ya tiene `.gitignore`.

## Problema

En argoz, `/aps:init` movió `BLUEPRINT.md` a `docs/specs/argoz/spec.md`. La línea `argoz/` del `.gitignore`, pensada para una carpeta de la raíz, también cubría `docs/specs/argoz/`. El archivo se salvó porque ya estaba en Git, pero cualquier documento nuevo en esa carpeta no se habría subido, y nadie lo habría notado.

## Solución

Antes de mover o crear un documento, `git check-ignore -v <destino>`; si una línea lo cubre, el plan la corrige (`argoz/` pasa a `/argoz/`). Está en [references/files.md](../../references/files.md#documentos-fuera-de-lugar), y los hooks bloquean un `git mv` a una ruta ignorada y avisan al escribir un documento que Git ignoraría.

## Prueba

`tests/scripts/hooks.test.js`, la prueba "un documento no va a un sitio que Git ignora".

## Evidencia

- 2026-12-11: `/aps:init` sobre argoz; corregido en su solicitud de cambios del README.
