# Parts

> Translation of [parts.md](../parts.md). The Spanish version is the reference.

The parts of the standard: every document, folder, configuration file or tool that a command can create, check, review or remove. It is the only list: the commands and the validator read it from here.

## Request

- **The text after the command picks a part:** `/aps:check readme`, `/aps:audit runbooks`, `/aps:update deploy`, `/aps:fix arquitectura`, `/aps:remove ci`. With no text, the command acts on the whole project.
- **Any name of the part works:** the one in the Part column, one in the Also column or the name of its file, even if it is not exact (`readme` or `README.md`, `guía de seguridad` or `security.md`).
- **One file of a part that has several:** if the text names one, only that file is acted on (`contributing` is a file of `comunidad`). The validator is given the name in the Part column or, if a file was asked for, its path.
- **A tool from the [catalog](catalog.md)** is asked for by its name (`/aps:audit ponytail`): it is the `herramientas` part, limited to that tool.
- **If the text matches no part,** the parts are listed and the person is asked which one, without doing anything. If what was asked for is not foreseen in the standard, where it would go or why it is not is explained. The project's code and folders are not a part.

## Commands

| Command | Effect |
|---|---|
| `/aps:update <parte>` | Creates it from its template, if it applies to the project ([files.md](files.md)) or the person asks for it, or brings its form up to date if it already exists. The plan shows only that part and the question is asked once |
| `/aps:check <parte>` | Runs `node <raíz del plugin>/scripts/validate.js <parte> .` and shows what can be measured about it |
| `/aps:audit <parte>` | Reviews it with judgment, according to its class |
| `/aps:fix <parte>` | Fixes what is not met and belongs to the project, not to the standard ([ownership](rules.md#ownership)). The plan shows only that part and the question is asked once |
| `/aps:remove <parte>` | Removes it, according to its class. The plan shows only that part and the question is asked once |

`/aps:init` does not accept a part: it applies the whole standard.

## Classes

| Class | Review | Removal |
|---|---|---|
| Document | Every point of its format in [documents.md](documents.md) and in its template, one per row | Deleting it is proposed if it is still identical to the template; with content from the team, it stays |
| Folder | Its index, the format of each document and the ones missing for the project | Document by document, like the previous class; the index is deleted if the folder ends up empty |
| Configuration | That it exists where it belongs and meets what [files.md](files.md) and [tools.md](tools.md) ask for | Deleting the file is proposed if the standard created it and it is still the same as its template, apart from the project's values; with content from the team, it stays. Nothing is deleted from `.gitignore` or from `.editorconfig`: how to revert what was added is explained |
| Tool | Whether it is installed where it belongs, its version and its licence; for a skill copied into the project, the criterion in [skills in the project](catalog.md#skills-in-the-project) and whether it is also installed as a plugin | Deleting the ones copied into the project is proposed; the ones installed per person are not touched: how to uninstall them is explained |
| Check | It is only measured: it has no file of its own in the project | It is not removed |

## Registry

One row per part. A path that ends in `/` is a folder, with everything it contains. When each file applies to a project is in [files.md](files.md#when-each-one-is-created).

| Part | Also | Path | Class |
|---|---|---|---|
| readme | — | `README.md` | Document |
| agents | claude | `AGENTS.md`, `CLAUDE.md` | Document |
| arquitectura | architecture | `docs/architecture.md` | Document |
| glosario | glossary | `docs/glossary.md` | Document |
| preferencias | preferences | `docs/preferences.md` | Document |
| uso | user-guide | `docs/user-guide.md` | Document |
| roadmap | — | `docs/roadmap.md` | Document |
| datos | modelo de datos, data-model | `docs/data-model.md` | Document |
| changelog | — | `CHANGELOG.md` | Document |
| licencia | license | `LICENSE` | Document |
| adr | decisiones | `docs/adr/` | Folder |
| lecciones | lessons | `docs/lessons/` | Folder |
| guías | guidelines | `docs/guidelines/` | Folder |
| código | coding | `docs/guidelines/coding.md` | Document |
| seguridad | security | `docs/guidelines/security.md` | Document |
| pruebas | testing | `docs/guidelines/testing.md` | Document |
| git | — | `docs/guidelines/git.md` | Document |
| guía del readme | readme-style | `docs/guidelines/readme-style.md` | Document |
| escritura | writing | `docs/guidelines/writing.md` | Document |
| dependencias | dependencies | `docs/guidelines/dependencies.md` | Document |
| api | — | `docs/guidelines/api.md` | Document |
| interfaz | frontend | `docs/guidelines/frontend.md` | Document |
| diseño | design | `docs/guidelines/design.md` | Document |
| observabilidad | observability | `docs/guidelines/observability.md` | Document |
| especificaciones | specs | `docs/specs/` | Folder |
| runbooks | — | `docs/runbooks/` | Folder |
| deploy | despliegue | `docs/runbooks/deploy.md` | Document |
| restore-backup | restaurar copia | `docs/runbooks/restore-backup.md` | Document |
| rotate-secrets | rotar secretos | `docs/runbooks/rotate-secrets.md` | Document |
| incident-response | incidentes | `docs/runbooks/incident-response.md` | Document |
| release | publicar | `docs/runbooks/release.md` | Document |
| postmortems | — | `docs/postmortems/` | Folder |
| openapi | contrato | `docs/api/openapi.json`, `.github/workflows/openapi.yml`, `.spectral.yaml` | Configuration |
| gitignore | — | `.gitignore` | Configuration |
| editorconfig | — | `.editorconfig` | Configuration |
| env | entorno | `.env.example` | Configuration |
| ci | — | `.github/workflows/ci.yml` | Configuration |
| arquitectura-ci | — | `.github/workflows/architecture.yml` | Configuration |
| dependabot | — | `.github/dependabot.yml` | Configuration |
| release-please | versiones | `.github/workflows/release-please.yml`, `release-please-config.json`, `.release-please-manifest.json` | Configuration |
| solicitudes | pull_request_template | `.github/pull_request_template.md` | Configuration |
| reglas-codex | codex | `.codex/rules/git.rules` | Configuration |
| comunidad | community | `.github/CONTRIBUTING.md`, `.github/SECURITY.md`, `.github/CODE_OF_CONDUCT.md`, `.github/CODEOWNERS`, `.github/ISSUE_TEMPLATE/` | Configuration |
| herramientas | tools | `AGENTS.md` | Tool |
| raíz | root | `.` | Check |
| hooks | — | `aps-hooks/errores.log` | Check |
