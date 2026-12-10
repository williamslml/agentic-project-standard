# Documentos del proyecto

Reglas para todos:

- **Para quien no conoce el código.** Primero qué pasa y qué significa; la jerga se explica o se evita. Frases cortas, listas cuando hay varias ideas, sin relleno ni emojis.
- **Sin referencias que nadie va a seguir:** nada de "ver archivo X" o identificadores de commit en lugar de explicar.
- **Se actualizan en el mismo cambio** que los vuelve incorrectos, no después.
- **Nada se borra por antigüedad:** cambia su estado y su lugar en el índice.

Las plantillas están en `templates/` de esta skill.

## README

Lo primero que lee cualquiera. Secciones, en este orden:

1. **Título y una frase** que diga qué es y para qué sirve.
2. **Requisitos:** lenguaje, versiones y servicios necesarios.
3. **Instalación:** los comandos exactos, que se puedan copiar.
4. **Uso:** el caso más común, con un ejemplo que funcione.
5. **Pruebas:** el comando real para ejecutarlas.
6. **Estructura:** una línea por carpeta principal.
7. **Contribuir:** enlace a `CONTRIBUTING.md`, si existe.
8. **Licencia.**

Se actualiza cuando cambia cómo se instala, se usa o se prueba el proyecto. Si un paso del README deja de funcionar, se corrige en el mismo cambio que lo rompió.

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
- No se escribe una lección por cada error: solo si alguien la necesitará.
- `docs/lessons/README.md` es el índice de las vigentes.

## Runbooks

Un runbook es un procedimiento que alguien repite a mano: desplegar, restaurar una copia de seguridad, rotar una clave.

- Archivo: `docs/runbooks/titulo-en-kebab-case.md`.
- Secciones: **Cuándo usarlo**, **Requisitos previos**, **Pasos** (numerados, con los comandos exactos), **Cómo comprobar que salió bien**, **Si algo falla**.
- Lleva `Last verified: AAAA-MM-DD`. Si el sistema cambió y nadie lo ha comprobado, su estado pasa a `Needs review`.
- `docs/runbooks/README.md` es el índice.

## Arquitectura

`docs/architecture.md` es el mapa del sistema: qué módulos hay, qué hace cada uno y de cuál depende.

- Un diagrama de módulos y dependencias, sacado del código real (los imports), no de cómo debería ser. El asistente lo regenera con [Archify](catalog.md#archify) en el mismo cambio que toca los módulos, y lo enlaza desde este archivo; sin Archify, un diagrama Mermaid escrito a mano con el mismo criterio.
- En GitHub, el flujo `.github/workflows/architecture.yml` ejecuta el análisis de código de Archify en cada solicitud de cambios y avisa si el código dejó de respetar la arquitectura.
- Una línea por módulo con su responsabilidad.
- Las reglas de dependencia del perfil ([structure.md](structure.md)).
- Se actualiza cuando aparece, desaparece o cambia de dependencias un módulo.

## OpenAPI

Solo en proyectos con API. `docs/api/openapi.json` es el contrato: qué rutas hay, qué reciben, qué devuelven y qué errores dan.

- **Versión OpenAPI 3.1, generada desde el código.** El proyecto tiene un comando que la escribe (`npm run openapi`, `make openapi`…), y el README dice cuál es:

| Framework | Cómo se genera |
|---|---|
| FastAPI | `json.dump(app.openapi(), ...)` en un script |
| NestJS | `SwaggerModule.createDocument()` escrito a un archivo |
| Spring Boot | Plugin de springdoc: `./gradlew generateOpenApiDocs` o `mvn verify` |
| ASP.NET Core | Se genera en `dotnet build` con `Microsoft.Extensions.ApiDescription.Server` |
| Express | tsoa (`tsoa spec`) o zod-to-openapi |
| Go | swag (`swag init`), que produce Swagger 2.0 en lugar de OpenAPI 3 |

- **Se mantiene solo.** En GitHub, el flujo `.github/workflows/openapi.yml` lo regenera en cada solicitud de cambios y sube el resultado a esa misma rama; además, [Spectral](catalog.md#spectral) revisa que esté completo y oasdiff detecta cambios incompatibles. Fuera de GitHub, el asistente lo regenera en el mismo cambio que modifica la API.
- **Cada ruta lleva** un resumen, sus parámetros, el cuerpo de la petición, las respuestas posibles con su código y un ejemplo.
- **Un cambio es incompatible** si quita o renombra una ruta o un campo, vuelve obligatorio algo opcional o cambia un tipo. Se comprueba con [oasdiff](catalog.md#openapi-y-oasdiff) (`oasdiff breaking`) y, si lo es, exige versión mayor y un aviso `BREAKING CHANGE` en el commit ([git.md](git.md#commits)).

## CONTRIBUTING

Solo si el proyecto acepta cambios de otras personas: cómo preparar el entorno, cómo ejecutar las pruebas y el enlace a [git.md](git.md) para ramas, commits y solicitudes de cambios.

## AGENTS.md y CLAUDE.md

`AGENTS.md` es lo que leen los asistentes al empezar: Codex lo lee directamente y Claude Code a través de `CLAUDE.md`, que lo importa con `@AGENTS.md`. Contiene, en pocas líneas, el perfil del proyecto, los comandos para instalar, probar y ejecutar, y un resumen de las convenciones que aplican. Tiene que bastar por sí solo: quien clona el proyecto no tiene por qué tener esta skill instalada.
