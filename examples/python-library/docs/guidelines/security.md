# Seguridad

Las reglas de seguridad de este proyecto.

## Secretos

- La librería no usa secretos ni variables de entorno.
- Si alguno hace falta, nunca va en el código ni en el repositorio: se lee de variables de entorno, listadas en `.env.example`.
- Un secreto que llegó a un commit se da por expuesto y se cambia.

## Entradas

<!-- Cómo se valida toda entrada externa (peticiones, archivos, variables) y con qué librería. -->
Por definir.

## Acceso

La librería no autentica ni comprueba permisos: se ejecuta dentro del programa que la importa.

## Dependencias

- La librería no tiene dependencias en ejecución; `pytest` y `ruff` son solo de desarrollo.
- Una dependencia nueva se justifica en la solicitud de cambios.

## Datos

La librería no guarda ni envía datos: transforma el texto que recibe y lo devuelve.
