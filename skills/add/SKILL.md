---
name: add
description: "Añade un documento del estándar, como un runbook, una guía o el roadmap. Se retira: usa /aps:update con el documento, como /aps:update deploy. Solo con /aps:add o $aps:add."
disable-model-invocation: true
argument-hint: [documento]
---

# Añadir un documento

**Solo con el comando.** Si la persona no escribió `/aps:add` ni `$aps:add`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md) y [archivos](../../references/files.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, no con la terminal. Si no tienes esa herramienta (como en Codex), léelos con la terminal, solo para leer. El motivo de preferir la herramienta: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

**Este comando se retira.** Desaparecerá en una versión próxima: lo sustituye `/aps:update <parte>` ([partes](../../references/parts.md)), que crea el mismo documento después de mostrar su plan y preguntar. Al terminar, dilo en una línea, en **Avisos**: `/aps:add se retira: la próxima vez, /aps:update <documento>.`

El documento pedido es el texto que sigue al comando (`/aps:add deploy`, `$aps:add guía de diseño`). Si no se indica, se listan los documentos del [mapa](../../references/structure.md#documentos-en-docs) que el proyecto aún no tiene y se pregunta cuál.

Se crea desde su plantilla, se rellena con lo que hay en el proyecto y se añade al índice de su carpeta, si la carpeta tiene uno. Al terminar, se comprueba como dice [Flujo](../../references/rules.md#flujo). Solo documentos del mapa; si el pedido no encaja en ninguno, se dice dónde iría o por qué no está previsto.
