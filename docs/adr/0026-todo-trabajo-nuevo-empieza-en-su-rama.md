# 0026. Todo trabajo nuevo empieza en su rama y nada entra solo en una permanente

| Status | Date |
|---|---|
| Accepted | 2026-12-29 |

## Contexto
El asistente recibía un trabajo nuevo y lo hacía en la rama principal, o en una rama cuyo trabajo ya se había integrado. El filtro solo bloqueaba el commit: para entonces el trabajo ya estaba donde no debía y acababa en un commit, merge o squash sobre la principal.

## Decisión
Todo trabajo nuevo crea su rama antes de tocar nada, sin preguntar, sea cual sea su tamaño. Sustituye a la excepción que dejaba un cambio de documentos o pequeño en la rama abierta: esta solo recibe los ajustes de su trabajo sin terminar.

El filtro no deja escribir en una rama permanente ni en una ya integrada y da la orden para crear la rama. Merge, cherry-pick, rebase, reset, push y parientes que llevan trabajo a una permanente los aprueba la persona en el diálogo; con permisos saltados se deniegan. Ponerla al día con su remoto pasa. El aviso al recibir el pedido depende de la rama, no de las palabras.

## Alternativas
- Solo la regla escrita: era el caso que fallaba.
- Denegar solo el commit: llega tarde.
- Consultar la plataforma en cada edición: cuesta una llamada de red por archivo; se mira solo Git.

## Consecuencias
- Cada trabajo pequeño abre su solicitud.
- No se detecta una rama integrada con fast-forward, ni lo integrado en el remoto que aún no se ha traído, ni un squash cuyas líneas cambiaron después.
- El filtro ve las ediciones y las redirecciones, `tee`, `touch`, `cp`, `mv` y los cmdlets de escritura; no lo que escriben un programa, `sed -i`, `git apply` o `npm`. Ahí queda la regla y el bloqueo del commit.
- En Codex no hay diálogo: meter trabajo en una permanente lo hace la persona.
