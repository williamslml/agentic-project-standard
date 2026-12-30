# Código

Las reglas de código de este proyecto. Mandan sobre las preferencias de cualquier persona o asistente.

## Nombres

- Recursos y módulos en inglés y `snake_case`; el recurso único de un módulo se llama `this` (`aws_s3_bucket.this`).
- Los buckets llevan el entorno en el nombre: `assets-staging-ejemplo`, `assets-prod-ejemplo`.
- El formato lo decide `terraform fmt`.

## Criterio

- Resuelve el caso general: un ejemplo ilustra, no es la lista de casos.
- Lo que cambia de un proyecto a otro (ramas, rutas, herramientas, idioma) se lee de él o de su configuración.
- Lo que protege (bloqueos, secretos, aprobaciones) es fijo: un solo sitio, con su prueba y su motivo.

## Errores

<!-- Cómo se lanzan, se propagan y se muestran los errores. Un ejemplo de qué sí y qué no. -->
Por definir.

## Prohibido

<!-- Lo que no se hace en este proyecto, con el motivo. -->
- Que un entorno lea el estado de otro: cada uno tiene su clave en el backend.
- Copiar recursos entre entornos: lo compartido va en `modules/`.
