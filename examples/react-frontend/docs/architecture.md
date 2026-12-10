# Arquitectura

## Módulos

<!-- Diagrama generado con Archify desde el código real: un nodo por módulo y una flecha por dependencia. -->
<!-- Hecho a mano desde los imports porque Archify aún no está instalado: regenéralo con la skill `archify` cuando esté disponible. -->

```mermaid
flowchart LR
    main["src/main.jsx"] --> page["orders/OrdersPage.jsx"]
    page --> api["orders/api.js"]
    test["orders/total.test.js"] --> total["orders/total.js"]
```

| Módulo | Responsabilidad |
|---|---|
| `src/main.jsx` | Punto de entrada: monta `OrdersPage` en `#root` |
| `src/features/orders/OrdersPage.jsx` | Página que pide y lista los pedidos |
| `src/features/orders/api.js` | Llamada `GET /orders` a la API configurada en `VITE_API_URL` |
| `src/features/orders/total.js` | Suma los totales de una lista de pedidos; por ahora solo lo usan las pruebas |

## Reglas de dependencia

Una carpeta por funcionalidad o página (`src/features/orders/`) con componentes, lógica y estado; `src/shared/ui/` solo para lo usado en dos o más. Una funcionalidad no importa componentes internos de otra; solo lo publicado en `shared/ui/`.
