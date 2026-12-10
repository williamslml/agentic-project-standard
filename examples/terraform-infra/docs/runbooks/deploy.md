# Desplegar

| Status | Verified |
|---|---|
| Needs review | — |

<!-- Status: Active o "Needs review" si el sistema cambió y nadie lo ha comprobado. Verified: la última vez que se siguió entero. -->

## Cuándo usarlo

Para aplicar los cambios de Terraform en un entorno: primero `staging`, después `prod`.

## Requisitos previos

- Terraform y `make` instalados.
- `.env` con credenciales de AWS que pueden leer y escribir el bucket de estado `tfstate-ejemplo` y los buckets del entorno.
- El cambio revisado y fusionado en la rama principal.

## Pasos

1. Preparar el entorno: `make install ENV=staging`.
2. Revisar formato y validez: `make lint ENV=staging`.
3. Generar el plan y leerlo entero: `make build ENV=staging`. Debe mostrar solo los cambios esperados.
4. Aplicar ese mismo plan: `terraform -chdir=envs/staging apply tfplan`.
5. Repetir los pasos 1 a 4 con `ENV=prod` (y `envs/prod` en el paso 4).

## Cómo comprobar que salió bien

`make build ENV=<entorno>` vuelve a ejecutarse y responde "No changes".

## Volver atrás

1. Volver a la versión anterior del código: `git checkout <commit-anterior>`.
2. Generar y aplicar el plan de ese código con los pasos 1 a 4.
3. Si se borraron objetos de un bucket, recuperarlos desde sus versiones anteriores (los buckets tienen versionado).

## Si algo falla

Volver atrás con el apartado anterior y abrir un incidente si afecta a usuarios ([incident-response](incident-response.md)).
