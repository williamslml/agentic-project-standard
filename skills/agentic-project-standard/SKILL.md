---
name: agentic-project-standard
description: Aplica a un proyecto un estándar de organización para trabajar con asistentes de IA (estructura por tipo de proyecto, AGENTS.md, ADR, lecciones, runbooks, arquitectura, OpenAPI, nomenclatura de Git, CHANGELOG automático y las herramientas del catálogo); también lo actualiza, lo retira y audita si un proyecto lo cumple. Úsala cuando la persona pida organizar, estandarizar, auditar o preparar un proyecto para Claude Code o Codex, o actualizar o quitar este estándar. No la uses para planificar ni especificar un cambio concreto.
---

# Agentic Project Standard

Aplica el estándar de esta skill a un proyecto: estructura, documentos, convenciones y herramientas, sin tocar el código ni intervenir en cómo trabaja la persona. Todas las rutas son relativas a la carpeta de esta skill.

- El estándar: [standard/structure.md](standard/structure.md), [standard/documents.md](standard/documents.md), [standard/git.md](standard/git.md), [standard/process.md](standard/process.md) y [standard/catalog.md](standard/catalog.md).
- Lo que se copia al proyecto: `templates/`.

## Reglas

1. **Nunca se borra ni se sobrescribe algo que ya existe.** Si un archivo ya está, se deja como está y se dice. `AGENTS.md`, `CLAUDE.md`, `.gitignore` y `.editorconfig` existentes solo reciben lo que les falta.
2. **El código no se mueve.** La estructura del perfil se aplica a lo nuevo.
3. **Se pregunta una sola vez**, con el plan completo a la vista (archivos y herramientas), y se aplica entero. Sin entrevistas.
4. **No se hace commit ni push.** Instalar herramientas sí, pero solo las del plan confirmado.
5. **Nombres de carpetas, archivos y claves en inglés estándar.** El contenido, en el idioma del equipo; si no hay pistas, en el de la persona.
6. **Nada inventado:** los comandos que se escriben son los que existen en el proyecto. Si no se encuentra uno, se escribe `por definir` y se dice.

## Instalar

### 1. Mirar el proyecto, sin ejecutar nada suyo

Leer los manifiestos (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `*.csproj`, `composer.json`, `Gemfile`), la estructura de carpetas, `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/`, el remoto (`git remote -v`), la rama principal y los últimos 20 commits (`git log --oneline -20`) para ver el idioma y la convención que ya se usa.

Decidir:
- **El perfil**, con "Cómo se elige el perfil" de [standard/structure.md](standard/structure.md). En un monorepo, uno por paquete.
- **¿Tiene API?** Rutas HTTP declaradas con un framework (FastAPI, Express, NestJS, Spring, ASP.NET Core, Gin…).
- **¿Es web?** Tiene interfaz que corre en el navegador.
- **¿Está en GitHub?** El remoto apunta a `github.com`.

### 2. Archivos

| Plantilla | Cuándo |
|---|---|
| `AGENTS.md`, `CLAUDE.md`, `.editorconfig`, `docs/adr/`, `docs/lessons/`, `docs/runbooks/`, `docs/architecture.md` | Siempre |
| `CHANGELOG.md` | Solo si no está en GitHub (en GitHub lo crea release-please) |
| `.github/pull_request_template.md`, `.github/dependabot.yml`, `.github/workflows/release-please.yml`, `release-please-config.json`, `.release-please-manifest.json` | Si está en GitHub |
| `.github/workflows/architecture.yml` | Si está en GitHub y el lenguaje lo admite Archify (TypeScript, JavaScript, Python, Java, Go, Rust, C, C++) |
| `.github/workflows/openapi.yml`, `.spectral.yaml` | Si tiene API y está en GitHub |

Además, siempre: un `.gitignore` para el lenguaje y las herramientas que se detectan (dependencias, compilados, `.env`, archivos del sistema y de editores). Si ya existe, solo se añaden las líneas que falten.

Las marcas de las plantillas:

