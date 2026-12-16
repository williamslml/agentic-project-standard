---
name: remove
description: "Retira el estándar del proyecto sin borrar lo que escribió el equipo. Solo con /aps:remove o $aps:remove."
disable-model-invocation: true
---

# Retirar el estándar

**Solo con el comando.** Si la persona no escribió `/aps:remove` ni `$aps:remove`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, no con la terminal. Si no tienes esa herramienta (como en Codex), léelos con la terminal, solo para leer. El motivo de preferir la herramienta: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

1. Quitar el bloque entre las marcas de `AGENTS.md` y la línea `@AGENTS.md` de `CLAUDE.md` si la añadió esta skill. Si quedan vacíos, proponer borrarlos.
2. Proponer borrar los flujos, `dependabot.yml`, los archivos de release-please, `.spectral.yaml` y las skills copiadas.
3. Los documentos con contenido del equipo **no se borran**; los que siguen idénticos a la plantilla, se propone borrarlos.
4. Los plugins y skills por persona (Archify incluida), GitHub CLI, los ajustes y etiquetas de GitHub y lo añadido a `.gitignore` y `.editorconfig` no se tocan: se dice cómo revertirlos.
5. Mostrar lo que se quita y lo que se queda con el formato de [Mensajes](../../references/rules.md#mensajes) (`Voy a retirar el estándar de <proyecto> así:`), preguntar una vez, aplicar y resumir con el mismo formato.
