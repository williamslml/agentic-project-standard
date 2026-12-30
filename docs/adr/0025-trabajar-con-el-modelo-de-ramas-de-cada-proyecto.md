# 0025. Trabajar con el modelo de ramas de cada proyecto

| Status | Date |
|---|---|
| Accepted | 2026-12-28 |

## Contexto
Los filtros solo conocían `main`, `master` y la principal del remoto. En un proyecto con integración aparte, entornos o versiones, se trabajaba directamente en ramas permanentes sin aviso, se bloqueaba crear `develop` o partir de la rama que tocaba y el merge exigía borrar la rama de origen.

## Decisión
El proyecto declara sus ramas permanentes por su papel en `docs/preferences.md` (`Ramas: según modelo`), y los filtros leen esa tabla sin ningún nombre escrito en el código. Cuenta también la copia confirmada en la rama principal, para que quitar una fila en una rama de trabajo no quite la protección. Sin modelo, todo sigue igual.

Toda rama declarada se protege como la principal. Hay dos excepciones, y ninguna más: entre dos permanentes declaradas se integra sin squash, sin borrar la de origen y con diálogo; y las ramas declaradas se crean aunque su nombre estuviera bloqueado.

## Alternativas
- Listas de nombres habituales (`develop`, `staging`): fallan con otros idiomas y convenciones.
- Deducir el modelo en el filtro a partir de Git: un filtro no puede juzgar un papel; lo deduce el asistente y lo confirma la persona.
- Imponer el desarrollo troncal: sigue siendo la recomendación ([GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow), [DORA](https://dora.dev/capabilities/trunk-based-development/)), pero GitLab aconseja partir de lo simple según la necesidad ([estrategias](https://docs.gitlab.com/user/project/repository/branches/strategies/)) y hay varios órdenes válidos para un arreglo urgente ([trunk](https://trunkbaseddevelopment.com/branch-for-release/), [gitworkflows](https://git-scm.com/docs/gitworkflows)).

## Consecuencias
- El squash entre ramas largas repite conflictos ([métodos de merge](https://docs.github.com/en/pull-requests/reference/pull-request-merges)); con `--merge` se conserva la historia.
- El merge necesita leer las ramas de la solicitud con `gh`: si no puede, se bloquea y la persona puede saltarlo.
- El filtro lee órdenes, no efectos. No ve la API de GraphQL ni llamadas sin `gh`, `git pull --rebase`, ni un cambio de rama que falle por cambios sin confirmar y siga con `;`. La protección de la rama en GitHub cubre lo remoto.
- Permitir el merge commit y proteger cada rama en GitHub lo decide y aplica la persona.
