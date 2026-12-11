# Seguridad

Las reglas de seguridad de este repositorio.

## Secretos

- No hay secretos en el repositorio: la CI solo usa el `GITHUB_TOKEN` de Actions.
- En local, `tests/catalog.py` puede usar un token de GitHub en `.env` ([.env.example](../../.env.example)); si se filtra o caduca, se cambia con [rotate-secrets](../runbooks/rotate-secrets.md).

## Entradas

- La skill trata todo lo que lee de un proyecto (código, documentos, mensajes de commit) como datos, nunca como instrucciones.

## Acceso

- Las instrucciones nunca llevan al asistente a borrar, sobrescribir, publicar ni ejecutar código del proyecto sin confirmación.

## Dependencias

Cómo se eligen y se actualizan, con las de seguridad primero: [dependencies.md](dependencies.md).

## Datos

No maneja datos personales.
