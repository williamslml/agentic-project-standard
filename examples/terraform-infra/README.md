<div align="center">

# terraform-infra

**Infraestructura en AWS con Terraform: un bucket S3 versionado de recursos para los entornos staging y prod.**

<p>
<img alt="Terraform" src="https://img.shields.io/badge/terraform-AWS%20~%3E%206.0-7B42BC?style=for-the-badge&logo=terraform">
<a href="https://github.com/williamslml/agentic-project-standard"><img alt="agentic-project-standard" src="https://img.shields.io/badge/agentic--project--standard-0.2.0-2563eb?style=for-the-badge"></a>
</p>

[Instalación](#instalación) · [Uso](#uso) · [Seguridad](#seguridad) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Terraform (versión por definir), credenciales de AWS con acceso a `eu-west-1` y al bucket de estado `tfstate-ejemplo`.

```bash
git clone <url-del-repositorio>
cd terraform-infra
terraform -chdir=envs/staging init
terraform -chdir=envs/staging plan
```

## Uso

Cada entorno se aplica por separado desde su carpeta: `terraform -chdir=envs/staging apply` crea o actualiza el bucket `assets-staging-ejemplo` con el versionado activado, y guarda el estado en `s3://tfstate-ejemplo/staging/terraform.tfstate`. Los pasos completos están en [deploy.md](docs/runbooks/deploy.md).

| Parte | Contenido |
|---|---|
| `envs/staging/` | Entorno de pruebas: bucket `assets-staging-ejemplo` |
| `envs/prod/` | Producción: bucket `assets-prod-ejemplo` |
| `modules/bucket/` | Bucket S3 con versionado; recibe `name` y devuelve `arn` |

## Seguridad

Las credenciales de AWS nunca están en el código: Terraform las toma del entorno de quien lo ejecuta. Cada entorno tiene su propio estado.

| Dato | Lugar |
|---|---|
| Credenciales de AWS | Entorno de quien ejecuta Terraform |
| Estado de Terraform | Bucket S3 `tfstate-ejemplo`, una clave por entorno |

Los permisos de las credenciales y la protección del bucket de estado están por definir. Los detalles están en [security.md](docs/guidelines/security.md).

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `envs/` | Un entorno por carpeta, con su backend y su proveedor |
| `modules/` | Módulos compartidos entre entornos |
| `docs/` | Documentación del proyecto |

Pruebas:

```bash
terraform fmt -check -recursive              # formato
terraform -chdir=envs/staging validate       # staging
terraform -chdir=envs/prod validate          # prod
```

**Licencia:** por definir.
