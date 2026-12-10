# Pruebas

Qué se prueba en este repositorio y cómo.

## Qué se prueba

- `tests/check.py`: enlaces, la cabecera de la skill, que cada marca de las plantillas esté explicada, que la versión coincida en todos los manifiestos y el formato de los textos.
- Si cambia un comando, `references/` o una plantilla: aplicar la skill en un proyecto de ejemplo con Claude Code y con Codex antes de la solicitud de cambios.

## Tipos

| Tipo | Carpeta | Herramienta |
|---|---|---|
| Comprobación estática | `tests/` | Python 3.11 o superior, sin dependencias |
| Prueba real | Un proyecto de ejemplo fuera del repositorio | Claude Code y Codex |

## Reglas

- Cada regla nueva del estándar que se pueda comprobar automáticamente, se comprueba en `tests/check.py`.
- Comando: `python tests/check.py`.
