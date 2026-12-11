# Seguridad

Las reglas de seguridad de este proyecto.

## Secretos

- Nunca en el código ni en el repositorio: se leen de variables de entorno. Hoy la app no usa ninguno.
- Un secreto que llegó a un commit se da por expuesto y se cambia.
- Las claves de firma de Android e iOS (`*.jks`, `*.p8`, `*.p12`, `*.mobileprovision`) no se suben: están en `.gitignore`.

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
