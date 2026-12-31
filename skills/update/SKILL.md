---
name: update
description: "Pone al día un proyecto que ya tiene el estándar, entero o una parte (por ejemplo, deploy): añade lo que ahora necesita y actualiza versiones. Solo con /aps:update o $aps:update."
disable-model-invocation: true
argument-hint: [parte]
---

# Actualizar el estándar

**Solo con el comando.** Si la persona no escribió `/aps:update` ni `$aps:update`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md), [archivos](../../references/files.md) y [herramientas](../../references/tools.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, no con la terminal. Si no tienes esa herramienta (como en Codex), léelos con la terminal, solo para leer. El motivo de preferir la herramienta: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

Lleva el proyecto a lo que necesita **hoy**: pone y actualiza lo que trae el estándar. El código y el contenido desfasado de un documento son de `/aps:fix` ([reparto](../../references/rules.md#reparto)): si los ve, los nombra en **Pendiente** y no los cambia. Se usa tanto para una versión nueva del estándar como cuando el proyecto creció (nueva API, base de datos, despliegue, paso a producción).

**Una parte.** El texto que sigue al comando elige una parte del [registro](../../references/parts.md) (`/aps:update deploy`, `/aps:update guía de seguridad`), y los pasos de abajo se limitan a ella:

- **Si el proyecto no la tiene,** se crea desde su plantilla, se rellena con lo que hay en el proyecto y se añade al índice de su carpeta. Vale aunque la detección no la pida: la pide la persona.
- **Si ya la tiene,** se pone al día su forma. Si su contenido está desfasado, se dice y se propone `/aps:fix` con esa parte.
- **Si es una carpeta,** se ponen al día sus documentos y su índice. Si es una herramienta, se instala o se actualiza como dice [herramientas](../../references/tools.md).
- **Si no es un archivo** (`raíz`, `hooks`), no hay nada que crear: se dice y se propone `/aps:check` con esa parte.
- **El plan** muestra solo esa parte.

Sin texto, se pone al día todo el proyecto. Si el texto no corresponde a ninguna parte, se listan las partes y se pregunta cuál, sin cambiar nada.

1. **Detectar** el proyecto entero otra vez.
2. **Comparar** con lo que tiene: archivos que ahora le corresponden y faltan, documentos fuera de su sitio, el bloque entre `<!-- agentic-project-standard:start -->` y `<!-- agentic-project-standard:end -->` de `AGENTS.md` frente a la plantilla, la versión anotada de cada herramienta y de cada acción frente a la última publicada, y los ajustes de GitHub frente a los rasgos de hoy (por ejemplo, la rama protegida pasa a pedir una aprobación cuando el proyecto ya tiene Equipo). Si hay código sin linter o sin formateador, el plan los nombra en **Herramientas**.
   **Modelo de ramas:** si hay ramas permanentes que las preferencias no declaran, o el modelo escrito ya no coincide con las ramas, el historial o la CI, el plan propone la tabla y su pregunta la confirma ([git.md](../../references/git.md#modelo-de-ramas)). Con solo la principal y ramas cortas, no se menciona.
   **Instrucciones de los asistentes:** las que una versión anterior del estándar dejó, se migran abajo; otras que estorben ([instrucciones que estorban](../../references/structure.md#instrucciones-que-estorban)) se nombran en **Pendiente** para `/aps:fix`.
3. **Migrar** lo que hicieron versiones anteriores del estándar y hoy se hace de otra forma. Cada cambio va en el plan, en **Avisos**:

   | Antes | Ahora |
   |---|---|
   | Archify copiada en `.claude/skills/archify/` y `.agents/skills/archify/` | Se instala por persona y `architecture.yml` la descarga en su versión ([herramientas](../../references/tools.md)): se borran las dos copias del proyecto y el flujo se cambia por el de la plantilla |
   | Insignia de agentic-project-standard en el README | Se quita |
   | Sin `docs/guidelines/readme-style.md` | Se crea desde la plantilla, con su fila en el índice de las guías y en «README, documento o respuesta» del mapa de `AGENTS.md` |
   | README que no cumple `readme-style.md` o cada punto de [documents.md](../../references/documents.md#readme) | Se propone reorganizarlo como dice [archivos](../../references/files.md#readme-existente) |
   | Regla de `AGENTS.md` que pide permiso para el commit o junta commit, push y solicitud en una pregunta | La del bloque actual: commit sin preguntar, y el diálogo como única pregunta para subir y para fusionar |
   | `docs/guidelines/git.md` sin las reglas de publicar y de automatizaciones | Se proponen sus apartados **Commits**, **Solicitudes**, **Publicar** y **Automatizaciones** desde la plantilla, sin quitar lo del equipo |
   | Reglas del proyecto que dejan trabajar en la rama principal, o que abren o reutilizan ramas sin mirar el propósito | La de [git.md](../../references/git.md#ramas): la principal no se edita y cada rama reúne un propósito |
   | Apartado "Preferencias" personal que junta commit, push y solicitud en una pregunta | Se propone la línea de [preferencias](../../references/process.md#preferencias); nunca se escribe sin su aprobación |
   | `AGENTS.md` sin el apartado "Qué leer según la tarea", o guías sin índice | Se añade el apartado, generado con las guías que hay, y `docs/guidelines/README.md` ([archivos](../../references/files.md)) |
   | `docs/guidelines/writing.md` sin el estado de cierre en Respuestas | Se propone añadir la frase y la tabla de la plantilla, sin cambiar el resto |
   | `docs/guidelines/writing.md` o la plantilla de solicitudes que dejan escribir apartados o líneas sin nada que decir, lo digan como lo digan | Se propone la regla de **Forma** de la plantilla (lo que no aporta no sale) y ajustar lo que la contradiga, sin cambiar el resto ni repetir la que ya esté |
   | Plantilla de solicitudes que no marca sus apartados obligatorios | Se propone la marca `<!-- aps:required -->` de la plantilla bajo los apartados que toda solicitud necesita para revisarse, según lo que pide cada uno y no según su título; el resto y los textos del equipo no cambian |
   | Proyecto con evals y `docs/guidelines/testing.md` sin el apartado **Evals** | Se propone añadirlo desde la plantilla |
   | Apartado de evals que busca que todo salga en verde, repite por sistema o trata igual cualquier fallo | Se propone la regla de la plantilla (cada caso una vez, y solo una protección que falla bloquea), sin quitar lo del equipo |
   | `docs/guidelines/writing.md` que no dice que responder una pregunta va sin estado, o que deja preguntar lo que se puede averiguar | Se proponen las frases de Respuestas de la plantilla, sin cambiar el resto |
   | Apartado de evals sin auditoría previa ni tope por cambio | Se propone la regla de la plantilla (solo si es necesario, con la auditoría limpia y el tope por cambio), sin quitar lo del equipo |
   | Sin el criterio de no ejecutar lo caro o remoto para descubrir errores | Se proponen el apartado **Ejecuciones caras** de `testing.md` y su línea en las reglas de `AGENTS.md`, desde las plantillas |
   | Guía de Git que deja corregir la CI dos veces sin preguntar | Se propone dejarlo en una: si vuelve a fallar, se explica la causa y se pregunta |
   | Reglas o guías que proponen `/aps:squash` antes de un push, ADR nuevos numerados, un README o unas pruebas que piden un sí o hablan de un filtro que bloquea lo que ya solo avisa, o un bloque de `AGENTS.md` que propone actualizar en lugar de mantener los documentos | Se proponen las frases y el formato de las plantillas: sin proponer unir commits, sin esperar un sí para el README, el filtro de pruebas como aviso, ADR nuevos con su fecha (los numerados no se renombran) y los documentos al día sin preguntar |
   | Lecciones sin el apartado Prueba | Se propone añadirlo en cada una, con la prueba que ya exista o el motivo por el que no se puede probar |
   | Un documento del estándar en una ruta que Git ignora (`git check-ignore -v`) | Se corrige la línea del `.gitignore` que lo cubre |

4. **Mostrar** lo que se añade y lo que se actualiza con el formato de [Mensajes](../../references/rules.md#mensajes) (`Propuesta: voy a poner al día <proyecto> así:`), preguntar una vez, aplicar con la comprobación de cada paso ([Flujo](../../references/rules.md#flujo)) y resumir con el mismo formato. Del bloque de `AGENTS.md` solo cambia lo que está entre sus marcas; lo escrito fuera no se toca.
