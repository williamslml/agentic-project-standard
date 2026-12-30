# Preferencias

Lo que el equipo eligió y el asistente respeta, una preferencia por línea. Las de cada persona, como la forma en que le responde el asistente, van en el apartado "Preferencias" de sus instrucciones personales (`~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`).

Si alguien expresa una preferencia nueva del proyecto, el asistente propone anotarla aquí y la aprueba una sola vez: en Claude Code, en el diálogo al escribirla.

- Ramas: troncal.
- Historial: por cambio. Cómo se trabaja en cada modo: [git.md](guidelines/git.md).
- Tope de coste de los evals: 10 USD por cambio, sumando todas sus ejecuciones; el `--max-cost-usd 5` de la orden de AGENTS.md es el tope de cada una dentro de ese total. Cuándo se ejecutan: [testing.md](guidelines/testing.md#evals).

Con `Ramas: según modelo`, debajo va la tabla de ramas permanentes: `Rama`, `Papel` (integración, producción, entorno o versión), `Origen`, `Destino` y `Representa`.
