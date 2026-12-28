# Subir sin aprobación

| Status | Date | Occurrences |
|---|---|---|
| Adopted | 2026-12-10 | 3 |

## Cuándo aplica

Cuando la persona pide un cambio y el asistente puede hacer commit, push, abrir la solicitud de cambios o fusionarla.

## Problema

La regla decía "no hagas commit, push ni merge sin que la persona lo pida". El asistente entendió que pedir un cambio ya autorizaba a subirlo, y abrió y fusionó solicitudes sin que nadie lo aprobara.

## Solución

Desde el [ADR 0021](../adr/0021-menos-interrupciones-sin-bajar-la-guardia.md), el commit local no se pregunta. Pedir un cambio no autoriza a subirlo: el asistente lo hace en local, muestra qué cambió y espera la aprobación. Desde 2026-12-11, una sola pregunta propone el commit, el push y la solicitud, nombrando cada uno, y la aprobación vale solo para lo nombrado; el merge se pregunta aparte. Quedó como regla en [git.md](../../references/git.md#merge) y en la plantilla de `AGENTS.md`.

## Prueba

`tests/scripts/approval.test.js` y `tests/scripts/hooks.test.js`: el filtro no aprueba una negación ni un aviso de la aplicación, y pide el sí antes del commit, el push y el merge.

## Evidencia

- 2026-12-10: corrección de la persona al ver que se subían todos los cambios de este repositorio.
- 2026-12-17: el filtro tomaba "no hagas commit" o "sin push" como aprobación, porque solo buscaba la palabra. Ahora una negación en la misma cláusula no cuenta (prueba en `tests/scripts/hooks.test.js`).
- 2026-12-18: un aviso de tarea en segundo plano con la palabra "merge" aprobaba el merge, y cualquier aviso borraba la aprobación de la persona; además "fusiónala" no contaba. Ahora los avisos no cuentan como mensajes y el merge se reconoce con tilde (pruebas en `tests/scripts/approval.test.js`).
