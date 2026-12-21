# Documentos del proyecto

Reglas para todos:

- **Voz y forma:** las de la guía [writing.md](../assets/templates/docs/guidelines/writing.md) de cada proyecto, que es su dueña: de tú, directo, sin informes ni relleno.
- **Sin referencias que nadie va a seguir:** nada de "ver archivo X" o identificadores de commit en lugar de explicar.
- **Se actualizan en el mismo cambio** que los vuelve incorrectos, no después.
- **Nada se borra por antigüedad:** cambia su estado y su lugar en el índice.

Las plantillas están en `assets/templates/` de esta skill. Cada carpeta de `docs/` lleva en su `README.md` el índice y el formato de sus archivos.

## README

Como los README de [agentic-project-standard](https://github.com/williamslml/agentic-project-standard) y [gtm-tracking-agent](https://github.com/williamslml/gtm-tracking-agent). Cada punto tiene un nombre, el que usan `/aps:audit readme` y `validate.js readme`:

1. **Cabecera:** centrada y solo con esto: el logotipo o un solo nombre; una frase en negrita de 20 palabras o menos que dice qué es y qué hace (`Una aplicación de escritorio que…`); las insignias; el menú, con un enlace por sección y, si el README tiene traducción, uno a ella al final (`English`); y una línea separadora. Una descripción en otro idioma va en la descripción del repositorio, no en la cabecera.
2. **Logotipo:** solo si aplica. Aplica si se cumplen todas estas condiciones; si falla una, no aparece y la cabecera lleva el nombre:
   - Es del proyecto: está en el repositorio y Git no lo ignora.
   - No es genérico: ni del framework, ni de la plantilla o el generador, ni un icono de aplicación.
   - Es una imagen para mostrar: SVG, PNG o WebP, y si es PNG, de 128 px de ancho o más.

   Cuando aplica, va en la cabecera en lugar del título, con el nombre del proyecto en `alt`:
   - Con versión para fondo oscuro (`logo-dark`, `logo-oscuro`…), en un `<picture>` con `<source media="(prefers-color-scheme: dark)">`; sin ella, en un `<img>`.
   - Se busca en `docs/images/`, `assets/`, `public/`, `static/`, `.github/` y la raíz: imágenes con "logo", "brand", "marca" o "isotipo" en el nombre, o que empiezan por el nombre del proyecto.
   - No cuentan los genéricos del framework o del generador: `vite.svg`, `react.svg`, `next.svg`, `favicon.ico`, `logo192.png` y similares.
3. **Secciones:** tres o cuatro `##` con títulos estándar de una palabra, en este orden: **Instalación**; una o dos sobre el proyecto, de entre **Uso**, **Funcionamiento**, **Configuración**, **Comandos**, **Ejemplos**, **Documentación** y **Seguridad** (si ninguno encaja con lo que ofrece el proyecto, una palabra que lo nombre, como **Estándar** o **Catálogo**); y **Desarrollo**.
4. **Instalación:** "Necesitas…" con todos los requisitos en una frase y un bloque con los comandos, o uno por asistente o sistema, cada uno con una línea que diga para cuál (`bash`, o `powershell` si el proyecto solo funciona en Windows). Después, si hacen falta, una o dos frases sobre el primer uso y cómo actualizar. Otra forma de instalar, como un botón de despliegue, va en una frase con su botón.
5. **Proyecto:** cada sección sobre el proyecto tiene un ejemplo real en una o dos frases (o un bloque corto de código, si es una librería o un comando), una tabla de dos columnas con filas del mismo tipo (o una de comandos, con una columna por asistente o sistema) y, si aporta, una sola frase de cierre de menos de 30 palabras. En Seguridad, el cierre son los límites y el enlace a los detalles. La sección que enlaza la guía de uso no lleva tabla.

   **Material visual, opcional.** Solo con interfaz y si la persona lo quiere. Va en la sección de uso o de funcionamiento, después de su frase de ejemplo, y es una de estas tres:
   - **GIF:** una tarea de principio a fin, de unos 15 segundos.
   - **Carrusel:** una imagen animada (GIF o WebP) que pasa varias capturas. GitHub no ejecuta scripts, así que no hay carrusel con botones.
   - **Capturas:** hasta tres, una al lado de otra.

   Los archivos van en `docs/images/`, pesan 5 MB o menos y llevan un texto alternativo que dice qué se ve. Los da la persona: la skill no ejecuta el proyecto ni inventa pantallas. Sin archivos, no se pone nada.
6. **Desarrollo:** la tabla de carpetas, las pruebas automáticas en un bloque con un comentario por comando (sin ellas, se enlaza `testing.md`), un enlace a la arquitectura o a lo pendiente y `**Licencia:**` al final. Si hacen falta, frases de una línea que enlazan a otras guías: cómo contribuir, cómo informar de un problema de seguridad o cómo probar algo concreto.
7. **Tablas:** en todas las del README, cada celda es una sola frase, sin pasos, de menos de 30 palabras sin contar el código.
8. **Contenido:** nada más. Cómo actualizar va al final de Instalación; la privacidad, en Seguridad; los límites, las preguntas frecuentes y los detalles, en su documento de `docs/`, enlazado. Tampoco se escribe `Por definir`: lo que falta se quita del README y el resumen lo dice.
9. **Voz:** la de [writing.md](../assets/templates/docs/guidelines/writing.md), en un solo idioma, el del proyecto.

## CHANGELOG

Versiones [SemVer](https://semver.org/lang/es/) y apartados con los nombres de [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/), que van en inglés: `Added`, `Changed`, `Removed`, `Fixed`.

- **En GitHub lo escribe [release-please](catalog.md#release-please)** a partir de los commits: nadie lo edita a mano. Por eso el asunto de cada commit ([git.md](git.md#commits)) se escribe como una línea del CHANGELOG: el efecto para quien usa el proyecto, no el detalle interno.
- **El tipo del commit decide el apartado:** `feat` va a Added, `fix` a Fixed, `perf` y `refactor` a Changed, `revert` a Removed. `docs`, `test`, `ci`, `build` y `chore` no aparecen.
- **Fuera de GitHub** se escribe a mano con el formato Keep a Changelog completo: `## [Unreleased]` arriba, cada versión como `## [X.Y.Z] - AAAA-MM-DD`, y la entrada en el mismo cambio, no al publicar.

## ADR

Un ADR (registro de decisión de arquitectura) explica una decisión difícil de revertir: un framework, una base de datos, una estructura, un contrato público.

- Se escribe cuando se toma la decisión, no después. Si nadie se va a preguntar "¿por qué esto es así?", no hace falta un ADR.
- **Cada lección enlaza la prueba o el eval que impide que vuelva** (apartado Prueba); si no se puede probar, dice `No se puede probar:` y el motivo. `validate.js` avisa si falta o si la ruta no existe.
- El nombre, el estado, los apartados y el índice están en el `README.md` de la carpeta ([plantilla](../assets/templates/docs/adr/README.md)).

## Lecciones

Una lección registra algo no obvio que costó tiempo y puede repetirse: un error que volvió a aparecer, una trampa de una herramienta, una decisión que se descubrió equivocada.

- No se escribe una lección por cada error: solo si alguien la necesitará. Cuándo se registra y cuándo pasa a regla, en [process.md](process.md#aprendizaje).
- El nombre, el estado, los apartados y el índice están en el `README.md` de la carpeta ([plantilla](../assets/templates/docs/lessons/README.md)).

## Especificaciones

Este estándar no dice cómo se especifica ni se planifica un cambio, pero sí dónde queda lo que se escribe:

- **Con agent-skills:** una carpeta por funcionalidad en `docs/specs/<funcionalidad>/`, con `spec.md` (qué debe hacer) y `plan.md` (tareas pequeñas y comprobables, en orden, con casillas `- [ ]`; la funcionalidad completa va en una sola solicitud de cambios). El `README.md` de `docs/specs/` es el índice.
- **Con OpenSpec:** `openspec/`, con su propia estructura. No se mueve.
- **Cada tarea grande enlaza a su issue,** y cada issue a su solicitud de cambios, para seguir el hilo desde el roadmap hasta el código.
- **Una especificación terminada no se borra:** queda con estado `Done`. Si una decisión importa más allá de esa funcionalidad, va además a un ADR.

## Roadmap

`docs/roadmap.md`: hacia dónde va el proyecto, no la lista de tareas. Se crea en repositorios públicos y en proyectos de equipo.

- **Apartados:** Visión, Now, Next, Later y Descartado (con el motivo).
- **Sin fechas,** solo orden de prioridad. Si hace falta una fecha, va en el milestone de GitHub y se enlaza.
- **Los problemas, primero en issues.** Todo problema que no se resuelve en el cambio actual (un error, un punto de la auditoría que no se cumple, una capacidad de prueba que falta, una idea) se evalúa y se registra como issue con su etiqueta y su campo Evaluación. Si se decide resolverlo, entra en Now, Next o Later con el enlace a su issue; si se descarta, el issue se cierra con el motivo y, si es una decisión de rumbo, se anota en Descartado.
- **Probar no es un elemento del roadmap.** Probar un cambio es parte de hacerlo, y una comprobación que se saltó se queda en su solicitud, como riesgo. Solo entra una capacidad de prueba nueva, como una suite de evaluación o una matriz de CI.
- **Cada elemento** enlaza a su issue, y a su milestone o a su especificación si los tiene. Fuera de GitHub, al gestor de issues del servidor.
- **Lo terminado sale** en el mismo cambio que lo cierra; queda registrado en el CHANGELOG.
- Las tareas sueltas, los sprints y las estimaciones no van aquí: son de los issues o de la herramienta del equipo.

## Glosario

`docs/glossary.md`: una fila por término del negocio, con su significado y el nombre exacto que tiene en el código (clase, tabla o campo). Si un término está aquí, se usa siempre con ese nombre, en el código y en los documentos. Se actualiza en el mismo cambio que introduce un término nuevo.

## Guías

`docs/guidelines/` reúne las reglas de este proyecto. No explican teoría: dicen qué se hace aquí, con un ejemplo de qué sí y qué no.

| Guía | Contenido | Cuándo |
|---|---|---|
| `coding.md` | Nombres, errores y lo prohibido | Siempre |
| `security.md` | Secretos, entradas, acceso y datos; el modelo de amenazas si hay datos personales o pagos | Siempre |
| `writing.md` | Voz y forma de los textos: documentos, respuestas del asistente, issues y textos de la interfaz | Siempre |
| `dependencies.md` | Cuándo se añade una dependencia, cómo se elige, cómo se fijan sus versiones y cómo se actualiza | Código |
| `testing.md` | Qué se prueba, tipos de prueba y herramientas | Siempre |
| `git.md` | Ramas, commits, solicitudes, merge y versiones del proyecto ([git.md](git.md) del estándar) | Siempre |
| `api.md` | Rutas, formato de errores, versiones y paginación | Con API |
| `frontend.md` | Componentes, estado, estados de carga y error, rendimiento y compatibilidad | Con interfaz |
| `design.md` | Identidad (tokens), componentes, interacción, accesibilidad y adaptación; los textos, en `writing.md` | Con interfaz |
| `observability.md` | Registros, métricas, alertas y objetivos de servicio | En producción |

- **Se rellenan con lo que el proyecto ya hace.** Lo que no existe queda `Por definir`, nunca inventado.
- **Mandan sobre las skills,** como dice [catalog.md](catalog.md#quién-manda-en-cada-tema).
- **La revisión** de una solicitud de cambios comprueba el cambio contra estas guías.
- **Crecen con el aprendizaje:** una lección que se repite pasa a ser una regla de la guía que corresponda ([process.md](process.md#aprendizaje)).

## Guía de uso

`docs/user-guide.md` explica cómo hacer tareas a quien usa el proyecto desde fuera. Cuándo se crea:

| Proyecto | Guía | Tareas |
|---|---|---|
| Web o aplicación | Siempre | Pasos en pantalla, sin código |
| API | Si la usan otros | Cómo obtener acceso, la primera llamada y las tareas comunes |
| Skill, plugin o CLI | Si no cabe en el README | El comando o la frase que se escribe |
| Librería | Si no cabe en el README | Un ejemplo de código |
| Infraestructura o uso interno | No | Lo cubren los runbooks |

Cada tema tiene un solo dueño, y la guía no repite lo de otro documento: lo enlaza.

| Tema | Dueño |
|---|---|
| Instalar y ejecutar el proyecto | `README.md` |
| Cómo hacer una tarea y resolver sus problemas | `docs/user-guide.md` |
| Rutas, parámetros y errores de una API | `docs/api/openapi.json` |
| Opciones de los comandos | La tabla del README |
| Desplegar, restaurar y otros trabajos de operación | `docs/runbooks/` |
| Cómo contribuir y las reglas del código | `.github/CONTRIBUTING.md` y `docs/guidelines/` |
| Términos del negocio | `docs/glossary.md` |

Sus apartados, en este orden:

| Apartado | Contenido |
|---|---|
| Entrada | Para quién es y qué permite hacer, en una o dos frases |
| Antes de empezar | Dispositivo, navegador, cuenta y permisos que hacen falta |
| Tareas | Un `###` por tarea ("Crear una cuenta"), con pasos numerados, desde dos pasos, y lo que se ve al terminar |
| Problemas frecuentes | Tabla (Aviso, Causa, Solución) con los mensajes reales de la aplicación |
| Ayuda | A quién acudir o dónde reportar un fallo |

- **En proyectos en inglés** los apartados son `Before you start`, `Tasks`, `Troubleshooting` y `Help`; cada tarea termina con "When you finish, …", y la tabla es `Message | Cause | Fix`.
- **Escrita para quien usa:** se le habla de tú. En webs y aplicaciones, los botones y campos van en negrita con su nombre exacto, y no aparecen archivos, rutas de código ni comandos.
- **Sin solapes:** el README dice cómo instalar y ejecutar, y enlaza la guía; la guía dice cómo usar. El enlace es una frase en la sección de uso o de funcionamiento, después del ejemplo y del material visual. Con guía, esa sección no lleva tabla: `Para hacerlo paso a paso, sigue la [guía de uso](docs/user-guide.md).`
- **Nada inventado:** solo las pantallas y los pasos que se ven en el código. Las capturas son opcionales.
- **Al día:** un cambio que modifica lo que la persona ve actualiza la guía en el mismo cambio.
- **Si crece mucho,** pasa a `docs/user-guide/`, con un archivo por tema y su índice en `README.md`.

## Runbooks

Un runbook es un procedimiento que alguien repite a mano. Los habituales tienen nombre fijo y plantilla propia:

| Runbook | Cuándo |
|---|---|
| `deploy.md` | Se despliega; incluye cómo volver atrás |
| `incident-response.md` | Está en producción |
| `restore-backup.md` | Tiene base de datos |
| `rotate-secrets.md` | Usa claves o tokens |
| `release.md` | Publica versiones a mano (sin release-please) |

- El nombre, los apartados, el estado y la fecha `Verified` están en el `README.md` de la carpeta, que es su índice ([plantilla](../assets/templates/docs/runbooks/README.md)).

## Modelo de datos

`docs/data-model.md`, en proyectos con base de datos: un diagrama de entidades y relaciones sacado de los modelos o las migraciones reales, una tabla con cada entidad y su tabla, y las reglas que no se ven en el diagrama (campos únicos, borrados lógicos, datos personales). Se actualiza en el mismo cambio que añade una migración.

## Postmortems

`docs/postmortems/`, en proyectos en producción: un análisis por incidente, `AAAA-MM-DD-titulo.md`, sin buscar culpables. Severidad, duración, cronología, causa de fondo y acciones con responsable. Se escribe después de [incident-response](../assets/templates/docs/runbooks/incident-response.md), y lo que se aprende va también a `docs/lessons/`.

## Arquitectura

`docs/architecture.md` es el mapa del sistema: qué módulos hay, qué hace cada uno y de cuál depende.

- Un diagrama de módulos y dependencias, sacado del código real (los imports), no de cómo debería ser. El asistente lo regenera con [Archify](catalog.md#archify) en el mismo cambio que toca los módulos, y lo enlaza desde este archivo. Si el proyecto no tiene módulos que Archify analice, o Archify no puede ejecutarse, un diagrama Mermaid escrito a mano con el mismo criterio, que en un repositorio sin código muestra cómo se relacionan sus carpetas.
- En GitHub, si el proyecto tiene módulos, el flujo `.github/workflows/architecture.yml` ejecuta el análisis de código de Archify en cada solicitud de cambios y avisa si el código dejó de respetar la arquitectura.
- Una línea por módulo con su responsabilidad.
- Las reglas de dependencia del perfil ([structure.md](structure.md)).
- Se actualiza cuando aparece, desaparece o cambia de dependencias un módulo.

## OpenAPI

Solo en proyectos con API. `docs/api/openapi.json` es el contrato: qué rutas hay, qué reciben, qué devuelven y qué errores dan.

- **Versión OpenAPI 3.1, generada desde el código.** El proyecto tiene un comando que la escribe (`npm run openapi`, `make openapi`…), y el README dice cuál es:

| Framework | Generación |
|---|---|
| FastAPI | `json.dump(app.openapi(), ...)` en un script |
| NestJS | `SwaggerModule.createDocument()` escrito a un archivo |
| Spring Boot | Plugin de springdoc: `./gradlew generateOpenApiDocs` o `mvn verify` |
| ASP.NET Core | Se genera en `dotnet build` con `Microsoft.Extensions.ApiDescription.Server` |
| Express | tsoa (`tsoa spec`) o zod-to-openapi |
| Go | swag (`swag init`), que produce Swagger 2.0 en lugar de OpenAPI 3 |

- **Se mantiene solo.** En GitHub, el flujo `.github/workflows/openapi.yml` lo regenera en cada solicitud de cambios y falla si no coincide con el subido, con el comando para actualizarlo; además, [Spectral](catalog.md#spectral) revisa que esté completo y oasdiff detecta cambios incompatibles. Fuera de GitHub, el asistente lo regenera en el mismo cambio que modifica la API.
- **Cada ruta lleva** un resumen, sus parámetros, el cuerpo de la petición, las respuestas posibles con su código y un ejemplo.
- **Un cambio es incompatible** si quita o renombra una ruta o un campo, vuelve obligatorio algo opcional o cambia un tipo. Se comprueba con [oasdiff](catalog.md#openapi-y-oasdiff) (`oasdiff breaking`) y, si lo es, exige versión mayor y un aviso `BREAKING CHANGE` en el commit ([git.md](git.md#commits)).

## CONTRIBUTING

En `.github/CONTRIBUTING.md`, solo en repositorios públicos: cómo preparar el entorno, cómo ejecutar las pruebas y un resumen de las convenciones de ramas, commits y solicitudes de cambios.

## LICENSE

Todo proyecto que se comparte lleva un archivo `LICENSE` en la raíz. Sin él, nadie tiene permiso legal para usar el código, aunque sea público. Lo elige quien es dueño del proyecto:

| Licencia | Cuándo |
|---|---|
| MIT | Se quiere que cualquiera lo use, también en productos cerrados, con lo mínimo de condiciones |
| Apache-2.0 | Lo mismo que MIT, más protección explícita de patentes. Habitual en empresas |
| GPL-3.0 | Quien distribuya una versión modificada debe publicar su código con la misma licencia |
| Sin licencia | Proyecto privado: todos los derechos reservados |

El texto se copia completo de [choosealicense.com](https://choosealicense.com/), con el año y el titular.

## Código de conducta

Solo en repositorios públicos. `.github/CODE_OF_CONDUCT.md` adopta el [Contributor Covenant](https://www.contributor-covenant.org/), el estándar que reconoce GitHub, y dice a quién escribir para reportar un problema.

## AGENTS.md y CLAUDE.md

`AGENTS.md` es lo que leen los asistentes al empezar: Codex lo lee directamente y Claude Code a través de `CLAUDE.md`, que lo importa con `@AGENTS.md`. Contiene, en pocas líneas, el perfil del proyecto, los comandos para instalar, probar y ejecutar, y un resumen de las convenciones que aplican. Tiene que bastar por sí solo: quien clona el proyecto no tiene por qué tener esta skill instalada.
