# Seguridad

Las reglas de seguridad de este proyecto.

## Secretos

- El plugin no usa secretos ni variables de entorno.
- Si alguno hace falta, nunca va en el código ni en el repositorio: se lee de variables de entorno, listadas en `.env.example`.
- Un secreto que llegó a un commit se da por expuesto y se cambia.

## Entradas

<!-- Cómo se valida toda entrada externa (peticiones, archivos, variables) y con qué librería. -->
Por definir.

## Acceso

El plugin no autentica ni pide permisos: la skill solo responde en el chat.

## Dependencias

El plugin no tiene dependencias.

## Datos

El plugin no guarda ni envía datos: las notas quedan en la conversación con el asistente.
