# 2026-12-31. Las ramas de los agentes se limpian solas

| Status | Date |
|---|---|
| Accepted | 2026-12-31 |

## Contexto
La regla de `git.md` pide borrar la rama y el worktree de cada agente en cuanto su trabajo se integra. Dependía de que el asistente la recordara y, tras un cherry-pick, `git branch -D` abría un diálogo porque el trabajo aún no está en la principal.

## Decisión
Tras un `git cherry-pick`, `merge`, `rebase`, `apply` o `commit`, el hook borra cada worktree de agente (`git worktree remove`, sin `--force`) y después su rama, y lo cuenta en una línea con su commit. Solo si se cumple todo:

- La rama es `worktree-agent-*` y tiene trabajo propio: un worktree recién creado no cuenta.
- Su contenido está probado en la rama actual.
- El worktree no tiene lock, cambios, archivos sin seguimiento ni ignorados, salvo `node_modules`, `__pycache__`, `.ruff_cache` y `.pytest_cache`.
- La sesión no está dentro.
- Las cachés no tienen ningún enlace dentro: en Windows, `git worktree remove` sigue las uniones y borra lo enlazado.
- La rama actual no es de otro agente ni hay un cherry-pick, merge, revert o rebase a medias.

Ante una duda o un error, no borra. Un worktree integrado que se conserva porque le queda algo se nombra con su motivo, una vez por sesión; los que tienen lock o están sin integrar no se nombran. A mano, `git branch -D` de una de esas ramas ya integrada en `HEAD` tampoco pregunta, si la línea no hace nada que mueva `HEAD`.

## Alternativas
- Solo avisar al asistente: sigue dependiendo de que haga la limpieza y suma órdenes.
- Extenderlo a otras ramas: son de la persona y su borrado se sigue preguntando.

## Consecuencias
- No se acumulan worktrees de agentes y nadie ejecuta órdenes para limpiarlos.
- Las cachés ignoradas del worktree se pierden y se vuelven a generar.
- Una rama borrada se recupera con `git branch <rama> <sha>` mientras Git conserve el commit.
