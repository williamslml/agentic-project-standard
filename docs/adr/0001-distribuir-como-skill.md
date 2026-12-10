# 0001. Distribuir el estándar como un plugin de skills, sin programa propio

| Status | Date |
|---|---|
| Accepted | 2026-12-09 |

## Contexto

El estándar tiene que poder aplicarse a cualquier proyecto, en cualquier lenguaje, desde Claude Code y desde Codex. Aplicarlo consiste en leer el proyecto, elegir un perfil, rellenar plantillas e instalar unas pocas herramientas.

## Decisión

Se distribuye como un plugin, `aps`, con un comando por acción en `skills/`, el estándar y las reglas comunes en `references/` y las plantillas en `assets/templates/`. El asistente hace el trabajo; no hay programa propio que instalar.

## Alternativas

- Un programa de línea de comandos: daría resultados idénticos en cada ejecución, pero obliga a instalar un intérprete, mantenerlo en tres sistemas operativos y probarlo, para una tarea que el asistente ya hace bien.
- Solo plantillas para copiar a mano: no elegirían el perfil ni rellenarían los comandos del proyecto.

## Consecuencias

- Se instala igual que cualquier skill y funciona en los dos asistentes.
- El resultado depende de que el asistente siga las instrucciones; por eso cada comando es corto, con tablas y reglas concretas, y solo se ejecuta cuando la persona lo escribe.
- Lo que necesita ser exacto (regenerar el contrato OpenAPI, publicar versiones, revisar la arquitectura) se delega en herramientas del catálogo que corren en la CI.
