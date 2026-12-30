# 0028. Ningún filtro hace repetir una respuesta

| Status | Date |
|---|---|
| Accepted | 2026-12-29 |

## Contexto
La persona leía dos veces la misma respuesta porque un comando `/aps:` la hacía reescribir por su formato. Además, cada mensaje volvía a frenar el README, cada idea sin resolver añadía un permiso para abrir un issue y cada lectura fuera del mapa se anunciaba.

## Decisión
La experiencia de la persona va por delante del formato y de la ceremonia. Reemplaza en parte los ADR [0011](0011-ceremonia-segun-el-riesgo-y-evaluar-antes-de-descartar.md), [0020](0020-reglas-del-readme-al-escribirlo.md) y [0021](0021-menos-interrupciones-sin-bajar-la-guardia.md).

- Los fallos de un mensaje son una nota, también en `/aps:`. Solo se pide algo más si la pregunta de un plan no queda al final, y entonces solo la pregunta, que se suma al plan recordado.
- Las reglas del README se entregan una vez por sesión.
- Lo que no se resuelve se cuenta en el cierre; el issue, solo si la persona lo pide.
- Lo que el mapa de lectura no nombra se abre solo si hace falta, sin anunciarlo.
- Un trabajo que va a quedar a medias se anota donde ya se sigue. Es una regla del bloque de `AGENTS.md`, sin filtro.
- Responder una pregunta va sin estado. El filtro solo exige el estado con un bloque Cambios, un plan, un resumen o archivos escritos.

Siguen igual los diálogos, los bloqueos de [0021](0021-menos-interrupciones-sin-bajar-la-guardia.md) y los pasos de `/aps:`.

## Alternativas
- Mantener la reescritura solo para el plan sin linter o sin puntuación: la persona vuelve a leer todo por un detalle.
- Quitar el filtro del README: sus reglas no llegarían antes de escribir.

## Consecuencias
- Un resumen sin "No hice commits", un informe sin puntuación o un plan que no nombra el linter pueden llegar así a la persona.
- Una idea puede quedarse solo en el chat.
- Tras la primera vez, el README se escribe sin volver a recordar sus reglas, también si la conversación se compactó.
- Un informe sin estado y sin bloque Cambios ya no se avisa.
- Un trabajo largo suma una anotación por paso.
- Hay menos aviso antes de una lectura cara, con algo más de gasto de tokens.
