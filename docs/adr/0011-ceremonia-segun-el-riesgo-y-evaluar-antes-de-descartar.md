# 0011. Ceremonia según el riesgo y evaluar antes de descartar

| Status | Date |
|---|---|
| Accepted | 2026-12-17 |

## Contexto

Las reglas del estándar pedían lo mismo para todo cambio: rama propia, prueba y solicitud completa, incluso para corregir una errata en un documento. Al mismo tiempo, los problemas y las ideas que no entraban en un cambio se anotaban sin dejar por qué se aplazaban o se descartaban, y volvían a evaluarse desde cero. Faltaba también un lugar único donde estuviera la metodología entera.

## Decisión

- **ODD (Organic Driven Development):** dos niveles de ceremonia. El completo es el de las reglas de `AGENTS.md`; el orgánico es la excepción para un cambio cuyos archivos son todos documentos o textos: va en la rama abierta y no pide prueba nueva. La lista de alto riesgo es cerrada, comprobable por ruta (`scripts/lib/standard.js`) y está en la guía de pruebas del proyecto. La aprobación, los secretos y la CI no se relajan.
- **TDD:** su dueño sigue siendo `test-driven-development` de agent-skills. El estándar añade cuándo se exige (según el nivel), un filtro de commit (un `feat` o un `fix` con código lleva su prueba) y una fila de auditoría.
- **GDD:** basta un campo, **Meta medible**, en el issue de mejora y una línea en la solicitud. No es una especificación.
- **Evaluar antes de descartar:** cinco puntos (alcance, esfuerzo, riesgo, encaje y motivo), tres resultados (ahora, pendiente con su issue y campo Evaluación, o fuera con motivo y fecha) y una clasificación (regla, herramienta, hook o fuera).
- **Fuera del catálogo, revisadas el 2026-12-17:** BMAD-METHOD y AWS AI-DLC duplican a agent-skills y escriben carpetas propias fuera del mapa; Caveman, sin una razón nueva, se queda fuera y se reevalúa el 2027-06-17.
- **Un solo dueño:** la metodología completa vive en `references/process.md`; `AGENTS.md` y las guías solo apuntan a ella, y la lista de alto riesgo vive solo en la guía de pruebas.

## Alternativas

- Mantener un solo nivel: simple, pero castiga el cambio pequeño y se salta en la práctica.
- Niveles por tamaño del cambio: no se puede comprobar de forma fiable; por ruta, sí.
- Exigir una especificación completa para la meta (GDD): duplica a agent-skills y añade ceremonia.
- Instalar BMAD o AI-DLC como parte del estándar: duplican flujos que ya tienen dueño y rompen el mapa de carpetas.

## Consecuencias

- El filtro de commit puede bloquear un `feat` o un `fix` con código sin prueba que era legítimo; la persona lo desbloquea diciendo "sin prueba".
- La lista de alto riesgo vive en dos sitios, la guía y el filtro, y una prueba comprueba que coinciden.
- Todo pendiente lleva su evaluación, y cada descarte, su motivo y su fecha.
