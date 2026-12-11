---
name: audit
description: "Revisa si el proyecto cumple el estándar, entero o una parte (por ejemplo, readme), sin cambiar nada. Solo con /aps:audit o $aps:audit."
disable-model-invocation: true
argument-hint: [parte]
---

# Auditar el proyecto

**Solo con el comando.** Si la persona no escribió `/aps:audit` ni `$aps:audit`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md). Las rutas son relativas a la raíz del plugin. Léelos con la herramienta de lectura de archivos, nunca con la terminal: la carpeta del plugin queda fuera del proyecto y la terminal pediría permiso.

Solo se lee: no se cambia ni se ejecuta nada. Vale con o sin el estándar instalado.

**Una parte.** El texto que sigue al comando elige una de las partes que añade el estándar, y se revisa solo esa; sin texto, se revisa todo el proyecto:

- **Un documento:** `/aps:audit readme`, `/aps:audit agents`, `/aps:audit roadmap`, `/aps:audit glosario` o una guía, como `/aps:audit seguridad`. Se revisa con todos los puntos de su formato en [documents.md](../../references/documents.md) y en su plantilla, uno por fila.
- **Una carpeta de documentos:** `/aps:audit runbooks`, `/aps:audit adr`, `/aps:audit lecciones`. Se revisa su índice, el formato de cada documento y los que faltan según el proyecto.
- **Un archivo de configuración o de GitHub:** `/aps:audit gitignore`, `/aps:audit editorconfig`, `/aps:audit ci`, `/aps:audit dependabot`.
- **Una herramienta del [catálogo](../../references/catalog.md):** `/aps:audit ponytail`, `/aps:audit archify`. Se revisa si está instalada donde corresponde, su versión y su licencia.

Las partes son las que crean `/aps:init`, `/aps:update` y `/aps:add` ([archivos](../../references/files.md) y [herramientas](../../references/tools.md)); el código y las carpetas del proyecto no son una parte. Vale el nombre de la parte o el de su archivo, aunque no sea exacto (`readme` o `README.md`, `guía de seguridad` o `security.md`). Si el texto no corresponde a ninguna, se listan las partes que se pueden revisar y se pregunta cuál, sin revisar nada.

| Área | Comprobación |
|---|---|
| Orden | Archivos fuera del mapa: `.md` sueltos en la raíz, documentación fuera de `docs/`, planes fuera de `docs/specs/`, borradores, notas, temporales y descargas. Para cada uno, a dónde moverlo o si sobra |
| Necesidades | Documentos y herramientas que el proyecto ya necesita y no tiene (hay `Dockerfile` y falta `deploy.md`; hay rutas HTTP y falta el contrato) |
| Secretos | Secretos o configuración escritos en el código; `.env` u otros secretos versionados; `.env.example` |
| Estructura | Perfil reconocible; nombres estándar de carpetas; código nuevo fuera de su ubicación; `.gitignore` y `.editorconfig` |
| Pruebas | Ubicación y nombres según el lenguaje; tipos separados; comando en el README y en `AGENTS.md` |
| Documentos | README que cumple cada punto de [README](#readme); bloque de `AGENTS.md`; índices al día; guías con todos sus apartados o `Por definir`; runbooks sin comprobar en más de seis meses; arquitectura que no coincide con los módulos |
| Aprendizaje | Lecciones con 3 o más apariciones sin convertir en regla; reglas adoptadas sin su lección |
| Git | Últimas 30 ramas y commits (más que al detectar, para ver la tendencia): formato, asuntos que cuentan el efecto, firmas de IA, merges por defecto, tags. En GitHub, los ajustes y las etiquetas |
| Comunidad | `LICENSE`; si es público o de equipo, `docs/roadmap.md`; si es público, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md` y `CODEOWNERS` en `.github/` |

## README

Con `/aps:audit readme`, cada punto es una fila del informe. En la auditoría completa, el README es un solo punto, que cumple si cumple todos, y su Acción dice cuáles fallan. Los puntos salen de [documents.md](../../references/documents.md#readme):

| Punto | Comprobación |
|---|---|
| Cabecera | Centrada y solo con esto: logotipo o un solo nombre, una frase en negrita de 20 palabras o menos que dice qué es y qué hace, las insignias sin la del estándar, el menú con un enlace por sección y la línea separadora |
| Secciones | Tres o cuatro, con títulos de una palabra: Instalación, una o dos sobre el proyecto y Desarrollo |
| Instalación | "Necesitas…" con todos los requisitos en una frase, un bloque de comandos, o uno por asistente o sistema, y si hacen falta, una o dos frases sobre el primer uso y cómo actualizar |
| Proyecto | Cada sección sobre el proyecto tiene un ejemplo real, una tabla de dos columnas con filas del mismo tipo (o de comandos, con una columna por asistente o sistema) y, como mucho, una frase de cierre de menos de 30 palabras |
| Tablas | Cada celda es una sola frase, sin pasos, de menos de 30 palabras sin contar el código |
| Desarrollo | Tabla de carpetas; pruebas automáticas con un comentario por comando, o el enlace a `testing.md` si no hay; un enlace a la arquitectura o a lo pendiente; `**Licencia:**` al final |
| Contenido | Sin `Por definir`, sin secciones de más (actualizar, privacidad, límites o preguntas frecuentes van donde dice [documents.md](../../references/documents.md#readme)) y enlaces que funcionan |
| Voz | De tú, en presente, con frases cortas, sin adjetivos de venta ni emojis, y en un solo idioma, el del proyecto |

**Puntuación:** los puntos que se cumplen sobre los que aplican (los "No aplica" y los que no se pudieron comprobar no cuentan), en porcentaje.

El informe, con el formato de [Mensajes](../../references/rules.md#mensajes): una línea con la puntuación (`Cumple 22 de 27 puntos: 81 %`, o `README: cumple 6 de 8 puntos: 75 %` con el nombre de la parte, si se revisó una); una tabla por área revisada con las columnas `Punto`, `Estado` y `Acción`, y en Estado **Cumple**, **No cumple** o **No aplica**, y en cada "No cumple" dónde y qué hacer; **Prioridades**, con las tres correcciones con más impacto (o menos, si fallan menos); **Siguiente**, con la oferta de ejecutar `/aps:update` para lo que se arregla solo y, para el resto de los "No cumple", la oferta de registrar cada uno como issue con su etiqueta, preguntando una vez y sin abrir ninguno sin permiso ([documents.md](../../references/documents.md#roadmap)).
