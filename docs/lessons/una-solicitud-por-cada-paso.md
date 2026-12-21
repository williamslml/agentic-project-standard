# Una solicitud por cada paso

| Status | Date | Occurrences |
|---|---|---|
| Adopted | 2026-12-10 | 1 |

## Cuándo aplica

Al repartir un trabajo en ramas y solicitudes de cambios, y al decidir cuándo publicar una versión.

## Problema

La primera versión del estándar se subió en once solicitudes, una por paso, y se publicó tres veces el mismo día. Con squash, cada solicitud dejó su commit en la rama principal, y el historial parecía un diario en lugar de una lista de cosas terminadas.

## Solución

Una solicitud por funcionalidad o arreglo completo, con los commits que hagan falta dentro de su rama. La versión se publica cuando hay algo que entregar y lo decide la persona. Quedó como regla en [git.md](../../references/git.md#solicitudes-de-cambios) y en la plantilla de `AGENTS.md`.

## Prueba

No se puede probar: cuándo un cambio está completo es criterio de la persona.

## Evidencia

- 2026-12-10: corrección de la persona al ver el historial de este repositorio, que se reunió en un solo commit.
