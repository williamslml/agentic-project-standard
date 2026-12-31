# Arquitectura

## Módulos

```mermaid
flowchart LR
    persona["Notas de la reunión"] --> redactar["skills/redactar"]
```

| Módulo | Responsabilidad |
|---|---|
| `skills/redactar/` | Redacta el acta a partir de las notas |

## Reglas de dependencia

Cada skill vive en su carpeta, `skills/<nombre>/SKILL.md`, con los manifiestos de Claude Code (`.claude-plugin/`) y de Codex (`.codex-plugin/`). Una skill no lee la carpeta de otra; lo que compartan irá en `references/`.
