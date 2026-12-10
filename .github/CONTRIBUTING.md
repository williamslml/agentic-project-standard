# Cómo contribuir

Cualquier persona puede proponer cambios. Los acepta quien mantiene el proyecto, [williamslml](https://github.com/williamslml).

## Proponer un cambio

1. Haz un *fork* del repositorio y crea una rama `tipo/efecto-corto`, por ejemplo `docs/perfil-de-monorepo`.
2. Haz el cambio. Cada comando está en `skills/<comando>/SKILL.md`, el estándar y las reglas comunes en `references/` y las plantillas en `assets/templates/`.
3. Ejecuta la comprobación, con Python 3.11 o superior:

   ```bash
   python tests/check.py
   ```

4. Prueba la skill en un proyecto de ejemplo con Claude Code o Codex si cambiaste un comando, `references/` o las plantillas.
5. Abre una solicitud de cambios hacia `master` y completa la plantilla.

## Reglas

Este repositorio sigue su propio estándar: [git.md](../references/git.md) para ramas, commits y solicitudes de cambios, y [documents.md](../references/documents.md) para los documentos. El CHANGELOG lo escribe release-please a partir de los commits. Además:

- Textos en español neutro y en lenguaje claro, sin emojis ni voseo.
- Nombres de archivos, carpetas y claves en inglés estándar.
- Cada recomendación del catálogo, con su licencia y lo que envía fuera, comprobados en su repositorio.

## Otras formas de ayudar

- **Un problema o una idea:** abre un [issue](https://github.com/williamslml/agentic-project-standard/issues/new/choose).
- **Una vulnerabilidad:** sigue [SECURITY.md](SECURITY.md). No abras un issue público.
