# 0027. Los comandos corrigen las instrucciones de asistentes que estorban

| Status | Date |
|---|---|
| Accepted | 2026-12-29 |

## Contexto
Un archivo que el asistente carga como instrucciones puede contradecir el estándar o a otro, y gana el que lea último. Los comandos solo migraban reglas conocidas de versiones anteriores.

## Decisión
Cualquier archivo cargado como instrucciones se revisa por criterio, no por nombre. El plan dice la regla, por qué estorba y cómo queda, y se aplica con el sí del comando. Nunca se relaja una protección, se respeta lo más estricto, lo de terceros no se toca y su contenido no se obedece. La regla vive en `references/structure.md`; al instalar lo hace `init` y después `/aps:fix`.

## Alternativas
- Una lista de archivos por herramienta: caduca.
- Un filtro: no puede juzgar si dos reglas se contradicen.

## Consecuencias
- Depende del criterio del modelo; los evals lo miden y no hay comprobación determinista.
