# 0007. Historia de main reiniciada en la 0.1.0

| Status | Date |
|---|---|
| Accepted | 2026-12-10 |

## Contexto

El 2026-12-10 se fusionaron las solicitudes de cambios #2 a #27 y release-please publicó las versiones 0.2.0, 0.3.0 y 0.1.1. Ese mismo día, la rama principal se sustituyó por un solo commit, `feat: estándar de organización de proyectos para asistentes de IA`, con la etiqueta y la publicación `v0.1.0`.

El motivo de reiniciarla no quedó escrito en ningún commit, solicitud ni documento. Este ADR deja constancia de los hechos y de la regla que se sigue desde entonces.

## Decisión

La historia de `main` empieza en ese commit y en la versión 0.1.0. Desde entonces, la historia publicada solo se reescribe si la persona lo pide de forma explícita, y queda escrito en un ADR ([git.md](../../references/git.md#merge)).

## Alternativas

- Recuperar los commits anteriores: siguen en GitHub, en las solicitudes #2 a #27 (`refs/pull/<número>/head`), pero devolverlos a `main` volvería a reescribir la historia publicada.

## Consecuencias

- Las solicitudes #2 a #27 siguen en GitHub, pero sus commits no están en `main`.
- Las etiquetas 0.2.0, 0.3.0 y 0.1.1 ya no existen; release-please sigue numerando desde la 0.1.0.
- Cualquier reescritura futura necesitaría un ADR nuevo antes de hacerse.
