<!-- agentic-project-standard:start -->
## Organización del proyecto

Estándar: agentic-project-standard 0.1.0. Perfil: **Infraestructura**. Una carpeta por entorno (`envs/staging/`, `envs/prod/`) que usa módulos de `modules/`. Un entorno nunca usa el estado de otro; lo compartido vive en `modules/`.

### Comandos

Todos aceptan `ENV=staging` (por defecto) o `ENV=prod`.

| Acción | Comando |
|---|---|
| Instalar | `make install ENV=staging` |
| Revisar | `make lint ENV=staging` |
| Formatear | `make format` |
| Compilar | `make build ENV=staging` |

Pruebas: por definir (el proyecto aún no tiene archivos `*.tftest.hcl`). Desplegar: [docs/runbooks/deploy.md](docs/runbooks/deploy.md).

### Dónde va cada cosa

Cada archivo tiene un único sitio. Antes de crear uno, comprueba que encaja aquí; si no encaja en ninguno, pregunta. Nunca dejes borradores, notas ni descargas en el repositorio.

- Código nuevo: un entorno en `envs/<entorno>/main.tf`; lo reutilizable, en un módulo de `modules/<módulo>/`.
- Pruebas: por definir; con `terraform test`, junto al módulo en `modules/<módulo>/tests/`.
- Documentación: solo en `docs/`. Cada carpeta tiene en su `README.md` el índice y el formato.
- Reglas del proyecto: `docs/guidelines/`. Léelas antes de escribir código; mandan sobre cualquier skill.
- Términos del negocio: `docs/glossary.md`. Usa siempre esos nombres.
- Decisiones: `docs/adr/`. Especificaciones y planes: `docs/specs/<funcionalidad>/`.
- Mapa de módulos: `docs/architecture.md`, actualizado a mano en el mismo cambio que añade, quita o cambia las dependencias de un módulo (Archify no analiza Terraform).
- En la raíz, solo `README.md`, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md` y `LICENSE`, además de la configuración de las herramientas. El roadmap va en `docs/roadmap.md`, y los documentos de la comunidad en `.github/`.

### Convenciones

- Nombres de carpetas de estructura en inglés estándar; nombres de dominio en inglés; documentos y mensajes en español.
- Ramas: `tipo/efecto-corto` en minúsculas y con guiones (`feat/exportar-pedidos`, `fix/total-negativo`).
- Commits: Conventional Commits, `tipo(ámbito): efecto`. El tipo en inglés; el asunto dice qué notará alguien, sin punto final. Un cambio no trivial lleva cuerpo: qué pasaba, qué cambia, qué no cambia y cómo probarlo.
- Sin firmas de asistentes de IA en commits ni en solicitudes de cambios: si el asistente añade una (`Co-Authored-By` de un modelo, "Generated with…"), se quita antes de hacer el commit o de abrir la solicitud.
- Solicitudes de cambios pequeñas, con su plantilla, la CI en verde y una revisión contra `docs/guidelines/` antes del merge.
- Merge con squash; el mensaje sigue el formato de commit; la rama se borra después.
- Versiones SemVer y tag `vX.Y.Z`. Entrada en `CHANGELOG.md` en el mismo cambio.

### Cómo trabajar aquí

- Antes de empezar, consulta `docs/lessons/` para no repetir un error conocido.
- Antes de escribir código, sigue la skill `ponytail`: ¿hace falta?, ¿ya existe en el proyecto o en la librería estándar? Solo lo que se pidió, la solución más simple y cambios mínimos, sin recortar validación, errores, seguridad ni accesibilidad.
- Cada cambio, con su prueba. Mientras no haya pruebas, no está terminado hasta que `make lint` pasa en cada entorno afectado y `make build` muestra solo los cambios esperados.
- Nunca ejecutes `terraform apply` ni `terraform destroy` sin que la persona lo pida.
- No hagas commit, push ni merge sin que la persona lo pida.
- Actualiza en el mismo cambio los documentos que deje incorrectos.
- Para especificar, planificar, probar, depurar y revisar, usa las skills de agent-skills. En Git, documentos y estructura mandan las reglas de este bloque.

### Aprendizaje

- Registra una lección en `docs/lessons/` cuando un error no era obvio y puede repetirse, o cuando la persona te corrige algo que debías saber.
- Si una lección vuelve a servir en un caso independiente, suma una aparición con su evidencia.
- Con 3 apariciones, propón convertirla en regla de la guía que corresponda o de este bloque. Nunca la apliques sin aprobación.

### Mantener el estándar

- Si un cambio añade una base de datos, una API, una interfaz, un despliegue, un secreto o el paso a producción, propón ejecutar `/aps:update` (en Codex, `$aps:update`), que añade los documentos y herramientas que ahora corresponden.
- Si no tienes la skill, instálala: en Claude Code, `claude plugin marketplace add williamslml/agentic-project-standard` y `claude plugin install aps@agentic-project-standard`; en Codex, `codex plugin marketplace add williamslml/agentic-project-standard` y `codex plugin add aps@agentic-project-standard`.

### Herramientas del proyecto

- Ninguna instalada todavía. Pendiente: copiar la skill `ponytail` a `.claude/skills/` y `.agents/skills/` con `/aps:update` (`$aps:update` en Codex).
<!-- agentic-project-standard:end -->
