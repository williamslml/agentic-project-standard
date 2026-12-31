# Arquitectura

## Módulos

Los módulos de `scripts/` y sus dependencias salen del análisis de código de Archify v3.5.0 (`archify code-analysis`, sin `examples/`, `assets/` ni `tests/`): 23 archivos, los de `scripts/` y `eslint.config.js`, sin ciclos ni errores. La CI ejecuta `code-analysis check` con esas exclusiones en cada solicitud de cambios (`.github/workflows/architecture.yml`).

```mermaid
flowchart LR
    plugin[".claude-plugin/ y .codex-plugin/"] --> skills["skills/ (init, update, check, audit, fix, remove, prompt, squash)"]
    skills --> references["references/"]
    skills --> assets["assets/templates/"]
    skills --> validate["scripts/validate.js"]
    hooks["hooks/hooks.json"] --> hookscripts["scripts/hooks/ (session, prompt, pre-tool, read, post-tool, stop)"]
    hookscripts --> libhook["scripts/lib/hook.js"]
    hookscripts --> libstandard["scripts/lib/standard.js"]
    hookscripts --> libreceipt["scripts/lib/receipt.js"]
    hookscripts --> liblanguage["scripts/lib/language.js"]
    hookscripts --> libflow["scripts/lib/flow.js"]
    hookscripts --> libbranches["scripts/lib/branches.js"]
    libflow --> libbranches
    hookscripts --> libupgrade["scripts/lib/upgrade.js"]
    libupgrade --> libstandard
    libupgrade --> liblanguage
    libupgrade --> libreceipt
    libupgrade --> libbranches
    receiptrun["scripts/test-receipt.js"]
    receiptrun --> libreceipt
    allow["scripts/allow-permanent.js"]
    hookscripts --> libbatch["scripts/lib/batch.js"]
    libbatch --> libflow
    libbatch --> liblanguage
    batchrun["scripts/merge-batch.js"]
    libstandard --> libbranches
    hookscripts --> libsecrets["scripts/lib/secrets.js"]
    libsecrets --> libhook
    libsecrets --> libstandard
    libsecrets --> liblanguage
    hookscripts --> libcode["scripts/lib/code.js"]
    libreceipt --> libcode
    libreceipt --> libstandard
    libreceipt --> libhook
    libreceipt --> liblanguage
    libstandard --> libcode
    libflow --> libhook
    libflow --> libreceipt
    validate --> libstandard
    validate --> libtools["scripts/lib/tools.js"]
    validate --> libparts["scripts/lib/parts.js"]
    libparts --> references
    validate --> liblanguage
    libstandard --> liblanguage
    libtools --> liblanguage
    check["tests/check.py"] --> skills
    jstests["tests/scripts/"] --> validate
    jstests --> hookscripts
    evals["tests/evals/"] --> skills
    evals --> examples
    jstests --> evals
    check --> references
    check --> examples["examples/"]
    check --> assets
    catalog["tests/catalog.py"] --> references
```

| Módulo | Responsabilidad |
|---|---|
| `skills/` | Un comando por acción, cada uno corto y solo ejecutable con `/aps:<comando>` o `$aps:<comando>` |
| `references/` | El estándar (estructura, documentos, Git, proceso y catálogo) y las reglas que comparten los comandos (detección, archivos y herramientas) |
| `references/en/` | La traducción al inglés del estándar, para quien no lee español; los comandos leen el original |
| `assets/templates/` | Las plantillas que se copian a cada proyecto |
| `scripts/` | Los filtros en JavaScript: `validate.js`, que comprueba lo que crea cada paso, y los hooks de Claude Code y Codex en `scripts/hooks/`, con las reglas comunes en `scripts/lib/`. La aprobación para subir y fusionar la pide el diálogo de la aplicación o, en Codex, `.codex/rules/`. Al empezar la sesión, `scripts/lib/upgrade.js` avisa de un proyecto atrasado, adelantado o incompleto, y reserva la puesta al día a una sola sesión; `scripts/lib/code.js` dice qué archivos son código; `scripts/lib/receipt.js` recuerda las pruebas que pasaron y el push aprobado, con el que la solicitud no pregunta otra vez; `scripts/lib/flow.js` mira qué falta antes de subir, qué no se deshace, cuándo la corrección de la CI sube sin diálogo y qué ramas de agentes ya integradas se borran al terminar de integrarlas; `scripts/lib/branches.js` lee el modelo de ramas que el proyecto declara y dice en qué rama no se puede trabajar; `scripts/test-receipt.js` ejecuta las pruebas lentas y anota su recibo; `scripts/allow-permanent.js` es la orden que el filtro convierte en el diálogo para trabajar en una permanente; `scripts/merge-batch.js` y `scripts/lib/batch.js` hacen lo mismo para fusionar varias solicitudes listas y comprueban cada merge de la lista; `scripts/lib/secrets.js` decide si una lectura puede devolver el contenido de un archivo con secretos |
| `hooks/hooks.json` | Registra los hooks en Claude Code y en Codex: al empezar la sesión, antes de cada herramienta, después de escribir, al recibir un mensaje y al terminar |
| `.claude-plugin/`, `.codex-plugin/`, `.agents/plugins/` | Los manifiestos del plugin `aps` para Claude Code y Codex |
| `tests/check.py` | Comprueba enlaces, comandos, marcas de las plantillas, versión y formato |
| `tests/scripts/` | Prueba el validador y los hooks con proyectos temporales (`node --test`) |
| `tests/evals/` | Casos que ejecutan el asistente con el plugin y comprueban lo que hace (`claude plugin eval`) |
| `tests/catalog.py` | Cada semana, en la CI, comprueba que las herramientas del catálogo siguen publicadas y con su licencia |
| `examples/` | Un proyecto por perfil con el estándar aplicado por `/aps:init`, que muestra el resultado |

## Reglas de dependencia

Los comandos leen `references/`, copian `assets/templates/` y ejecutan `scripts/validate.js`. Los hooks y el validador comparten `scripts/lib/` y no dependen de nada fuera de Node.js. El validador lee las partes del estándar de `references/parts.md`, y los hooks, el contrato de cada comando de la tabla `COMMANDS` de `scripts/lib/hook.js`: ninguno lleva una lista propia. Las plantillas no citan nada de este repositorio, porque se copian a otros proyectos.
