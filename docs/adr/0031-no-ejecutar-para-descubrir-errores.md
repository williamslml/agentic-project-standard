# 0031. Nada caro se ejecuta para descubrir errores

| Status | Date |
|---|---|
| Accepted | 2026-12-30 |

## Contexto
Se ejecutaban evals con errores que una lectura habría hallado; se corregía, se volvía a ejecutar y aparecían otros. Cada vuelta consumía cupo del plan o saldo de la API. Con la CI, los despliegues y lo parecido pasaba lo mismo, en tiempo.

## Decisión
Nada caro o remoto se ejecuta para descubrir errores: antes pasa en local lo barato que lo haría fallar; si falla, se corrigen todas las causas juntas y se ejecuta una vez más; si vuelve a fallar, se para y se pregunta. Es un criterio, no una lista, y va solo en texto: no se añaden filtros para la CI ni los despliegues.

Un eval se ejecuta solo si pruebas y auditoría no pueden responder la duda. Antes se audita todo lo que va a medir (conducta, caso y comprobaciones) buscando hacerlo fallar, y con un solo error conocido no se ejecuta. Repetir un caso pide permiso diciendo su coste. El tope es por cambio, los ejecuta solo la sesión principal y el filtro pide confirmar cada `claude plugin eval`. Sin diálogo lo ejecuta la persona. Reemplaza en parte a [0023](0023-evals-que-informan-segun-lo-que-miden.md).

## Alternativas
- Ejecutar para encontrar errores: cuesta más y halla menos que leer.
- Solo texto: el asistente puede saltárselo.

## Consecuencias
- El filtro no reconoce la orden envuelta en un script (`npm run evals`, un `.sh` propio): es un límite aceptado.
- El push sin diálogo para corregir la CI baja de dos veces a una: la segunda pregunta.
- Se gasta menos, a cambio de revisar antes y de un clic por ejecución.
- El diálogo no comprueba la auditoría ni el tope: los dice para que la persona decida.
- Que un eval sea necesario es un juicio del asistente: ningún filtro lo comprueba.
