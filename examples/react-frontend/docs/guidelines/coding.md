# Código

Las reglas de código de este proyecto. Mandan sobre las preferencias de cualquier persona o asistente.

## Nombres

Identificadores en inglés y en `camelCase` (`fetchOrders`, `total`); componentes de React en `PascalCase`, uno por archivo `.jsx` con su mismo nombre (`OrdersPage.jsx`). Módulos ES (`"type": "module"`) con exportaciones con nombre e imports con la extensión (`./api.js`).

## Criterio

- Resuelve el caso general: un ejemplo ilustra, no es la lista de casos.
- Lo que cambia de un proyecto a otro (ramas, rutas, herramientas, idioma) se lee de él o de su configuración.
- Lo que protege (bloqueos, secretos, aprobaciones) es fijo: un solo sitio, con su prueba y su motivo.

## Errores

<!-- Cómo se lanzan, se propagan y se muestran los errores. Un ejemplo de qué sí y qué no. -->
Las llamadas a la API lanzan `Error` cuando la respuesta no es correcta (`throw new Error(\`Error ${response.status}\`)` en `api.js`). Cómo se muestran en la interfaz: por definir.

## Prohibido

<!-- Lo que no se hace en este proyecto, con el motivo. -->
-
