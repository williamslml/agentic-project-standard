# Seguridad

Las reglas de seguridad de este proyecto.

## Secretos

- Nunca en el código ni en el repositorio: se leen de variables de entorno ([.env.example](../../.env.example)).
- Un secreto que llegó a un commit se da por expuesto y se cambia ([rotate-secrets](../runbooks/rotate-secrets.md)).

## Entradas

<!-- Cómo se valida toda entrada externa (peticiones, archivos, variables) y con qué librería. -->
Hoy se comprueba a mano en la ruta que `guest` y `date` existan (`src/app/api/bookings/route.ts`); no hay librería de validación. Validación de tipos y formatos: por definir.

## Acceso

<!-- Cómo se autentica y cómo se comprueban los permisos. -->
No hay autenticación ni permisos: cualquiera que llegue a la API puede listar y crear reservas. Por definir.

## Dependencias

- Cómo se mantienen al día: por definir (el proyecto no está en GitHub, así que no hay Dependabot).
- Una dependencia nueva se justifica en la solicitud de cambios.

## Datos

<!-- Qué datos personales o sensibles maneja el proyecto, dónde se guardan y cómo se protegen. Si maneja datos personales o pagos, añade el modelo de amenazas: qué se protege, de quién y cómo. -->
Se guardan nombres de huéspedes (dato personal) y fechas de reserva en PostgreSQL, tabla `Booking`. Cómo se protegen y el modelo de amenazas: por definir.
