# Catálogo

Las herramientas que forman parte de la metodología: cada una mantiene un documento del estándar o guía el proceso de desarrollo del proyecto. Lo que solo optimiza al asistente en la máquina de cada persona (resumir comandos, navegar símbolos, consultar documentación externa) queda fuera. La skill las instala dentro del plan que la persona confirma una sola vez. Cada una cubre una necesidad distinta: ninguna duplica a otra ni al estándar.

Licencias y datos que envía cada herramienta, comprobados el 2026-12-09 en su repositorio oficial.

**Siempre la última versión:** la skill la consulta al instalar o actualizar y la anota en el proyecto ([tools.md](tools.md#instalación)). Las acciones de GitHub de las plantillas se fijan al commit de su última versión, y Dependabot las mantiene al día.

| Herramienta | Necesidad | Cuándo | Licencia | Red |
|---|---|---|---|---|
| [agent-skills](#agent-skills) | Proceso de desarrollo | Siempre | MIT | Nada |
| [Archify](#archify) | Diagramas de arquitectura | Proyectos con módulos | Apache-2.0 | Una comprobación diaria de actualizaciones, que se apaga |
| [GitHub CLI](#github-cli) | GitHub desde la terminal | Si el proyecto está en GitHub | MIT | Estadísticas de uso, que se apagan |
| [OpenAPI y oasdiff](#openapi-y-oasdiff) | Contrato de la API | Proyectos con API | Apache-2.0 | Nada |
| [Modern Web Guidance](#modern-web-guidance) | Buenas prácticas web | Proyectos web | Apache-2.0 y CC-BY 4.0 | Estadísticas de uso, que se apagan |
| [frontend-design](#frontend-design) | Diseño de interfaces | Proyectos web | Apache-2.0 | Nada |
| [Ponytail](#ponytail) | Escribir solo el código necesario | Proyectos con código | MIT | Nada |
| [release-please](#release-please) | CHANGELOG, versión y publicación | Si el proyecto está en GitHub | Apache-2.0 | Nada fuera de GitHub |
| [Dependabot](#dependabot) | Dependencias al día | Si el proyecto está en GitHub | Servicio de GitHub | Nada fuera de GitHub |
| [Spectral](#spectral) | Contrato de la API completo | Proyectos con API | Apache-2.0 | Estadísticas al instalar por npm, que se apagan |

**Obligatorias según el proyecto.** Las de **Siempre** se instalan en todo proyecto. Las demás son igual de obligatorias cuando el proyecto cumple su condición ([rasgos de detección](rules.md#detectar)); si no la cumple, no se instalan y la auditoría las marca como *No aplica*. Un repositorio de documentación o de configuración, por ejemplo, no recibe Ponytail ni Archify.

## Quién manda en cada tema

- **Ramas, commits, solicitudes de cambios, versiones, documentos, ADR, estructura y `AGENTS.md`:** este estándar. Si una skill de agent-skills (`git-workflow-and-versioning`, `documentation-and-adrs`, `context-engineering`) propone otra cosa en estos temas, se sigue el estándar.
- **Especificar, planificar, construir, probar, depurar y revisar:** agent-skills. El estándar no entra ahí.
- **Diagrama de `docs/architecture.md`:** Archify.
- **Buenas prácticas de la plataforma web** (accesibilidad, rendimiento, compatibilidad): Modern Web Guidance. **Criterio visual de las interfaces:** frontend-design.
- **Contrato de la API:** OpenAPI; Spectral revisa que esté completo y oasdiff, que no rompa a nadie.
- **Escribir solo lo necesario mientras se programa:** Ponytail. **Simplificar después:** `code-simplification` de agent-skills.
- **CHANGELOG, versión y tag:** release-please, a partir de los commits.

## Skills en el proyecto

Una skill se versiona en el proyecto, en `.claude/skills/` y `.agents/skills/`, solo si cumple las cuatro condiciones; si no, va por persona (como Archify).

- **Solo texto:** Markdown, JSON o YAML y su licencia; ningún archivo que se ejecute.
- **Pequeña:** menos de 100 KB la carpeta entera.
- **Con su licencia,** copiada junto a ella.
- **Con su versión anotada** en "Herramientas del proyecto" de `AGENTS.md`, o su fecha si el repositorio no publica versiones.

`/aps:update` compara esa versión con la última publicada y propone sustituir la carpeta entera. `/aps:audit` la mide con `scripts/validate.js herramientas`: versión, licencia, que no ejecute código ni pese de más, y si la misma skill también está instalada como plugin (se avisa de la copia duplicada, que se permite).

## agent-skills

[addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) · MIT. Skills para cada etapa del desarrollo: definir, planificar, construir, verificar, revisar y entregar.

| Asistente | Instalación |
|---|---|
| Claude Code | `claude plugin marketplace add addyosmani/agent-skills` y `claude plugin install agent-skills@addy-agent-skills` |
| Codex 0.122 o superior | `codex plugin marketplace add addyosmani/agent-skills` y `codex plugin add agent-skills@agent-skills` |

- Requiere Git. El marketplace clona por SSH; sin claves SSH: `git config --global url."https://github.com/".insteadOf git@github.com:`.
- Trae scripts de hooks en bash, que pueden no funcionar en Windows sin Git Bash.

## Archify

[tt-a1i/archify](https://github.com/tt-a1i/archify) · Apache-2.0. Skill que genera diagramas de arquitectura desde el código. El asistente la usa para mantener `docs/architecture.md`, y su análisis de código, que no necesita asistente, revisa en la CI que el código siga respetando la arquitectura.

- **Instalación por persona:** se copia la carpeta `archify/` de su última publicación (`git clone --depth 1 --branch <última etiqueta> https://github.com/tt-a1i/archify.git`), con su licencia, a `~/.claude/skills/archify/` y a `~/.agents/skills/archify/`. Necesita Node.js. No se copia al proyecto, porque pesa unos 26 MB y 670 archivos; `AGENTS.md` anota la versión y cómo instalarla.
- **En la CI:** el flujo `architecture.yml` la descarga en la versión anotada, fuera del proyecto, en cada ejecución. `/aps:update` sube esa versión.
- **Red:** comprueba actualizaciones una vez al día; solo avisa, no descarga nada. Se apaga con `ARCHIFY_UPDATE_CHECK_DISABLED=1`.
- **Retirar:** borrar `archify` de `~/.claude/skills/` y `~/.agents/skills/`, y el flujo `architecture.yml`.

## GitHub CLI

[cli/cli](https://github.com/cli/cli) · MIT. Solicitudes de cambios, issues y CI desde la terminal, sin un servidor MCP que gaste contexto.

- **Instalación:** Windows `winget install --id GitHub.cli --source winget`; macOS `brew install gh`; Linux, los repositorios oficiales apt o rpm. Después, `gh auth login` y `gh config set telemetry disabled`.
- **Red:** envía estadísticas de uso por defecto; `gh config set telemetry disabled` las apaga.
- **Retirar:** `winget uninstall --id GitHub.cli` o `brew uninstall gh`.

## OpenAPI y oasdiff

[oasdiff](https://github.com/oasdiff/oasdiff) · Apache-2.0. Compara dos versiones del contrato y dice qué cambios son incompatibles. [OpenAPI](https://spec.openapis.org/oas/latest.html) es el formato del contrato de la API, en `docs/api/openapi.json` ([documents.md](documents.md#openapi)).

- **Instalación local:** macOS y Linux `brew install oasdiff`; Windows, el binario de su última publicación; con Go, `go install github.com/oasdiff/oasdiff@latest`.
- **Uso:** `oasdiff breaking <contrato-anterior> docs/api/openapi.json --fail-on ERR`. En la CI se descarga su último binario con `gh release download`.
- **Red:** el programa no envía nada. No se usa su servidor MCP alojado, que sí envía el contrato a su servicio.

## Modern Web Guidance

[GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) · código Apache-2.0, guías CC-BY 4.0. Buenas prácticas de frontend, accesibilidad, rendimiento y compatibilidad de navegadores.

| Asistente | Instalación |
|---|---|
| Claude Code | `claude plugin marketplace add GoogleChrome/modern-web-guidance` y `claude plugin install modern-web-guidance@googlechrome` |
| Codex | `codex plugin marketplace add GoogleChrome/modern-web-guidance` y `codex plugin add modern-web-guidance@googlechrome` |

- Necesita Node.js 22 o superior.
- **Red:** envía estadísticas anónimas; `DISABLE_TELEMETRY=1` las apaga.

## frontend-design

[anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design) · Apache-2.0 · actualizada el 2026-09-03. Skill de Anthropic para diseñar interfaces con criterio visual propio, en lugar del aspecto genérico.

- Es solo Markdown: no ejecuta nada ni envía nada fuera.
- **Instalación en el proyecto:** se copia la carpeta `skills/frontend-design/` de la rama principal del repositorio de Anthropic, que no publica versiones, con su `LICENSE.txt`, a `.claude/skills/frontend-design/` y a `.agents/skills/frontend-design/`. Así funciona igual en Claude Code y en Codex, y todo el equipo la tiene al clonar.
- En Claude Code también existe como plugin: `claude plugin install frontend-design@claude-plugins-official`.
- **Retirar:** borrar las dos carpetas.

## Ponytail

[DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) · MIT. Antes de escribir código, el asistente sube una escalera: ¿hace falta?, ¿ya existe en el proyecto?, ¿lo da la librería estándar o la plataforma?, ¿una dependencia? Solo al final, el código mínimo con su prueba. No recorta validación, manejo de errores, seguridad ni accesibilidad.

- **Se usa solo su skill, sin el plugin.** Se copia la carpeta `skills/ponytail/` de su última publicación, con la licencia del repositorio, a `.claude/skills/ponytail/` y a `.agents/skills/ponytail/`. Así no ejecuta nada, funciona igual en Claude Code y en Codex, y todo el equipo la tiene al clonar.
- **Resultados declarados por su autor:** 53 % menos código y 26 % menos coste en 39 tareas con 5 ejecuciones cada una, sin comprobación independiente.
- **Retirar:** borrar las dos carpetas.

## release-please

[googleapis/release-please](https://github.com/googleapis/release-please) · Apache-2.0. Mantiene abierta una solicitud de cambios de publicación a partir de los commits con Conventional Commits; al fusionarla escribe el `CHANGELOG.md`, sube la versión, crea el tag `vX.Y.Z` y la publicación en GitHub.

- **Archivos:** `.github/workflows/release-please.yml`, `release-please-config.json` y `.release-please-manifest.json` (plantillas en `assets/templates/`).
- **Apartados del CHANGELOG:** los que dice [documents.md](documents.md#changelog) según el tipo de cada commit.
- **Solo usa el `GITHUB_TOKEN` de Actions.** Necesita el ajuste de GitHub que permite a las acciones crear solicitudes ([tools.md](tools.md#instalación)). Las solicitudes que abre con ese token no lanzan otros flujos de CI.
- **Retirar:** borrar los tres archivos.

## Dependabot

[Dependabot](https://docs.github.com/en/code-security/dependabot) · servicio de GitHub. Abre solicitudes de cambios cuando una dependencia tiene una versión nueva, agrupadas una vez por semana.

- **Archivo:** `.github/dependabot.yml`, con el gestor de paquetes del proyecto y `github-actions`.
- **No gasta minutos de Actions** en los ejecutores estándar.
- **Las actualizaciones de seguridad** no van en el archivo: la skill las activa como ajuste de GitHub ([tools.md](tools.md#instalación)).
- **Retirar:** borrar el archivo.

## Spectral

[stoplightio/spectral](https://github.com/stoplightio/spectral) · Apache-2.0. Revisa que el contrato OpenAPI esté completo: descripciones, ejemplos y respuestas de error.

- **Archivo:** `.spectral.yaml` con `extends: ["spectral:oas"]`. Se ejecuta en la CI con `npx @stoplight/spectral-cli lint docs/api/openapi.json`; necesita Node.js 22 o superior.
- **Red:** su dependencia Scarf puede enviar estadísticas al instalarse; `SCARF_NO_ANALYTICS=true` lo evita.

## Revisadas y fuera

| Herramienta | Motivo |
|---|---|
| RTK, Serena, Context7 | Optimizan al asistente en la máquina de cada persona, no el proyecto |
| Caveman | La parte de respuestas cortas se pide como preferencia de respuestas ([process.md](process.md#preferencias)), sin instalar nada; el resto (proxy local, estadísticas de uso por defecto, cuenta para su modo automático) rompe el [ADR 0003](../docs/adr/0003-catalogo-una-herramienta-por-necesidad.md). Revisada el 2026-12-17; se reevalúa el 2027-06-17 |
| BMAD-METHOD, AWS AI-DLC | Flujos completos que duplican a agent-skills y escriben carpetas propias fuera del mapa (`_bmad/`, `aidlc/`). Revisadas el 2026-12-17 en sus repositorios oficiales; si un equipo las usa, es por persona y el estándar sigue mandando en ramas, commits y documentos |
| Plugin de Ponytail | Instala hooks de Node y escribe en la carpeta personal; se usa solo su skill |
| skill-creator | Depende de funciones exclusivas de Claude Code; Codex trae el suyo |
| Ralph loop | Solo Claude Code, sin límite de vueltas por defecto; Codex tiene `/goal` |
| Playwright, Chrome DevTools | Son herramientas de pruebas, terreno de agent-skills |
