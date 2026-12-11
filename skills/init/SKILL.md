---
name: init
description: Aplica el estándar agentic-project-standard a un proyecto: estructura, documentos, guías, convenciones de Git y herramientas del catálogo, según lo que el proyecto necesita hoy. Solo se ejecuta con el comando /aps:init o $aps:init.
disable-model-invocation: true
---

# Aplicar el estándar

**Solo con el comando.** Si la persona no escribió `/aps:init` ni `$aps:init`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md), [archivos](../../references/files.md) y [herramientas](../../references/tools.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, nunca con la terminal: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

1. **Detectar** el proyecto. Si ya tiene el estándar (`AGENTS.md` con sus marcas), decirlo y proponer `/aps:update` sin hacer nada más. Detectar también qué herramientas del catálogo ya están instaladas, por persona y en el proyecto ([herramientas](../../references/tools.md)): las que estén se actualizan, no se reinstalan.
2. **Mostrar el plan** con el formato de [Mensajes](../../references/rules.md#mensajes). En **Avisos** van los valores escritos en el código que deberían ser variables de entorno, lo que se mueve o reorganiza y el permiso que se pedirá para guardar las herramientas en el proyecto (`.claude/` y `.agents/`). Preguntar una vez.
3. **Aplicar** en el orden del plan, con una línea de progreso por bloque y la comprobación de cada paso ([Flujo](../../references/rules.md#flujo)). Si una herramienta falla, seguir con el resto.
4. **Resumir** con el formato de [Mensajes](../../references/rules.md#mensajes). En **Pendiente** van las herramientas que fallaron, lo que falta en el proyecto (linter, scripts), los ajustes de GitHub pendientes y *Dependabot security updates*, que activa la persona.
