# Procedimientos

Las operaciones que alguien hace a mano, paso a paso.

<!-- Una fila por procedimiento: | [deploy](deploy.md) | Cuándo usarlo | AAAA-MM-DD | -->

| Procedimiento | Uso | Comprobado |
|---|---|---|
| [restore-backup](restore-backup.md) | Se perdieron o dañaron datos de la base de datos | Nunca |
| [rotate-secrets](rotate-secrets.md) | `DATABASE_URL` caducó, se filtró o la tenía alguien que ya no está | Nunca |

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

`Status`: `Active`, o `Needs review` si es nuevo o el sistema cambió y nadie lo ha comprobado. `Verified`: la última vez que se siguió entero, o `Nunca`. Si pasan seis meses sin seguirlo entero, vuelve a `Needs review`; uno nuevo tiene seis meses, desde que se crea, para seguirlo por primera vez.
