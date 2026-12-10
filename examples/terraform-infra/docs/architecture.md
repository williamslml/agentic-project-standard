# Arquitectura

## Módulos

<!-- Diagrama escrito a mano desde los bloques `module` del código: Archify no analiza Terraform. Regenéralo si cambian los módulos. -->

```mermaid
flowchart LR
    staging["envs/staging"] --> bucket["modules/bucket"]
    prod["envs/prod"] --> bucket
```

| Módulo | Responsabilidad |
|---|---|
| `envs/staging` | Entorno de pruebas: backend S3 (`staging/terraform.tfstate`), proveedor AWS en `eu-west-1` y el bucket `assets-staging-ejemplo` |
| `envs/prod` | Producción: backend S3 (`prod/terraform.tfstate`), proveedor AWS en `eu-west-1` y el bucket `assets-prod-ejemplo` |
| `modules/bucket` | Bucket S3 con versionado activado. Entrada: `name`. Salida: `arn` |

## Reglas de dependencia

Una carpeta por entorno (`envs/staging/`, `envs/prod/`) que usa módulos de `modules/`. Un entorno nunca usa el estado de otro; lo compartido vive en `modules/`.
