# Cambiar un secreto

| Status | Verified |
|---|---|
| Needs review | — |

<!-- Status: Active o "Needs review" si el sistema cambió y nadie lo ha comprobado. Verified: la última vez que se siguió entero. -->

## Cuándo usarlo

Cuando una clave o un token caduca, se filtró o lo tenía alguien que ya no está en el proyecto.

## Requisitos previos

- Acceso a la consola de AWS o a la AWS CLI con permiso para gestionar las claves del usuario de IAM afectado.

## Pasos

<!-- Crear el secreto nuevo, guardarlo en el gestor de secretos, desplegar, comprobar y solo entonces revocar el anterior. Cada paso con el comando exacto. -->
1. Crear una clave nueva: `aws iam create-access-key --user-name <usuario>`.
2. Ponerla en `.env` (`AWS_ACCESS_KEY_ID` y `AWS_SECRET_ACCESS_KEY`) o en el perfil de `~/.aws`.
3. Comprobar que funciona: `make build ENV=staging`.
4. Desactivar la anterior: `aws iam update-access-key --user-name <usuario> --access-key-id <clave-anterior> --status Inactive`.
5. Cuando todo siga funcionando, borrarla: `aws iam delete-access-key --user-name <usuario> --access-key-id <clave-anterior>`.

## Cómo comprobar que salió bien

El servicio funciona con el secreto nuevo y el anterior ya no da acceso.

## Si algo falla

Mientras no se haya borrado, reactivar la clave anterior: `aws iam update-access-key --user-name <usuario> --access-key-id <clave-anterior> --status Active`.
