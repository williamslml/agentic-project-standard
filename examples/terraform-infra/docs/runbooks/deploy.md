# Desplegar

| Status | Verified |
|---|---|
| Needs review | Por definir |

<!-- Status: Active o "Needs review" si el sistema cambió y nadie lo ha comprobado. Verified: la última vez que se siguió entero. -->

## Cuándo usarlo

Para llevar un cambio de infraestructura a un entorno (`staging` o `prod`). Primero staging, después prod.

## Requisitos previos

<!-- Accesos, herramientas y versiones necesarios. -->
- Terraform (versión por definir).
- Credenciales de AWS con permisos sobre `eu-west-1` y el bucket de estado `tfstate-ejemplo`.

## Pasos

<!-- Construir, publicar la imagen o el paquete, aplicar migraciones y activar la versión nueva, en ese orden. Cada paso con el comando exacto. -->
1. `terraform -chdir=envs/<entorno> init`
2. `terraform -chdir=envs/<entorno> plan -out=cambio.tfplan` y revisar los cambios.
3. `terraform -chdir=envs/<entorno> apply cambio.tfplan`

## Cómo comprobar que salió bien

<!-- La comprobación de salud, la página o la ruta que confirma la versión desplegada. -->
`terraform -chdir=envs/<entorno> plan` no muestra cambios pendientes.

## Volver atrás

<!-- Cómo se vuelve a la última versión buena y qué se hace con las migraciones ya aplicadas. Si la vuelta atrás no es posible (por ejemplo, una migración que borró datos), se restaura con restore-backup.md. -->
1. Volver al commit anterior bueno y repetir los pasos.
2. El contenido borrado o sobrescrito en el bucket se recupera de sus versiones anteriores (el versionado está activado).

## Si algo falla

Volver atrás con el apartado anterior y abrir un incidente si afecta a usuarios ([incident-response](incident-response.md)).
