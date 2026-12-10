# Arquitectura

## Módulos

```mermaid
flowchart LR
    skill["SKILL.md"] --> standard["standard/"]
    skill --> templates["templates/"]
    standard --> catalog["standard/catalog.md"]
    check["tests/check.py"] --> skill
    check --> templates
    plugin[".claude-plugin/"] --> skill
```

| Módulo | Responsabilidad |
|---|---|
| `skills/agentic-project-standard/SKILL.md` | Cómo instalar, actualizar, retirar y auditar el estándar |
| `skills/agentic-project-standard/standard/` | Las reglas: estructura, documentos, Git, proceso y catálogo |
| `skills/agentic-project-standard/templates/` | Los archivos que se copian al proyecto |
| `.claude-plugin/` | El manifiesto para instalar la skill como plugin de Claude Code |
| `tests/check.py` | Comprueba enlaces, la skill, las marcas de las plantillas y el formato |

## Reglas de dependencia

Solo `skills/agentic-project-standard/` se publica. `SKILL.md` puede citar cualquier archivo de `standard/` y `templates/`; las plantillas no citan nada de este repositorio, porque se copian a otros proyectos.
