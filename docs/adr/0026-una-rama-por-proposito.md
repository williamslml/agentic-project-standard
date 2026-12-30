# 0026. Una rama por propósito y nada entra solo en una permanente

| Status | Date |
|---|---|
| Accepted | 2026-12-29 |

## Contexto
El asistente recibía un trabajo nuevo y lo hacía en la rama principal, o en una rama cuyo trabajo ya se había integrado. El filtro solo bloqueaba el commit: para entonces el trabajo ya estaba donde no debía y acababa en un commit, merge o squash sobre la principal.

## Decisión
La principal no se edita y cada rama reúne un solo propósito: lo que se revisa, se integra y se deshace junto. El asistente decide si un pedido sirve al de la rama abierta, lo dice en una línea y pregunta solo si no puede saberlo. La regla completa está en `references/git.md`, Ramas.

El filtro no deja escribir en una rama permanente ni en una ya integrada y da la orden para crear la rama. Merge, cherry-pick, rebase, reset, push y parientes que llevan trabajo a una permanente los aprueba la persona en el diálogo; con permisos saltados se deniegan. Ponerla al día con su remoto pasa.

Cuando la persona pide expresamente cambiar algo en una permanente, el filtro convierte en diálogo la orden sola `node .../scripts/allow-permanent.js`; con el sí se puede escribir en esa rama hasta su siguiente mensaje, y el commit sigue pidiendo su propia confirmación. El aviso al recibir el pedido depende de la rama, no de las palabras.

## Alternativas
- Una rama por cada pedido: abre solicitudes que nadie revisaría ni desharía aparte.
- Solo la regla escrita: era el caso que fallaba.
- Denegar solo el commit: llega tarde.
- Consultar la plataforma en cada edición: cuesta una llamada de red por archivo; se mira solo Git.

## Consecuencias
- Los cambios pequeños con un mismo fin comparten rama y solicitud.
- El filtro no juzga el propósito: solo deniega en una permanente o en una rama ya integrada.
- Apilar sobre una rama de trabajo lo pregunta el filtro, que espera que las ramas salgan de la principal.
- No se detecta una rama integrada con fast-forward, ni lo integrado en el remoto que aún no se ha traído, ni un squash cuyas líneas cambiaron después.
- El filtro ve las ediciones, las redirecciones, las copias y los cmdlets de escritura, borrar y mover lo que Git sigue, `sed -i`, `perl -i`, `git rm`, `mv`, `apply`, `stash pop` y traer una ruta de otro origen. No ve lo que escribe un programa o `npm`, ni un destino con comodín o variable. Ahí queda la regla y el bloqueo del commit.
- En Codex no hay diálogo: meter trabajo en una permanente lo hace la persona.
