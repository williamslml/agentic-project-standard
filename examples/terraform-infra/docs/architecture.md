# Arquitectura

## Módulos

<!-- Diagrama generado con Archify desde el código real: un nodo por módulo y una flecha por dependencia. -->
<!-- Escrito a mano desde los bloques `module` y `source` de Terraform, porque Archify no está instalado. Regenéralo con la skill `archify` cuando esté disponible. -->

```mermaid
flowchart LR
    staging["envs/staging"] --> bucket["modules/bucket"]
    prod["envs/prod"] --> bucket
    bucket --> s3[("AWS S3")]
    staging -. estado .-> tfstate[("s3://tfstate-ejemplo")]
    prod -. estado .-> tfstate
```

| Módulo | Responsabilidad |
|---|---|
| `envs/staging` | Entorno de pruebas: configura el proveedor AWS (`eu-west-1`), su estado en `staging/terraform.tfstate` y el bucket `assets-staging-ejemplo` |
| `envs/prod` | Producción: lo mismo, con el estado en `prod/terraform.tfstate` y el bucket `assets-prod-ejemplo` |
| `modules/bucket` | Crea un bucket S3 con versionado activado; recibe `name` y devuelve `arn` |

## Reglas de dependencia

Una carpeta por entorno (`envs/staging/`, `envs/prod/`) que usa módulos de `modules/`. Un entorno nunca usa el estado de otro; lo compartido vive en `modules/`.
