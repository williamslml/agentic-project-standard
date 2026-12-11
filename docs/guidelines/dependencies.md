# Dependencias

Este repositorio no tiene dependencias en tiempo de ejecución, y así se queda.

## Añadir

- Las comprobaciones usan solo Python 3.11 o superior y Node.js 18 o superior, sin paquetes. Ruff es solo una herramienta de desarrollo, que la CI ejecuta con `pipx`.
- Una dependencia nueva necesita un ADR que explique por qué el lenguaje no basta.

## Herramientas

- Cada herramienta del catálogo, con su licencia y lo que envía fuera comprobados en su repositorio oficial, y la fecha de la comprobación.
- La licencia y que siga activa se vuelven a comprobar cada semana en la CI (`tests/catalog.py`).

## Actualizar

- Dependabot mantiene al día las acciones de GitHub; las de seguridad se aplican primero.
