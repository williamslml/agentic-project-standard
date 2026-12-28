# agentic-project-standard

<!-- agentic-project-standard:start -->
## Organización del proyecto

Estándar: agentic-project-standard 0.3.0 <!-- x-release-please-version -->. Perfil: **Librería / SDK**. Se publica como plugin `aps`: los comandos en `skills/`, el estándar y las reglas que comparten en `references/`, y las plantillas en `assets/templates/`. Las plantillas no citan nada de este repositorio, porque se copian a otros proyectos.

### Comandos

| Acción | Comando |
|---|---|
| Instalar | `npm ci` |
| Ejecutar | `claude --plugin-dir .` |
| Probar | `python tests/check.py` y `node --test "tests/scripts/*.test.js"` |
| Revisar | `ruff check tests` y `npx eslint .` |
| Formatear | `ruff format tests` y `npx prettier --write .` |
| Catálogo | `python tests/catalog.py` |
| Validar | `node scripts/validate.js todo .` |
| Evaluar | `claude plugin eval . --scaffold --ablation none --runs 1 --trust-plugin --allow-tools Read Glob Grep` |

### Dónde va cada cosa

Cada archivo tiene un único sitio. Antes de crear uno, comprueba que encaja aquí; si no encaja en ninguno, pregunta. Nunca dejes borradores, notas ni descargas en el repositorio.

