# Cambiar un secreto

| Status | Verified |
|---|---|
| Needs review | Nunca |

## Cuándo usarlo

Cuando el `GITHUB_TOKEN` que usas en local para `tests/catalog.py` caduca, se filtró o era de alguien que ya no está en el proyecto. En la CI no hay secretos que cambiar: GitHub Actions crea el token en cada ejecución.

## Requisitos previos

GitHub CLI con tu sesión iniciada (`gh auth status`).

## Pasos

1. Revoca el token anterior en GitHub: *Settings → Developer settings → Personal access tokens*, o `gh auth refresh` si es el de GitHub CLI.
2. Pon el nuevo en `.env`, que no se versiona: `GITHUB_TOKEN=$(gh auth token)`.
3. Ejecuta `python tests/catalog.py` para comprobarlo.

## Cómo comprobar que salió bien

`tests/catalog.py` termina sin errores de autenticación y el token anterior ya no aparece en la lista de tokens de GitHub.

## Si algo falla

Sin token, `tests/catalog.py` sigue funcionando con el límite de peticiones anónimas: quita la línea de `.env` y vuelve a intentarlo más tarde.
