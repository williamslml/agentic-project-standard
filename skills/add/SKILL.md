---
name: add
description: Añade al proyecto un documento concreto de agentic-project-standard (un runbook, una guía, el roadmap, el modelo de datos…) desde su plantilla. Solo se ejecuta con el comando /aps:add o $aps:add, seguido del documento.
disable-model-invocation: true
argument-hint: [documento]
---

# Añadir un documento

**Solo con el comando.** Si la persona no escribió `/aps:add` ni `$aps:add`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md) y [archivos](../../references/files.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, nunca con la terminal: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

El documento pedido es el texto que sigue al comando (`/aps:add deploy`, `$aps:add guía de diseño`). Si no se indica, se listan los documentos del [mapa](../../references/structure.md#documentos-en-docs) que el proyecto aún no tiene y se pregunta cuál.

Se crea desde su plantilla, se rellena con lo que hay en el proyecto y se añade al índice de su carpeta, si la carpeta tiene uno. Al terminar, se comprueba como dice [Flujo](../../references/rules.md#flujo). Solo documentos del mapa; si el pedido no encaja en ninguno, se dice dónde iría o por qué no está previsto.
