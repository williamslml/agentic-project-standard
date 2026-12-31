# 2026-12-31. Los cambios pequeños se agrupan en la rama del día

| Status | Date |
|---|---|
| Accepted | 2026-12-31 |

## Contexto
Cada errata o arreglo puntual abría su rama y su solicitud: un commit más en la principal, una ejecución más de la CI y una confirmación más por merge. Unir después los commits sin subir ([0030](0030-unificar-commits-sin-subir.md)) pedía un comando y un plan, y no reducía las solicitudes.

## Decisión
Con historial por cambio, el asistente clasifica cada cambio. Los grandes van en su rama y solicitud; los pequeños, en una rama compartida `chore/dia-AAAA-MM-DD`, un commit por cambio, sin subir hasta que la persona lo pida o hasta la primera sesión del día siguiente. La clasificación y el detalle están en `references/git.md`, Agrupar lo pequeño.

Reemplaza el ADR [0030](0030-unificar-commits-sin-subir.md) y en parte el [0026](0026-una-rama-por-proposito.md): la rama del día es la excepción a "una rama, un propósito", y lo pequeño, a "subir al terminar".

Ninguna protección cambia: el push y el merge conservan su diálogo, la principal no se edita y la CI no se debilita.

## Alternativas
- Mantener `/aps:squash`: actuaba tarde y reescribía commits.
- Historial por día para todo: un arreglo urgente o una funcionalidad grande quedarían mezclados con el resto.
- Un filtro que clasifique los cambios: es juicio, no una lista de palabras.

## Consecuencias
- Menos commits en la principal, menos ejecuciones de CI y menos confirmaciones.
- Un cambio pequeño tarda más en llegar al remoto: hasta entonces solo está en el equipo.
- Los cambios de la rama del día se revierten juntos en la principal; el detalle queda en la solicitud.
- El filtro no clasifica: el asistente puede equivocarse de tamaño. Lo que sí hace el filtro es recordar la regla y avisar de una rama del día de una fecha anterior sin subir.
- En un proyecto actualizado desde una versión anterior, la regla actúa cuando su `git.md` tiene el apartado "Agrupar lo pequeño".
