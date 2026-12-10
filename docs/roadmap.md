# Roadmap

Hacia dónde va el proyecto, por orden de prioridad y sin fechas. Lo terminado sale de aquí y aparece en el CHANGELOG.

## Visión

Que cualquier proyecto que se desarrolla con asistentes de IA tenga la misma organización, sin importar el lenguaje ni el tamaño, y que se mantenga sola.

## Now

- Probar los comandos en sesiones interactivas, donde el asistente pide permiso para escribir en `.claude/` y `.agents/` ([lección](lessons/carpetas-de-skills-protegidas.md)).
- Ejecutar el flujo de arquitectura (Archify) en un repositorio de prueba; la CI, OpenAPI y la publicación ya se probaron.

## Next

- El estándar en inglés, con la skill generando los documentos en el idioma de cada equipo.

## Later

- Por definir.

## Descartado

- Un programa propio para aplicar el estándar: los comandos bastan ([ADR 0001](adr/0001-distribuir-como-skill.md)).
- Herramientas que solo optimizan al asistente en la máquina de cada persona ([ADR 0003](adr/0003-catalogo-una-herramienta-por-necesidad.md)).
- Generar skills propias para cada proyecto: duplicarían a agent-skills y se desfasarían.
