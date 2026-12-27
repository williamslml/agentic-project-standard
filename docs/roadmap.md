# Roadmap

Hacia dónde va el proyecto, por orden de prioridad y sin fechas. Cada elemento sale de un issue y lo enlaza. Lo terminado sale de aquí y aparece en el CHANGELOG.

## Visión

Que cualquier proyecto que se desarrolla con asistentes de IA tenga la misma organización, sin importar el lenguaje ni el tamaño, y que se mantenga sola.

## Now

- Por definir.

## Next

- Retirar `/aps:add` cuando lleve dos versiones avisando de que es `/aps:update <parte>` ([#100](https://github.com/williamslml/agentic-project-standard/issues/100)).

## Later

- Por definir.

## Descartado

- Un programa propio que aplique el estándar entero: lo hacen los comandos ([ADR 0001](adr/0001-distribuir-como-skill.md)); los filtros en JavaScript solo comprueban ([ADR 0006](adr/0006-filtros-en-javascript.md)).
- Tareas de probar un cambio, como ejecutar los evals o probarlo con Claude Code y Codex: son parte del cambio, no del roadmap ([documents.md](../references/documents.md#roadmap)).
- Herramientas que solo optimizan al asistente en la máquina de cada persona ([ADR 0003](adr/0003-catalogo-una-herramienta-por-necesidad.md)).
- Generar skills propias para cada proyecto: duplicarían a agent-skills y se desfasarían.
