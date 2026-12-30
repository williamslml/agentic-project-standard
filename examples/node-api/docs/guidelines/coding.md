# Código

Las reglas de código de este proyecto.

## Nombres

- Recursos en inglés y en plural: `orders`, `users`.
- Cada recurso exporta su `Router` y su documentación (`docs`) desde `routes.js`.

## Criterio

- Resuelve el caso general: un ejemplo ilustra, no es la lista de casos.
- Lo que cambia de un proyecto a otro (ramas, rutas, herramientas, idioma) se lee de él o de su configuración.
- Lo que protege (bloqueos, secretos, aprobaciones) es fijo: un solo sitio, con su prueba y su motivo.

## Errores

<!-- Cómo se lanzan, se propagan y se muestran los errores. Un ejemplo de qué sí y qué no. -->
Por definir.

## Prohibido

- Importar un recurso desde otro: lo compartido va en `src/shared/`.
