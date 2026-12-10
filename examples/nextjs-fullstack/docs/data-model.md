# Modelo de datos

## Entidades

<!-- Diagrama de entidades y relaciones, sacado de los modelos o migraciones reales. -->

```mermaid
erDiagram
    Booking {
        Int id PK
        String guest
        DateTime date
        DateTime createdAt
    }
```

| Entidad | Contenido | Tabla |
|---|---|---|
| Reserva (`Booking`) | Huésped, fecha reservada y fecha de creación | `Booking` |

## Reglas

<!-- Restricciones que no se ven en el diagrama: campos únicos, borrados lógicos, datos personales y cómo se protegen. -->
- `id` se asigna solo, con autoincremento; `createdAt` toma la fecha en que se crea la reserva.
- `guest` es un dato personal (el nombre de una persona). Cómo se protege: por definir.
- El esquema vive en `prisma/schema.prisma`; aún no hay migraciones.
