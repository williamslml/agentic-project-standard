---
name: init
description: "Aplica el estándar al proyecto: documentos, guías, Git y herramientas que necesita hoy. Muestra el plan antes de cambiar nada. Solo con /aps:init o $aps:init."
disable-model-invocation: true
---

# Aplicar el estándar

**Solo con el comando.** Si la persona no escribió `/aps:init` ni `$aps:init`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md), [archivos](../../references/files.md) y [herramientas](../../references/tools.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, no con la terminal. Si no tienes esa herramienta (como en Codex), léelos con la terminal, solo para leer. El motivo de preferir la herramienta: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

No admite una parte: si hay texto tras el comando, se dice que `/aps:init` aplica el estándar entero y que una parte se pide después con `/aps:update <parte>` ([partes](../../references/parts.md)), y no se hace nada más.

1. **Detectar** el proyecto. Si ya tiene el estándar (`AGENTS.md` con sus marcas), decirlo y proponer `/aps:update` sin hacer nada más. Detectar también qué herramientas del catálogo ya están instaladas, por persona y en el proyecto ([herramientas](../../references/tools.md)): las que estén se actualizan, no se reinstalan.
   Si hay más ramas permanentes que la principal, deducir el papel de cada una como dice [git.md](../../references/git.md#modelo-de-ramas): el plan muestra la tabla y su pregunta la confirma. Con solo la principal, no se pregunta por el modelo.
   Revisar las instrucciones de los asistentes que ya haya: las que impidan cumplir el estándar van en el plan, en **Avisos**, como dicen las [instrucciones que estorban](../../references/structure.md#instrucciones-que-estorban).
2. **Mostrar el plan** con el formato de [Mensajes](../../references/rules.md#mensajes) y preguntar una vez. Si hay código sin linter o sin formateador, el plan los nombra en **Herramientas** ([structure.md](../../references/structure.md#formateador-y-linter)).
3. **Aplicar** en el orden del plan, con una línea de progreso por bloque y la comprobación de cada paso ([Flujo](../../references/rules.md#flujo)). Si una herramienta falla, seguir con el resto.
4. **Resumir** con el formato de [Mensajes](../../references/rules.md#mensajes).
