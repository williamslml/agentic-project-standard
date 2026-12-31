# 0033. Mantener el estándar al día sin comando ni plan

| Status | Date |
|---|---|
| Accepted | 2026-12-31 |

## Contexto

El estándar de un proyecto se quedaba atrás hasta que alguien escribía `/aps:update`: faltaban documentos, filas de índice y lecciones, y el bloque de `AGENTS.md` envejecía. Para sumar un archivo que se deshace con Git, pedir un plan y un sí cuesta más que el cambio.

## Decisión

La puesta al día no es un comando: es un procedimiento, [references/sync.md](../../references/sync.md), que disparan el aviso de inicio de sesión, las reglas de las plantillas o la persona con sus palabras. Aplica sin preguntar solo cambios que suman y se deshacen, y pregunta antes de borrar o mover contenido del equipo, tocar código, instalar, cambiar permisos o ajustes, relajar una regla o publicar.

Respecto del [ADR 0017](0017-registro-unico-de-partes.md) y de `tests/check.py`, no cambia nada en ellos: cada comando sigue siendo una carpeta de `skills/` con su fila en `COMMANDS`, que solo se ejecuta al escribirlo (salvo `squash`). Lo que cambia es que mantener el estándar ya no pasa por un comando, así que queda fuera de ese contrato: no tiene paso en los filtros, no empieza por un plan y rigen las reglas normales del proyecto.

## Alternativas

- Una skill `sync` que se active sola: añade un comando que la persona no necesita, ocupa contexto en cada sesión y pide una excepción en `tests/check.py` y en `COMMANDS`.
- Que `/aps:update` se active solo: también migra, borra copias e instala, y eso necesita el plan.
- Un hook que escriba los documentos: rellenarlos desde el código pide criterio, no un filtro.

## Consecuencias

- El estándar se mantiene al día sin que nadie lo recuerde y sin ganar permisos.
- Que solo sume lo garantizan el texto del procedimiento y la revisión del commit, no un filtro.
- Lo que antes pedía un sí (una lección, una preferencia del proyecto, el bloque) queda en un commit local que la persona revisa antes de subir.
- Donde los hooks no se ejecutan (Codex en Windows) no hay aviso: la versión y los documentos que faltan se ponen al día con `$aps:update`.