| Marca | De dónde sale |
|---|---|
| `{{PROFILE}}` | El perfil elegido |
| `{{PROFILE_RULE}}` | La etapa 1 y la regla de dependencias del perfil, en dos frases |
| `{{INSTALL_COMMAND}}`, `{{TEST_COMMAND}}`, `{{RUN_COMMAND}}` | Los scripts del manifiesto (`scripts` de `package.json`, `Makefile`, `tox.ini`…) o el README |
| `{{CODE_LOCATION}}`, `{{TEST_LOCATION}}` | Donde ya están el código y las pruebas. Si el código ya está organizado por funcionalidad en otra carpeta (`src/orders/`, `src/users/`), lo nuevo sigue ese patrón para no crear dos ubicaciones. La ruta del perfil (`src/features/`) solo se usa en un proyecto vacío o sin organización por funcionalidad |
| `{{NAMING_LANGUAGE}}` | El idioma en que ya nombra el código; en un proyecto vacío, inglés |
| `{{CONTENT_LANGUAGE}}` | El idioma del README y de los commits; si no hay, el de la persona |
| `{{API_LOCATION}}` | Con API: " Contrato de la API: `docs/api/openapi.json`, generado desde el código con `<comando>`; en GitHub se regenera solo." Sin API: vacío |
| `{{CHANGELOG_RULE}}` | En GitHub: "El CHANGELOG lo escribe release-please desde los commits: el asunto de cada commit es su línea." Fuera de GitHub: "Entrada en `CHANGELOG.md` (Keep a Changelog) en el mismo cambio." |
| `{{TOOLS}}` | Una línea por herramienta instalada: qué es y el comando con el que la instala un compañero |
| `{{DEFAULT_BRANCH}}` | La rama principal (`main`, `master`…) |
| `{{RELEASE_TYPE}}` | El tipo de release-please del lenguaje: `node`, `python`, `go`, `rust`, `java`, `maven`, `php`, `ruby` o, si no encaja, `simple` |
| `{{CURRENT_VERSION}}` | La versión del manifiesto; si no hay, `0.1.0` |
| `{{DEPENDABOT_ECOSYSTEM}}` | El gestor de paquetes: `npm` (también yarn y pnpm), `pip` (también poetry), `uv`, `gomod`, `cargo`, `maven`, `gradle`, `nuget`, `composer`, `bundler` |
| `{{OPENAPI_COMMAND}}` | Los comandos que instalan las dependencias y escriben `docs/api/openapi.json` (tabla de [documents.md](standard/documents.md#openapi)). Si el proyecto no tiene uno, se crea como script del proyecto (`npm run openapi`, `make openapi`) y se dice. Si hace falta otro lenguaje en la CI, se añade su paso `actions/setup-*` antes |
| `{{ARCHIFY_LANGUAGE}}` | `ts` (también JavaScript), `py`, `java`, `go`, `rust`, `c` o `cpp` |

### 3. Herramientas

De [standard/catalog.md](standard/catalog.md), según el proyecto:

| Herramienta | Cuándo | Cómo |
|---|---|---|
| agent-skills | Siempre | Plugin, por persona, en los asistentes que tenga instalados |
| Ponytail | Siempre | Copiar `skills/ponytail/` de su repositorio, con su licencia, a `.claude/skills/ponytail/` y `.agents/skills/ponytail/` |
| Archify | Siempre | Su comando de instalación en el proyecto |
| GitHub CLI | Si está en GitHub y no está instalado | Su instalador del sistema; después, `gh config set telemetry disabled` |
| Modern Web Guidance | Proyectos web | Plugin, por persona |
| frontend-design | Proyectos web | Copiar `skills/frontend-design/` del repositorio de Anthropic, con su licencia, a `.claude/skills/` y `.agents/skills/` |

Las copias se hacen desde un clon temporal (`git clone --depth 1`) que se borra después. En `{{TOOLS}}` se anota el commit del que salió cada copia.

### 4. Mostrar el plan y aplicar

1. **El plan**, en dos tablas:
   - **Archivos:** cada uno con su ruta y si se **crea**, se **completa** o **ya existe y no se toca**.
   - **Herramientas:** cada una con qué hace, su licencia, qué envía fuera y si se instala por persona o en el proyecto.
   Debajo, el perfil elegido con el porqué y los comandos encontrados. Preguntar una vez si se aplica.
2. **Aplicar:**
   - Archivos que no existen: se copian desde `templates/` sustituyendo las marcas.
   - `AGENTS.md`: si no existe, se crea con un título (`# <nombre del proyecto>`) y el bloque. Si existe, el bloque se añade al final.
   - `CLAUDE.md`: si no existe, se crea con `@AGENTS.md`. Si existe y no importa `AGENTS.md`, se añade esa línea al final.
   - `docs/architecture.md`: se genera el diagrama con Archify desde el código real. Si el proyecto está vacío, queda la plantilla.
   - El bloque de `AGENTS.md` y los documentos se traducen al idioma del equipo si no es español. Los nombres estándar (`Status`, `Proposed`, `Added`…) no se traducen.
   - Herramientas: en el orden de la tabla. Si una falla (sin red, sin Node, versión antigua del asistente), se sigue con el resto y se deja su comando en el resumen.
3. **Resumir:**
   - Qué se creó, qué se completó, qué ya existía y qué quedó `por definir`.
   - Qué herramientas se instalaron y cuáles fallaron.
   - En GitHub, los dos ajustes que solo puede hacer la persona: *Settings > Actions > General > Allow GitHub Actions to create and approve pull requests* (para release-please) y *Settings > Advanced Security > Dependabot security updates*.
   - Recordar que nada se ha confirmado en Git.

## Actualizar

Cuando la persona pide actualizar el estándar en un proyecto que ya lo tiene:

1. Comparar el bloque entre `<!-- agentic-project-standard:start -->` y `<!-- agentic-project-standard:end -->` de `AGENTS.md` con `templates/AGENTS.md`, rellenado con los datos actuales del proyecto.
2. Comprobar qué plantillas y herramientas del catálogo faltan o tienen una versión anterior.
3. Mostrar las diferencias, preguntar una vez y aplicar. Solo se reemplaza el contenido del bloque; lo que la persona escribió fuera de él no se toca.

## Retirar

Cuando la persona pide quitar el estándar:

1. Quitar de `AGENTS.md` el bloque entre las dos marcas. Si `AGENTS.md` queda solo con el título, se propone borrarlo.
2. Quitar la línea `@AGENTS.md` de `CLAUDE.md` si la añadió esta skill; si `CLAUDE.md` queda vacío, se propone borrarlo.
3. Proponer borrar los flujos de `.github/workflows/`, `dependabot.yml`, los archivos de release-please, `.spectral.yaml` y las skills copiadas (`ponytail`, `frontend-design`, `archify`).
4. Los documentos (`docs/`, `CHANGELOG.md`, la plantilla de solicitudes de cambios) **no se borran** si tienen contenido del equipo. Si siguen idénticos a la plantilla, se propone borrarlos.
5. Los plugins instalados por persona (agent-skills, Modern Web Guidance) y GitHub CLI no se tocan: se dice cómo quitarlos.
6. Mostrar la lista, preguntar una vez y aplicar.

## Auditar

Cuando la persona pide comprobar si un proyecto cumple el estándar, tenga o no el estándar instalado. **Solo se lee: no se cambia nada ni se ejecuta nada del proyecto.** Se revisa la organización, no la calidad del código.

| Área | Qué se comprueba |
|---|---|
| Estructura | Perfil reconocible; carpetas con los nombres estándar de [standard/structure.md](standard/structure.md#nombres-estándar-de-carpetas); código nuevo fuera de la ubicación de su perfil; dependencias, compilados o `.env` versionados; `.gitignore` y `.editorconfig` |
| Pruebas | Ubicación y nombres según el lenguaje; tipos separados si hay más de uno; comando de pruebas en el README y en `AGENTS.md` ([standard/structure.md](standard/structure.md#pruebas)) |
| Documentos | README con las secciones de [standard/documents.md](standard/documents.md#readme) y comandos que existen; `AGENTS.md` con el bloque; CHANGELOG (o release-please configurado); ADR, lecciones y runbooks en su índice y con estado; runbooks sin comprobar en más de seis meses; `docs/architecture.md` que no coincide con los módulos actuales; en proyectos con API, `docs/api/openapi.json` |
| Git | Últimas 30 ramas y commits frente a [standard/git.md](standard/git.md): formato, asuntos que cuentan el efecto, firmas de IA, mensajes de merge por defecto, tags `vX.Y.Z` |
| Herramientas | Las del catálogo que le corresponden por su tipo: cuáles están y cuáles faltan |

El informe:

1. **Resumen** en una línea: cuántos puntos se cumplen de cuántos.
2. **Una tabla por área**, con cada punto como **Cumple**, **No cumple** o **No aplica**. Cada "No cumple" lleva dónde (archivo o commit) y qué hacer, en una frase.
3. **Las tres correcciones con más impacto**, en orden.
4. Ofrecer instalar o actualizar el estándar para corregir lo que se arregla solo. No aplicar nada sin que la persona lo pida.
