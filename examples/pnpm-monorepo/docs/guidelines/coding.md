# Código

Las reglas de código de este proyecto. Mandan sobre las preferencias de cualquier persona o asistente.

## Nombres

- En inglés y en `camelCase` para funciones y variables (`format`, `cents`).
- Módulos ES (`"type": "module"`) con exportaciones con nombre: `export const format = …`, no `export default`.
- Cada paquete se llama `@plataforma/<carpeta>` (`@plataforma/money` vive en `packages/money/`).

## Errores

<!-- Cómo se lanzan, se propagan y se muestran los errores. Un ejemplo de qué sí y qué no. -->
Por definir.

## Prohibido

<!-- Lo que no se hace en este proyecto, con el motivo. -->
- Importar el código interno de otra aplicación (`apps/web` desde `apps/api`, o al revés): lo compartido va en un paquete de `packages/` y se importa por su nombre (`@plataforma/money`).
