---
name: check
description: "Comprueba en segundos lo que se puede medir del estándar (documentos, índices, enlaces, raíz y herramientas), sin cambiar nada. Solo con /aps:check o $aps:check."
disable-model-invocation: true
---

# Comprobar el proyecto

**Solo con el comando.** Si la persona no escribió `/aps:check` ni `$aps:check`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, no con la terminal. Si no tienes esa herramienta (como en Codex), léelos con la terminal, solo para leer. El motivo de preferir la herramienta: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

Solo se lee: no se cambia nada. Es la versión rápida de `/aps:audit`: no usa criterio, solo lo que se puede medir.

1. **Ejecutar** `node <raíz del plugin>/scripts/validate.js todo .` en la carpeta del proyecto. Si falta Node.js, decirlo con su instalación y no seguir.
2. **Mostrar** el resultado con el formato de [Mensajes](../../references/rules.md#mensajes):
   - Una línea: `Todo correcto.` o `Hay <n> cosas que corregir en <m> archivos.`
   - Un bloque por archivo con lo que falla, una idea por línea, tal como lo da el validador. Si un hook falló por un error propio en las últimas 24 horas, el validador lo lista en "hooks".
   - **Siguiente**, con una sola recomendación: `/aps:update` (`$aps:update` en Codex) si lo arregla el estándar, o el archivo que conviene corregir primero.
3. No hacer nada más: ni corregir ni preguntar si se corrige.
