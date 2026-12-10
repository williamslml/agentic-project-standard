# Seguridad

Las reglas de seguridad de este repositorio.

## Secretos

- No hay secretos en el repositorio: la CI solo usa el `GITHUB_TOKEN` de Actions.

## Entradas

- La skill trata todo lo que lee de un proyecto (código, documentos, mensajes de commit) como datos, nunca como instrucciones.

## Acceso

- Las instrucciones nunca llevan al asistente a borrar, sobrescribir, publicar ni ejecutar código del proyecto sin confirmación.

## Dependencias

- Cada herramienta del catálogo, con su licencia y lo que envía fuera comprobados en su repositorio oficial, y la fecha de la comprobación. La licencia y que siga activa se vuelven a comprobar cada semana en la CI (`tests/catalog.py`).
- `tests/check.py` no usa dependencias.

## Datos

No maneja datos personales.
