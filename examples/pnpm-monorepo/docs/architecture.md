# Arquitectura

## Módulos

<!-- Diagrama generado con Archify desde el código real: un nodo por módulo y una flecha por dependencia. -->
<!-- Escrito a mano desde los imports porque Archify aún no está instalado: regenéralo con la skill `archify` cuando esté. -->

```mermaid
flowchart LR
    api["apps/api"] --> money["packages/money"]
    web["apps/web"] --> money
    api --> fastify["fastify (externa)"]
```

| Módulo | Responsabilidad |
|---|---|
| `apps/api` (`@plataforma/api`) | API HTTP con Fastify; expone `GET /price` |
| `apps/web` (`@plataforma/web`) | Web con Vite que muestra el precio formateado |
| `packages/money` (`@plataforma/money`) | Formatea importes en céntimos como texto con moneda |

## Reglas de dependencia

Cada aplicación es un paquete en `apps/` y lo compartido de verdad va en `packages/`, con los workspaces de pnpm. Una aplicación no importa el código interno de otra: solo paquetes de `packages/`.
