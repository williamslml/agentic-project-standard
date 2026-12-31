# Código

Las reglas de las skills de este proyecto. Mandan sobre las preferencias de cualquier persona o asistente.

## Nombres

- Carpetas de skills en español y `kebab-case`, con el mismo nombre en `name`: `redactar`.
- `description` dice qué hace y con qué, en una frase: el asistente la lee para saber cuándo sirve.

## Criterio

- Resuelve el caso general: un ejemplo ilustra, no es la lista de casos.
- Lo que cambia de un proyecto a otro (ramas, rutas, herramientas, idioma) se lee de él o de su configuración.
- Lo que protege (bloqueos, secretos, aprobaciones) es fijo: un solo sitio, con su prueba y su motivo.

## Errores

Si falta un dato, la skill lo pide o lo deja `Por definir`; no lo inventa.

## Prohibido

- Que una skill lea la carpeta de otra: lo compartido irá en `references/`.
