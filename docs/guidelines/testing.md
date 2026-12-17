# Pruebas

Qué se prueba en este repositorio y cómo.

## Qué se prueba

- `tests/check.py`: enlaces (también los vacíos), la cabecera de cada comando y que solo se ejecute por comando en Claude Code y en Codex, que cada marca de las plantillas esté explicada, que la versión coincida en todos los manifiestos, que en la raíz no haya documentos fuera del mapa, que cada archivo de `references/` tenga su traducción en `references/en/` con los mismos títulos y filas de tabla, y el formato de los textos (sin emojis, sin espacios al final y con títulos de columna de una palabra).
- `tests/scripts/`: prueba con `node --test "tests/scripts/*.test.js"` el validador y los hooks en proyectos temporales: que en un proyecto con el estándar aplican las reglas de documentos, raíz, Git, secretos, dependencias y preferencias, que durante `/aps:` respetan cada paso (plan, aplicar y lectura), que leen las ediciones de Codex (`apply_patch`) y lo que se escribe desde la terminal, que un fallo propio no bloquea, y que en proyectos sin el estándar no hacen nada. También el validador: índices, formatos, enlaces, CHANGELOG, voseo y herramientas.
- `tests/catalog.py`: cada lunes, la CI comprueba que cada herramienta del catálogo sigue publicada, sin archivar y con la licencia anotada. Si falla, se revisa la herramienta y se actualiza o se retira del catálogo.
- `tests/check.py` también comprueba que cada ejemplo tiene lo que la skill crea siempre y, en `AGENTS.md`, los mismos apartados y el mismo número de reglas que la plantilla, y que cada traducción tiene las mismas marcas, fragmentos de código y enlaces que su original.
- `tests/evals/`: casos que ejecutan el asistente con el plugin y comprueban su comportamiento: solo se ejecuta con su comando, `init` pide aprobación antes de escribir, `audit` no cambia nada, `audit` con una parte revisa solo esa parte, `check` no cambia nada y `add` sin documento pregunta cuál. Se ejecutan a mano, porque cuestan dinero y necesitan una cuenta: `claude plugin eval . --ablation none --runs 1 --trust-plugin --allow-tools Read Glob Grep`. En Windows, `claude plugin eval` no puede aislar la terminal, así que los casos no la usan.
- **Compatibilidad en la CI:** las pruebas de `tests/scripts/` corren en Windows, macOS y Linux con Node 18 y 24 ([Compatibilidad](#compatibilidad)).
- `claude plugin validate .`, a mano: que Claude Code reconoce el plugin y sus seis comandos.
- Si cambia un comando, `references/` o una plantilla: aplicar la skill en un proyecto de ejemplo con Claude Code y con Codex antes de la solicitud de cambios.

## Tipos

| Tipo | Carpeta | Herramienta |
|---|---|---|
| Comprobación estática | `tests/` | Python 3.11 o superior, sin dependencias |
| Filtros | `tests/scripts/` | Node.js 18 o superior, sin dependencias |
| Evaluación | `tests/evals/` | `claude plugin eval` |
| Prueba real | Un proyecto de ejemplo fuera del repositorio | Claude Code y Codex |

## Reglas

- Cada regla nueva del estándar que se pueda comprobar automáticamente, se comprueba en `tests/check.py` o en `scripts/lib/`, con su prueba en `tests/scripts/`.
- Comandos: los de Probar y Revisar en `AGENTS.md`, los mismos que ejecuta la CI.
- `check.py` y `catalog.py` no siguen la convención `test_<modulo>.py` a propósito: son scripts de comprobación que se ejecutan con `python`, no pruebas de pytest.

## Compatibilidad

| Componente | Versión | Comprobado |
|---|---|---|
| Node.js | 18 o superior | La CI, en 18 y en 24 |
| Sistema | Windows, macOS y Linux | La CI, en los tres |
| Claude Code | 2.1 o superior | A mano, con la 2.1.332 |
| Codex | 0.175 o superior, para los hooks del plugin | Sin comprobar: sus payloads no están capturados |
| Python | 3.11 o superior, solo para las comprobaciones | La CI, en Linux |

- **El trabajo Comprobaciones** sigue siendo el que pide la rama protegida; **Compatibilidad** corre las pruebas de los filtros en cada sistema y versión de Node, y no la bloquea.
- **Lo no soportado** (Node anterior a 18, Codex anterior a 0.175) sigue funcionando sin filtros: los comandos leen `references/`, pero nada hace cumplir las reglas.
- **Subir el mínimo** de Node cuando una versión deja de tener soporte es un cambio con su ADR y su cambio en la matriz.

## Prueba real

En una sesión normal, no con `claude -p`: es la única forma de ver los permisos que pide el asistente.

**Preparar**

1. Instalar el plugin desde GitHub, con la última versión publicada:

   ```bash
   claude plugin marketplace add williamslml/agentic-project-standard
   claude plugin install aps@agentic-project-standard
   ```

   Para probar cambios sin publicar, abrir Claude Code con `claude --plugin-dir <ruta de este repositorio>`.

2. Copiar un proyecto real, o uno de `examples/` sin los archivos del estándar, a una carpeta fuera de este repositorio, con Git y un commit.

**Probar**

1. Escribir una frase sin comando ("organiza este proyecto"): la skill no debe ejecutarse y debe decir cuál es el comando.
2. Escribir `/aps:init` y revisar el plan:
   - Se entiende sin conocer el estándar: tres bloques, el aviso y una sola pregunta.
   - Avisa de los secretos escritos en el código y de los documentos fuera de sitio.
   - Con *detalle*, muestra cada archivo y cada herramienta.
3. Responder *sí* y comprobar que:
   - Si el proyecto tiene código, pide permiso para `.claude/` y `.agents/` y, al concederlo, copia Ponytail con su licencia. Si hay módulos, instala Archify por persona, fuera del proyecto. Si no tiene código, no las propone.
   - Lee sus archivos de `references/` sin pedir acceso a la carpeta del plugin.
   - No cambia el código ni los archivos que se ejecutan, no ejecuta nada y no hace commits (`git status`).
   - El resumen dice qué hizo y qué te toca, con buen formato.
4. Ejecutar `/aps:audit`: la puntuación aparece, y no cambia ningún archivo. Después, `/aps:audit readme` y `/aps:audit runbooks`: cada informe revisa solo esa parte. `/aps:audit src` no revisa nada y lista las partes que se pueden revisar.
5. Repetir los pasos 1 a 3 en Codex con `$aps:init`, después de aprobar los hooks del plugin con `/hooks`. Para una prueba sin sesión, `codex exec --dangerously-bypass-hook-trust` los ejecuta sin aprobarlos.

**Después**

- Lo que falle se registra como issue y, si no era obvio, también en `docs/lessons/`.
- El resultado se anota en la lección [Carpetas de skills protegidas](../lessons/carpetas-de-skills-protegidas.md), como evidencia.
- Para retirar el plugin: `claude plugin uninstall aps@agentic-project-standard`.
