# Glosario

Los términos del estándar y cómo se llaman en el repositorio. Si un término aparece aquí, se usa siempre con este nombre.

| Término | Significado | Código |
|---|---|---|
| Catálogo | Las herramientas que forman parte de la metodología, una por necesidad | `references/catalog.md` |
| Comando | Cada acción del plugin: `init`, `update`, `check`, `audit`, `fix`, `remove`, `prompt` y `squash` | `skills/<comando>/SKILL.md` |
| Dueño | El comando que arregla un punto que no se cumple; cada punto tiene uno solo | `references/rules.md#reparto` |
| Estándar | Las reglas de organización que aplica la skill | `references/` |
| Filtro | Un programa que comprueba las reglas sin gastar tokens: el validador o un hook | `scripts/` |
| Hook | Un filtro que Claude Code o Codex ejecutan solos, por ejemplo antes de cada orden | `scripts/hooks/`, registrados en `hooks/hooks.json` |
| Mapa del repositorio | La lista cerrada de sitios donde puede vivir cada archivo | `references/structure.md#mapa-del-repositorio` |
| Mapa de lectura | La tabla de `AGENTS.md` que dice qué leer según la tarea | `AGENTS.md`, apartado Qué leer según la tarea |
| Marca | Un hueco `{{NOMBRE}}` de una plantilla que la skill rellena con datos del proyecto | `assets/templates/` |
| Parte | Un documento, una carpeta, un archivo de configuración o una herramienta del estándar, que cualquier comando recibe detrás de su nombre | `references/parts.md` |
| Perfil | El tipo de proyecto (API, frontend, monorepo…) que decide su estructura | `references/structure.md#perfiles` |
| Plantilla | Un archivo que la skill copia al proyecto y rellena | `assets/templates/` |
| Rama permanente | La principal y cada rama que el modelo de ramas del proyecto declara; no se borra ni se reescribe | `scripts/lib/branches.js` |
| Recibo | La prueba de que los comandos de prueba pasaron con el mismo código que se sube | `scripts/lib/receipt.js` |
| Referencias | El estándar y las reglas que comparten los comandos | `references/` |
