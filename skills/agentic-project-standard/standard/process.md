# Proceso de desarrollo

El trabajo de desarrollo (especificar, planificar, construir, probar, depurar y revisar) lo guía [agent-skills](catalog.md#agent-skills). Este estándar no entra en cómo se hace: dice qué documentos del proyecto se mantienen al día en cada momento y qué herramienta del catálogo ayuda.

| Momento | Qué se actualiza | Herramienta |
|---|---|---|
| Se toma una decisión difícil de revertir (framework, base de datos, estructura, contrato público) | Un ADR en `docs/adr/` y su línea en el índice | — |
| Cambian los módulos o sus dependencias | `docs/architecture.md`, por el asistente | Archify; en la CI, su análisis avisa de desvíos |
| Cambia la API | `docs/api/openapi.json`, regenerado solo en la CI | Spectral y oasdiff |
| Cambia cómo se instala, se usa o se prueba | `README.md` y el bloque de `AGENTS.md` | — |
| Un fallo no era obvio y puede repetirse | Una lección en `docs/lessons/` | — |
| Aparece un paso manual que alguien repetirá | Un runbook en `docs/runbooks/` | — |
| Se prepara la solicitud de cambios | La descripción con la plantilla; el asunto del commit, que será la línea del CHANGELOG | GitHub CLI |
| Se publica una versión | CHANGELOG, versión, tag y publicación | release-please |
| Una dependencia tiene versión nueva | La solicitud que abre Dependabot | Dependabot |

## Reglas

- **Los documentos se actualizan en el mismo cambio** que los vuelve incorrectos, no después.
- **En nombres, documentos y estructura manda este estándar** sobre cualquier skill ([catalog.md](catalog.md#quién-manda-en-cada-tema)).
- **El asistente no hace commit, push ni merge** sin que la persona lo pida.
