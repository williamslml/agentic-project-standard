# 0020. Las reglas del README se entregan al ir a escribirlo

| Status | Date |
|---|---|
| Accepted | 2026-12-27 |

## Contexto
Las reglas del README estaban escritas en una guía, y en una prueba real no llegaron a tiempo. En 2 de 2 sesiones, ante un pedido sin valor, el asistente cambió el README sin mostrar el cambio ni esperar el sí.

## Decisión
En un proyecto con el estándar, `pre-tool.js` deniega el primer intento de escribir el `README.md` de la raíz tras cada mensaje de la persona.

- El motivo entrega las reglas breves: decidir si aporta valor, mostrar el cambio, esperar el sí y la ruta de `docs/guidelines/readme-style.md`.
- El siguiente intento pasa sin respuesta del filtro.
- No actúa mientras `/aps:` aplica un plan que la persona ya aprobó.
- Es igual en Claude Code y en Codex, y con los permisos saltados.

## Alternativas
- Solo la guía y el mapa de lectura: es lo que falló.
- Preguntar en el diálogo de permisos (`ask`): la persona pidió menos interrupciones, con un diálogo al subir y otro al fusionar. En Codex, además, un filtro no puede preguntar.

## Consecuencias
- El sí no se comprueba: el asistente puede repetir el intento sin esperar. El filtro hace que las reglas lleguen, no que se cumplan.
- Cuesta un intento denegado por mensaje en el que se toca el README.
- La guía se llama `readme-style.md` porque `readme.md` sería el mismo archivo que el índice `README.md` en Windows y macOS.
- Una escritura que el filtro no reconoce en la terminal, como `sed -i`, no recibe las reglas.
