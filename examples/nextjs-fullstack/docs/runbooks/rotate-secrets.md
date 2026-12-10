# Cambiar un secreto

| Status | Verified |
|---|---|
| Needs review | Nunca |

<!-- Status: Active o "Needs review" si el sistema cambió y nadie lo ha comprobado. Verified: la última vez que se siguió entero. -->

## Cuándo usarlo

Cuando una clave o un token caduca, se filtró o lo tenía alguien que ya no está en el proyecto. El único secreto del proyecto es `DATABASE_URL`.

## Requisitos previos

<!-- Accesos, herramientas y versiones necesarios. -->
- Acceso de administración a la base de datos PostgreSQL para crear y revocar credenciales.

## Pasos

<!-- Crear el secreto nuevo, guardarlo en el gestor de secretos, desplegar, comprobar y solo entonces revocar el anterior. Cada paso con el comando exacto. -->
Por definir.

## Cómo comprobar que salió bien

El servicio funciona con el secreto nuevo y el anterior ya no da acceso.

## Si algo falla

<!-- Cómo volver al secreto anterior si aún no se revocó. -->
Por definir.
