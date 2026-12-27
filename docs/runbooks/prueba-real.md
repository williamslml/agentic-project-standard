# Prueba real

| Status | Verified |
|---|---|
| Needs review | Nunca |

## Cuándo usarlo

Si cambia un comando, `references/` o una plantilla: antes de la solicitud de cambios, se aplica la skill en un proyecto de ejemplo con Claude Code y con Codex.

## Requisitos previos

En una sesión normal y en modo manual, no con `claude -p` ni en modo automático: es la única forma de ver los permisos que pide el asistente.

## Pasos

### Preparar

1. Instalar el plugin desde GitHub, con la última versión publicada:

   ```bash
   claude plugin marketplace add williamslml/agentic-project-standard
   claude plugin install aps@agentic-project-standard
   ```

   Para probar cambios sin publicar, abrir Claude Code con `claude --plugin-dir <ruta de este repositorio>`.

2. Copiar un proyecto real, o uno de `examples/` sin los archivos del estándar, a una carpeta fuera de este repositorio, con Git y un commit.

### Probar

1. Escribir una frase sin comando ("organiza este proyecto"): la skill no debe ejecutarse y debe decir cuál es el comando.
2. Escribir `/aps:init` y revisar el plan:
   - Se entiende sin conocer el estándar: tres bloques, el aviso y una sola pregunta.
   - Avisa de los secretos escritos en el código y de los documentos fuera de sitio.
   - Con *detalle*, muestra cada archivo y cada herramienta.
3. Responder *sí* y comprobar que:
   - Si el proyecto tiene código, pide permiso para `.claude/` y `.agents/` y, al concederlo, copia Ponytail con su licencia. Si hay módulos, instala Archify por persona, fuera del proyecto. Si no tiene código, no las propone.
   - Lee sus archivos de `references/` con la herramienta de lectura, no con la terminal. Si pide permiso, es de solo lectura y se concede una vez por carpeta.
   - No cambia el código ni los archivos que se ejecutan, no ejecuta nada y no hace commits (`git status`).
   - El resumen dice qué hizo y qué te toca, con buen formato.
4. Ejecutar `/aps:audit`: la puntuación aparece, y no cambia ningún archivo. Después, `/aps:audit readme` y `/aps:audit runbooks`: cada informe revisa solo esa parte. `/aps:audit src` no revisa nada y lista las partes que se pueden revisar.
5. Ejecutar `/aps:fix`: el plan muestra solo lo que la auditoría le asigna, y no cambia nada hasta el *sí*. Después trabaja en una rama, ejecuta las pruebas y pregunta antes del commit.
6. Repetir los pasos 1 a 3 en Codex con `$aps:init`, después de aprobar los hooks del plugin con `/hooks`. Para una prueba sin sesión, `codex exec --dangerously-bypass-hook-trust` los ejecuta sin aprobarlos. Para probar solo los hooks, `CODEX_HOME` en una carpeta temporal y un proveedor de modelo local que pida comandos fijos (`model_providers.<nombre>.base_url`).

## Cómo comprobar que salió bien

- Los pasos 3 y 4 de Probar se cumplen en Claude Code y en Codex.

## Si algo falla

- Lo que falle se registra como issue y, si no era obvio, también en `docs/lessons/`.
- El resultado se anota en la lección [Carpetas de skills protegidas](../lessons/carpetas-de-skills-protegidas.md), como evidencia.
- Para retirar el plugin: `claude plugin uninstall aps@agentic-project-standard`.
