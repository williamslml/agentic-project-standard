# Lecciones aprendidas

Algo no obvio que costó tiempo y puede repetirse. Un archivo por lección, `titulo.md`.

## Vigentes

<!-- Una fila por lección: | [Título](titulo.md) | Cuándo vuelve a servir | 1 | -->

| Lección | Aplica | Apariciones |
|---|---|---|
| [Carpetas de skills protegidas](carpetas-de-skills-protegidas.md) | Al copiar skills en un proyecto | 3 |

## Adoptadas

<!-- Las que ya son una regla, con el enlace a la regla. -->

| Lección | Regla |
|---|---|
| [El asistente instala dependencias](el-asistente-instala-dependencias.md) | Regla 2 de [references/rules.md](../../references/rules.md) |

## Formato

```markdown
# Título corto de la lección

| Status | Date | Occurrences |
|---|---|---|
| Active | AAAA-MM-DD | 1 |

## Cuándo aplica
La situación en la que vuelve a servir.

## Problema
Qué pasó y por qué no era obvio.

## Solución
Qué hacer, de forma concreta.

## Evidencia
- AAAA-MM-DD: dónde se vio (solicitud de cambios, incidente o commit).
```

`Status`: `Active`, `Adopted` (con el enlace a la regla) u `Obsolete` (con el motivo). `Occurrences`: las veces independientes que ha vuelto a servir; con 3 se propone convertirla en regla.
