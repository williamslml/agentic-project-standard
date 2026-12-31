# 2026-12-31. Escribir el README no tiene filtro previo

| Status | Date |
|---|---|
| Accepted | 2026-12-31 |

## Contexto
La primera escritura de la sesión en el `README.md` de la raíz entregaba sus reglas como nota. Las reglas ya están en `docs/guidelines/readme-style.md`, que el mapa de lectura manda leer, y el README se revisa después de escribirlo.

## Decisión
Se quitan ese filtro y el estado que solo le servía. Reemplaza en parte los ADR [0020](0020-reglas-del-readme-al-escribirlo.md), [0028](0028-un-flujo-que-no-hace-repetir.md) y [0034](0034-una-tabla-de-gravedad-para-los-filtros.md).

Siguen igual los avisos del README después de escribirlo, el validador y `readme-style.md`.

## Alternativas
- Mantener la nota: llega a destiempo para quien ya leyó la guía y suma ruido.

## Consecuencias
- El asistente puede escribir el README sin haber leído la guía. Lo que incumpla se avisa al terminar de escribirlo.
- Se pierde el recordatorio de comprobar, antes de escribir, que el cambio aporta valor a quien lee.
