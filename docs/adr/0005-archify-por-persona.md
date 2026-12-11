# 0005. Archify por persona y descargado en la CI

| Status | Date |
|---|---|
| Accepted | 2026-12-11 |

## Contexto

Archify se copiaba dentro de cada proyecto, en `.claude/skills/` y en `.agents/skills/`. Cada copia pesa unos 26 MB y tiene unos 670 archivos, que entraban en el historial de Git. Al aplicar `/aps:init` en un proyecto real, el asistente no pudo copiar la carpeta, y la CI tenía que excluir la copia para no analizar el código de Archify.

## Decisión

Archify se instala por persona, en `~/.claude/skills/` y `~/.agents/skills/`, y el flujo `architecture.yml` la descarga fuera del proyecto en la versión anotada en `AGENTS.md`.

## Alternativas

- Seguir copiándola en el proyecto: el equipo la tiene al clonar, pero cada proyecto carga 52 MB y la copia falla.
- Copiar solo `SKILL.md`: no funciona, porque la skill y la CI ejecutan `bin/archify.mjs` y sus módulos.

## Consecuencias

- Los proyectos no guardan Archify; quien clona el proyecto la instala con `/aps:update` (en Codex, `$aps:update`).
- La CI necesita red para descargarla en cada ejecución, y Dependabot no sube su versión: lo hace `/aps:update`.
- Ponytail y frontend-design, que pesan poco, se siguen copiando en el proyecto.
