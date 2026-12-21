# Nombres propios en lugar de estándar

| Status | Date | Occurrences |
|---|---|---|
| Adopted | 2026-12-09 | 1 |

## Cuándo aplica

Al crear una carpeta o un archivo en este repositorio o en las plantillas.

## Problema

El plugin usó nombres inventados (`playbook/`, `standard/`, `templates/`) cuando la especificación de skills define `references/` y `assets/`. Contradecía la regla del propio estándar y confundía a quien conoce las skills.

## Solución

Antes de nombrar algo, buscar el nombre de la especificación o de la convención del ecosistema. Quedó como regla en [coding.md](../guidelines/coding.md) y en el [ADR 0004](../adr/0004-estructura-del-plugin.md).

## Prueba

No se puede probar: elegir un nombre estándar es criterio de revisión.

## Evidencia

- 2026-12-09: corrección de la persona al revisar la estructura del plugin.
