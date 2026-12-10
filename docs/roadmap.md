# Roadmap

Hacia dónde va el proyecto, por orden de prioridad y sin fechas. Lo terminado sale de aquí y aparece en el CHANGELOG.

## Visión

Que cualquier proyecto que se desarrolla con asistentes de IA tenga la misma organización, sin importar el lenguaje ni el tamaño, y que se mantenga sola.

## Now

- Probar los comandos en una sesión normal de Claude Code y de Codex, con la guía [Prueba real](guidelines/testing.md#prueba-real): permisos de `.claude/` y `.agents/` ([lección](lessons/carpetas-de-skills-protegidas.md)), lectura de la carpeta del plugin y el plan en lenguaje llano.
- Ejecutar el flujo de arquitectura (Archify) en un repositorio de prueba: en el primer intento GitHub no lanzó ningún flujo. La CI, OpenAPI y la publicación ya se probaron.

## Next

- El estándar (`references/`) en inglés, para equipos que no leen español. Los documentos de cada proyecto ya se escriben en su idioma.

## Later

- Por definir.

## Descartado

- Un programa propio para aplicar el estándar: los comandos bastan ([ADR 0001](adr/0001-distribuir-como-skill.md)).
- Herramientas que solo optimizan al asistente en la máquina de cada persona ([ADR 0003](adr/0003-catalogo-una-herramienta-por-necesidad.md)).
- Generar skills propias para cada proyecto: duplicarían a agent-skills y se desfasarían.
