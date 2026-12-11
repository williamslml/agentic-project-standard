# Roadmap

Hacia dónde va el proyecto, por orden de prioridad y sin fechas. Cada elemento sale de un issue y lo enlaza. Lo terminado sale de aquí y aparece en el CHANGELOG.

## Visión

Que cualquier proyecto que se desarrolla con asistentes de IA tenga la misma organización, sin importar el lenguaje ni el tamaño, y que se mantenga sola.

## Now

- [Probar los comandos en una sesión normal](https://github.com/williamslml/agentic-project-standard/issues/20) de Claude Code y de Codex, con la guía [Prueba real](guidelines/testing.md#prueba-real): permisos de `.claude/` y `.agents/` ([lección](lessons/carpetas-de-skills-protegidas.md)), lectura de la carpeta del plugin y el plan en lenguaje llano.

## Next

- Por definir.

## Later

- Por definir.

## Descartado

- Un programa propio que aplique el estándar entero: lo hacen los comandos ([ADR 0001](adr/0001-distribuir-como-skill.md)); los filtros en JavaScript solo comprueban ([ADR 0006](adr/0006-filtros-en-javascript.md)).
- Herramientas que solo optimizan al asistente en la máquina de cada persona ([ADR 0003](adr/0003-catalogo-una-herramienta-por-necesidad.md)).
- Generar skills propias para cada proyecto: duplicarían a agent-skills y se desfasarían.
