# Archivos

Qué plantillas se crean según lo detectado, y cómo se rellenan.

## Cuándo se crea cada uno

| Plantilla | Cuándo |
|---|---|
| `AGENTS.md`, `CLAUDE.md`, `README.md`, `.editorconfig`, `docs/architecture.md`, `docs/glossary.md`, `docs/preferences.md`, `docs/adr/`, `docs/lessons/`, `docs/guidelines/README.md`, `readme-style.md`, `docs/guidelines/coding.md`, `security.md`, `testing.md`, `git.md`, `writing.md` | Siempre |
| `docs/guidelines/dependencies.md` | Código |
| `.codex/rules/git.rules` | Siempre: en Codex, pregunta antes de subir. El resumen avisa de confiar en el proyecto y reiniciar Codex |
| `CHANGELOG.md` | Fuera de GitHub (en GitHub lo crea release-please) |
| `.github/pull_request_template.md`, `.github/dependabot.yml`, `.github/workflows/ci.yml` y `release-please.yml`, `release-please-config.json`, `.release-please-manifest.json` | GitHub |
| `.github/workflows/architecture.yml` | GitHub y Módulos |
| `docs/guidelines/api.md`, `.github/workflows/openapi.yml`, `.spectral.yaml` | API (los dos últimos, en GitHub) |
| `docs/guidelines/frontend.md` y `design.md` | Interfaz |
| `docs/user-guide.md` | Interfaz; API que usan otros; o skill, plugin, CLI o librería que no cabe en el README |
| `docs/data-model.md`, `docs/runbooks/restore-backup.md` | Base |
| `docs/runbooks/deploy.md` | Despliegue |
| `.env.example`, `docs/runbooks/rotate-secrets.md` | Secretos |
| `docs/runbooks/incident-response.md`, `docs/postmortems/`, `docs/guidelines/observability.md` | Producción |
| `docs/runbooks/release.md` | Publica versiones a mano |
| `docs/specs/` | Nunca al instalar: se crea con la primera especificación |
| `docs/roadmap.md` | Público o Equipo |
| `.github/CONTRIBUTING.md`, `.github/SECURITY.md`, `.github/CODE_OF_CONDUCT.md`, `.github/CODEOWNERS`, `.github/ISSUE_TEMPLATE/` | Público (los dos últimos, en GitHub) |
| `docs/runbooks/README.md` | Con al menos un runbook |

Además:

