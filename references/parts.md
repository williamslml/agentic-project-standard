# Partes

Las partes del estándar: cada documento, carpeta, archivo de configuración o herramienta que un comando puede crear, comprobar, revisar o retirar. Es la única lista: los comandos y el validador la leen de aquí.

## Petición

- **El texto que sigue al comando elige una parte:** `/aps:check readme`, `/aps:audit runbooks`, `/aps:update deploy`, `/aps:fix arquitectura`, `/aps:remove ci`. Sin texto, el comando actúa sobre todo el proyecto.
- **Vale cualquier nombre de la parte:** el de la columna Parte, uno de la columna También o el de su archivo, aunque no sea exacto (`readme` o `README.md`, `guía de seguridad` o `security.md`).
- **Un archivo de una parte que tiene varios:** si el texto nombra uno, se actúa solo sobre ese (`contributing` es un archivo de `comunidad`). Al validador se le pasa el nombre de la columna Parte o, si se pidió un archivo, su ruta.
- **Una herramienta del [catálogo](catalog.md)** se pide por su nombre (`/aps:audit ponytail`): es la parte `herramientas`, limitada a ella.
- **Si el texto no corresponde a ninguna parte,** se listan las partes y se pregunta cuál, sin hacer nada. Si lo pedido no está previsto en el estándar, se dice dónde iría o por qué no lo está. El código y las carpetas del proyecto no son una parte.

## Comandos

| Comando | Efecto |
|---|---|
| `/aps:update <parte>` | La crea desde su plantilla, si al proyecto le corresponde ([files.md](files.md)) o la persona la pide, o pone al día su forma si ya existe. El plan muestra solo esa parte y se pregunta una vez |
| `/aps:check <parte>` | Ejecuta `node <raíz del plugin>/scripts/validate.js <parte> .` y muestra lo que se puede medir de ella |
| `/aps:audit <parte>` | La revisa con criterio, según su clase |
| `/aps:fix <parte>` | Corrige lo que no cumple y es del proyecto, no del estándar ([reparto](rules.md#reparto)). El plan muestra solo esa parte y se pregunta una vez |
| `/aps:remove <parte>` | La retira, según su clase. El plan muestra solo esa parte y se pregunta una vez |

`/aps:init` no admite una parte: aplica el estándar entero.

## Clases

| Clase | Revisión | Retirada |
|---|---|---|
| Documento | Todos los puntos de su formato en [documents.md](documents.md) y en su plantilla, uno por fila | Se propone borrarlo si sigue idéntico a la plantilla; con contenido del equipo, se queda |
| Carpeta | Su índice, el formato de cada documento y los que faltan según el proyecto | Documento a documento, como la clase anterior; el índice se borra si la carpeta queda vacía |
| Configuración | Que existe donde le corresponde y cumple lo que piden [files.md](files.md) y [tools.md](tools.md) | Se propone borrar el archivo si lo creó el estándar y sigue igual que su plantilla, salvo los valores del proyecto; con contenido del equipo, se queda. De `.gitignore` y de `.editorconfig` no se borra nada: se dice cómo revertir lo añadido |
| Herramienta | Si está instalada donde corresponde, su versión y su licencia; en una skill copiada al proyecto, el criterio de [skills en el proyecto](catalog.md#skills-en-el-proyecto) y si también está instalada como plugin | Las copiadas al proyecto se propone borrarlas; las instaladas por persona no se tocan: se dice cómo desinstalarlas |
| Comprobación | Solo se mide: no tiene archivo propio en el proyecto | No se retira |

## Registro

Una fila por parte. Una ruta que acaba en `/` es una carpeta, con todo lo que contiene. Cuándo le corresponde cada archivo a un proyecto está en [files.md](files.md#cuándo-se-crea-cada-uno).

| Parte | También | Ruta | Clase |
|---|---|---|---|
| readme | — | `README.md` | Documento |
| agents | claude | `AGENTS.md`, `CLAUDE.md` | Documento |
| arquitectura | architecture | `docs/architecture.md` | Documento |
| glosario | glossary | `docs/glossary.md` | Documento |
| preferencias | preferences | `docs/preferences.md` | Documento |
| uso | user-guide | `docs/user-guide.md` | Documento |
| roadmap | — | `docs/roadmap.md` | Documento |
| datos | modelo de datos, data-model | `docs/data-model.md` | Documento |
| changelog | — | `CHANGELOG.md` | Documento |
| licencia | license | `LICENSE` | Documento |
| adr | decisiones | `docs/adr/` | Carpeta |
| lecciones | lessons | `docs/lessons/` | Carpeta |
| guías | guidelines | `docs/guidelines/` | Carpeta |
| código | coding | `docs/guidelines/coding.md` | Documento |
| seguridad | security | `docs/guidelines/security.md` | Documento |
| pruebas | testing | `docs/guidelines/testing.md` | Documento |
| git | — | `docs/guidelines/git.md` | Documento |
| guía del readme | readme-style | `docs/guidelines/readme-style.md` | Documento |
| escritura | writing | `docs/guidelines/writing.md` | Documento |
| dependencias | dependencies | `docs/guidelines/dependencies.md` | Documento |
| api | — | `docs/guidelines/api.md` | Documento |
| interfaz | frontend | `docs/guidelines/frontend.md` | Documento |
| diseño | design | `docs/guidelines/design.md` | Documento |
| observabilidad | observability | `docs/guidelines/observability.md` | Documento |
| especificaciones | specs | `docs/specs/` | Carpeta |
| runbooks | — | `docs/runbooks/` | Carpeta |
| deploy | despliegue | `docs/runbooks/deploy.md` | Documento |
| restore-backup | restaurar copia | `docs/runbooks/restore-backup.md` | Documento |
| rotate-secrets | rotar secretos | `docs/runbooks/rotate-secrets.md` | Documento |
| incident-response | incidentes | `docs/runbooks/incident-response.md` | Documento |
| release | publicar | `docs/runbooks/release.md` | Documento |
| postmortems | — | `docs/postmortems/` | Carpeta |
| openapi | contrato | `docs/api/openapi.json`, `.github/workflows/openapi.yml`, `.spectral.yaml` | Configuración |
| gitignore | — | `.gitignore` | Configuración |
| editorconfig | — | `.editorconfig` | Configuración |
| env | entorno | `.env.example` | Configuración |
| ci | — | `.github/workflows/ci.yml` | Configuración |
| arquitectura-ci | — | `.github/workflows/architecture.yml` | Configuración |
| dependabot | — | `.github/dependabot.yml` | Configuración |
| release-please | versiones | `.github/workflows/release-please.yml`, `release-please-config.json`, `.release-please-manifest.json` | Configuración |
| solicitudes | pull_request_template | `.github/pull_request_template.md` | Configuración |
| reglas-codex | codex | `.codex/rules/git.rules` | Configuración |
| comunidad | community | `.github/CONTRIBUTING.md`, `.github/SECURITY.md`, `.github/CODE_OF_CONDUCT.md`, `.github/CODEOWNERS`, `.github/ISSUE_TEMPLATE/` | Configuración |
| herramientas | tools | `AGENTS.md` | Herramienta |
| raíz | root | `.` | Comprobación |
| hooks | — | `aps-hooks/errores.log` | Comprobación |
