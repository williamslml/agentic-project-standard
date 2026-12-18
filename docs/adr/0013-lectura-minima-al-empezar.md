# 0013. Lectura mínima al empezar

| Status | Date |
|---|---|
| Accepted | 2026-12-17 |

## Contexto

Al empezar una sesión o un cambio, el asistente lee casi todo: `AGENTS.md`, las preferencias, las lecciones y las guías, sin saber cuáles aplican a su tarea. Medido en bytes sobre `main` el 2026-12-17 (no son tokens): este repositorio, 30 771 B (AGENTS.md y preferencias 6 805, lecciones 11 334, guías 12 632); `examples/node-api`, 13 444 B. Las plantillas traen 10 guías.

## Decisión

- **Mapa de lectura** en `AGENTS.md`, "Qué leer según la tarea": si vas a X, lee Y y nada más, y no se explora fuera del mapa sin avisar. Escala con ODD: un cambio solo de documentos lee su fila y el documento; uno de alto riesgo, además, las guías de pruebas y de seguridad.
- **Un índice de una línea por archivo** en `docs/guidelines/` y en `references/`, con el patrón de la columna Aplica de las lecciones.
- **Topes que comprueba `validate.js`** (en el proyecto de cada persona) y los hooks al escribir: `AGENTS.md`, 8 KB, y cada guía, 6 KB. Los datos: 76 guías de plantillas, ejemplos y este repositorio, con mediana de 1 018 B, percentil 90 de 2 533 B y máximo de proyecto de 2 698 B; `AGENTS.md` de 4,3 a 5,2 KB sin el mapa. Cada tope es algo más del doble de lo normal, para frenar el crecimiento sin romper un proyecto sano.
- **Fuera, evaluado:** Serena, Context7 y RTK (optimizan al asistente en la máquina de cada persona, ADR 0003) y el campo Estado de `docs/specs/README.md`, que ya existe en el índice y en el plan y duplicaría el estado de tareas de `planning-and-task-breakdown`.
- **Aviso de lecturas costosas** (`node_modules`, lockfiles, `dist/`, `examples/` y archivos enormes): un hook de `PreToolUse` de Read, Glob y Grep que avisa sin bloquear, solo si el proyecto tiene el mapa. Se comprobó el 2026-12-18 con Claude Code 2.1.332 que el asistente ve el `additionalContext` y la lectura sigue. Codex no tiene esas herramientas: allí no actúa.

## Alternativas

- Dejar que el asistente decida qué leer: es lo que gasta contexto hoy.
- Un tope único para todo: una guía de un tema grande y el `AGENTS.md` no pesan lo mismo.
- Medir en tokens: dependen del modelo; los bytes se miden en cualquier máquina y valen para comparar.

## Consecuencias

- Un `AGENTS.md` o una guía pasados del tope fallan en `validate.js`, en `/aps:check` y al escribirlos; el mensaje dice cómo dividirlos.
- Los proyectos con `AGENTS.md` antiguos reciben el mapa con `/aps:update`.
- `docs/guidelines/testing.md` de este repositorio pasó la prueba real a su runbook para cumplir el tope.
