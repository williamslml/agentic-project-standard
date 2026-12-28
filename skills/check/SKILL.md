---
name: check
description: "Comprueba en segundos lo que se puede medir del estándar, entero o una parte (por ejemplo, readme), sin cambiar nada. Solo con /aps:check o $aps:check."
disable-model-invocation: true
argument-hint: [parte]
---

# Comprobar el proyecto

**Solo con el comando.** Si la persona no escribió `/aps:check` ni `$aps:check`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, no con la terminal. Si no tienes esa herramienta (como en Codex), léelos con la terminal, solo para leer. El motivo de preferir la herramienta: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

Solo se lee: no se cambia nada. Es la versión rápida de `/aps:audit`: no usa criterio, solo lo que se puede medir.

1. **Ejecutar** `node <raíz del plugin>/scripts/validate.js todo .` en la carpeta del proyecto. Si hay texto tras el comando, elige una parte del [registro](../../references/parts.md) (`/aps:check readme`, `/aps:check runbooks`) y se ejecuta `validate.js <parte> .` con su nombre de la columna Parte o, si se pidió un archivo de una parte con varios, con su ruta; para una herramienta del catálogo, con `herramientas`. Si el texto no corresponde a ninguna parte, se listan las partes y se pregunta cuál, sin ejecutar nada. Si falta Node.js, decirlo con su instalación y no seguir.
2. **Mostrar** el resultado con el formato de [Mensajes](../../references/rules.md#mensajes):
   - Una línea: `Todo correcto.` o `Hay <n> cosas que corregir en <m> archivos.` Con una parte, el validador también puede decir que el proyecto no la tiene o que de ella no se mide nada: se muestra tal cual.
   - Un bloque por archivo con lo que falla, una idea por línea, tal como lo da el validador. Si un hook falló por un error propio en las últimas 24 horas, el validador lo lista en "hooks".
   - Si hay algo que corregir, **Siguiente**, con una sola recomendación: `/aps:update` o `/aps:fix` (con `$` en Codex), según el dueño de lo que más falla en el [reparto](../../references/rules.md#reparto).
3. No hacer nada más: ni corregir ni preguntar si se corrige.
