---
name: audit
description: "Revisa si el proyecto cumple el estándar, entero o una parte (por ejemplo, readme), sin cambiar nada. Solo con /aps:audit o $aps:audit."
disable-model-invocation: true
argument-hint: [parte]
---

# Auditar el proyecto

**Solo con el comando.** Si la persona no escribió `/aps:audit` ni `$aps:audit`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, no con la terminal. Si no tienes esa herramienta (como en Codex), léelos con la terminal, solo para leer. El motivo de preferir la herramienta: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

Solo se lee: no se cambia ni se ejecuta nada. Vale con o sin el estándar instalado.

**Una parte.** El texto que sigue al comando elige una de las partes que añade el estándar, y se revisa solo esa; sin texto, se revisa todo el proyecto:

- **Un documento:** `/aps:audit readme`, `/aps:audit agents`, `/aps:audit roadmap`, `/aps:audit glosario` o una guía, como `/aps:audit seguridad`. Se revisa con todos los puntos de su formato en [documents.md](../../references/documents.md) y en su plantilla, uno por fila.
- **Una carpeta de documentos:** `/aps:audit runbooks`, `/aps:audit adr`, `/aps:audit lecciones`. Se revisa su índice, el formato de cada documento y los que faltan según el proyecto.
- **Un archivo de configuración o de GitHub:** `/aps:audit gitignore`, `/aps:audit editorconfig`, `/aps:audit ci`, `/aps:audit dependabot`.
- **Una herramienta del [catálogo](../../references/catalog.md):** `/aps:audit ponytail`, `/aps:audit archify`. Se revisa si está instalada donde corresponde, su versión y su licencia y, en una skill copiada al proyecto, que cumple el criterio de [skills en el proyecto](../../references/catalog.md#skills-en-el-proyecto) y si también está instalada como plugin.

Las partes son las que crean `/aps:init`, `/aps:update` y `/aps:add` ([archivos](../../references/files.md) y [herramientas](../../references/tools.md)); el código y las carpetas del proyecto no son una parte. Vale el nombre de la parte o el de su archivo, aunque no sea exacto (`readme` o `README.md`, `guía de seguridad` o `security.md`). Si el texto no corresponde a ninguna, se listan las partes que se pueden revisar y se pregunta cuál, sin revisar nada.

| Área | Comprobación |
|---|---|
| Orden | Archivos fuera del mapa: `.md` sueltos en la raíz, documentación fuera de `docs/`, planes fuera de `docs/specs/`, borradores, notas, temporales y descargas. Para cada uno, a dónde moverlo o si sobra |
| Necesidades | Documentos y herramientas que el proyecto ya necesita y no tiene (hay `Dockerfile` y falta `deploy.md`; hay rutas HTTP y falta el contrato) |
| Secretos | Secretos o configuración escritos en el código; `.env` u otros secretos versionados; `.env.example` |
| Estructura | Perfil reconocible; nombres estándar de carpetas; código nuevo fuera de su ubicación; `.editorconfig`; `.gitignore` (`validate.js gitignore`): secretos y archivos personales ignorados, ninguna ruta del mapa oculta y nada subido que ahora se ignora |
| Pruebas | Ubicación y nombres según el lenguaje; tipos separados; comando en el README y en `AGENTS.md`; de los últimos 30 commits, cada `fix` que cambia código lleva su prueba (TDD); los cambios de alto riesgo de la lista de `docs/guidelines/testing.md` llegaron con prueba (ODD) |
| Documentos | README que cumple cada punto de [README](#readme); bloque de `AGENTS.md`, con su mapa de lectura al día y sin pasar de 8 KB; índices al día, también el de las guías, y ninguna guía de más de 6 KB (`validate.js`); guías con todos sus apartados o `Por definir`; runbooks sin comprobar en más de seis meses (uno nuevo, con `Verified` en `Nunca`, cumple durante los seis meses que le da el formato del `README.md` de su carpeta); arquitectura que no coincide con los módulos |
| Aprendizaje | Lecciones con 3 o más apariciones sin convertir en regla; reglas adoptadas sin su lección; lecciones sin su prueba o eval, ni el motivo por el que no se puede probar (`validate.js`) |
| Git | Últimas 30 ramas y commits (más que al detectar, para ver la tendencia): formato, asuntos que cuentan el efecto, firmas de IA, merges por defecto, tags. En GitHub, los ajustes y las etiquetas; los issues abiertos por pendientes llevan el campo Evaluación completo y los de mejora, su Meta medible (GDD) |
| Comunidad | `LICENSE`; si es público o de equipo, `docs/roadmap.md`; si es público, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md` y `CODEOWNERS` en `.github/` |

## README

Con `/aps:audit readme`, cada punto de [documents.md](../../references/documents.md#readme) es una fila, con su nombre: Cabecera, Logotipo, Secciones, Instalación, Proyecto, Desarrollo, Tablas, Contenido y Voz. Lo que se puede medir lo da `node <raíz del plugin>/scripts/validate.js readme .`; el resto se revisa con criterio. En la auditoría completa, el README es un solo punto, que cumple si cumple todos, y su Acción dice cuáles fallan.

**Puntuación:** los puntos que se cumplen sobre los que aplican (los "No aplica" y los que no se pudieron comprobar no cuentan), en porcentaje.

El informe, con el formato de [Mensajes](../../references/rules.md#mensajes):

1. Una línea con la puntuación: `Cumple 25 de 31 puntos: 81 %`, o `README: cumple 6 de 8 puntos: 75 %` con el nombre de la parte, si se revisó una.
2. Una tabla por área revisada con las columnas `Punto`, `Estado` y `Acción`. En Estado, **Cumple**, **No cumple** o **No aplica**; en cada "No cumple", dónde y qué hacer.
3. **Prioridades**, con las tres correcciones con más impacto (o menos, si fallan menos).
4. **Siguiente**, con la oferta de ejecutar `/aps:update` para lo que se arregla solo. Para el resto de los "No cumple", la oferta de registrar cada uno como issue con su etiqueta, preguntando una vez y sin abrir ninguno sin permiso ([documents.md](../../references/documents.md#roadmap)).