- Código nuevo: cada comando en `skills/<comando>/SKILL.md`, el estándar y las reglas comunes en `references/`, los archivos que se copian al proyecto en `assets/templates/`, y los filtros en JavaScript en `scripts/` (validador y hooks) con su registro en `hooks/hooks.json`.
- Pruebas: `tests/check.py`, `tests/scripts/` para los filtros en JavaScript, `tests/catalog.py` para el catálogo y `tests/evals/` para los evals. Probar la skill en un proyecto: `docs/guidelines/testing.md`.
- Documentación: solo en `docs/`. Las carpetas de documentos que se van sumando (`adr/`, `lessons/`, `specs/`, `runbooks/`, `postmortems/`) tienen en su `README.md` el índice y el formato.
- Reglas del proyecto: `docs/guidelines/`, con su índice en `README.md`. Lee solo las que nombra tu fila de «Qué leer según la tarea»; mandan sobre cualquier skill.
- Términos del negocio: `docs/glossary.md`. Usa siempre esos nombres.
- Decisiones: `docs/adr/`. Especificaciones y planes: `docs/specs/<funcionalidad>/`.
- Mapa de módulos: `docs/architecture.md`, al día en el mismo cambio que añade, quita o cambia las dependencias de un módulo, con la skill `archify` si el proyecto la tiene.
- En la raíz, solo `README.md`, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md` y `LICENSE`, además de la configuración de las herramientas. El roadmap va en `docs/roadmap.md`, y los documentos de la comunidad en `.github/`.

### Qué leer según la tarea

Lee solo la fila de tu tarea, y el resto cuando la tarea lo pida. Si necesitas leer algo que esta tabla no nombra (otra carpeta, `node_modules`, un lockfile, `dist/`, `examples/` o un archivo enorme), dilo antes de abrirlo.

| Tarea | Lee |
|---|---|
| Cualquier cambio | `docs/preferences.md` y `docs/lessons/README.md` |
| Código nuevo o cambiado | `docs/guidelines/coding.md` y `docs/guidelines/testing.md` |
| Una dependencia nueva | `docs/guidelines/dependencies.md` |
| Git, ramas, commits o solicitudes | `docs/guidelines/git.md` |
| README, documento o respuesta | `docs/guidelines/readme-style.md` y `docs/guidelines/writing.md` |
| Secretos, permisos o datos personales | `docs/guidelines/security.md` |
| Producción, despliegue o incidentes | `docs/runbooks/README.md` |
| Un cambio solo de documentos (nivel orgánico) | `docs/guidelines/writing.md` y el documento que cambia |
| Un cambio de alto riesgo (lista de testing.md) | `docs/guidelines/testing.md` y `docs/guidelines/security.md` |
| Un comando, `references/` o una plantilla | `references/README.md` y `docs/guidelines/writing.md` |
| Un filtro de `scripts/` | `docs/guidelines/coding.md`, `docs/guidelines/security.md` y `docs/architecture.md` |

### Reglas

- Nombres de carpetas de estructura en inglés estándar; nombres de dominio en inglés; documentos y mensajes en español neutro, sin emojis ni voseo.
- Todo cambio empieza en su rama, creada desde la rama principal antes de tocar ningún archivo. Nombres, commits, solicitudes, merge y versiones: `docs/guidelines/git.md`.
- No hagas commit, push, solicitud de cambios ni merge sin que la persona lo pida para ese cambio: lo haces en local, muestras qué cambió y propones en una sola pregunta el commit, el push y la solicitud, nombrando cada uno. La aprobación vale solo para lo que nombraste; el merge se pregunta aparte.
- Sin firmas de asistentes de IA en commits ni en solicitudes (`Co-Authored-By` de un modelo, "Generated with…"): si aparecen, se quitan antes de subir.
- Cada cambio, con su prueba. No está terminado hasta que `python tests/check.py` y `node --test "tests/scripts/*.test.js"` pasan. Cierra diciendo el estado (`docs/guidelines/writing.md`).
- Actualiza en el mismo cambio los documentos que deje incorrectos.
- Antes de escribir código, sigue la skill `ponytail` si el proyecto la tiene: solo lo que se pidió y la solución más simple, sin recortar validación, errores, seguridad ni accesibilidad.
- Antes de empezar, lee `docs/preferences.md`: las preferencias del proyecto, como los modos de ramas y de historial.
- Antes de empezar, consulta el índice de `docs/lessons/` (su `README.md`) y abre solo las lecciones que aplican; cuándo registrar una lección está ahí.
- Un problema, una idea o una herramienta que no se resuelve en el cambio actual se evalúa antes de descartarla o aplazarla: alcance, esfuerzo, riesgo, encaje y motivo. El resultado va en un issue, en su campo Evaluación; si se descarta, el issue se cierra con el motivo, y si se decide resolverlo, entra en `docs/roadmap.md` enlazando su issue.
- La ceremonia sigue el riesgo del cambio (ODD): uno de alto riesgo va en su rama y con la prueba escrita antes; uno solo de documentos no pide prueba nueva ni rama propia. La aprobación nunca se relaja. La lista y los niveles: `docs/guidelines/testing.md`.
- Para especificar, planificar, probar, depurar y revisar, usa las skills de agent-skills. En Git, documentos y estructura mandan estas reglas y `docs/guidelines/`.
- Si un cambio añade una base de datos, una API, una interfaz, un despliegue, un secreto o el paso a producción, propón ejecutar `/aps:update` (en Codex, `$aps:update`).

### Herramientas del proyecto

- release-please: CHANGELOG, versión y publicación (`.github/workflows/release-please.yml`).
- Dependabot: mantiene al día las acciones de GitHub y las dependencias de npm (`.github/dependabot.yml`).
- GitHub CLI: `winget install --id GitHub.cli --source winget` o `brew install gh`.
- agent-skills: por persona, `claude plugin marketplace add addyosmani/agent-skills` y `claude plugin install agent-skills@addy-agent-skills` (en Codex, `codex plugin marketplace add addyosmani/agent-skills` y `codex plugin add agent-skills@agent-skills`).
- Ponytail v5.4.0, en el proyecto: `.claude/skills/ponytail/` y `.agents/skills/ponytail/`, con su licencia. Viene con el repositorio.
- Archify v3.5.0, por persona: cada persona la instala con `/aps:update` en `~/.claude/skills/archify/` y `~/.agents/skills/archify/`. La CI la descarga en `.github/workflows/architecture.yml`.
- aps, este estándar: `claude plugin marketplace add williamslml/agentic-project-standard` y `claude plugin install aps@agentic-project-standard` (en Codex, `codex plugin marketplace add williamslml/agentic-project-standard` y `codex plugin add aps@agentic-project-standard`, y aprobar sus hooks con `/hooks`).
<!-- agentic-project-standard:end -->

## Reglas propias de este repositorio

- Hay una sola persona con permiso de escritura, así que la rama protegida pide 0 aprobaciones. Cuando entre una segunda, `/aps:update` propone subirla a 1.
- Un cambio en `references/` se aplica en el mismo cambio a su traducción en `references/en/`; `tests/check.py` avisa si no coinciden.
- Este repositorio cumple su propio estándar: un cambio en `references/` o en `assets/templates/` se aplica también aquí en el mismo cambio.
- Si cambia un comando, `references/` o una plantilla, se prueba la skill en un proyecto de ejemplo con Claude Code y con Codex antes de la solicitud de cambios.
