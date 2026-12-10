# Carpetas de skills protegidas

| Status | Date | Occurrences |
|---|---|---|
| Active | 2026-12-09 | 4 |

## Cuándo aplica

Al copiar skills (Ponytail, Archify, frontend-design) dentro de un proyecto.

## Problema

Cada asistente protege su propia carpeta: Claude Code no escribe en `.claude/` sin permiso, y el entorno aislado de Codex no deja escribir en `.agents/`. En las pruebas, las copias quedaron a medias sin que el plan lo avisara.

## Solución

El plan avisa de que el asistente pedirá permiso para esas carpetas, y el resumen dice qué copia faltó si no se concedió. Está en [references/tools.md](../../references/tools.md); falta confirmarlo en una prueba interactiva antes de darla por adoptada.

## Evidencia

- 2026-12-09: API Node, librería Python y monorepo con Claude Code (sin `.claude/skills/`).
- 2026-12-09: API FastAPI y frontend React con Codex (sin `.agents/skills/` en el frontend).
- 2026-12-09: `/aps:init` sobre una copia de este repositorio con Claude Code (ninguna copia).
