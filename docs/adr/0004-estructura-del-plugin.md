# 0004. Estructura del plugin

| Status | Date |
|---|---|
| Accepted | 2026-12-09 |

## Contexto

El repositorio es a la vez un plugin para Claude Code y Codex y un proyecto que cumple su propio estándar. Los cinco comandos comparten el estándar, sus reglas y las plantillas.

## Decisión

Se siguen los nombres de la especificación de skills: `skills/` con un comando por carpeta, `references/` con lo que el asistente lee cuando lo necesita (el estándar y las reglas de aplicación) y `assets/` con los recursos, con las plantillas que se copian a cada proyecto en `assets/templates/`. La subcarpeta evita confundir rutas como `assets/templates/docs/` con la documentación del repositorio, y deja `assets/` libre para otros recursos.

## Alternativas

- Nombres propios (`playbook/`, `standard/`, `templates/`): no los entiende quien conoce las skills y contradicen la regla del estándar de usar nombres estándar.
- Todo dentro de una sola skill: se pierde el comando por acción y cada uno carga instrucciones que no necesita.

## Consecuencias

- Cada carpeta tiene un nombre que cualquiera reconoce.
- El plugin se instala completo; no se puede copiar una sola carpeta a mano.
