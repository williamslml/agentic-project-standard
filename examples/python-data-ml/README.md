<div align="center">

# churn-model

**Modelo de regresión logística que predice la baja de clientes a partir de su antigüedad y su gasto mensual.**

<p>
<img src="https://img.shields.io/badge/python-%3E%3D3.11-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.11 o superior">
</p>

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

Completa `.env` a partir de [.env.example](.env.example).

## Uso

Ejecuta `uv run python -m train.train`: lee el CSV de clientes, calcula las variables y entrena el modelo, que queda guardado en `models/churn.joblib`.

| Parte | Contenido |
|---|---|
| `ingest/load.py` | Lee el CSV de clientes de `DATA_PATH` |
| `features/build.py` | Calcula las variables del modelo: antigüedad en años y gasto mensual |
| `train/train.py` | Entrena la regresión logística con la columna `churned` y la guarda en `models/` |
| `evaluate/report.py` | Calcula el AUC de unas predicciones |
| `notebooks/exploracion.ipynb` | Exploración de las bajas |

## Seguridad

Los datos de clientes y los modelos entrenados se quedan en tu equipo: no se suben al repositorio.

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

**Licencia:** por definir.
