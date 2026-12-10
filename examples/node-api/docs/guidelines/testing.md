# Pruebas

Qué se prueba en este proyecto y cómo.

## Qué se prueba

- Cada ruta de cada recurso.

## Tipos

| Tipo | Carpeta | Herramienta |
|---|---|---|
| Unitarias | `tests/unit/` | `node:test` |

## Reglas

- Cada cambio lleva su prueba, y cada error corregido una prueba que lo reproduce.
- Una prueba por comportamiento, con un nombre que lo describa.
- Sin red real ni servicios externos en las unitarias.
- Comando: `npm test`.
