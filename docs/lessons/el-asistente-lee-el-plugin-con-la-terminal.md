# El asistente lee el plugin con la terminal

| Status | Date | Occurrences |
|---|---|---|
| Adopted | 2026-12-11 | 1 |

## Cuándo aplica

Cuando un comando del plugin tiene que leer sus propios archivos (`references/`, `assets/templates/`, `VERSION`).

## Problema

Al ejecutar `/aps:init`, lo primero que hizo el asistente fue `cd <carpeta del plugin> && cat references/...`. La carpeta del plugin está fuera del proyecto, así que en una sesión normal la terminal pide permiso antes de leer nada. Después sí lo leyó bien, con la herramienta de lectura.

## Solución

Cada `SKILL.md` dice que las referencias se leen con la herramienta de lectura de archivos, nunca con la terminal, y por qué. Es la regla de la cabecera de cada comando, en `skills/`.

## Evidencia

- 2026-12-11: `/aps:init` sobre argoz con `claude -p`; la segunda ejecución, con la regla, ya no usó la terminal.
