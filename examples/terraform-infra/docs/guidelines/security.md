# Seguridad

Las reglas de seguridad de este proyecto.

## Secretos

- Nunca en el código ni en el repositorio: las credenciales de AWS se toman del entorno de quien ejecuta Terraform.
- Los archivos de estado (`*.tfstate`) y de variables (`*.tfvars`) no se suben: están en `.gitignore`.

## Entradas

<!-- Cómo se valida toda entrada externa (peticiones, archivos, variables) y con qué librería. -->
Por definir.

## Acceso

<!-- Cómo se autentica y cómo se comprueban los permisos. -->
Por definir.

## Dependencias

Cómo se eligen y se actualizan, con las de seguridad primero: [dependencies.md](dependencies.md).

## Datos

<!-- Qué datos personales o sensibles maneja el proyecto, dónde se guardan y cómo se protegen. Si maneja datos personales o pagos, añade el modelo de amenazas: qué se protege, de quién y cómo. -->
Por definir.
