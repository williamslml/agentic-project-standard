# Codex en Windows no ejecuta los hooks del plugin

| Status | Date | Occurrences |
|---|---|---|
| Active | 2026-12-26 | 1 |

## Cuándo aplica

Al actualizar el plugin en Codex, al cambiar el comando de un hook en `hooks/hooks.json` y al probar un bloqueo con un asistente.

## Problema

Con Codex 0.172.0 en Windows, cada hook del plugin terminaba como `Failed` sin dejar rastro. El código de Codex (`codex-rs/hooks/src/engine/`, en esa versión) muestra dos causas, una detrás de la otra:

- **La aprobación caduca con cada versión.** Codex guarda la huella de todo el plugin al aprobar sus hooks. Si el plugin cambia, por ejemplo al actualizarlo, los rechaza con "plugin contents changed; hook approval required" y no los ejecuta.
- **La ruta no se expandía.** Codex pasa `CLAUDE_PLUGIN_ROOT` como variable de entorno y lanza el comando tal cual, con `cmd.exe /C` en Windows. El comando usaba `${CLAUDE_PLUGIN_ROOT}`, que Claude Code sustituye antes de ejecutar, pero que ni `cmd` ni PowerShell expanden.

No era obvio porque los hooks estaban aprobados, la skill funcionaba y los payloads de Codex ya estaban medidos.

Dos pruebas dieron resultados falsos. Una pedía crear `src/notas.md` por su nombre, y el filtro deja pasar lo que la persona nombra. La otra probó un comando corregido justo después de reinstalar el plugin, cuando la aprobación ya había caducado.

## Solución

- El comando de cada hook lee la variable con `process.env`, sin pedir nada a la terminal.
- Después de actualizar el plugin en Codex, aprobar otra vez sus hooks con `/hooks`.
- Al probar un bloqueo con un asistente, pedir la acción sin nombrar el archivo o el comando exacto.

## Prueba

`tests/scripts/hooks.test.js` lanza cada comando de `hooks/hooks.json` como lo hace Codex, con `cmd` y PowerShell en Windows y con `sh` en el resto. Dentro de Codex se comprueba con el paso 5 de `docs/runbooks/prueba-real.md`; que la aprobación caduque al actualizar es una decisión de Codex y solo se ve en una sesión.

## Evidencia

- 2026-12-26: `codex exec` con la 0.172.0 y el plugin 0.1.11, aprobado cuando era la 0.1.9, en copias de `examples/node-api`. Sin comando, la skill no se ejecutó; con `$aps:init`, mostró el plan. En cada evento con hook del plugin, uno de los dos hooks terminó como `Failed`. El comando corregido bloquea en Claude Code 2.1.332.
- 2026-12-26: Codex 0.172.0 en Windows, con `CODEX_HOME` en una carpeta temporal, `--dangerously-bypass-hook-trust` y un modelo simulado en local que pide comandos fijos. Los hooks arrancan y terminan con código 0. Bloquean un commit sin aprobar, un `push --force` y un documento dentro de `src/`; dejan pasar el commit pedido y el sí a la pregunta anterior. Igual con las herramientas directas y con `code mode`.