- **Un `.gitignore`** con el bloque común y las líneas del lenguaje ([.gitignore](#gitignore)); los archivos de los asistentes que no se suben están en [structure.md](structure.md#archivos-de-los-asistentes).
- **Los comandos estándar que falten** ([structure.md](structure.md#comandos-estándar)) no se crean: se proponen en el resumen con su comando (regla 2 de [rules.md](rules.md)).
- **Una `LICENSE`** si falta en un proyecto que se comparte, elegida por la persona en la misma confirmación.

**No se crea** `docs/README.md` ni ningún archivo fuera del mapa.

**En un Plugin / Skill** ([structure.md](structure.md#cómo-se-elige-el-perfil)) las filas se cumplen como en cualquier proyecto: sin API, interfaz, base ni despliegue, sus documentos no se crean, y tampoco carpetas de código vacías.

- El apartado **Evals** de `testing.md` se deja solo si el proyecto tiene evals, que en un plugin van en `tests/evals/`; si no, se quita.
- Con release-please, cada manifiesto con versión (`.claude-plugin/`, `.codex-plugin/` y `.agents/plugins/`) va en `extra-files`, con `"type": "json"` y su `jsonpath` (`$.version` o `$.plugins[0].version`).

**Las guías** (`docs/guidelines/`) se rellenan con lo que el proyecto ya hace: el framework, la librería de validación, el formato de errores existente, el tema o las variables CSS. Cada apartado sin información queda `Por definir.`

**Marcas de las plantillas:**

| Marca | Origen |
|---|---|
| `{{STANDARD_VERSION}}` | El contenido de `VERSION`, en la raíz del plugin |
| `{{ACTION:<dueño/repositorio>}}` | La acción fijada al commit de su última publicación, con la etiqueta en un comentario (`actions/checkout@<commit> # <etiqueta>`): `gh api repos/<dueño/repositorio>/releases/latest` y `gh api repos/<dueño/repositorio>/git/ref/tags/<etiqueta>` |
| `{{PROFILE}}`, `{{PROFILE_RULE}}` | El perfil, y sus columnas Inicio y Dependencias en dos frases |
| `{{GUIDE_INTRO}}`, `{{GUIDE_NEEDS}}`, `{{GUIDE_HELP}}` | En la guía de uso: para quién es y qué permite hacer, en una o dos frases; lo que la persona necesita (dispositivo, navegador, cuenta, permisos), en una lista; y a quién acudir. Lo que no se sepa, `Por definir` |
| `{{PROBLEM_SEEN}}`, `{{PROBLEM_CAUSE}}`, `{{PROBLEM_FIX}}` | En la guía de uso, una fila por cada mensaje de error o estado vacío que el código muestra: el texto tal cual, su causa y qué hace la persona. Si no hay ninguno, una fila con `Por definir` |
| `{{USER_TASK}}`, `{{TASK_STEPS}}`, `{{TASK_RESULT}}` | En la guía de uso, una sección por tarea que la persona hace en la interfaz: su nombre, los pasos numerados y lo que ve al terminar. Solo lo que se ve en el código; lo que no, `Por definir` |
| `{{INSTALL_COMMAND}}`, `{{RUN_COMMAND}}`, `{{TEST_COMMAND}}`, `{{LINT_COMMAND}}`, `{{FORMAT_COMMAND}}`, `{{BUILD_COMMAND}}` | Los comandos estándar del proyecto. Una fila de la tabla de comandos sin comando se quita. La instalación usa el archivo de bloqueo (`npm ci`, `pnpm install --frozen-lockfile`, `uv sync --locked`) solo si está en el repositorio; si no, el comando normal (`npm install`, `pnpm install`, `uv sync`), y el resumen propone generarlo y subirlo. En la CI, el paso de revisar solo se incluye si el linter tiene su configuración en el repositorio (`eslint.config.js`, `[tool.ruff]`, `.golangci.yml`…) y, si se acaba de instalar, el código lo pasa; si no, se quita y el resumen lo propone. Un paso de la CI sin comando se quita entero, con su nombre. Fuera de la tabla, un comando que falta se escribe `Por definir` y un bloque de código sin comandos se quita |
| `{{COVERAGE_COMMAND}}` | El comando de pruebas con cobertura del lenguaje ([structure.md](structure.md#pruebas)) |
| `{{CODE_LOCATION}}`, `{{TEST_LOCATION}}` | Donde ya están. Si el código se organiza por funcionalidad en otra carpeta (`src/orders/`), lo nuevo sigue ese patrón; `src/features/` solo en un proyecto vacío |
| `{{BRANCH_MODE}}` | `troncal`, `con versiones` o `según modelo` (con su tabla debajo, [git.md](git.md#modelo-de-ramas)): el que elija la persona ([git.md](git.md#metodología)) o el de sus [preferencias](process.md#preferencias); sin ninguno, `troncal` |
| `{{HISTORY_MODE}}` | `por cambio` o `por día`: el que elija la persona ([git.md](git.md#historial)) o, si no dice nada, el de sus [preferencias](process.md#preferencias); sin ninguno, `por cambio`. El plan lo dice en **Avisos** |
| `{{NAMING_LANGUAGE}}`, `{{CONTENT_LANGUAGE}}` | El idioma de los nombres del código y el de los documentos y commits |
| `{{SPECS_LOCATION}}` | `docs/specs/<funcionalidad>/` u `openspec/`, según lo que use el proyecto |
| `{{API_LOCATION}}` | Con API: " Contrato: `docs/api/openapi.json`, generado con `<comando>` en el mismo cambio que modifica la API." Sin API: vacío |
| `{{CHANGELOG_RULE}}` | En GitHub: "El CHANGELOG lo escribe release-please desde los commits." Fuera: "Entrada en `CHANGELOG.md` en el mismo cambio." |
| `{{TOOLS}}` | Un elemento de lista (`- `) por herramienta instalada, con su versión y el comando con el que la instala un compañero; si no hay ninguna, la marca y su línea se quitan (debajo siempre queda la línea de `aps`) |
| `{{DEFAULT_BRANCH}}`, `{{CURRENT_VERSION}}` | La rama principal (con un modelo, la de integración, salvo en release-please, que usa la de producción; la CI corre además en cada permanente) y la última versión publicada; si el proyecto nunca publicó, `0.0.0`, para que la primera sea `0.1.0` |
| `{{RELEASE_TYPE}}` | `node`, `python`, `go`, `rust`, `java`, `maven`, `php`, `ruby` o `simple` (para cualquier otro, como C# o un proyecto sin manifiesto) |
| `{{DEPENDABOT_ECOSYSTEM}}` | `npm`, `pip`, `uv`, `gomod`, `cargo`, `maven`, `gradle`, `nuget`, `composer`, `bundler`, `terraform` o `docker`; si el proyecto no tiene ninguno, se quita esa entrada y queda solo la de `github-actions` |
| `{{OPENAPI_COMMAND}}` | Los comandos que instalan dependencias y escriben `docs/api/openapi.json` ([documents.md](documents.md#openapi)), uno por línea con la sangría del bloque `run: |`. Si no existe, se propone el script en el resumen |
| `{{SPECTRAL_VERSION}}`, `{{OASDIFF_TAG}}` | La última versión publicada de Spectral (`npm view @stoplight/spectral-cli version`) y la última etiqueta de oasdiff (`gh release view --repo oasdiff/oasdiff --json tagName`), consultadas al instalar y al actualizar |
| `{{ARCHIFY_LANGUAGE}}` | `ts` (también para JavaScript), `py`, `java`, `go`, `rust`, `c` o `cpp` |
| `{{ARCHIFY_VERSION}}` | La última etiqueta de Archify (`gh release view --repo tt-a1i/archify --json tagName`), la misma que se anota en `{{TOOLS}}` |
| `{{CI_SETUP}}` | Los pasos `actions/setup-*` del lenguaje, completos (`- name:`, `uses:` y `with:`), fijados como `{{ACTION:...}}` y con la sangría de los demás pasos (seis espacios); si no hacen falta, la marca y su línea en blanco se quitan |
| `{{READING_MAP}}` | Las filas de "Qué leer según la tarea" de `AGENTS.md`, `\| Tarea \| Lee \|`, con las guías que el proyecto tiene: cualquier cambio (`docs/preferences.md` y el índice de `docs/lessons/`), código, dependencia nueva, Git, README, documento o respuesta (la fila del README lleva `readme-style.md` y `writing.md`), secretos, API, interfaz, producción, un cambio solo de documentos (nivel orgánico) y un cambio de alto riesgo. Una fila sin guías se quita, y cada guía del proyecto aparece en alguna fila |
| `{{GUIDES_INDEX}}` | Una fila por guía de `docs/guidelines/README.md`: `\| [coding](coding.md) \| Al escribir o cambiar código \|`, con el patrón de la columna Aplica de `docs/lessons/README.md` |
| `{{PROJECT_NAME}}`, `{{PROJECT_SUMMARY}}` | El nombre y una frase con qué es y para qué sirve, sin adjetivos de venta |
| `{{REQUIREMENTS}}` | Todos los requisitos en una frase: sistema, lenguaje y versión, servicios y cuentas |
| `{{SETUP_COMMANDS}}` | Todos los comandos, en orden, para dejarlo funcionando desde cero: clonar, instalar, configurar y ejecutar |
| `{{USAGE_EXAMPLE}}` | Un ejemplo real de uso en una o dos frases, y qué pasa después |
| `{{SECURITY_PRINCIPLE}}`, `{{SECURITY_DATA}}`, `{{SECURITY_LIMITS}}` | El principio de seguridad en un párrafo, las filas de la tabla Dato y Lugar, y lo que el proyecto **no** hace |
| `{{TEST_COMMANDS}}` | Los comandos de pruebas, uno por línea, cada uno con su comentario (`npm test  # servidor`) |
| `{{LICENSE}}` | La licencia con su enlace (`[MIT](LICENSE)`); sin licencia, la línea se quita |
| `{{STRUCTURE}}`, `{{GLOSSARY}}`, `{{ENTITIES}}`, `{{DESIGN_TOKENS}}`, `{{TESTING_TYPES}}` | Las filas de esas tablas, sacadas del proyecto: carpetas principales, términos del dominio, entidades, tokens de diseño y tipos de prueba |
| `{{RUNBOOKS}}` | Una fila por runbook creado: `\| [deploy](deploy.md) \| Cuándo usarlo \| Nunca \|` |
| `{{ARCHITECTURE_DIAGRAM}}`, `{{MODULES}}` | El diagrama Mermaid de módulos (de Archify, o a mano desde los imports) y una fila por módulo con su responsabilidad |
| `{{DATA_MODEL}}` | Las entidades y relaciones en sintaxis `erDiagram`; sin entidades, se quita el bloque Mermaid entero y queda `Por definir.` |
| `{{ENV_VARIABLES}}` | Por cada variable, una línea de comentario con para qué sirve y debajo `NOMBRE=`, sin valor |
| `{{ROADMAP_VISION}}`, `{{ROADMAP_NOW}}` | La visión del README y los issues abiertos que se trabajan ahora, cada uno con su enlace (y su milestone o especificación si la tienen); si no hay, `Por definir` |
| `{{CODEOWNERS}}`, `{{CONDUCT_CONTACT}}` | Las personas con permiso de escritura en GitHub (`gh api repos/<dueño>/<repo>/collaborators --jq '.[]\|select(.permissions.push)\|.login'`, como `@usuario`), y un contacto de quien mantiene el proyecto; sin contacto, el reporte privado de la pestaña Security |

Al rellenar:

- **Ninguna marca `{{...}}` queda sin sustituir.** Una marca de filas de tabla sin datos se cambia por una fila `Por definir` con tantas celdas como columnas. En el README, la tabla, el bloque o la línea sin datos se quitan (como Pruebas sin comandos).
- **Los comentarios `<!-- -->` se dejan.**
- **En el README** se quitan la sección Seguridad si el proyecto no maneja datos, credenciales ni permisos ni tiene riesgos (y su enlace del menú), y la frase de `.env.example` si no existe. Si el proyecto usa otro archivo de ejemplo, como `.dev.vars.example`, se nombra ese.
- **Un enlace a un archivo que no se crea** se cambia por su nombre sin enlace, como `.env.example` y `rotate-secrets.md` en `security.md`, o `incident-response.md` en `deploy.md`.
- **Las secciones** se eligen del catálogo de `docs/guidelines/readme-style.md`: **Uso** pasa a **Comandos** o **Ejemplos** si el proyecto lo pide, con su enlace del menú cambiado igual.
- **El logotipo**, si el proyecto tiene uno propio, sustituye al título de la cabecera como dice [documents.md](documents.md#readme).
- **`docs/architecture.md`** se genera con Archify, o a mano desde los imports si Archify no puede ejecutarse, avisando de regenerarlo.

## .gitignore

Un solo `.gitignore` en la raíz, con el bloque común de [la plantilla](../assets/templates/.gitignore) y, debajo, las líneas del lenguaje o del perfil.

- **El bloque común** ignora los archivos del sistema, los secretos y las variables de entorno (`.env` y sus variantes, claves y certificados; el ejemplo `.env.example` sí se sube), los ajustes personales de los asistentes y la cobertura. Es la misma lista que los filtros tratan como secretos.
- **Se suben** las skills y los ajustes del equipo (`.claude/skills/`, `.agents/skills/` y `.claude/settings.json`), y nunca se ignora una ruta del [mapa](structure.md#mapa-del-repositorio): `docs/`, `.github/` y los documentos de la raíz.
- **Las líneas del lenguaje o del perfil** se añaden según lo detectado:

| Lenguaje | Líneas |
|---|---|
| JavaScript y TypeScript | `node_modules/` `dist/` `build/` `.next/` `.turbo/` `.eslintcache` |
| Python | `__pycache__/` `.venv/` `venv/` `.pytest_cache/` `.ruff_cache/` `.mypy_cache/` `*.egg-info/` `dist/` `build/` |
| Go | `bin/` `*.test` `*.out` |
| Rust | `target/` |
| Java y Kotlin | `target/` `build/` `.gradle/` `out/` `*.class` |
| C# | `bin/` `obj/` `TestResults/` `*.user` |
| PHP | `vendor/` `.phpunit.cache/` |
| Ruby | `.bundle/` `vendor/bundle/` |
| Infraestructura | `.terraform/` `*.tfstate` `*.tfstate.*` |
| Móvil | `.expo/` `Pods/` `.gradle/` `build/` `*.apk` |
| Datos y ML | `.ipynb_checkpoints/` `mlruns/` `.venv/` |
| Monorepo | `node_modules/` `.turbo/` `.nx/` |

- **Un `.gitignore` que ya existe** solo recibe las líneas que le faltan, las que Git no aplica ya, sin duplicar ni reordenar lo que tiene (regla 1 de [rules.md](rules.md#reglas)).
- **Lo ya subido que ahora se ignora** se avisa en el plan con su comando (`git rm --cached <ruta>`), sin borrarlo del historial.
- **Se comprueba** con `node <raíz del plugin>/scripts/validate.js gitignore .`: secretos y archivos personales ignorados, ninguna ruta del mapa oculta, y nada subido que ahora se ignora.

## README existente

Si el proyecto ya tiene README y no sigue `docs/guidelines/readme-style.md` ni el formato de [documents.md](documents.md#readme), el plan incluye **"README: se reorganiza"**:

- **No se pierde nada útil:** cada dato pasa a la sección del catálogo que le corresponde. Lo repetido se junta, las advertencias de riesgo van a Seguridad y lo que no encaja se dice.
- **No se inventa:** lo que falta no se escribe, y el resumen lo dice.
- **Solo lo que aporta:** lo que no cabe en las secciones del README (límites, preguntas frecuentes, detalles) pasa al documento de `docs/` que ya trate ese tema (la especificación, una guía o un runbook) con un enlace, o se quita si ya está en otro documento. La insignia de agentic-project-standard que dejaron versiones anteriores se quita.
- **Se enseña completo:** el README nuevo se muestra en la misma confirmación única del plan. Si la persona no lo quiere, el README se queda como estaba.

Un README sigue el estándar solo si cumple `readme-style.md` y cada punto de [documents.md](documents.md#readme); lo que se puede medir, con `validate.js readme`. Si los cumple, no se toca. Si falla en uno, aunque el cambio sea pequeño, el plan propone reorganizarlo y lo muestra: nada del README se cambia sin enseñarlo.

## Documentos fuera de lugar

Si un documento existe pero no está donde dice el [mapa](structure.md#mapa-del-repositorio), el plan incluye moverlo, por ejemplo `ROADMAP.md` → `docs/roadmap.md` o `CONTRIBUTING.md` → `.github/CONTRIBUTING.md`:

- **Solo documentos, nunca código.**
- **Con `git mv`,** para conservar su historial, y con el nombre estándar del sitio nuevo.
- **A un sitio que Git no ignore:** antes de mover o crear un documento, `git check-ignore -v <destino>`. Si una línea del `.gitignore` lo cubre, el plan la corrige (por ejemplo, `argoz/` pasa a `/argoz/`) y lo dice en **Avisos**.
- **Se actualizan los enlaces** que apuntaban al sitio anterior, en todo el repositorio.
- **Lo que no encaja en el mapa** (notas, borradores, `TODO.md`, documentos sueltos) no se mueve ni se borra: se enseña en el plan con una propuesta (integrarlo en un documento del estándar, moverlo a su sitio o eliminarlo) y decide la persona: la propuesta se aplica con el *sí* del plan, y la persona puede cambiarla en esa misma respuesta, sin una segunda pregunta.
- **Cada movimiento se muestra** en el plan antes de aplicarlo.

