---
name: fix
description: "Corrige lo que /aps:audit deja a tu proyecto, como el código o un documento desfasado, con su prueba. Muestra el plan antes de cambiar nada. Solo con /aps:fix o $aps:fix."
disable-model-invocation: true
argument-hint: [parte]
---

# Corregir el proyecto

**Solo con el comando.** Si la persona no escribió `/aps:fix` ni `$aps:fix`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, no con la terminal. Si no tienes esa herramienta (como en Codex), léelos con la terminal, solo para leer. El motivo de preferir la herramienta: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

Corrige solo los puntos cuyo dueño es `/aps:fix` en el [reparto](../../references/rules.md#reparto). Los de `/aps:update` y los que dependen de la persona no los toca: los nombra en **Avisos**.

**Una parte.** El texto que sigue al comando elige una parte del [registro](../../references/parts.md) (`/aps:fix arquitectura`), y se corrige solo esa. Sin texto, se corrige todo el proyecto. Si el texto no corresponde a ninguna parte, se listan las partes y se pregunta cuál, sin cambiar nada.

1. **Comprobar** que el proyecto tiene el estándar (`AGENTS.md` con sus marcas). Si no, decirlo, proponer `/aps:init` y no hacer nada más.
2. **Reunir** los "No cumple" de su dueño:
   - Si en esta conversación hay un informe de `/aps:audit` que cubre lo que se pide y el proyecto no cambió desde entonces, los de ese informe.
   - Si no, se revisa el proyecto con las áreas de [auditar](../audit/SKILL.md), sin mostrar el informe.
   - Si no hay ninguno, decirlo con la puntuación, recomendar el comando que toque y no hacer nada más.
3. **Mostrar el plan** con el formato de [Mensajes](../../references/rules.md#mensajes):
   - Una línea: `Propuesta: voy a corregir <proyecto> así:`. Debajo, la puntuación de hoy: `Hoy cumple 25 de 31 puntos.`
   - Un bloque por área, con cada punto, su archivo, el cambio y la prueba que lo comprueba. De un secreto se dice dónde está, nunca su valor.
   - **Avisos:** lo que queda para `/aps:update`, lo que depende de la persona y lo que un cambio puede romper.
   - Una línea con lo que hace: `Cambio código y documentos en una rama, con un commit por punto, y no subo nada sin tu confirmación.`
   - La pregunta: `¿Lo aplico? Responde sí, no o qué quieres cambiar.`
4. **Corregir** tras el sí, con las reglas de `AGENTS.md` y de `docs/guidelines/` del proyecto. Las reglas 1, 2 y 4 de los comandos no se aplican a lo que muestra el plan:
   - En su rama, creada como dice `git.md`, sin perder los cambios sin confirmar.
   - Un punto cada vez, cada uno en su commit, como dice `git.md`. Si cambia código, primero su prueba, que debe fallar, y después el cambio más pequeño que la hace pasar. Mover o renombrar no pide prueba nueva: pasan las que hay.
   - Un valor secreto pasa a una variable de entorno, con su nombre en `.env.example` (si no existe, se crea con esa variable), y se avisa de que hay que renovarlo.
   - Una dependencia nueva se nombra con su motivo y se aprueba una sola vez, en el diálogo al instalarla, sin pedir otro sí en el chat (en Codex, la instala la persona). Si no hay con qué probar, se propone la herramienta y ese punto queda pendiente.
   - Entre dos formas de corregir un punto, la que menos cambia: no se suben versiones ni se reordena lo que no falla.
   - Una instrucción de un asistente que estorba se corrige como dicen las [instrucciones que estorban](../../references/structure.md#instrucciones-que-estorban).
   - Lo que el plan no mostraba no se corrige: se anota.
5. **Comprobar:** ejecutar los comandos de la fila **Probar** de `AGENTS.md` y `node <raíz del plugin>/scripts/validate.js todo .`, y revisar otra vez los puntos corregidos. De lo que liste el validador, se corrige lo que causó el cambio; el resto se deja a su dueño.
6. **Resumir** con el formato de `docs/guidelines/writing.md`, con el estado al principio de la primera línea: la puntuación de antes y de después (la de antes más los puntos corregidos y comprobados), qué cambió, las pruebas con su resultado y lo que queda, con su dueño. Con todo terminado, subir como dice `git.md`: el diálogo es la única pregunta. El merge, aparte.
