# Procedimientos

Las operaciones que alguien hace a mano, paso a paso.

| Procedimiento | Uso | Comprobado |
|---|---|---|
| [prueba-real](prueba-real.md) | Probar la skill en un proyecto de ejemplo con Claude Code y con Codex | Nunca |
| [rotate-secrets](rotate-secrets.md) | Cambiar el token de GitHub de `tests/catalog.py` | Nunca |

## Formato

Los habituales tienen nombre fijo: `deploy.md`, `incident-response.md`, `restore-backup.md`, `rotate-secrets.md` y `release.md`. Uno propio lleva su título en `kebab-case`, con su tabla `Status` y `Verified` y los apartados Cuándo usarlo, Requisitos previos, Pasos, Cómo comprobar que salió bien y Si algo falla.

`Status`: `Active`, o `Needs review` si es nuevo o el sistema cambió y nadie lo ha comprobado. `Verified`: la última vez que se siguió entero, o `Nunca`. Si pasan seis meses sin seguirlo entero, vuelve a `Needs review`; uno nuevo tiene seis meses, desde que se crea, para seguirlo por primera vez.
