---
name: update
description: Lleva un proyecto con agentic-project-standard a lo que necesita hoy: añade los documentos y herramientas que ahora le corresponden y pone al día el bloque de AGENTS.md y las versiones. Solo se ejecuta con el comando /aps:update o $aps:update.
disable-model-invocation: true
---

# Actualizar el estándar

**Solo con el comando.** Si la persona no escribió `/aps:update` ni `$aps:update`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md), [archivos](../../references/files.md) y [herramientas](../../references/tools.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, nunca con la terminal: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

Lleva el proyecto a lo que necesita **hoy**. Se usa tanto para una versión nueva del estándar como cuando el proyecto creció (nueva API, base de datos, despliegue, paso a producción).

1. **Detectar** el proyecto entero otra vez.
2. **Comparar** con lo que tiene: archivos que ahora le corresponden y faltan, documentos fuera de su sitio, el bloque entre `<!-- agentic-project-standard:start -->` y `<!-- agentic-project-standard:end -->` de `AGENTS.md` frente a la plantilla, la versión anotada de cada herramienta y de cada acción frente a la última publicada, y los ajustes de GitHub frente a los rasgos de hoy (por ejemplo, la rama protegida pasa a pedir una aprobación cuando el proyecto ya tiene Equipo).
3. **Mostrar** lo que se añade y lo que se actualiza con el formato de [Mensajes](../../references/rules.md#mensajes) (`Voy a poner al día <proyecto> así:`), preguntar una vez, aplicar con la comprobación de cada paso ([Flujo](../../references/rules.md#flujo)) y resumir con el mismo formato. Del bloque de `AGENTS.md` solo cambia lo que está entre sus marcas; lo escrito fuera no se toca.
