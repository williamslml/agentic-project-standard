# Código

Las reglas de código de este proyecto. Mandan sobre las preferencias de cualquier persona o asistente.

## Nombres

- TypeScript en modo estricto (`strict: true` en `tsconfig.json`).
- Nombres del código en inglés: `Event`, `nextEvent`, `src/features/events/`.
- Una carpeta por funcionalidad en `src/features/<funcionalidad>/`; se importa con el alias `@/` (`@/features/events/next`), no con rutas relativas largas.

## Criterio

- Resuelve el caso general: un ejemplo ilustra, no es la lista de casos.
- Lo que cambia de un proyecto a otro (ramas, rutas, herramientas, idioma) se lee de él o de su configuración.
- Lo que protege (bloqueos, secretos, aprobaciones) es fijo: un solo sitio, con su prueba y su motivo.

## Errores

<!-- Cómo se lanzan, se propagan y se muestran los errores. Un ejemplo de qué sí y qué no. -->
Por definir.

## Prohibido

<!-- Lo que no se hace en este proyecto, con el motivo. -->
Por definir.
