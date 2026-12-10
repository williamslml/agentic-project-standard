# API

Las reglas de la API de este proyecto. El contrato está en `docs/api/openapi.json`.

## Rutas

<!-- Formato de los nombres: plural, minúsculas, con guiones (/orders, /order-items). Anidamiento máximo. -->
En plural y minúsculas, bajo `/api/`, con un archivo `route.ts` de Next.js por recurso: `/api/bookings`. Anidamiento máximo: por definir.

## Errores

<!-- El formato de un error, con un ejemplo. Recomendado: RFC 9457 (application/problem+json). -->
JSON con un campo `error` y el código HTTP que corresponde:

```json
{ "error": "guest y date son obligatorios" }
```

Una petición sin `guest` o sin `date` responde `400`; una reserva creada, `201`.

## Versiones

<!-- Cómo se versiona (/v1 en la ruta o en una cabecera) y cuándo un cambio es incompatible. -->
Por definir.

## Listados

<!-- Paginación, orden y filtros, con un ejemplo de petición. -->
`GET /api/bookings` devuelve todas las reservas ordenadas por fecha ascendente, sin paginación ni filtros. Paginación: por definir.
