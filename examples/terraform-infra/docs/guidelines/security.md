# Seguridad

Las reglas de seguridad de este proyecto.

## Secretos

- Nunca en el código ni en el repositorio: se leen de variables de entorno ([.env.example](../../.env.example)).
- Un secreto que llegó a un commit se da por expuesto y se cambia ([rotate-secrets](../runbooks/rotate-secrets.md)).
- Los archivos de estado (`*.tfstate`) y de variables (`*.tfvars`) pueden contener secretos: no se suben y el estado vive solo en el backend S3.

## Entradas

<!-- Cómo se valida toda entrada externa (peticiones, archivos, variables) y con qué librería. -->
Por definir.

## Acceso

<!-- Cómo se autentica y cómo se comprueban los permisos. -->
Por definir.

## Dependencias

- La versión del proveedor de AWS se fija con un rango (`~> 6.0`) en cada entorno.
- Una dependencia nueva se justifica en la solicitud de cambios.

## Datos

<!-- Qué datos personales o sensibles maneja el proyecto, dónde se guardan y cómo se protegen. Si maneja datos personales o pagos, añade el modelo de amenazas: qué se protege, de quién y cómo. -->
Por definir.
