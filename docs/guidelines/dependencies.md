# Dependencias

Este repositorio no tiene dependencias en tiempo de ejecución, y así se queda.

## Añadir

- El plugin no necesita ningún paquete para funcionar: los filtros usan solo Node.js 18 o superior, y las comprobaciones, Python 3.11 o superior.
- Las únicas herramientas de desarrollo son Ruff, que la CI ejecuta con `pipx`, y ESLint y Prettier, con sus versiones fijadas en `package.json` y `package-lock.json` ([ADR 0009](../adr/0009-eslint-y-prettier.md)). Quien las ejecuta necesita Node.js 20.19 o superior y `npm ci`.
- Una dependencia nueva necesita un ADR que explique por qué el lenguaje no basta.

## Herramientas

- Cada herramienta del catálogo, con su licencia y lo que envía fuera comprobados en su repositorio oficial, y la fecha de la comprobación.
- La licencia y que siga activa se vuelven a comprobar cada semana en la CI (`tests/catalog.py`).

## Elegir

- Licencia compatible con la del proyecto, MIT.
- Mantenida: publicaciones recientes y sin issues de seguridad abiertos.
- Pequeña: sin arrastrar más dependencias de las necesarias.

## Versiones

- ESLint y Prettier van con la versión exacta en `package.json` y con `package-lock.json`, y se instalan con `npm ci`; Ruff se ejecuta con `pipx`, sin fijar su versión.
- Las acciones de GitHub van fijadas a su commit.
- En el estándar no se fija la versión de las herramientas del catálogo: se consulta la última.

## Actualizar

- Dependabot mantiene al día las acciones de GitHub y las herramientas de desarrollo; las de seguridad se aplican primero.

## Compatibilidad

| Componente | Versión | Comprobado |
|---|---|---|
| Node.js | 18 o superior | La CI, en 18 y en 24; en macOS, solo en 24 |
| Sistema | Windows, macOS y Linux | La CI: Windows y Linux en cada solicitud; macOS solo en `main` |
| Claude Code | 2.1 o superior | A mano, con la 2.1.332, y los evals, con la 2.1.358 |
| Codex | 0.172 o superior | Con la 0.172.0 en Windows, `$aps:init` muestra el plan y los payloads de `tests/scripts/fixtures/` son de esa versión. Los hooks de antes de una orden bloquean y dejan pasar dentro de Codex, probados con un modelo simulado; faltan la aprobación con `/hooks`, el aviso de lecturas y el recibo de las pruebas. Hay que aprobarlos otra vez tras cada actualización ([lección](../lessons/codex-en-windows-no-ejecuta-los-hooks-del-plugin.md)) |
| Python | 3.11 o superior, solo para las comprobaciones | La CI, en Linux |

- **El trabajo Comprobaciones** sigue siendo el que pide la rama protegida; **Compatibilidad** (`.github/workflows/ci.yml`) corre las pruebas de los filtros en cada sistema y versión de Node, y no la bloquea.
- **Lo no soportado** (Node anterior a 18, o un Codex que no carga los hooks del plugin) sigue funcionando sin filtros: los comandos leen `references/`, pero nada hace cumplir las reglas.
- **Subir el mínimo** de Node cuando una versión deja de tener soporte es un cambio con su ADR y su cambio en la matriz.
