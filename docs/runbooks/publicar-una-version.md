# Publicar una versión

- Status: Active
- Last verified: 2026-12-09

## Cuándo usarlo

Hay cambios con `feat` o `fix` fusionados en `main` que deben llegar a quien usa la skill.

## Requisitos previos

- Permiso para fusionar en el repositorio.
- En *Settings > Actions > General*, activado *Allow GitHub Actions to create and approve pull requests*.

## Pasos

1. Comprobar que release-please abrió la solicitud de cambios de publicación (`chore(main): release X.Y.Z`): `gh pr list --label "autorelease: pending"`.
2. Revisar en ella que la versión y el CHANGELOG son los esperados. Si falta algo, se corrige con un commit nuevo en `main`, nunca editando el CHANGELOG a mano.
3. Fusionarla con squash.
4. Comprobar la publicación: `gh release view vX.Y.Z`.

## Cómo comprobar que salió bien

Existe el tag `vX.Y.Z`, la publicación tiene como título `vX.Y.Z` y sus notas coinciden con el CHANGELOG.

## Si algo falla

Si el flujo de release-please falló, se revisa su registro con `gh run list --workflow release-please.yml`. Un tag mal creado se borra con `git push --delete origin vX.Y.Z` y se repite el paso 3, avisando antes a los mantenedores.
