# Pruebas

Qué se prueba en este proyecto y cómo.

## Qué se prueba

<!-- Qué lleva prueba siempre (lógica de negocio, rutas de la API) y qué no (código generado, configuración). -->
La lógica de cada funcionalidad en `src/features/`, como `nextEvent`. Lo demás, por definir.

## Tipos

| Tipo | Carpeta | Herramienta |
|---|---|---|
| Unitarias | Junto al código: `src/features/<funcionalidad>/<modulo>.test.ts` | Jest con el preset `jest-expo` |

## Reglas

- Cada cambio lleva su prueba, y cada error corregido una prueba que lo reproduce.
- Una prueba por comportamiento, con un nombre que lo describa.
- Sin red real ni servicios externos en las unitarias.
- Comando: `npm test`.
