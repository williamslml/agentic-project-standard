# 0002. Nombres estándar en inglés y contenido en español

| Status | Date |
|---|---|
| Accepted | 2026-12-09 |

## Contexto

Las herramientas, los frameworks y quien llega nuevo a un proyecto esperan nombres conocidos (`docs/adr/`, `CHANGELOG.md`, `Added`, `feat`). A la vez, el estándar está pensado para equipos que escriben en español.

## Decisión

Carpetas, archivos, claves, comandos y nombres de apartados estándar, en inglés. Documentos, mensajes de commit y explicaciones, en español neutro.

## Alternativas

- Todo en español: rompería convenciones que leen las herramientas, como los tipos de Conventional Commits o los apartados de Keep a Changelog.
- Todo en inglés: alejaría el estándar de los equipos a los que se dirige.

## Consecuencias

- Las plantillas mezclan los dos idiomas a propósito, y la skill traduce el contenido si el equipo escribe en otro idioma.
- La descripción del repositorio y sus temas van en inglés para que se encuentre en las búsquedas.
- El estándar se publica también en inglés, en `references/en/`, para quien no lee español. Manda el original en español: los comandos lo leen a él, y `tests/check.py` avisa si la traducción se desfasa.
