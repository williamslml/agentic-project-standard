# Documentos del proyecto

Reglas para todos:

- **Para quien no conoce el código.** Primero qué pasa y qué significa; la jerga se explica o se evita. Frases cortas, listas cuando hay varias ideas, sin relleno ni emojis.
- **Sin referencias que nadie va a seguir:** nada de "ver archivo X" o identificadores de commit en lugar de explicar.
- **Se actualizan en el mismo cambio** que los vuelve incorrectos, no después.
- **Nada se borra por antigüedad:** cambia su estado y su lugar en el índice.

Las plantillas están en `assets/templates/` de esta skill. Cada carpeta de `docs/` lleva en su `README.md` el índice y el formato de sus archivos.

## README

Como los README de [agentic-project-standard](https://github.com/williamslml/agentic-project-standard) y [gtm-tracking-agent](https://github.com/williamslml/gtm-tracking-agent):

1. **Cabecera centrada,** y solo con esto: logotipo o un solo nombre; una frase corta en negrita, de 20 palabras o menos, que dice qué es y qué hace (`Una aplicación de escritorio que…`, `Un estándar de organización para…`); las insignias; el menú, con un enlace por sección; y una línea separadora. Una descripción en otro idioma va en la descripción del repositorio, no aquí.
2. **Instalación:** "Necesitas…" con todos los requisitos en una frase, un bloque con los comandos, o uno por asistente o sistema si cambian, cada uno con una línea que diga para cuál (`bash`, o `powershell` si el proyecto solo funciona en Windows) y, si hacen falta, una o dos frases sobre el primer uso (qué configurar y dónde) y cómo actualizar. Otra forma de instalar, como un botón de despliegue, va en una frase con su botón.
3. **Una o dos secciones sobre el proyecto,** con el nombre que pida su contenido (Uso, Funcionamiento, Seguridad…): un ejemplo real en una o dos frases (o un bloque corto de código, si es una librería o un comando), una tabla de dos columnas con filas del mismo tipo (pantallas, comandos o documentos; o una de comandos, con una columna por asistente o sistema) y, si aporta, una sola frase de cierre, de menos de 30 palabras. En Seguridad, el cierre son los límites y el enlace a los detalles.
4. **Desarrollo:** la tabla de carpetas, las pruebas automáticas en un bloque con un comentario por comando (sin ellas, el bloque se quita y se enlaza `testing.md`), un enlace a la arquitectura o a lo pendiente y `**Licencia:**` al final.

**Tablas cortas:** en todas las del README, cada celda es una sola frase, sin pasos, de menos de 30 palabras sin contar el código; los pasos van al primer uso de Instalación y los detalles a `docs/`.

**Nada más:** tres o cuatro secciones `##` en total: Instalación, una o dos sobre el proyecto y Desarrollo. Lo que no aporta a quien llega por primera vez no va en el README: cómo actualizar va al final de Instalación; la privacidad, en Seguridad; los límites, las preguntas frecuentes y los detalles, en su documento de `docs/`, enlazado. Tampoco se escribe `Por definir`: lo que falta se quita del README y el resumen lo dice.

De tú, en presente, con frases cortas y sin adjetivos de venta ni emojis. Títulos de una palabra. En el idioma del proyecto.

## CHANGELOG

Versiones [SemVer](https://semver.org/lang/es/) y apartados con los nombres de [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/), que van en inglés: `Added`, `Changed`, `Removed`, `Fixed`.

- **En GitHub lo escribe [release-please](catalog.md#release-please)** a partir de los commits: nadie lo edita a mano. Por eso el asunto de cada commit ([git.md](git.md#commits)) se escribe como una línea del CHANGELOG: el efecto para quien usa el proyecto, no el detalle interno.
- **El tipo del commit decide el apartado:** `feat` va a Added, `fix` a Fixed, `perf` y `refactor` a Changed, `revert` a Removed. `docs`, `test`, `ci`, `build` y `chore` no aparecen.
- **Fuera de GitHub** se escribe a mano con el formato Keep a Changelog completo: `## [Unreleased]` arriba, cada versión como `## [X.Y.Z] - AAAA-MM-DD`, y la entrada en el mismo cambio, no al publicar.

## ADR

Un ADR (registro de decisión de arquitectura) explica una decisión difícil de revertir: un framework, una base de datos, una estructura, un contrato público.

- Archivo: `docs/adr/NNNN-titulo-en-kebab-case.md`, numerado desde `0001` y sin reutilizar números.
- Estado: `Proposed`, `Accepted`, `Deprecated` o `Superseded by NNNN`. Un ADR reemplazado no se borra: apunta al que lo reemplaza.
- Secciones: **Contexto** (qué problema había y qué restricciones), **Decisión** (qué se eligió, en una o dos frases), **Alternativas** (qué más se consideró y por qué no), **Consecuencias** (qué se gana, qué se pierde y qué cambia).
- Se escribe cuando se toma la decisión, no después. Si nadie se va a preguntar "¿por qué esto es así?", no hace falta un ADR.
- `docs/adr/README.md` es el índice: una línea por ADR vigente con su enlace, y aparte los reemplazados.

## Lecciones

Una lección registra algo no obvio que costó tiempo y puede repetirse: un error que volvió a aparecer, una trampa de una herramienta, una decisión que se descubrió equivocada.

- Archivo: `docs/lessons/titulo-en-kebab-case.md`.
- Secciones: **Cuándo aplica**, **Problema**, **Solución**, **Evidencia** (dónde se vio: solicitud de cambios o incidente).
- Estado: `Active`, `Adopted` (ya es una regla del proyecto, y se dice cuál) o `Obsolete` (con el motivo).
- `Occurrences`: cuántas veces independientes ha vuelto a servir, con la evidencia de cada una. Con 3 se propone convertirla en regla ([process.md](process.md#aprendizaje)).
- No se escribe una lección por cada error: solo si alguien la necesitará.
- `docs/lessons/README.md` es el índice: las vigentes con sus apariciones, y aparte las adoptadas con el enlace a su regla.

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
- **Los problemas, primero en issues.** Todo problema que no se resuelve en el cambio actual (un error, un punto de la auditoría que no se cumple, una prueba pendiente, una idea) se registra como issue con su etiqueta. Si se decide resolverlo, entra en Now, Next o Later con el enlace a su issue; si se descarta, el issue se cierra con el motivo y, si es una decisión de rumbo, se anota en Descartado.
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
| `security.md` | Secretos, entradas, acceso, dependencias y datos; el modelo de amenazas si hay datos personales o pagos | Siempre |
| `testing.md` | Qué se prueba, tipos de prueba y herramientas | Siempre |
| `git.md` | Ramas, commits, solicitudes, merge y versiones del proyecto ([git.md](git.md) del estándar) | Siempre |
| `api.md` | Rutas, formato de errores, versiones y paginación | Con API |
| `frontend.md` | Componentes, estado, estados de carga y error, rendimiento y compatibilidad | Con interfaz |
| `design.md` | Identidad (tokens), componentes, interacción, textos, accesibilidad y adaptación | Con interfaz |
| `observability.md` | Registros, métricas, alertas y objetivos de servicio | En producción |

- **Se rellenan con lo que el proyecto ya hace.** Lo que no existe queda `Por definir`, nunca inventado.
- **Mandan sobre las skills.** Si una skill propone otra cosa en estos temas, se sigue la guía.
- **La revisión** de una solicitud de cambios comprueba el cambio contra estas guías.
- **Crecen con el aprendizaje:** una lección que se repite pasa a ser una regla de la guía que corresponda ([process.md](process.md#aprendizaje)).

## Runbooks

Un runbook es un procedimiento que alguien repite a mano. Los habituales tienen nombre fijo y plantilla propia:

| Runbook | Cuándo |
|---|---|
| `deploy.md` | Se despliega; incluye cómo volver atrás |
| `incident-response.md` | Está en producción |
| `restore-backup.md` | Tiene base de datos |
| `rotate-secrets.md` | Usa claves o tokens |
| `release.md` | Publica versiones a mano (sin release-please) |

- Uno propio lleva su título en `kebab-case` y sigue el formato del `README.md` de la carpeta.
- Secciones: **Cuándo usarlo**, **Requisitos previos**, **Pasos** (numerados, con los comandos exactos), **Cómo comprobar que salió bien**, **Si algo falla**.
- Lleva su estado y la fecha `Verified` de la última vez que se siguió entero. Si el sistema cambió y nadie lo ha comprobado, su estado pasa a `Needs review`.
- `docs/runbooks/README.md` es el índice.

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
