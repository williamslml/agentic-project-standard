# Decisiones de arquitectura

Una decisión por archivo, `NNNN-titulo.md`, numerado desde `0001` y sin reutilizar números.

## Vigentes

<!-- Una fila por ADR: | [0001](0001-titulo.md) | Qué se decidió | Accepted | -->

| Número | Decisión | Estado |
|---|---|---|
| [0001](0001-distribuir-como-skill.md) | Distribuir el estándar como un plugin de skills, sin programa propio | Accepted |
| [0002](0002-nombres-en-ingles-contenido-en-espanol.md) | Nombres estándar en inglés y contenido en español | Accepted |
| [0003](0003-catalogo-una-herramienta-por-necesidad.md) | Catálogo con una herramienta por necesidad | Accepted |
| [0004](0004-estructura-del-plugin.md) | Estructura del plugin con nombres estándar: `skills/`, `references/` y `assets/templates/` | Accepted |
| [0006](0006-filtros-en-javascript.md) | Filtros en JavaScript: un validador por paso y hooks de Claude Code | Accepted |
| [0005](0005-archify-por-persona.md) | Archify por persona y descargado en la CI, no copiado en el proyecto | Accepted |

## Reemplazadas

| Número | Decisión | Reemplazo |
|---|---|---|

## Formato

```markdown
# NNNN. Título de la decisión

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

`Status`: `Proposed`, `Accepted`, `Deprecated` o `Superseded by NNNN`. Un ADR reemplazado no se borra: pasa a "Reemplazadas".
