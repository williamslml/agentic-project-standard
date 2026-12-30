# 0029. Fusionar varias solicitudes con una sola confirmación

| Status | Date |
|---|---|
| Accepted | 2026-12-29 |

## Contexto
Al terminar un pedido con varias entregas quedan varias solicitudes listas, y confirmar cada merge repite la misma decisión. La persona pidió poder decidirlas juntas sin perder el control de qué entra.

## Decisión
El filtro abre un diálogo con la lista y su orden (`scripts/merge-batch.js`). Con el sí, deja pasar sin otro diálogo cada `gh pr merge` de esa lista si va solo, en squash, con su CI en verde, al día con la principal y con los mismos cambios que se aprobaron (`git patch-id --verbatim` frente a su base), con `--match-head-commit` para fusionar solo lo comprobado. Si no puede comprobarlo, pregunta como siempre. La aprobación termina con el siguiente mensaje de la persona.

## Alternativas
- Una confirmación por merge: segura, pero repite la misma decisión.
- El merge automático del servicio: decide sin la persona y queda apagado (`git.md`, Automatizaciones).
- Aprobar por número de solicitud sin comprobar su contenido: dejaría entrar commits posteriores al sí.

## Consecuencias
- Una tanda se confirma una vez y sigue avanzando sola mientras todo esté comprobado.
- Las ramas permanentes, la solicitud de versión, los borradores y los forks quedan fuera.
- Codex y los permisos saltados no tienen diálogo y no usan la tanda.
- Un cambio de la principal en las mismas zonas puede alterar la huella y volver a preguntar: se prefiere preguntar de más.
