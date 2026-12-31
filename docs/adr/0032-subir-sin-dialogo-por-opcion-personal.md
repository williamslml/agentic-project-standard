# 0032. Subir ramas de trabajo sin diálogo, por opción personal, y una tanda que dura más

| Status | Date |
|---|---|
| Proposed | 2026-12-31 |

## Contexto
Cada entrega pide el diálogo del push ([ADR 0021](0021-menos-interrupciones-sin-bajar-la-guardia.md)) y el del merge. La aprobación de una tanda ([ADR 0029](0029-fusionar-varias-solicitudes-con-una-confirmacion.md)) sobrevive a los avisos de la aplicación, pero termina con cualquier mensaje de la persona, aunque hable de otra cosa.

Un plugin no puede conceder permisos. No preguntar es que el filtro no responda nada: deciden el modo de permisos de Claude Code y las reglas de la persona. En el modo por defecto seguiría saliendo el diálogo de Claude Code, sin la explicación del plugin.

## Decisión
Reemplazaría en parte los ADR 0021 y 0029. Son dos cambios que se pueden aceptar por separado.

### Subir sin diálogo
Desactivado si no hay, en el apartado "Preferencias" de `~/.claude/CLAUDE.md`, la línea `- Subir sin diálogo: sí.`. No vale en `docs/preferences.md` ni en ningún archivo del repositorio: un proyecto clonado no puede activarla.

Con ella, el filtro no responde nada ante:

- Un `git push` solo, de la rama actual a la del mismo nombre, con las comprobaciones de la corrección de la CI (rama `<tipo>/<efecto>` ni principal ni permanente, `@{push}` en esa rama, sin forzar, sin etiquetas, sin redirecciones y sin cambios en `.github/`).
- La solicitud de esa rama hacia la principal, con la rama remota en el mismo `HEAD`.

Todo lo demás, y lo que no se pueda comprobar, pregunta como hoy.

### Quién la activa
- El filtro deniega, sin diálogo ni `# aps:exception`, toda escritura del asistente que añada o cambie esa línea, también en proyectos sin el estándar.
- La opción cuenta solo si ya estaba en el primer mensaje de la sesión y sigue igual.
- La escribe la persona en su editor.

### Tanda
La aprobación sobrevive a los mensajes de la persona. Termina al fusionar la lista, al aprobar otra, al cerrar la sesión, a las 2 horas, o con un mensaje que niegue o hable de fusionar (ante la duda, se vuelve a preguntar). Cada mensaje recuerda al asistente qué queda aprobado. Las comprobaciones de cada merge no cambian.

### Lo que no cambia
- El merge sin tanda, `push --force`, `--no-verify`, las ramas permanentes, la solicitud de versión y lo irreversible.
- Los bloqueos de secretos, de archivos sin confirmar y del recibo de pruebas.
- Con `bypassPermissions` se deniega; con `dontAsk` o en modo plan, la opción no se aplica.
- En Codex la opción se ignora y no hay tanda: preguntan las reglas de `.codex/rules/git.rules`, que el filtro no puede callar.

## Alternativas
- Responder `allow`: el plugin concedería un permiso y saltaría los de la persona.
- La opción en `docs/preferences.md`: decidiría el equipo, o un repositorio ajeno, por cada persona.
- Activarla con una frase en el chat: el [ADR 0019](0019-la-aprobacion-en-el-dialogo-de-permisos.md) descartó aprobar con frases.
- No cambiar nada: un diálogo por entrega; es lo seguro y lo que queda sin la línea.

## Consecuencias
- Riesgo: subir sale del equipo sin que nadie mire. En un repositorio público no se deshace, y el push puede lanzar la CI o un despliegue de vista previa.
- Riesgo: no se revisan secretos al subir; uno confirmado fuera de los filtros sale.
- Riesgo: el filtro no puede garantizar que la línea la escribió la persona. Un programa puede escribir el archivo, o el estado que el filtro guarda en la carpeta temporal, sin que lo vea; la línea valdría desde la sesión siguiente.
- Riesgo: una tanda viva puede fusionar contra un mensaje que la frena con palabras que el filtro no reconoce. Ahí queda la obediencia del asistente y que la persona rechace o interrumpa.
- Solo ahorra diálogos a quien ya permite `git push` en Claude Code o usa un modo que no pregunta.
- Las instrucciones personales de quien lo propone piden hoy una confirmación para el push con su solicitud y otra para el merge. La línea lo contradice: antes de activarla, la persona cambia esa preferencia. Sin la línea, se cumple como está.
- Al aceptarlo cambian `references/git.md` (y su versión en inglés), la plantilla de `AGENTS.md`, los filtros con sus pruebas y la lección [Subir sin aprobación](../lessons/subir-sin-aprobacion.md).
- Sin comprobar en una sesión real: qué hace cada modo de permisos cuando el filtro no responde.
