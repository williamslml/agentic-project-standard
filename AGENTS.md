# agentic-project-standard

<!-- agentic-project-standard:start -->
## Organización del proyecto

Perfil: **Librería / SDK**. Solo `skills/agentic-project-standard/` se publica: su `SKILL.md`, el estándar en `standard/` y las plantillas en `templates/`. Las plantillas no citan nada de este repositorio, porque se copian a otros proyectos.

### Comandos

| Para | Comando |
|---|---|
| Instalar dependencias | No tiene: Markdown y un script de Python sin dependencias |
| Ejecutar las pruebas | `python tests/check.py` |
| Ejecutar el proyecto | `claude --plugin-dir .` y, en un proyecto de ejemplo, `/agentic-project-standard:agentic-project-standard` |

### Dónde va cada cosa

- Código nuevo: instrucciones en `skills/agentic-project-standard/SKILL.md`, reglas en `skills/agentic-project-standard/standard/` y archivos que se copian al proyecto en `skills/agentic-project-standard/templates/`.
- Pruebas: `tests/check.py`.
- Decisiones de arquitectura: `docs/adr/NNNN-titulo.md` (contexto, decisión, alternativas, consecuencias) y su línea en `docs/adr/README.md`.
- Lecciones aprendidas: `docs/lessons/titulo.md` y su línea en `docs/lessons/README.md`.
- Procedimientos que se repiten: `docs/runbooks/titulo.md`, con la fecha de la última comprobación.
- Mapa de módulos: `docs/architecture.md`, actualizado en el mismo cambio que añade o quita una pieza.

### Convenciones

- Nombres de carpetas, archivos y claves en inglés estándar; documentos y mensajes en español neutro, sin emojis ni voseo.
- Ramas: `tipo/efecto-corto` en minúsculas y con guiones (`docs/perfil-de-monorepo`, `fix/enlace-roto`).
- Commits: Conventional Commits, `tipo(ámbito): efecto`. El tipo en inglés; el asunto dice qué notará alguien, sin punto final. Un cambio no trivial lleva cuerpo: qué pasaba, qué cambia, qué no cambia y cómo probarlo.
- Sin firmas de asistentes de IA en commits ni en solicitudes de cambios.
- Solicitudes de cambios pequeñas, con la plantilla de `.github/pull_request_template.md`, la CI en verde y una revisión antes del merge.
- Merge con squash; el mensaje sigue el formato de commit; la rama se borra después.
- Versiones SemVer y tag `vX.Y.Z`. El CHANGELOG lo escribe release-please desde los commits: el asunto de cada commit es su línea.

### Cómo trabajar aquí

- Antes de escribir, buscar si ya existe en el estándar o en las plantillas. Solo lo que se pidió, la solución más simple y cambios mínimos.
- Cada cambio, con su prueba. No está terminado hasta que `python tests/check.py` pasa.
- La revisión la hace otra sesión u otra persona que no escribió el cambio.
- No hacer commit, push ni merge sin que la persona lo pida.
- Actualizar en el mismo cambio los documentos que deje incorrectos.

### Herramientas del proyecto

- release-please: escribe el CHANGELOG, la versión y la publicación (`.github/workflows/release-please.yml`).
- Dependabot: mantiene al día las acciones de GitHub (`.github/dependabot.yml`).
- GitHub CLI: `winget install --id GitHub.cli` o `brew install gh`.
<!-- agentic-project-standard:end -->

## Reglas propias de este repositorio

- Este repositorio cumple su propio estándar: un cambio en `standard/` o en `templates/` se aplica también aquí en el mismo cambio.
- Si cambia `SKILL.md` o una plantilla, se prueba la skill en un proyecto de ejemplo con Claude Code y con Codex antes de la solicitud de cambios.
- Cada herramienta del catálogo, con su licencia y lo que envía fuera comprobados en su repositorio, y la fecha de la comprobación.
