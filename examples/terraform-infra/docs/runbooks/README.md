# Procedimientos

Las operaciones que alguien hace a mano, paso a paso.

<!-- Una fila por procedimiento: | [deploy](deploy.md) | Cuándo usarlo | AAAA-MM-DD | -->

| Procedimiento | Uso | Comprobado |
|---|---|---|
| [deploy](deploy.md) | Aplicar cambios de Terraform en staging o producción | Nunca |
| [rotate-secrets](rotate-secrets.md) | Cambiar las credenciales de AWS | Nunca |
| [incident-response](incident-response.md) | Producción falla | Nunca |

## Formato

Los habituales tienen nombre fijo: `deploy.md`, `incident-response.md`, `restore-backup.md`, `rotate-secrets.md` y `release.md`. Uno propio lleva su título en `kebab-case`:

```markdown
# Título del procedimiento

| Status | Verified |
|---|---|
| Active | AAAA-MM-DD |

## Cuándo usarlo
## Requisitos previos
## Pasos
1. Paso con el comando exacto.
## Cómo comprobar que salió bien
## Si algo falla
```

`Status`: `Active` o `Needs review` si el sistema cambió y nadie lo ha comprobado. `Verified`: la última vez que se siguió entero.
