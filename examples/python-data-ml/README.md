<div align="center">

# churn-model

**Modelo de regresión logística que predice la baja de clientes a partir de su antigüedad y su gasto mensual.**

[Instalación](#instalación) · [Uso](#uso) · [Seguridad](#seguridad) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Python 3.11 o superior, [uv](https://docs.astral.sh/uv/) y el CSV de clientes en `data/raw/customers.csv` (o en la ruta que indiques en `DATA_PATH`).

```bash
uv sync
cp .env.example .env
mkdir -p models
uv run python -m train.train
```

Las variables de `.env` están explicadas en [.env.example](.env.example).

## Uso

Ejecuta `uv run python -m train.train`: lee el CSV de clientes, calcula las variables y entrena el modelo, que queda guardado en `models/churn.joblib`.

## Seguridad

Los datos de clientes y los modelos entrenados se quedan en tu equipo.

| Dato | Lugar |
|---|---|
| CSV de clientes | `data/raw/customers.csv` o la ruta de `DATA_PATH`, fuera de Git |
| Modelo entrenado | `models/churn.joblib`, fuera de Git |
| Configuración | `.env`, fuera de Git |

El proyecto no anonimiza los datos ni controla quién accede a ellos. Los detalles están en [security.md](docs/guidelines/security.md).

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `ingest/` | Carga de datos |
| `features/` | Cálculo de variables |
| `train/` | Entrenamiento |
| `evaluate/` | Métricas |
| `notebooks/` | Exploración, fuera del código productivo |
| `tests/` | Pruebas con pytest |
| `docs/` | Documentación del proyecto |

Pruebas:

```bash
uv run python -m pytest  # pruebas unitarias
```
