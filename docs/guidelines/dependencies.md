# Dependencias

Este repositorio no tiene dependencias en tiempo de ejecución, y así se queda.

## Añadir

- El plugin no necesita ningún paquete para funcionar: los filtros usan solo Node.js 18 o superior, y las comprobaciones, Python 3.11 o superior.
- Las únicas herramientas de desarrollo son Ruff, que la CI ejecuta con `pipx`, y ESLint y Prettier, con sus versiones fijadas en `package.json` y `package-lock.json` ([ADR 0009](../adr/0009-eslint-y-prettier.md)). Quien las ejecuta necesita Node.js 20.19 o superior y `npm ci`.
- Una dependencia nueva necesita un ADR que explique por qué el lenguaje no basta.

## Herramientas

- Cada herramienta del catálogo, con su licencia y lo que envía fuera comprobados en su repositorio oficial, y la fecha de la comprobación.
- La licencia y que siga activa se vuelven a comprobar cada semana en la CI (`tests/catalog.py`).

## Actualizar

- Dependabot mantiene al día las acciones de GitHub y las herramientas de desarrollo; las de seguridad se aplican primero.
