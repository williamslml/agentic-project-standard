# La prueba usaba otra frase

| Status | Date | Occurrences |
|---|---|---|
| Active | 2026-12-26 | 2 |

## Cuándo aplica

Al probar un filtro que reconoce un texto que el propio estándar manda escribir, o una orden que el asistente escribe a su manera.

## Problema

El plan de `/aps:init` termina en "¿Lo aplico? Responde sí, no…", con un punto al final. El filtro solo reconocía una pregunta si el mensaje acababa en "?", así que tras el sí daba el comando por terminado y dejaba de vigilar que no se tocara el código. Las pruebas pasaban porque usaban una versión acortada: "¿Lo aplico?".

Pasó lo mismo con el asunto de un commit: las pruebas usaban `git commit -m "asunto"`, y el asistente suele escribir el mensaje en un heredoc, que el filtro no leía.

## Solución

El filtro busca la pregunta en el último párrafo del mensaje. La prueba lee la frase de [references/rules.md](../../references/rules.md) en lugar de copiarla. El mensaje de un commit se prueba en todas las formas en que se escribe.

## Prueba

`tests/scripts/hooks.test.js`: los casos de "paso plan" y "paso aplicar" fallan si la frase del estándar deja de reconocerse, y "el mensaje de un commit se revisa igual" si una forma de escribirlo deja de leerse.

## Evidencia

- 2026-12-26: `/aps:init` sobre `examples/node-api` en una sesión interactiva. El resumen correcto se rechazó por sus títulos, y así se descubrió. Repetidas las 12 órdenes de esa sesión con el filtro corregido, ninguna se bloquea.
- 2026-12-26: al auditar este repositorio, 11 de los últimos 30 asuntos llegaban a 72 caracteres o más. El filtro no los medía en un heredoc, en varias líneas, con `-am` ni al fusionar.
