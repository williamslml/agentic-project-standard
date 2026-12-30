# 0024. Criterio antes que casos fijos

| Status | Date |
|---|---|
| Accepted | 2026-12-28 |

## Contexto
Parte del estándar servía para un escenario exacto: la fila de pruebas solo en español, tres listas de qué es código y redacción juzgada con listas de palabras.

## Decisión
Se desarrolla criterio y solo queda fijo lo que protege o debe dar siempre el mismo resultado. La regla está en [process.md](../../references/process.md#criterio-antes-que-casos-fijos).

Lo que queda fijo:

| Fijo | Archivo | Motivo |
|---|---|---|
| Ramas principales | `lib/receipt.js` | Protegen; `main` y `master` se suman a las que declara el repositorio |
| Archivos y valores secretos | `lib/standard.js`, `hooks/pre-tool.js` | Un secreto publicado no se deshace |
| Qué es código | `lib/code.js` | El recibo y el riesgo dan siempre lo mismo |
| Acciones irreversibles | `lib/flow.js` | Se preguntan siempre; otra herramienta, por criterio |
| Límites del push de la CI | `lib/flow.js` | Es el único push sin diálogo |
| Gestores de dependencias | `hooks/pre-tool.js` | Instalar pide aprobación |
| Linter permitido al aplicar | `hooks/pre-tool.js`, `hooks/stop.js` | Es la única excepción a no ejecutar el proyecto |
| Convenciones de Git que bloquean | `hooks/pre-tool.js` | Relajarlas lo decide la persona |
| Vocabulario de la aprobación | `lib/language.js` | Entender más nunca es aprobar más |
| Herramientas del catálogo | `lib/tools.js` | La prueba exige que coincidan con `references/catalog.md` |
| Cuándo se avisa de una lectura cara | `hooks/read.js` | Solo avisa |

## Alternativas
- Ampliar las listas con cada caso nuevo: nunca se completan.
- Quitar las listas y dejarlo todo al juicio: se pierde protección.

## Consecuencias
- El voseo y las fórmulas de informe avisan y ya no son faltas.
- Un proyecto con la tabla de comandos en inglés pasa a exigir el recibo.
- Un cambio en `.sql` pasa a pedir el recibo.
- Un lenguaje fuera de la lista no pide recibo: lo cubre la regla, no el filtro.
