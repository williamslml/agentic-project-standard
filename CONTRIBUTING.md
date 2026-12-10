# Cómo contribuir

Cualquier persona puede proponer cambios. Los aceptan los mantenedores, [williamslml](https://github.com/williamslml) y [ncuzcoz-cloud](https://github.com/ncuzcoz-cloud).

## Proponer un cambio

1. Haz un *fork* del repositorio y crea una rama `tipo/efecto-corto`, por ejemplo `docs/perfil-de-monorepo`.
2. Haz el cambio. El estándar está en `skills/agentic-project-standard/standard/`, las plantillas en `templates/` y las instrucciones de la skill en `SKILL.md`.
3. Ejecuta la comprobación, con Python 3.11 o superior:

   ```bash
   python tests/check.py
   ```

4. Prueba la skill en un proyecto de ejemplo con Claude Code o Codex si cambiaste `SKILL.md` o las plantillas.
5. Abre una solicitud de cambios hacia `master` y completa la plantilla.

## Reglas

Este repositorio sigue su propio estándar: [git.md](skills/agentic-project-standard/standard/git.md) para ramas, commits y solicitudes de cambios, y [documents.md](skills/agentic-project-standard/standard/documents.md) para los documentos. El CHANGELOG lo escribe release-please a partir de los commits. Además:

- Textos en español neutro y en lenguaje claro, sin emojis ni voseo.
- Nombres de archivos, carpetas y claves en inglés estándar.
- Cada recomendación del catálogo, con su licencia y lo que envía fuera, comprobados en su repositorio.

## Otras formas de ayudar

- **Un problema o una idea:** abre un [issue](../../issues/new/choose).
- **Una vulnerabilidad:** sigue [SECURITY.md](SECURITY.md). No abras un issue público.
