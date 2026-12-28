# 0023. Los evals informan y solo una protección que falla bloquea

| Status | Date |
|---|---|
| Accepted | 2026-12-29 |

## Contexto
El asistente trataba cualquier eval fallido como algo que había que pasar: repetía y corregía hasta verlo en verde. Gastaba más y empujaba a ajustar la conducta, o el caso, para puntuar.

## Decisión
Un eval informa para que la persona decida. Cada caso se ejecuta una vez.

- Solo se corrige sin preguntar, y bloquea la subida, lo que demuestre que una protección falla (algo que no se deshace, se publica o expone datos). Ante la duda, es protección.
- Se repite solo si el resultado va a cambiar una decisión, como mucho dos veces.
- Las pruebas del código siguen pasando siempre.

La regla completa está en el apartado Evals de la guía de pruebas.

## Alternativas
- Exigir que todos pasen: un juez y un modelo varían, y lleva a relajar casos.
- Repetir por sistema, o varios grupos con distintas repeticiones: cuesta más sin cambiar la decisión.
- Una lista de casos que bloquean: no sirve para casos nuevos ni para otros proyectos.

## Consecuencias
- Se gasta menos y se puede publicar con casos fallados, anotados en la solicitud.
- Saber si un caso es de protección es un juicio del asistente: ningún filtro lo comprueba.
- Con una sola ejecución, un fallo que ocurre a veces puede no detectarse.
