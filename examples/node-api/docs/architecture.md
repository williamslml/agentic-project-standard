# Arquitectura

## Módulos

```mermaid
flowchart LR
    server["src/server.js"] --> orders["src/orders"]
    server --> users["src/users"]
```

| Módulo | Responsabilidad |
|---|---|
| `src/server.js` | Crea la aplicación y monta `/orders` y `/users` |
| `src/orders` | Rutas del recurso pedidos |
| `src/users` | Rutas del recurso usuarios |

## Reglas de dependencia

Una carpeta por recurso con sus rutas, lógica y datos juntos; `src/shared/` solo para autenticación, configuración y errores. Una funcionalidad no importa a otra: lo compartido pasa por `shared/`.
