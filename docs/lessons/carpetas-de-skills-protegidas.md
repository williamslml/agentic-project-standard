# Carpetas de skills protegidas

| Status | Date | Occurrences |
|---|---|---|
| Adopted | 2026-12-09 | 3 |

## Cuándo aplica

Al copiar skills (Ponytail, frontend-design) dentro de un proyecto.

## Problema

Cada asistente protege su propia carpeta: Claude Code no escribe en `.claude/` sin permiso, y el entorno aislado de Codex no deja escribir en `.agents/`. En las pruebas, las copias quedaron a medias sin que el plan lo avisara.

## Solución

El plan avisa de que el asistente pedirá permiso para esas carpetas, y el resumen dice qué copia faltó si no se concedió. Quedó como regla en [references/tools.md](../../references/tools.md). Falta ver en una sesión en modo manual que el asistente pide el permiso; el resultado se anota aquí, en Evidencia.

## Prueba

No se puede probar: el permiso lo pide el asistente en una sesión real; se revisa a mano con la prueba real.

## Evidencia

- 2026-12-09: API Node, librería Python y monorepo con Claude Code (sin `.claude/skills/`).
- 2026-12-09: API FastAPI y frontend React con Codex (sin `.agents/skills/` en el frontend).
- 2026-12-09: `/aps:init` sobre una copia de este repositorio con Claude Code (ninguna copia).
- 2026-12-26: `/aps:init` sobre `examples/node-api` en una sesión interactiva de Claude Code 2.1.332. El plan avisó del permiso y las dos copias quedaron completas, con su licencia. La sesión estaba en modo automático, que decide los permisos sin preguntar, así que la pregunta no se vio.
