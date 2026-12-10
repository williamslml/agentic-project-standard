<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-oscuro.svg">
  <img src="assets/logo.svg" alt="agentic-project-standard" width="460">
</picture>

**Un estándar de organización para proyectos que se desarrollan con asistentes de IA.**

*Project organization standard for AI coding agents: AGENTS.md, project structure, ADRs, docs and Git conventions, with curated tools. A skill for Claude Code and Codex.*

<p>
  <img src="https://img.shields.io/badge/licencia-MIT-22c55e?style=for-the-badge" alt="Licencia MIT">
  <img src="https://img.shields.io/badge/idioma-espa%C3%B1ol-f97316?style=for-the-badge" alt="En español">
  <img src="https://img.shields.io/badge/compatibilidad-Claude_Code_y_Codex-0ea5e9?style=for-the-badge" alt="Compatible con Claude Code y Codex">
</p>

[Requisitos](#requisitos) · [Instalación](#instalación) · [Uso](#uso) · [Estándar](#estándar) · [Catálogo](#catálogo) · [Pruebas](#pruebas) · [Estructura](#estructura) · [Contribuciones](#contribuciones) · [Licencia](#licencia)

</div>

---

**agentic-project-standard** define cómo se organiza un proyecto: qué carpetas tiene según su tipo, cómo se completa cada documento, cómo se nombran y se redactan las ramas, los commits y las solicitudes de cambios, y qué herramientas lo mantienen al día. Se aplica a un proyecto nuevo o existente sin mover su código, y no interviene en cómo se pide ni en cómo se planifica el trabajo.

## Requisitos

- Claude Code o Codex.
- Git.
- Node.js, para Archify y las herramientas que se instalan con `npx`.

## Instalación

**Claude Code**, como plugin:

```text
/plugin marketplace add williamslml/agentic-project-standard
/plugin install agentic-project-standard@agentic-project-standard
```

**Codex**, copiando la skill en la carpeta de skills personales:

```bash
git clone https://github.com/williamslml/agentic-project-standard.git
cp -r agentic-project-standard/skills/agentic-project-standard ~/.agents/skills/
```

## Uso

En la carpeta del proyecto, pide al asistente lo que necesites:

| Para | Pide |
|---|---|
| Aplicar el estándar | "Organiza este proyecto con agentic-project-standard" |
| Comprobar si lo cumple | "Audita este proyecto con agentic-project-standard" |
| Ponerlo al día | "Actualiza agentic-project-standard en este proyecto" |
| Quitarlo | "Retira agentic-project-standard de este proyecto" |

También puedes invocarla directamente: `/agentic-project-standard` en Claude Code o `$agentic-project-standard` en Codex.

Antes de escribir nada, el asistente muestra qué archivos va a crear y qué herramientas va a instalar, y pregunta una sola vez. Nunca sobrescribe un archivo, no mueve código y no hace commits.

**Lo que queda en el proyecto:**

| Ruta | Para qué |
|---|---|
| `AGENTS.md` y `CLAUDE.md` | Perfil, comandos, dónde va cada cosa, convenciones y herramientas, para cualquier asistente |
| `docs/adr/`, `docs/lessons/`, `docs/runbooks/` | Decisiones, lecciones y procedimientos, con índice y plantilla |
| `docs/architecture.md` | Mapa de módulos, generado con Archify |
| `docs/api/openapi.json` | Contrato de la API, regenerado solo en la CI (proyectos con API) |
| `.github/` | Plantilla de solicitud de cambios, Dependabot y los flujos de publicación, OpenAPI y arquitectura |
| `.editorconfig` y `.gitignore` | Formato y archivos ignorados según el lenguaje |
| `.claude/skills/` y `.agents/skills/` | Ponytail y, en proyectos web, frontend-design |

## Estándar

| Documento | Qué define |
|---|---|
| [Estructura](skills/agentic-project-standard/standard/structure.md) | Nombres estándar de carpetas, documentos en `docs/`, pruebas por lenguaje y estructura por tipo de proyecto (API, frontend, fullstack, monorepo, librería, datos, móvil e infraestructura) |
| [Documentos](skills/agentic-project-standard/standard/documents.md) | Cómo se completan el README, el CHANGELOG, los ADR, las lecciones, los runbooks, la arquitectura y el contrato OpenAPI |
| [Git](skills/agentic-project-standard/standard/git.md) | Nombres de ramas, mensajes de commit, solicitudes de cambios, merge y versiones |
| [Proceso](skills/agentic-project-standard/standard/process.md) | Qué documento se actualiza en cada momento del desarrollo y con qué herramienta |

## Catálogo

Cada herramienta mantiene un documento del estándar o guía el proceso de desarrollo, funciona en Claude Code y en Codex, y no exige cuenta ni pago. La skill instala las que corresponden según el tipo de proyecto.

| Herramienta | Para qué | Cuándo |
|---|---|---|
| [agent-skills](https://github.com/addyosmani/agent-skills) | Especificar, planificar, probar, depurar y revisar | Siempre |
| [Ponytail](https://github.com/DietrichGebert/ponytail) | Escribir solo el código necesario | Siempre |
| [Archify](https://github.com/tt-a1i/archify) | Diagramas de arquitectura y revisión de desvíos | Siempre |
| [release-please](https://github.com/googleapis/release-please) | CHANGELOG, versión y publicación | En GitHub |
| [Dependabot](https://docs.github.com/en/code-security/dependabot) | Dependencias al día | En GitHub |
| [GitHub CLI](https://github.com/cli/cli) | Solicitudes de cambios y publicaciones desde la terminal | En GitHub |
| [OpenAPI](https://spec.openapis.org/oas/latest.html), [Spectral](https://github.com/stoplightio/spectral) y [oasdiff](https://github.com/oasdiff/oasdiff) | Contrato de la API completo y sin cambios incompatibles | Con API |
| [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) | Buenas prácticas web | Proyectos web |
| [frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | Diseño de interfaces | Proyectos web |

El [catálogo](skills/agentic-project-standard/standard/catalog.md) detalla la licencia de cada una, qué envía fuera, cómo se instala y cómo se retira.

## Pruebas

Con Python 3.11 o superior, sin dependencias:

```bash
python tests/check.py
```

Comprueba los enlaces, la cabecera de la skill, que cada marca de las plantillas esté explicada y el formato de los textos. La CI la ejecuta en cada solicitud de cambios.

## Estructura

| Carpeta | Contenido |
|---|---|
| `skills/agentic-project-standard/` | La skill: `SKILL.md`, el estándar en `standard/` y las plantillas en `templates/` |
| `docs/` | Las decisiones, los procedimientos y la arquitectura de este repositorio |
| `tests/` | La comprobación del repositorio |
| `.claude-plugin/` | El manifiesto para instalarla como plugin de Claude Code |
| `assets/` | El logotipo |

## Contribuciones

Las ideas y los cambios son bienvenidos. Lee [CONTRIBUTING.md](CONTRIBUTING.md) y, para un problema de seguridad, [SECURITY.md](SECURITY.md).

## Licencia

[MIT](LICENSE).
