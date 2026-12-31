# Decisiones de arquitectura

Una decisión por archivo, `AAAA-MM-DD-titulo-en-kebab-case.md`, con la fecha en que se crea, para que dos ramas no choquen. Los ya numerados (`0001-…`) no se renombran. La fila nueva va al final de su tabla; si dos ramas chocan ahí, se quedan las dos.

## Vigentes

<!-- Una fila por ADR: | [AAAA-MM-DD](AAAA-MM-DD-titulo.md) | Qué se decidió | Accepted | -->

| ADR | Decisión | Estado |
|---|---|---|
| [0001](0001-express-para-la-api.md) | Express para la API | Accepted |

## Reemplazadas

| ADR | Decisión | Reemplazo |
|---|---|---|

## Formato

```markdown
# AAAA-MM-DD. Título de la decisión

| Status | Date |
|---|---|
| Proposed | AAAA-MM-DD |

## Contexto
Qué problema hay y qué restricciones lo condicionan.

## Decisión
Qué se elige, en una o dos frases.

## Alternativas
- Opción considerada: por qué no se eligió.

## Consecuencias
- Qué se gana, qué se pierde y qué cambia para quien trabaja en el proyecto.
```

`Status`: `Proposed`, `Accepted`, `Deprecated` o `Superseded by AAAA-MM-DD-titulo`. Un ADR reemplazado no se borra: pasa a "Reemplazadas".
