# Sincronizar

Mantiene al día un proyecto que ya tiene el estándar, sin comando ni plan. Se sigue cuando lo pide el aviso de inicio de sesión, una regla del `AGENTS.md` del proyecto o la persona con sus palabras. Las rutas son relativas a la raíz del plugin; léelas con la herramienta de lectura de archivos y, si no la tienes, con la terminal, solo para leer.

## Cuándo

- El proyecto tiene `AGENTS.md` con las marcas `<!-- agentic-project-standard:start -->` y `<!-- agentic-project-standard:end -->`. Sin ellas no se hace nada: si la persona lo pidió, se propone `/aps:init`.
- No actúa en modo plan, dentro de un comando `/aps:`, si la persona pidió no editar ni desde un subagente.

## Hace

Solo suma, y cada cambio se deshace con Git. No hay plan ni pregunta: se hace entero en este mismo turno, después de lo que la persona pidió, sin ofrecerlo ni preguntar si se completa. Que sea mucho no es motivo para preguntar.

| Cambio | Cómo |
|---|---|
| Falta un documento `.md` que al proyecto le corresponde | Desde su plantilla en `assets/templates/`, con lo que hay en el código; lo que no se sabe, `Por definir`. Cuándo le corresponde: [files.md](files.md#cuándo-se-crea-cada-uno), solo esa tabla y las marcas de la plantilla |
| Falta `.gitignore` | Se crea desde cero; uno que ya existe no se toca |
| Falta una fila de un índice | Se añade, también en el mapa de lectura de `AGENTS.md` |
| Un fallo no era obvio o la persona corrigió algo que se debió saber | Una lección en `docs/lessons/`, con el formato de su `README.md` |
| La persona dijo de forma expresa una preferencia del proyecto | Una línea en `docs/preferences.md`. Las de sus instrucciones personales son suyas y no se copian al proyecto |
| El bloque de `AGENTS.md` es de una versión anterior | Se pone al día lo que hay entre las marcas y su versión |

- **Versión:** la línea `Estándar:` del bloque se compara con el archivo `VERSION` del plugin. Nunca baja: si la del proyecto es más nueva, ni el bloque ni la versión se tocan, no se crea nada desde las plantillas y se dice que hay que actualizar el plugin.
- **Lo del equipo se queda:** se conservan los valores del proyecto y las líneas que el equipo añadió o cambió. Si no se sabe de quién es una línea (`git log -p AGENTS.md`), es del equipo. La versión solo sube si el bloque quedó al día.

## Pregunta

Nada de esto se hace sin un sí. Las preguntas van juntas al final y no frenan lo demás:

- Borrar, mover, renombrar o sobrescribir contenido del equipo.
- Crear o tocar código, pruebas, scripts o configuración que se ejecuta (flujos de `.github/workflows/`, release-please, Dependabot, reglas de Codex, `.env.example`), o ejecutar algo del proyecto.
- Instalar o actualizar herramientas y dependencias.
- Cambiar permisos, ajustes o etiquetas de GitHub, o algo fuera del repositorio.
- Relajar una regla o una protección, o contradecir una línea que ya existe.
- Publicar: subir, abrir una solicitud o fusionar.
- Elegir lo que es de la persona, como la licencia, un contacto o los revisores.

## Ramas

- **En paralelo:** la versión la sube una sola sesión, la que recibió el aviso de inicio (el aviso reserva un bloqueo) o la que la persona nombre.
- **La versión** va en su propia rama desde la principal al día (`chore/estandar-<versión>`, o como el proyecto nombre las suyas). Con trabajo a medias, en otro worktree.
- **Los documentos que siguen al código** van en la rama de ese cambio. El resto sigue la regla de ramas del proyecto: nunca en una rama permanente ni en una ya integrada.
- **Antes de darlo por hecho,** `node <raíz del plugin>/scripts/validate.js todo .`: se corrige solo lo que falle en lo que se escribió aquí.
- **Commit local,** sin preguntar y solo con estos archivos. Un archivo con cambios sin confirmar de la persona no se toca.

## Cierre

Una línea, con su estado: qué cambió, en qué rama y qué le toca a la persona. Dentro de otro trabajo, va en su cierre. Si no había nada que hacer ni que preguntar, no se dice nada.

## Codex

Donde los hooks no se ejecutan (Codex en Windows) no hay aviso de inicio: la versión y los documentos que faltan no se ponen al día solos, así que se pide con `$aps:update`. Los documentos que siguen a un cambio los sigue pidiendo `AGENTS.md`.
