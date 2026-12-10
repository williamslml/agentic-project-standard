# Pruebas

Qué se prueba en este repositorio y cómo.

## Qué se prueba

- `tests/check.py`: enlaces (también los vacíos), la cabecera de cada comando y que solo se ejecute por comando en Claude Code y en Codex, que cada marca de las plantillas esté explicada, que la versión coincida en todos los manifiestos, que en la raíz no haya documentos fuera del mapa y el formato de los textos (sin emojis, sin espacios al final y con títulos de columna de una palabra).
- `tests/catalog.py`: cada lunes, la CI comprueba que cada herramienta del catálogo sigue publicada, sin archivar y con la licencia anotada. Si falla, se revisa la herramienta y se actualiza o se retira del catálogo.
- `claude plugin validate .`: que Claude Code reconoce el plugin y sus cinco comandos.
- Si cambia un comando, `references/` o una plantilla: aplicar la skill en un proyecto de ejemplo con Claude Code y con Codex antes de la solicitud de cambios.

## Tipos

| Tipo | Carpeta | Herramienta |
|---|---|---|
| Comprobación estática | `tests/` | Python 3.11 o superior, sin dependencias |
| Prueba real | Un proyecto de ejemplo fuera del repositorio | Claude Code y Codex |

## Reglas

- Cada regla nueva del estándar que se pueda comprobar automáticamente, se comprueba en `tests/check.py`.
- Comando: `python tests/check.py`.
