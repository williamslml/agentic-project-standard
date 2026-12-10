# Arquitectura

## Módulos

<!-- Diagrama generado con Archify desde el código real: un nodo por módulo y una flecha por dependencia. -->
<!-- Escrito a mano desde los imports porque Archify no está instalado todavía: regenéralo con la skill archify. -->

```mermaid
flowchart LR
    api["apps/api"] --> money["packages/money"]
    web["apps/web"] --> money
```

| Módulo | Responsabilidad |
|---|---|
| `apps/api` | API HTTP con Fastify; expone `GET /price` |
| `apps/web` | Interfaz web con Vite; muestra el importe formateado |
| `packages/money` | Formato de importes: `format(cents)` |

## Reglas de dependencia

Un paquete por aplicación en `apps/` y lo compartido de verdad en `packages/`, con los workspaces de pnpm. Una aplicación no importa el código interno de otra; solo paquetes de `packages/`.
