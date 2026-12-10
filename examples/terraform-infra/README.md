<div align="center">

# terraform-infra

**Infraestructura en AWS, escrita con Terraform, para los entornos de pruebas (staging) y producción.**

<p>
<img src="https://img.shields.io/badge/Terraform-HCL-844FBA?style=for-the-badge&logo=terraform&logoColor=white" alt="Terraform">
<img src="https://img.shields.io/badge/AWS%20provider-~%3E%206.0-FF9900?style=for-the-badge&logo=amazonwebservices&logoColor=white" alt="AWS provider ~> 6.0">
</p>

[Instalación](#instalación) · [Funcionamiento](#funcionamiento) · [Seguridad](#seguridad) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Terraform (versión por definir: el código no la fija), `make` y una cuenta de AWS con acceso al bucket de estado `tfstate-ejemplo` en `eu-west-1`.

```bash
git clone <url-del-repositorio>   # por definir: aún no hay remoto
cd terraform-infra
cp .env.example .env               # rellena tus credenciales de AWS
make install ENV=staging
make build ENV=staging
```

Completa `.env` a partir de [.env.example](.env.example).

## Funcionamiento

Cada entorno crea un bucket S3 con versionado para los archivos (assets) de la aplicación. `make build ENV=staging` te muestra qué cambiaría en AWS sin tocar nada; aplicar los cambios sigue el procedimiento de [despliegue](docs/runbooks/deploy.md).

| Parte | Contenido |
|---|---|
| `envs/staging` | Entorno de pruebas: bucket `assets-staging-ejemplo`, estado en `staging/terraform.tfstate` |
| `envs/prod` | Producción: bucket `assets-prod-ejemplo`, estado en `prod/terraform.tfstate` |
| `modules/bucket` | Bucket S3 con versionado activado; recibe el nombre y devuelve su ARN |

## Seguridad

Las credenciales de AWS nunca entran en el repositorio: Terraform las lee del entorno (`.env` o un perfil de AWS). El estado de cada entorno vive en un bucket S3 remoto, no en tu equipo.

| Dato | Lugar |
|---|---|
| Credenciales de AWS | Variables de entorno o perfil de `~/.aws` |
| Estado de Terraform | Bucket S3 `tfstate-ejemplo`, una clave por entorno |
| Archivos de la aplicación | Buckets S3 `assets-<entorno>-ejemplo`, con versionado |

El proyecto no gestiona usuarios, permisos de IAM ni cifrado propio de los buckets. Los detalles están en [security.md](docs/guidelines/security.md).

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `envs/` | Un directorio por entorno, con su backend y su proveedor |
| `modules/` | Módulos reutilizables que usan los entornos |
| `docs/` | Arquitectura, guías, procedimientos y decisiones |

Pruebas:

```bash
make lint ENV=staging  # formato y validación; aún no hay pruebas con terraform test
```

**Licencia:** por definir.
