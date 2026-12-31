<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-oscuro.svg">
  <img src="docs/images/logo.svg" alt="agentic-project-standard" width="460">
</picture>

**Un estándar de organización para proyectos que se desarrollan con asistentes de IA.**

[Instalación](#instalación) · [Comandos](#comandos) · [Documentación](#documentación) · [Desarrollo](#desarrollo) · [English](docs/README.en.md)

</div>

---

## Instalación

Necesitas Claude Code o Codex, Git y Node.js.

En Claude Code:

```text
/plugin marketplace add williamslml/agentic-project-standard
/plugin install aps@agentic-project-standard
```

En Codex:

```bash
codex plugin marketplace add williamslml/agentic-project-standard
codex plugin add aps@agentic-project-standard
```

Después, en Codex, aprueba los filtros del plugin con `/hooks`.

## Comandos

En la carpeta del proyecto, escribe `/aps:init`: el asistente te muestra el plan, te pregunta una vez y organiza el proyecto. Solo `/aps:fix` toca tu código, tras tu sí. Ningún comando sube nada sin tu confirmación.

Con el estándar ya instalado no hace falta un comando para mantenerlo: al empezar la sesión, el asistente [suma lo que falta](references/sync.md) sin plan, en un commit local, y pregunta lo que borra, instala, cambia permisos o publica. En Codex en Windows los filtros no se ejecutan: la versión y los documentos que faltan no se ponen al día solos, así que usa `$aps:update`.

`/aps:prompt` solo redacta: con tu pedido y lo que lee del proyecto, te entrega un prompt para copiar en otra IA o herramienta de specs. Si le dices que es para una sesión que ya trabaja, redacta solo lo que hay que sumar; con varias ideas, las separa en tareas, y en fases si dependen entre sí.

| Acción | Claude | Codex |
|---|---|---|
| Aplicar | `/aps:init` | `$aps:init` |
| Actualizar | `/aps:update` | `$aps:update` |
| Auditar | `/aps:audit` | `$aps:audit` |
| Corregir código y documentos | `/aps:fix` | `$aps:fix` |
| Comprobar en segundos | `/aps:check` | `$aps:check` |
| Retirar | `/aps:remove` | `$aps:remove` |
| Redactar un prompt | `/aps:prompt <pedido>` | `$aps:prompt <pedido>` |
| Unificar commits sin subir, también al pedirlo con tus palabras | `/aps:squash` | `$aps:squash` |
| Solo una parte | `/aps:update deploy`, `/aps:audit readme` | `$aps:update deploy`, `$aps:audit readme` |

El estándar añade solo lo que necesitas hoy, como muestran los [ejemplos](examples), uno por perfil.

## Documentación

| Documento | Contenido |
|---|---|
| [Estructura](references/structure.md) | Mapa del repositorio, carpetas, archivos de los asistentes, secretos, comandos, formateador, contenedores, pruebas y perfiles por tipo de proyecto |
| [Documentos](references/documents.md) | README, CHANGELOG, roadmap, especificaciones, glosario, guías, ADR, lecciones, runbooks, postmortems, arquitectura, modelo de datos, OpenAPI, licencia y código de conducta |
| [Git](references/git.md) | Ramas, commits, solicitudes de cambios, merge, versiones, etiquetas y ajustes del repositorio |
| [Proceso](references/process.md) | Qué se actualiza en cada momento, cómo aprende el proyecto de sus errores y qué se añade cuando crece |
| [Catálogo](references/catalog.md) | agent-skills, Ponytail, Archify, release-please, Dependabot, GitHub CLI, Spectral, oasdiff, Modern Web Guidance y frontend-design: qué hace cada una, su licencia y qué envía fuera |

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `skills/` | Los comandos: `init`, `update`, `check`, `audit`, `fix`, `remove`, `prompt` y `squash` |
| `references/` | El estándar y las reglas que comparten los comandos, con su traducción al inglés en `references/en/` |
| `assets/templates/` | Las plantillas que se copian a cada proyecto |
| `scripts/` y `hooks/` | Los filtros en JavaScript: el validador de cada paso y los hooks de Claude Code y Codex |
| `examples/` | Un proyecto por perfil con el estándar aplicado por `/aps:init` |
| `docs/` | Decisiones, lecciones, guías, roadmap y arquitectura de este repositorio |
| `tests/` | Las comprobaciones del repositorio y del catálogo, y los casos de evaluación de la skill |

Pruebas, con Python 3.11 o superior, [Ruff](https://docs.astral.sh/ruff/) y Node.js 20.19 o superior:

```bash
python tests/check.py                    # enlaces, comandos, plantillas y formato
ruff check tests                         # estilo del código de las comprobaciones
ruff format --check tests                # formato del código de las comprobaciones
npm ci && npx eslint .                   # estilo de los filtros en JavaScript
npx prettier --check .                   # formato de los filtros en JavaScript
node --test "tests/scripts/*.test.js"    # validador y hooks
```

La comprobación del catálogo, `tests/catalog.py`, usa un token opcional de GitHub: los detalles están en [.env.example](.env.example).

Cómo probar la skill en un proyecto: [testing.md](docs/guidelines/testing.md#prueba-real). Para entender cómo está construido, empieza por [architecture.md](docs/architecture.md); lo pendiente está en [roadmap.md](docs/roadmap.md).

Para proponer un cambio, lee [CONTRIBUTING.md](.github/CONTRIBUTING.md); para un problema de seguridad, [SECURITY.md](.github/SECURITY.md).

**Licencia:** [MIT](LICENSE).
