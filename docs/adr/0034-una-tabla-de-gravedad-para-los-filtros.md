# 0034. Una tabla de gravedad para los filtros: avisar antes que preguntar

| Status | Date |
|---|---|
| Accepted | 2026-12-31 |

## Contexto
Cada regla decidía por su cuenta si bloquear o preguntar, y un falso positivo acababa en un diálogo que cortaba el trabajo en sesiones en paralelo.

## Decisión
La gravedad de cada regla (bloquear, preguntar, avisar) está en una sola tabla, `SEVERITY`, en `scripts/hooks/pre-tool.js`. Pasan a aviso la primera escritura del README, un `.md` nuevo fuera de su sitio, una rama creada desde otra y un `feat` o `fix` sin prueba. Una dependencia pregunta solo si cambia lo que el proyecto declara. Reemplaza en parte el ADR 0020 y el 0028.

## Alternativas
- Quitar esas reglas: se perdería el aviso al asistente.
- Dejar que la persona configure cada gravedad: añade un ajuste que mantener y no quita las interrupciones por defecto.

## Consecuencias
- Menos diálogos y bloqueos. Lo irreversible, el push, el merge, los secretos, las firmas de IA y las preferencias siguen igual.
- Se pierde protección: una instalación global o sin guardar ejecuta código de terceros sin diálogo, y en Codex lo que antes se denegaba por estas reglas ahora pasa con un aviso.
