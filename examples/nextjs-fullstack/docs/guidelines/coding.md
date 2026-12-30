# Código

Las reglas de código de este proyecto. Mandan sobre las preferencias de cualquier persona o asistente.

## Nombres

- El código nombra en inglés (`listBookings`, `createBooking`, `guest`); los mensajes para personas, en español.
- Funciones y variables en `camelCase`; modelos de Prisma en `PascalCase` y singular (`Booking`).
- Una carpeta por funcionalidad en `src/features/`, en plural (`bookings`).
- TypeScript en modo estricto (`strict: true`); se importa desde `src/` con el alias `@/`.

## Criterio

- Resuelve el caso general: un ejemplo ilustra, no es la lista de casos.
- Lo que cambia de un proyecto a otro (ramas, rutas, herramientas, idioma) se lee de él o de su configuración.
- Lo que protege (bloqueos, secretos, aprobaciones) es fijo: un solo sitio, con su prueba y su motivo.

## Errores

<!-- Cómo se lanzan, se propagan y se muestran los errores. Un ejemplo de qué sí y qué no. -->
Las rutas de la API responden los errores de validación con JSON `{ "error": "<mensaje>" }` y el código HTTP que corresponde (ver [api.md](api.md#errores)). Cómo se tratan los errores de la base de datos: por definir.

## Prohibido

<!-- Lo que no se hace en este proyecto, con el motivo. -->
- Acceder a la base de datos desde la interfaz o desde una ruta sin pasar por `src/features/<funcionalidad>/`: mezcla capas y duplica consultas.
