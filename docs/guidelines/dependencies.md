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

## Compatibilidad

| Componente | Versión | Comprobado |
|---|---|---|
| Node.js | 18 o superior | La CI, en 18 y en 24; en macOS, solo en 24 |
| Sistema | Windows, macOS y Linux | La CI: Windows y Linux en cada solicitud; macOS solo en `main` |
| Claude Code | 2.1 o superior | A mano, con la 2.1.332 |
| Codex | 0.172 o superior, para los hooks del plugin | Hooks medidos a mano con la 0.172.0 (payloads en `tests/scripts/fixtures/`); las versiones anteriores y la skill con el código actual, sin probar |
| Python | 3.11 o superior, solo para las comprobaciones | La CI, en Linux |

- **El trabajo Comprobaciones** sigue siendo el que pide la rama protegida; **Compatibilidad** (`.github/workflows/ci.yml`) corre las pruebas de los filtros en cada sistema y versión de Node, y no la bloquea.
- **Lo no soportado** (Node anterior a 18, o un Codex que no carga los hooks del plugin) sigue funcionando sin filtros: los comandos leen `references/`, pero nada hace cumplir las reglas.
- **Subir el mínimo** de Node cuando una versión deja de tener soporte es un cambio con su ADR y su cambio en la matriz.
