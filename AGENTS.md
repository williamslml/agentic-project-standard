# agentic-project-standard

<!-- agentic-project-standard:start -->
## Organización del proyecto

Estándar: agentic-project-standard 0.1.0 <!-- x-release-please-version -->. Perfil: **Librería / SDK**. Se publica como plugin `aps`: los comandos en `skills/`, el estándar y las reglas que comparten en `references/`, y las plantillas en `assets/templates/`. Las plantillas no citan nada de este repositorio, porque se copian a otros proyectos.

### Comandos

| Acción | Comando |
|---|---|
| Ejecutar | `claude --plugin-dir .` |
| Probar | `python tests/check.py` |
| Revisar | `ruff check tests` |
| Formatear | `ruff format tests` |
| Catálogo | `python tests/catalog.py` |

### Dónde va cada cosa

Cada archivo tiene un único sitio. Antes de crear uno, comprueba que encaja aquí; si no encaja en ninguno, pregunta. Nunca dejes borradores, notas ni descargas en el repositorio.

- Código nuevo: cada comando en `skills/<comando>/SKILL.md`, el estándar y las reglas comunes en `references/`, y los archivos que se copian al proyecto en `assets/templates/`.
- Pruebas: `tests/check.py`, y `tests/catalog.py` para el catálogo. Cómo probar la skill en un proyecto: `docs/guidelines/testing.md`.
- Documentación: solo en `docs/`. Las carpetas de documentos que se van sumando (`adr/`, `lessons/`, `specs/`, `runbooks/`, `postmortems/`) tienen en su `README.md` el índice y el formato.
- Reglas del proyecto: `docs/guidelines/`. Léelas antes de escribir código; mandan sobre cualquier skill.
- Términos del negocio: `docs/glossary.md`. Usa siempre esos nombres.
- Decisiones: `docs/adr/`. Especificaciones y planes: `docs/specs/<funcionalidad>/`.
- Mapa de módulos: `docs/architecture.md`, al día en el mismo cambio que añade, quita o cambia las dependencias de un módulo, con la skill `archify` si el proyecto la tiene.
- En la raíz, solo `README.md`, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md` y `LICENSE`, además de la configuración de las herramientas. El roadmap va en `docs/roadmap.md`, y los documentos de la comunidad en `.github/`.

### Convenciones

- Nombres de carpetas de estructura en inglés estándar; nombres de dominio en inglés; documentos y mensajes en español neutro, sin emojis ni voseo.
- Ramas: `tipo/efecto-corto` en minúsculas y con guiones (`feat/exportar-pedidos`, `fix/total-negativo`). Todo cambio empieza en su rama, creada desde la rama principal antes de tocar ningún archivo; nunca se trabaja en la rama principal.
- Commits: Conventional Commits, `tipo(ámbito): efecto`. El tipo en inglés; el asunto dice qué notará alguien, sin punto final. Un cambio no trivial lleva cuerpo: qué pasaba, qué cambia, qué no cambia y cómo probarlo.
- Sin firmas de asistentes de IA en commits ni en solicitudes de cambios: si el asistente añade una (`Co-Authored-By` de un modelo, "Generated with…"), se quita antes de hacer el commit o de abrir la solicitud.
- Una solicitud de cambios por funcionalidad o arreglo completo, no una por cada paso, con su plantilla, la CI en verde y una revisión contra `docs/guidelines/` antes del merge.
- Merge con squash; el mensaje sigue el formato de commit; la rama se borra después.
- Versiones SemVer y tag `vX.Y.Z`, publicadas solo cuando hay algo que entregar y cuando la persona lo decide. El CHANGELOG lo escribe release-please desde los commits, y la versión se sincroniza en `VERSION` y en los manifiestos de los plugins.

### Cómo trabajar aquí

- Antes de empezar, consulta `docs/lessons/` para no repetir un error conocido.
- Antes de escribir código, sigue la skill `ponytail` si el proyecto la tiene, o la misma idea si no: ¿hace falta?, ¿ya existe en el proyecto o en la librería estándar? Solo lo que se pidió, la solución más simple y cambios mínimos, sin recortar validación, errores, seguridad ni accesibilidad.
- Cada cambio, con su prueba. No está terminado hasta que `python tests/check.py` pasa.
- No hagas commit, push ni merge sin que la persona lo pida para ese cambio. Pedir un cambio no autoriza a subirlo: lo haces en local, muestras qué cambió y esperas a que lo apruebe. Cada aprobación vale para una sola acción.
- Actualiza en el mismo cambio los documentos que deje incorrectos.
- Un problema que no se resuelve en el cambio actual se registra como issue con su etiqueta; si se decide resolverlo, entra en `docs/roadmap.md` enlazando su issue.
- Para especificar, planificar, probar, depurar y revisar, usa las skills de agent-skills. En Git, documentos y estructura mandan las reglas de este bloque.

### Aprendizaje

- Registra una lección en `docs/lessons/` cuando un error no era obvio y puede repetirse, o cuando la persona te corrige algo que debías saber.
- Si una lección vuelve a servir en un caso independiente, suma una aparición con su evidencia.
- Con 3 apariciones, propón convertirla en regla de la guía que corresponda o de este bloque. Nunca la apliques sin aprobación.

### Mantener el estándar

- Si un cambio añade una base de datos, una API, una interfaz, un despliegue, un secreto o el paso a producción, propón ejecutar `/aps:update` (en Codex, `$aps:update`), que añade los documentos y herramientas que ahora corresponden.
- Si no tienes la skill, instálala: en Claude Code, `claude plugin marketplace add williamslml/agentic-project-standard` y `claude plugin install aps@agentic-project-standard`; en Codex, `codex plugin marketplace add williamslml/agentic-project-standard` y `codex plugin add aps@agentic-project-standard`.

### Herramientas del proyecto

- release-please: CHANGELOG, versión y publicación (`.github/workflows/release-please.yml`).
- Dependabot: mantiene al día las acciones de GitHub (`.github/dependabot.yml`).
- GitHub CLI: `winget install --id GitHub.cli` o `brew install gh`.
- agent-skills: por persona, `claude plugin marketplace add addyosmani/agent-skills` y `claude plugin install agent-skills@addy-agent-skills` (en Codex, `codex plugin marketplace add addyosmani/agent-skills` y `codex plugin add agent-skills@agent-skills`).
<!-- agentic-project-standard:end -->

## Reglas propias de este repositorio

- Un cambio en `references/` se aplica en el mismo cambio a su traducción en `references/en/`; `tests/check.py` avisa si no coinciden.
- Este repositorio cumple su propio estándar: un cambio en `references/` o en `assets/templates/` se aplica también aquí en el mismo cambio.
- Si cambia un comando, `references/` o una plantilla, se prueba la skill en un proyecto de ejemplo con Claude Code y con Codex antes de la solicitud de cambios.
