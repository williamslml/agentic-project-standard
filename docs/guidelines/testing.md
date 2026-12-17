# Pruebas

Qué se prueba en este repositorio y cómo.

## Qué se prueba

- `tests/check.py`: enlaces (también los vacíos), la cabecera de cada comando y que solo se ejecute por comando en Claude Code y en Codex, que cada marca de las plantillas esté explicada, que la versión coincida en todos los manifiestos, que en la raíz no haya documentos fuera del mapa, que cada archivo de `references/` tenga su traducción en `references/en/` con los mismos títulos y filas de tabla, y el formato de los textos (sin emojis, sin espacios al final y con títulos de columna de una palabra).
- `tests/scripts/preferences.test.js`: las preferencias de respuesta (conjunto cerrado, validador) y que una respuesta breve sigue el formato del hook.
- `tests/scripts/gitignore.test.js`: la plantilla de `.gitignore` y las líneas por lenguaje (secretos, mapa, personales), `validate.js gitignore` y el criterio de skills versionadas.
- `tests/scripts/reading.test.js`: el mapa de lectura, el índice de las guías y los topes de tamaño, en la plantilla, los ejemplos y este repositorio.
- `tests/scripts/`: prueba con `node --test "tests/scripts/*.test.js"` el validador y los hooks en proyectos temporales: que en un proyecto con el estándar aplican las reglas de documentos, raíz, Git, secretos, dependencias, preferencias y pruebas (la lista de alto riesgo y que un `feat` o un `fix` con código lleve su prueba), que durante `/aps:` respetan cada paso (plan, aplicar y lectura), que leen las ediciones de Codex (`apply_patch`) y lo que se escribe desde la terminal, que un commit con código pide el recibo de las pruebas (con los payloads reales de Claude Code en `tests/scripts/fixtures/`), que un fallo propio no bloquea, y que en proyectos sin el estándar no hacen nada. También el validador: índices, formatos, enlaces, CHANGELOG, voseo y herramientas.
- `tests/catalog.py`: cada lunes, la CI comprueba que cada herramienta del catálogo sigue publicada, sin archivar y con la licencia anotada. Si falla, se revisa la herramienta y se actualiza o se retira del catálogo.
- `tests/check.py` también comprueba que cada ejemplo tiene lo que la skill crea siempre y, en `AGENTS.md`, los mismos apartados y el mismo número de reglas que la plantilla, y que cada traducción tiene las mismas marcas, fragmentos de código y enlaces que su original.
- `tests/evals/`: casos que ejecutan el asistente con el plugin y comprueban su comportamiento: solo se ejecuta con su comando, `init`, `update` y `remove` piden aprobación antes de escribir, `audit` no cambia nada, `audit` con una parte revisa solo esa parte, `check` no cambia nada y `add` sin documento pregunta cuál. Se ejecutan a mano, porque cuestan dinero y necesitan una cuenta: `claude plugin eval . --ablation none --runs 1 --trust-plugin --allow-tools Read Glob Grep`. En Windows, `claude plugin eval` no puede aislar la terminal, así que los casos no la usan.
- `claude plugin validate .`, a mano: que Claude Code reconoce el plugin y sus seis comandos.
- Si cambia un comando, `references/` o una plantilla: aplicar la skill en un proyecto de ejemplo con Claude Code y con Codex antes de la solicitud de cambios.

## Tipos

| Tipo | Carpeta | Herramienta |
|---|---|---|
| Comprobación estática | `tests/` | Python 3.11 o superior, sin dependencias |
| Filtros | `tests/scripts/` | Node.js 18 o superior, sin dependencias |
| Evaluación | `tests/evals/` | `claude plugin eval` |
| Prueba real | Un proyecto de ejemplo fuera del repositorio | Claude Code y Codex |

## Ceremonia según el riesgo

Cuánta ceremonia pide un cambio depende de su riesgo (ODD). Hay dos niveles:

| Nivel | Cuándo | Rama | Prueba |
|---|---|---|---|
| Completo | El cambio toca algo de la lista de alto riesgo | Su propia rama, desde la principal | Escrita antes y vista fallar |
| Orgánico | Todos los archivos son documentos o textos | La rama abierta, si hay una; nunca la principal | Ninguna nueva: pasan las que ya hay |

- Lo que no cambia con el nivel: la aprobación de la persona para el commit, el push, la solicitud y el merge, la revisión de secretos y la CI en verde.
- Con el historial por día, todo va en la rama del día; el nivel solo decide si hace falta la prueba.
- Un `feat` o un `fix` que cambia código lleva su prueba en el mismo commit. El filtro de commit del plugin lo comprueba, y la persona puede decir "sin prueba".
- Ante la duda, nivel completo.

### Alto riesgo

Lista cerrada: lo que no figura aquí es de bajo riesgo.

- **Código que se ejecuta:** archivos `.js`, `.ts`, `.py`, `.go`, `.rs`, `.java`, `.cs`, `.sh` y `.ps1`.
- **Dependencias:** `package.json`, `package-lock.json`, `pyproject.toml`, `requirements.txt`, `go.mod`, `Cargo.toml`, `pom.xml`, `composer.json` y `Gemfile`, con sus archivos de bloqueo.
- **Secretos y variables:** `.env`, `.env.production`, `*.pem` y `*.key`; el ejemplo `.env.example` no cuenta.
- **CI y publicación:** `.github/workflows/`, `.github/dependabot.yml` y `release-please-config.json`.
- **Hooks y ajustes de los asistentes:** `hooks/`, `.claude/settings.json`, `.codex/` y `.mcp.json`.
- **Despliegue e infraestructura:** `Dockerfile`, `compose.yaml`, `Makefile`, `infra/` y `*.tf`.
- **Base de datos:** `migrations/`, `schema.prisma` y `*.sql`.
- **Contrato público:** `docs/api/openapi.json`.
- **Reglas del asistente y de la comunidad:** `AGENTS.md`, `CLAUDE.md`, `docs/guidelines/`, `.github/CODEOWNERS` y `.github/SECURITY.md`.
- **Un cambio incompatible:** el que lleva `!` tras el tipo del commit.

## Reglas

- Cada regla nueva del estándar que se pueda comprobar automáticamente, se comprueba en `tests/check.py` o en `scripts/lib/`, con su prueba en `tests/scripts/`.
- Comandos: los de Probar y Revisar en `AGENTS.md`, los mismos que ejecuta la CI.
- `check.py` y `catalog.py` no siguen la convención `test_<modulo>.py` a propósito: son scripts de comprobación que se ejecutan con `python`, no pruebas de pytest.

## Prueba real

El procedimiento, paso a paso, está en [prueba-real](../runbooks/prueba-real.md).
