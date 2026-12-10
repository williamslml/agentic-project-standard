# Arquitectura

## Módulos

<!-- Diagrama generado con Archify desde el código real: un nodo por módulo y una flecha por dependencia. -->
<!-- Escrito a mano desde los imports porque Archify aún no está instalado. Regenéralo con la skill `archify` cuando esté disponible. -->

```mermaid
flowchart LR
    page["src/app/page.tsx"] --> bookings["src/features/bookings"]
    api["src/app/api/bookings"] --> bookings
    bookings --> prisma["@prisma/client"]
    prisma --> db[("PostgreSQL")]
```

| Módulo | Responsabilidad |
|---|---|
| `src/app/page.tsx` | Página de inicio: muestra la lista de reservas |
| `src/app/api/bookings/` | Ruta HTTP `/api/bookings`: lista (`GET`) y crea (`POST`) reservas |
| `src/features/bookings/` | Lógica y acceso a datos de las reservas (`listBookings`, `createBooking`) |
| `prisma/` | Esquema de la base de datos y cliente generado |

## Reglas de dependencia

Una carpeta por funcionalidad que cruza interfaz, lógica y datos, respetando las rutas del framework (`src/app/` de Next.js). La interfaz no accede a la base de datos: pasa por la API de su funcionalidad.
