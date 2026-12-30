# Herramientas

Las herramientas del [catálogo](catalog.md), los ajustes de GitHub y los monorepos.

## Instalación

Qué herramienta se instala, cuándo, dónde y cómo está en el [catálogo](catalog.md), una sección por herramienta. Aquí, cómo se detecta lo que ya hay, qué versión se instala y cómo se comprueba.

- **Lo que ya está instalado se actualiza, no se reinstala.** Antes del plan se mira cada herramienta:
  - Plugins por persona: `claude plugin list --json` y `codex plugin list`. Si está, se actualiza con `claude plugin update <plugin>` o, en Codex, con `codex plugin marketplace upgrade` y `codex plugin add <plugin>` de nuevo.
  - Skills copiadas: la carpeta en `.claude/skills/` y `.agents/skills/` (Archify, en `~/.claude/skills/` y `~/.agents/skills/`, con su versión en `skill-release.json`) y su versión anotada en `AGENTS.md`. Si es anterior a la última, se sustituye la carpeta entera por la nueva; si no hay versión anotada, se compara con la última y se anota.
  - GitHub CLI: `gh --version`; si está, no se toca.
  - Cada herramienta queda en uno de tres estados: al día (no se toca), se actualiza (de qué versión a cuál) o se instala.
  - Salvo Archify, si una skill del catálogo ya está instalada en la carpeta personal (`~/.claude/skills/`, `~/.agents/skills/`) o como plugin, se copia igualmente al proyecto para que el equipo la tenga, y el plan avisa de que existen las dos.
- **Siempre la última versión,** consultada en el momento (`gh release view --repo <dueño/repositorio> --json tagName`, o `git ls-remote --tags` si la API no responde); se anota en `{{TOOLS}}`.
- **Sin red,** no se escribe ninguna versión de memoria: se crea todo lo que no depende de una versión, y los flujos y las copias de skills quedan en el resumen como pendientes de `/aps:update` (`$aps:update` en Codex) con conexión.
- **Las carpetas de skills están protegidas:** Claude Code pide permiso para escribir en `.claude/` y Codex en `.agents/`. El plan lo avisa; si no se concede, se dice qué copia falta.
- **Comprobado al terminar:** después del paso de herramientas, `node <raíz del plugin>/scripts/validate.js herramientas .` revisa que cada skill copiada esté en `.claude/skills/` y `.agents/skills/` con su `SKILL.md` y su licencia, que Archify no esté dentro del proyecto y sí en la carpeta personal, que los plugins por persona estén instalados y que las versiones coincidan con `AGENTS.md`. Lo que liste va al resumen, en **Pendiente**, con su comando.

**Ajustes de GitHub,** cada uno a la vista en el plan; sin permiso de administración, quedan como pasos de la persona:

| Ajuste | Comando |
|---|---|
| Solo squash y borrar la rama | `gh repo edit --enable-squash-merge --enable-merge-commit=false --enable-rebase-merge=false --delete-branch-on-merge` |
| Acciones que crean solicitudes | `gh api -X PUT repos/<dueño>/<repo>/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=true` |
| Rama protegida | `gh api -X PUT repos/<dueño>/<repo>/branches/<rama principal>/protection --input -` con `{"required_status_checks":{"strict":true,"contexts":["<trabajo de CI>"]},"enforce_admins":false,"required_pull_request_reviews":{"required_approving_review_count":<aprobaciones>},"restrictions":null}`. `<trabajo de CI>` es el nombre del trabajo de pruebas del proyecto (`Pruebas` en la plantilla, o el que ya tenga su CI); `<aprobaciones>` son las que pide [git.md](git.md#solicitudes-de-cambios): 1 con Equipo y 0 en solitario |
| Protección de secretos | `gh api -X PATCH repos/<dueño>/<repo> --input -` con `{"security_and_analysis":{"secret_scanning":{"status":"enabled"},"secret_scanning_push_protection":{"status":"enabled"}}}` |
| Reporte privado de vulnerabilidades | `gh api -X PUT repos/<dueño>/<repo>/private-vulnerability-reporting` |
| Actualizaciones de seguridad | `gh api -X PUT repos/<dueño>/<repo>/vulnerability-alerts` y, después, `gh api -X PUT repos/<dueño>/<repo>/automated-security-fixes` |
| Etiquetas | `gh label create <nombre> --force` por cada etiqueta de [git.md](git.md#etiquetas-de-issues) |

**Con un [modelo de ramas](git.md#modelo-de-ramas):** la rama protegida se aplica a cada rama permanente antes de activar el borrado automático, que así no las borra. Integrar entre permanentes sin squash necesita además permitir el merge commit, mejor limitado a ellas con un ruleset. Es un ajuste que decide y aplica la persona: va en el resumen como paso suyo, y si ya lo activó, no se vuelve a desactivar.

**Monorepo:** un `AGENTS.md` por paquete con su perfil y comandos; release-please con una entrada por paquete e `include-component-in-tag: true`; Dependabot con `directories`; CI en matriz o con el gestor de workspaces; un contrato OpenAPI por servicio en `<paquete>/docs/api/`; `docs/architecture.md` en la raíz con los paquetes.
