#!/usr/bin/env node
// El recibo de unas pruebas lentas (rules.md, Recibo de pruebas): ejecuta la fila "Probar" de AGENTS.md y lo anota solo si
// todo termina con código 0 y el código no cambió mientras corría. Como él mismo sabe cómo terminaron, sirve en segundo
// plano. No recibe órdenes: así no hay recibo de otra cosa. Uso, desde la raíz del proyecto: node test-receipt.js

const { spawnSync } = require("node:child_process");
const receipt = require("./lib/receipt");

function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

const cwd = process.cwd();
if (process.argv.length > 2) fail("No recibe órdenes: ejecuta la fila Probar de AGENTS.md.", 2);
const commands = receipt.testCommands(cwd);
if (!commands.length) fail("AGENTS.md no tiene comandos en la fila Probar.");
const hash = receipt.codeHash(cwd);
if (!hash) fail("No se pudo leer el código: ejecútalo en la raíz de un repositorio de Git.");
for (const command of commands) {
  const run = spawnSync(command, { cwd, shell: true, stdio: "inherit" });
  if (run.status !== 0) fail(`Sin recibo: "${command}" no terminó bien.`, run.status || 1);
}
if (receipt.codeHash(cwd) !== hash) fail("Sin recibo: el código cambió mientras corrían las pruebas. Ejecútalas otra vez.");
receipt.save(cwd, hash, commands);
console.log("Recibo anotado.");
