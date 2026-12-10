---
name: init
description: Aplica el estándar agentic-project-standard a un proyecto: estructura, documentos, guías, convenciones de Git y herramientas del catálogo, según lo que el proyecto necesita hoy. Solo se ejecuta con el comando /aps:init o $aps:init.
disable-model-invocation: true
---

# Aplicar el estándar

**Solo con el comando.** Si la persona no escribió `/aps:init` ni `$aps:init`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md), [archivos](../../references/files.md) y [herramientas](../../references/tools.md). Las rutas son relativas a la raíz del plugin.

1. **Detectar** el proyecto.
2. **Mostrar el plan** en dos tablas: archivos (se **crea**, se **completa**, se **mueve** a su sitio, se **reorganiza** o **ya existe**) y herramientas (qué hace, licencia, qué envía fuera, por persona o en el proyecto). Debajo: el perfil con su porqué, los comandos encontrados, los valores escritos en el código que deberían ser variables de entorno y el aviso de permisos de `.claude/` y `.agents/`. Preguntar una vez.
3. **Aplicar** en el orden del plan. Si una herramienta falla, seguir con el resto.
4. **Resumir:** qué se creó, completó o ya existía; qué quedó `Por definir`; qué herramientas se instalaron y cuáles fallaron, con su comando; qué falta en el proyecto (linter, scripts) con el comando para añadirlo; los ajustes de GitHub pendientes y *Dependabot security updates*, que activa la persona; y que nada se confirmó en Git.
