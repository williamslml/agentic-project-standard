# Código

Las reglas de código de este proyecto. Mandan sobre las preferencias de cualquier persona o asistente.

## Nombres

- Funciones, parámetros y módulos en inglés y `snake_case`: `slugify`, `separator`, `core`.
- Las pruebas describen el comportamiento en español: `test_quita_acentos`.
- Funciones públicas con anotaciones de tipo y un docstring de una línea en español.
- Ruff revisa y formatea el código, con líneas de hasta 100 caracteres (`[tool.ruff]` en `pyproject.toml`).

## Criterio

- Resuelve el caso general: un ejemplo ilustra, no es la lista de casos.
- Lo que cambia de un proyecto a otro (ramas, rutas, herramientas, idioma) se lee de él o de su configuración.
- Lo que protege (bloqueos, secretos, aprobaciones) es fijo: un solo sitio, con su prueba y su motivo.

## Errores

<!-- Cómo se lanzan, se propagan y se muestran los errores. Un ejemplo de qué sí y qué no. -->
Por definir.

## Prohibido

<!-- Lo que no se hace en este proyecto, con el motivo. -->
- Importar `slugkit.core` u otros módulos internos desde fuera de la librería: el único contrato público es lo que exporta `slugkit/__init__.py`.
