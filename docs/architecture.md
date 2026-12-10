# Arquitectura

## Módulos

```mermaid
flowchart LR
    plugin[".claude-plugin/ y .codex-plugin/"] --> skills["skills/ (init, update, add, audit, remove)"]
    skills --> references["references/"]
    skills --> assets["assets/templates/"]
    check["tests/check.py"] --> skills
    check --> assets
    catalog["tests/catalog.py"] --> references
```

| Módulo | Responsabilidad |
|---|---|
| `skills/` | Un comando por acción, cada uno corto y solo ejecutable con `/aps:<comando>` o `$aps:<comando>` |
| `references/` | El estándar (estructura, documentos, Git, proceso y catálogo) y las reglas que comparten los comandos (detección, archivos y herramientas) |
| `references/en/` | La traducción al inglés del estándar, para quien no lee español; los comandos leen el original |
| `assets/templates/` | Las plantillas que se copian a cada proyecto |
| `.claude-plugin/`, `.codex-plugin/`, `.agents/plugins/` | Los manifiestos del plugin `aps` para Claude Code y Codex |
| `tests/check.py` | Comprueba enlaces, comandos, marcas de las plantillas, versión y formato |
| `tests/evals/` | Casos que ejecutan el asistente con el plugin y comprueban lo que hace (`claude plugin eval`) |
| `tests/catalog.py` | Cada semana, en la CI, comprueba que las herramientas del catálogo siguen publicadas y con su licencia |
| `examples/` | Un proyecto por perfil con el estándar aplicado por `/aps:init`, que muestra el resultado |

## Reglas de dependencia

Los comandos leen `references/` y copian `assets/templates/`. Las plantillas no citan nada de este repositorio, porque se copian a otros proyectos.
