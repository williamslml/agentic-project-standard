# Arquitectura

## Módulos

<!-- Diagrama generado con Archify desde el código real: un nodo por módulo y una flecha por dependencia. -->
<!-- Escrito a mano desde los imports porque Archify aún no está instalado. Regenéralo con la skill archify cuando esté disponible. -->

```mermaid
flowchart LR
    train["train"] --> ingest["ingest"]
    train --> features["features"]
    evaluate["evaluate"]
    notebooks["notebooks"]
```

| Módulo | Responsabilidad |
|---|---|
| `ingest` | Lee el CSV de clientes de `DATA_PATH` |
| `features` | Calcula las variables del modelo |
| `train` | Entrena el modelo y lo guarda en `models/` |
| `evaluate` | Calcula métricas (AUC) |
| `notebooks` | Exploración; no forma parte del código productivo |

## Reglas de dependencia

Se empieza con una carpeta por etapa del proceso (`ingest/`, `features/`, `train/`, `evaluate/`, `serve/`) y los notebooks en `notebooks/`, fuera del código productivo. `serve/` no depende de `notebooks/`.
