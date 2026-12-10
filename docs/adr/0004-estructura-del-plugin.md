# 0004. Estructura del plugin

| Status | Date |
|---|---|
| Accepted | 2026-12-09 |

## Contexto

El repositorio es a la vez un plugin para Claude Code y Codex y un proyecto que cumple su propio estándar. Los plugins exigen sus comandos en `skills/`, y los cinco comandos comparten reglas, el estándar y las plantillas. Esas carpetas no están en los nombres estándar del mapa.

## Decisión

La raíz del plugin tiene cuatro carpetas propias: `skills/` (un comando por carpeta), `playbook/` (lo que comparten los comandos), `standard/` (las reglas del estándar) y `templates/` (los archivos que se copian a cada proyecto).

## Alternativas

- Todo dentro de una sola skill: se pierde el comando por acción y cada uno carga instrucciones que no necesita.
- `standard/` y `templates/` dentro de `docs/`: mezclaría lo que se publica con la documentación del repositorio.

## Consecuencias

- Cada carpeta tiene una sola función, y `AGENTS.md` las declara.
- El plugin se instala completo; no se puede copiar una sola carpeta a mano.
