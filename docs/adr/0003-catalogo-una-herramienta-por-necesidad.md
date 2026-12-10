# 0003. Catálogo con una herramienta por necesidad

| Status | Date |
|---|---|
| Accepted | 2026-12-09 |

## Contexto

Hay muchas skills, plugins y servidores MCP para asistentes de IA, y muchos hacen lo mismo. Una lista larga confunde al asistente, gasta contexto y crea reglas que se contradicen.

## Decisión

Una herramienta entra en el catálogo solo si mantiene un documento del estándar o guía el proceso de desarrollo del proyecto, si funciona en Claude Code y en Codex, si no exige cuenta ni pago, y si no duplica a otra ni al estándar. Cada tema tiene un solo dueño.

## Alternativas

- Recomendar todo lo útil: más cobertura, pero solapamientos y un asistente que no sabe qué usar.
- No recomendar nada: el estándar quedaría en documentos que dependen de la memoria de cada persona.

## Consecuencias

- Las herramientas que solo optimizan al asistente en la máquina de cada persona (resumir comandos, navegar símbolos) quedan fuera.
- Cada herramienta lleva en el catálogo su licencia, lo que envía fuera y cómo se retira, comprobados en su repositorio con fecha.
- Las descartadas se listan con su motivo, para no volver a evaluarlas sin razón nueva.
