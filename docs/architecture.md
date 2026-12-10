# Arquitectura

## Módulos

```mermaid
flowchart LR
    plugin[".claude-plugin/ y .codex-plugin/"] --> skills["skills/ (init, update, add, audit, remove)"]
    skills --> playbook["playbook/"]
    playbook --> standard["standard/"]
    playbook --> templates["templates/"]
    check["tests/check.py"] --> skills
    check --> templates
```

| Módulo | Responsabilidad |
|---|---|
| `skills/` | Un comando por acción, cada uno corto y solo ejecutable con `/aps:<comando>` o `$aps:<comando>` |
| `playbook/` | Lo que comparten los comandos: reglas, detección, archivos, marcas y herramientas |
| `standard/` | Las reglas del estándar: estructura, documentos, Git, proceso y catálogo |
| `templates/` | Los archivos que se copian a cada proyecto |
| `.claude-plugin/`, `.codex-plugin/`, `.agents/plugins/` | Los manifiestos del plugin `aps` para Claude Code y Codex |
| `tests/check.py` | Comprueba enlaces, comandos, marcas de las plantillas, versión y formato |
| `examples/` | Un proyecto con el estándar aplicado, que muestra el resultado |

## Reglas de dependencia

Los comandos usan `playbook/`, y `playbook/` usa `standard/` y `templates/`. Las plantillas no citan nada de este repositorio, porque se copian a otros proyectos.
