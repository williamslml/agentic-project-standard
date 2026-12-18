# 0012. Recibo de las pruebas antes de subir código (RDD)

| Status | Date |
|---|---|
| Accepted | 2026-12-17 |

## Contexto

La regla "no está terminado hasta que las pruebas pasan" dependía de la palabra del asistente. TDD fija qué se verifica, pero nada comprobaba que se ejecutó antes de subir. Se evaluó RDD con un prototipo desechable en la carpeta temporal y con payloads reales.

## Decisión

Un hook comprueba, antes de un commit con código, que cada comando de la fila **Probar** de `AGENTS.md` tiene un recibo (`scripts/lib/receipt.js`): un hash SHA-256 de los archivos de código y los manifiestos, guardado en la carpeta temporal por el hook de PostToolUse. La regla está en `references/rules.md`. Se exige solo a un commit con archivos de código, sin depender del nivel de ODD, y la persona lo exceptúa con "sin recibo".

## Evaluación

- **Claude Code** (payloads capturados el 2026-12-17 con la versión 2.1.332): un comando que termina bien dispara `PostToolUse` con `tool_response` `{stdout, stderr, interrupted, isImage, noOutputExpected}` y sin código de salida; uno que falla dispara `PostToolUseFailure` con `error: "Exit code N"`. Basta registrar `PostToolUse` para saber que terminó bien. Los payloads quedan en `tests/scripts/fixtures/`.
- **Codex** (payloads reales de la 0.172.0, capturados el 2026-12-18 con `codex exec --trust` en un proyecto temporal): `PostToolUse` también se dispara con salida distinta de cero, y en Bash `tool_response` es solo la salida como texto, sin código de salida: un comando que sale con 3 llega vacío. Por eso allí el recibo prueba que las pruebas se ejecutaron, no que pasaron. Los payloads quedan en `tests/scripts/fixtures/` y una prueba avisa si Codex llega a entregar el código.
- **El comando de pruebas** sale de la fila Probar de la tabla de `AGENTS.md`; si no hay o dice "Por definir", no se exige nada.
- **El hash** (SHA-256 de `node:crypto`, con los saltos de línea normalizados) da el mismo valor con `\n` y con `\r\n`, y tarda unos 120 ms en este repositorio.
- **Casos que bloquearían de más:** dependencias sin instalar (las pruebas fallan: se dice "sin recibo"), pruebas lentas (el recibo vale 12 horas mientras el código no cambie) y cambios solo de documentos (no se exige). Un comando de pruebas escrito distinto del de la tabla (`npm run test` frente a `npm test`) no cuenta; el mensaje del bloqueo nombra el comando exacto.
- **Límites:** detecta un olvido o un cambio accidental, no un engaño deliberado, porque el asistente puede escribir en la carpeta temporal. La auditoría no lo mide, porque el recibo no está en el repositorio.

## Alternativas

- Una fila de auditoría sobre la CI: mide después, no antes de subir, y ya existe como protección de la rama.
- Un recibo firmado fuera del alcance del asistente: exigiría un servicio o una clave, contra el principio de no depender de nada externo.
- Exigirlo en todos los commits: bloquearía cambios de documentos sin sentido.

## Consecuencias

- Un archivo nuevo, `scripts/lib/receipt.js`, que usan los hooks de antes y después de cada herramienta.
- En Codex el recibo puede darse por una ejecución que falló, hasta que su documentación fije el código de salida.
- Hay que ejecutar las pruebas con el comando de la tabla antes de cada commit con código.
