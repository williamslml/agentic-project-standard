# 0007. Historia de main reiniciada en la 0.1.0

| Status | Date |
|---|---|
| Accepted | 2026-12-10 |

## Contexto

El 2026-12-10 se fusionaron las solicitudes de cambios #2 a #27 y release-please publicó las versiones 0.2.0, 0.3.0 y 0.1.1. Ese mismo día, la rama principal se sustituyó por un solo commit, `feat: estándar de organización de proyectos para asistentes de IA`, con la etiqueta y la publicación `v0.1.0`.

Motivo: Por definir.

## Decisión

La historia de `main` empieza en ese commit y en la versión 0.1.0. Desde entonces, la historia publicada no se reescribe: la rama protegida impide subir con `--force` ([git.md](../../references/git.md#merge)).

## Alternativas

- Recuperar los commits anteriores: Por definir.

## Consecuencias

- Las solicitudes #2 a #27 siguen en GitHub, pero sus commits no están en `main`.
- Las etiquetas 0.2.0, 0.3.0 y 0.1.1 ya no existen; release-please sigue numerando desde la 0.1.0.
- Cualquier reescritura futura necesitaría un ADR nuevo antes de hacerse.
