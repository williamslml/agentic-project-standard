# Seguridad

Las reglas de seguridad de este proyecto.

## Secretos

- Nunca en el código ni en el repositorio: se leen de variables de entorno ([.env.example](../../.env.example)).
- Un secreto que llegó a un commit se da por expuesto y se cambia ([rotate-secrets](../runbooks/rotate-secrets.md)).
- Las variables `VITE_*` acaban en el paquete del navegador: nunca guardan un secreto.

## Entradas

<!-- Cómo se valida toda entrada externa (peticiones, archivos, variables) y con qué librería. -->
Por definir.

## Acceso

<!-- Cómo se autentica y cómo se comprueban los permisos. -->
Por definir.

## Dependencias

- Dependabot propone las actualizaciones; las de seguridad se fusionan primero.
- Una dependencia nueva se justifica en la solicitud de cambios.

## Datos

<!-- Qué datos personales o sensibles maneja el proyecto, dónde se guardan y cómo se protegen. Si maneja datos personales o pagos, añade el modelo de amenazas: qué se protege, de quién y cómo. -->
Muestra el cliente y el total de cada pedido, leídos de la API; no los guarda. Modelo de amenazas: por definir.
