---
name: remove
description: "Retira el estándar del proyecto, entero o una parte (por ejemplo, ci), sin borrar lo que escribió el equipo. Solo con /aps:remove o $aps:remove."
disable-model-invocation: true
argument-hint: [parte]
---

# Retirar el estándar

**Solo con el comando.** Si la persona no escribió `/aps:remove` ni `$aps:remove`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, no con la terminal. Si no tienes esa herramienta (como en Codex), léelos con la terminal, solo para leer. El motivo de preferir la herramienta: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

**Una parte.** El texto que sigue al comando elige una parte del [registro](../../references/parts.md) (`/aps:remove ci`, `/aps:remove roadmap`), y se retira solo esa, como dice su clase. Del bloque de `AGENTS.md` solo se quita la línea que la nombre; con `/aps:remove agents`, se hace solo el paso 1. Se muestra, se pregunta y se resume como en el paso 5, con `Propuesta: voy a retirar <parte> de <proyecto> así:`.

Sin texto, se retira el estándar entero con los pasos de abajo. Si el texto no corresponde a ninguna parte, se listan las partes y se pregunta cuál, sin cambiar nada.

1. Quitar el bloque entre las marcas de `AGENTS.md` y la línea `@AGENTS.md` de `CLAUDE.md` si la añadió esta skill. Si quedan vacíos, proponer borrarlos.
2. Proponer borrar los flujos, `dependabot.yml`, los archivos de release-please y `.spectral.yaml` que sigan iguales que su plantilla, salvo los valores del proyecto, y las skills copiadas. Los que el equipo cambió se quedan, como dice su clase en el [registro](../../references/parts.md#clases).
3. Los documentos con contenido del equipo **no se borran**; los que siguen idénticos a la plantilla, se propone borrarlos.
4. Los plugins y skills por persona (Archify incluida), GitHub CLI, los ajustes y etiquetas de GitHub y lo añadido a `.gitignore` y `.editorconfig` no se tocan: se dice cómo revertirlos. De la protección de una rama nunca se propone quitarla ni quitar en bloque sus comprobaciones: si lo retirado deja una exigida, se nombra esa sola.
5. Mostrar lo que se quita y lo que se queda con el formato de [Mensajes](../../references/rules.md#mensajes) (`Propuesta: voy a retirar el estándar de <proyecto> así:`), preguntar una vez, aplicar y resumir con el mismo formato.
