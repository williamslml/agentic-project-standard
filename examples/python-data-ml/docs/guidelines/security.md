# Seguridad

Las reglas de seguridad de este proyecto.

## Secretos

- Nunca en el código ni en el repositorio: se leen de variables de entorno ([.env.example](../../.env.example)).
- Un secreto que llegó a un commit se da por expuesto y se cambia ([rotate-secrets](../runbooks/rotate-secrets.md)).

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
- El CSV de clientes (`data/`) y los modelos entrenados (`models/`) no se suben al repositorio: están en `.gitignore`.
- Qué datos personales contiene el CSV y cómo se protegen: Por definir.
