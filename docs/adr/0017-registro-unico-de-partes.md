# 0017. Un registro único de partes y una tabla de comandos

| Status | Date |
|---|---|
| Accepted | 2026-12-27 |

## Contexto

Cada comando llevaba su propia lista de lo que el estándar crea. `/aps:audit` aceptaba unas veinte partes, escritas en su texto; el validador que usa `/aps:check` conocía seis; `/aps:add` usaba el mapa de `structure.md` y `/aps:remove`, otra lista. Añadir un documento al estándar obligaba a tocar cinco o seis sitios, y nada avisaba si se olvidaba uno. Los hooks, además, nombraban cada comando a mano en dos archivos.

Lo que crece con cada versión son las partes, no los verbos. Y tener más o menos comandos no cuesta contexto: con `disable-model-invocation: true`, Claude Code no carga la descripción de un comando hasta que la persona lo escribe.

## Decisión

Las partes del estándar están en una sola tabla, `references/parts.md`, con su nombre, sus otros nombres, su ruta y su clase. Todos los comandos, salvo `init`, reciben la misma parte detrás de su nombre, y el validador lee la tabla en lugar de llevar una lista. `/aps:add` se retira en la misma versión: lo sustituye `/aps:update <parte>`.

El contrato de cada comando (con qué paso empieza y qué puede hacer después) está en la tabla `COMMANDS` de `scripts/lib/hook.js`; los hooks no nombran comandos por su cuenta.

## Alternativas

- Fusionar comandos para tener menos, como `check` dentro de `audit`: no ahorra contexto y mezcla una comprobación de segundos con una revisión cara, que se lanzaría por un olvido.
- Subcomandos (`/aps:doc add deploy`): Claude Code no tiene subcomandos, alias ni deprecación para los comandos de un plugin; todo lo que sigue al nombre es texto libre.
- Dejar una lista por comando: cada parte nueva sigue costando varias ediciones sin red.

## Consecuencias

- Una parte nueva es una fila del registro, su plantilla y su fila en `files.md`. `tests/check.py` avisa si un archivo de `files.md` no tiene su parte, y `tests/scripts/parts.test.js`, si el validador no acepta alguna.
- Un comando nuevo es una carpeta en `skills/` y una fila de `COMMANDS`; la misma prueba falla si falta.
- `/aps:check`, `/aps:update` y `/aps:remove` ganan lo que solo tenía `/aps:audit`: actuar sobre una parte.
- Tras responder que sí a `/aps:check`, ya no se pueden abrir issues: eso es de `/aps:audit`.
- El validador dice de una parte lo mismo que dice de ella al comprobar todo el proyecto. Por eso `validate.js readme` y `validate.js agents` avisan ahora también de los enlaces rotos.
- El registro está en español, como el resto de `references/`; el validador acepta también los nombres en inglés de la columna También.
- Quien escriba `/aps:add` ya no encuentra el comando. Se pensó dejarlo dos versiones con un aviso, pero habría dos formas de hacer lo mismo y el proyecto está antes de la 1.0.
