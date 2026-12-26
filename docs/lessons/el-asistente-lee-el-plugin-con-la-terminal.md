# El asistente lee el plugin con la terminal

| Status | Date | Occurrences |
|---|---|---|
| Adopted | 2026-12-15 | 2 |

## Cuándo aplica

Cuando un comando del plugin tiene que leer sus propios archivos (`references/`, `assets/templates/`, `VERSION`).

## Problema

Al ejecutar `/aps:init`, lo primero que hizo el asistente fue `cd <carpeta del plugin> && cat references/...`. La carpeta del plugin está fuera del proyecto, así que en una sesión normal la terminal pide permiso antes de leer nada. Después sí lo leyó bien, con la herramienta de lectura.

## Solución

Cada `SKILL.md` dice que las referencias se leen con la herramienta de lectura de archivos y, si el asistente no tiene una, como Codex, con la terminal y solo para leer. Es la regla de la cabecera de cada comando, en `skills/`. La herramienta de lectura también puede pedir permiso, porque la carpeta queda fuera del proyecto: es de solo lectura y se concede una vez por carpeta.

## Prueba

`tests/check.py` avisa si un comando no dice cómo leer las referencias sin herramienta de lectura.

## Evidencia

- 2026-12-11: `/aps:init` sobre argoz con `claude -p`; la segunda ejecución, con la regla, ya no usó la terminal.
- 2026-12-15: `codex exec '$aps:init'` no llegó al plan, porque la regla prohibía la terminal y Codex no tenía otra forma de leer.
- 2026-12-26: `/aps:init` en una sesión interactiva de Claude Code 2.1.332, en modo manual y con `--plugin-dir`: leyó `references/` con la herramienta de lectura, y esta pidió permiso. Con el plugin instalado queda sin comprobar.
