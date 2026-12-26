# La prueba usaba otra frase

| Status | Date | Occurrences |
|---|---|---|
| Active | 2026-12-26 | 1 |

## Cuándo aplica

Al probar un filtro que reconoce un texto que el propio estándar manda escribir.

## Problema

El plan de `/aps:init` termina en "¿Lo aplico? Responde sí, no…", con un punto al final. El filtro solo reconocía una pregunta si el mensaje acababa en "?", así que tras el sí daba el comando por terminado y dejaba de vigilar que no se tocara el código. Las pruebas pasaban porque usaban una versión acortada: "¿Lo aplico?".

## Solución

El filtro busca la pregunta en el último párrafo del mensaje. La prueba lee la frase de [references/rules.md](../../references/rules.md) en lugar de copiarla.

## Prueba

`tests/scripts/hooks.test.js`: los casos de "paso plan" y "paso aplicar" fallan si la frase del estándar deja de reconocerse.

## Evidencia

- 2026-12-26: `/aps:init` sobre `examples/node-api` en una sesión interactiva. El resumen correcto se rechazó por sus títulos, y así se descubrió. Repetidas las 12 órdenes de esa sesión con el filtro corregido, ninguna se bloquea.
