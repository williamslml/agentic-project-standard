# 0021. Se pregunta solo lo que sale del equipo; la forma se avisa

| Status | Date |
|---|---|
| Accepted | 2026-12-28 |

## Contexto
En pruebas reales, el plugin pedía varios diálogos por cada entrega, obligaba a repetir respuestas enteras por su formato y bloqueaba órdenes que solo leían. Interrumpía y gastaba tokens sin proteger más.

## Decisión
Reemplaza en parte los ADR [0019](0019-la-aprobacion-en-el-dialogo-de-permisos.md) y [0020](0020-reglas-del-readme-al-escribirlo.md). Se interrumpe solo ante lo que sale del equipo o no se puede deshacer.

- **Diálogos:** `git commit` no pregunta. `git push` y el merge, uno cada uno, que dice qué se aprueba y qué incluye. Cuando no hay que preguntar, el filtro no responde nada.
- **Solicitud:** no pregunta si en el mismo turno se aprobó un push escrito tal cual, que corrió, con la misma rama y `HEAD`, y la referencia remota apunta a ese `HEAD`. Vale para una solicitud. Ante la duda, pregunta.
- **Forma:** el nombre de la rama, el asunto del commit, el título y la plantilla de la solicitud y los fallos de forma de un documento son una nota para el asistente, no un bloqueo.
- **Respuestas:** en el trabajo normal no se reescriben. Los fallos llegan con el siguiente mensaje y un "Completado" falso avisa a la persona. Los pasos de `/aps:` siguen igual.
- **README:** si las reglas se entregaron en el turno anterior y la persona dice que sí, no se vuelven a entregar.
- **Lectura:** una línea que solo muestra textos literales o añade un comentario a palabras sin comillas ni variables no abre un diálogo; los bloqueos no recortan comentarios, porque un `#` no siempre lo es. Un commit con comentarios, variables o barras fuera de un texto literal sigue preguntando (en Codex se pide escribirlo sencillo), para que un mensaje no esconda otra orden. Si no es seguro que un `cd` se ejecute, cuentan las dos carpetas. En el plan y la lectura de `/aps:` se puede leer y escribir en la carpeta temporal. La rama de un commit es la del sitio donde corre (`cd`, `git -C`).
- **Recordatorio del cierre:** en el mismo momento recuerda que el cierre empieza por su estado, también en Codex, en modo plan y con los permisos saltados.
- **Recordatorio para subir:** al primer pedido de trabajo de una sesión, `prompt.js` recuerda la regla de `git.md` si el proyecto la tiene escrita y el push abrirá un diálogo. No aprueba nada: el diálogo sigue preguntando.
- **Antes de subir:** el push se bloquea con archivos en seguimiento sin confirmar (los nombra) o con código sin recibo de pruebas. Se salta con `# aps:exception`. Un commit en la misma orden no sustituye al recibo. Con varias carpetas y más de 3 segundos de revisión, pregunta (o deniega donde no puede).
- **Irreversible:** `reset --hard`, `clean -f`, `checkout`, `restore`, `branch -D`, `stash clear` y `drop`, `rm -f`, `checkout-index -f` y `worktree remove --force` preguntan solo si se perdería trabajo; publicar y desplegar, siempre. En Codex pregunta su regla, una por cada orden, o se deniega.
- **Diálogo del push:** anuncia la solicitud solo si la rama no tiene una abierta, y llama etiqueta a una etiqueta.
- **Corrección de la CI:** única excepción al diálogo del push. Solo en una rama de trabajo (`<tipo>/<efecto>`) a la que no apunte otra solicitud: cualquier otra puede ser permanente. Misma sesión, rama y remoto de un push aprobado, solicitud abierta con una comprobación en rojo, sin forzar, etiquetas, redirecciones ni cambios en `.github/`, con la misma dirección de subida y con `@{push}` en esa misma rama, y como mucho dos veces. Si no se puede comprobar, pregunta.

Siguen bloqueando: commit en la rama principal, `push --force`, `--no-verify`, `git add .`, secretos, merge sin squash, sin borrar la rama o con un asunto mal escrito, el recibo de pruebas, los pasos de `/aps:`, los permisos saltados y la protección en Codex.

## Alternativas
- Responder `allow` para la solicitud: saltaría también los permisos propios de la persona.
- Fiarse del código de salida del push: una tubería, un `;` o el segundo plano lo esconden.
- Quitar el diálogo del push y preguntar solo al fusionar: una rama subida ya sale del equipo.

## Consecuencias
- Un commit fuera de la rama principal se hace sin diálogo del plugin, también con los permisos saltados. Los permisos propios de Claude Code siguen aplicando.
- Un nombre o un asunto mal escrito puede llegar a la rama. El asunto que queda en `main` es el del squash, que sigue bloqueando.
- La solicitud se abre sin que la persona vea su texto en un diálogo.
- El filtro consulta `gh` antes del diálogo del push; sin respuesta en 3 segundos, sigue como si no supiera.
- Los push de automatizaciones que corren fuera del equipo no pasan por los filtros.
- En Codex se quita la regla del commit de la plantilla; un proyecto que ya la tiene sigue preguntando. El push, la solicitud y el merge preguntan como antes: allí el filtro no puede saber que el push se aprobó.
- El diálogo es la única aprobación de una dependencia o una preferencia: no se pide antes en el chat.
- El filtro del cierre ya no busca frases ("sin probar", pedir que se vuelva más tarde): lo dicen las reglas escritas. Desmiente un "Completado" con los bloques y el recibo, en español o en inglés.
- Límite: los filtros leen la orden tal como se escribe. Un alias, una variable o unas comillas que parten una palabra no se persiguen.
- El historial y las promesas en el README avisan y ya no se rechazan.
- Sin comprobar en una sesión real: el diálogo, la nota de `PreToolUse` junto a él y que `prompt_id` se conserve entre el push y la solicitud. Si falta, pregunta.
