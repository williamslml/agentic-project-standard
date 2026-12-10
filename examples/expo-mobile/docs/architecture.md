# Arquitectura

## Módulos

<!-- Diagrama generado con Archify desde el código real: un nodo por módulo y una flecha por dependencia. -->
<!-- Escrito a mano desde los imports porque Archify aún no está instalado: regenéralo con la skill `archify` cuando esté disponible. -->

```mermaid
flowchart LR
    home["app/index.tsx (Inicio)"] --> events["src/features/events"]
```

| Módulo | Responsabilidad |
|---|---|
| `app/index.tsx` | Pantalla de inicio: muestra el próximo evento |
| `src/features/events` | Tipo `Event` y `nextEvent`, que elige el evento futuro más cercano |

## Reglas de dependencia

Una carpeta por funcionalidad o pantalla, con la convención del framework (rutas en `app/` por Expo Router, lógica en `src/features/`). Una pantalla no importa otra; la navegación y los datos compartidos pasan por `core/`.
