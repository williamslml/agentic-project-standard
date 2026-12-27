# 0018. Un comando para corregir y un solo dueño por punto

| Status | Date |
|---|---|
| Accepted | 2026-12-27 |

## Contexto

`/aps:audit` señalaba lo que no se cumple, y `/aps:update` arreglaba lo que trae el estándar. El resto, como un secreto en el código o una arquitectura desfasada, no lo corregía ningún comando: solo se ofrecía un issue. La persona tenía que escribir un mensaje largo a mano.

Ese mensaje, además, se bloqueaba. Si el informe terminaba con una pregunta, el comando seguía en curso y en modo de solo lectura, aunque la persona pidiera corregir.

## Decisión

`/aps:fix` corrige lo que es del proyecto, código incluido. Muestra su plan y pregunta una vez.

Cada punto que no se cumple tiene un solo dueño, en la tabla [Reparto](../../references/rules.md#reparto): `/aps:update` pone y actualiza lo que trae el estándar, `/aps:fix` corrige lo que es del proyecto, y lo que solo puede decidir la persona queda para ella. `/aps:audit` no cambia nada y dice el dueño de cada punto.

Tras el sí a su plan, `/aps:fix` se cierra en los hooks y siguen las reglas normales del proyecto: rama, prueba, dependencias y aprobación para subir. Otra respuesta que el sí al informe de `/aps:audit` también cierra el comando.

## Alternativas

- Que `/aps:update` corrija el código: rompe su promesa de no tocarlo, que es lo que permite ejecutarlo sin miedo.
- Que `/aps:audit` corrija tras el sí: un comando de solo lectura dejaría de serlo.
- Un modo propio para `/aps:fix` en los hooks, con sus permisos: repetiría las reglas que el proyecto ya tiene.

## Consecuencias

- El camino completo es `/aps:update`, `/aps:audit` y `/aps:fix`, sin escribir nada más.
- Un punto nuevo de la auditoría pide su fila en el reparto.
- `/aps:fix` es el único comando que cambia código, siempre con su plan a la vista.
- Sin el estándar en el proyecto, `/aps:fix` no hace nada: propone `/aps:init`.
