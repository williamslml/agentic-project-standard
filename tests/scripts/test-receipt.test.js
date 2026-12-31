// El recibo de unas pruebas lentas: un script del plugin ejecuta la fila "Probar" y anota solo lo que terminó bien con ese
// código, así que sirve en segundo plano. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const receipt = require("../../scripts/lib/receipt");

const SCRIPT = path.resolve(__dirname, "..", "..", "scripts", "test-receipt.js");
const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));

// Un proyecto cuyas pruebas son `tests.js`: lo que haga decide el resultado.
function project(body, commands = "`node tests.js`") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-recibo-"));
  temps.push(dir);
  execFileSync("git", ["init", "-q"], { cwd: dir });
  fs.writeFileSync(path.join(dir, "AGENTS.md"), `| Acción | Comando |\n|---|---|\n| Probar | ${commands} |\n`);
  fs.writeFileSync(path.join(dir, "tests.js"), body);
  return dir;
}
const run = (dir, ...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: dir, encoding: "utf8" });

test("recibo por script: con todo en verde se anota; con un fallo o el código cambiado, no", () => {
  const ok = project("process.exit(0);\n");
  assert.deepEqual(receipt.missing(ok), ["node tests.js"]);
  assert.equal(run(ok).status, 0);
  assert.deepEqual(receipt.missing(ok), []);
  const bad = project("process.exit(3);\n");
  assert.equal(run(bad).status, 3);
  assert.deepEqual(receipt.missing(bad), ["node tests.js"]);
  const moved = project('require("node:fs").appendFileSync("otro.js", "x");\n');
  assert.notEqual(run(moved).status, 0);
  assert.deepEqual(receipt.missing(moved), ["node tests.js"]);
});

test("recibo por script: no acepta otra orden, y sin fila Probar no anota", () => {
  const bad = project("process.exit(1);\n");
  assert.notEqual(run(bad, "node -e 0").status, 0);
  assert.deepEqual(receipt.missing(bad), ["node tests.js"]);
  const none = project("process.exit(0);\n", "Por definir");
  assert.notEqual(run(none).status, 0);
});

test("recibo por script: vale también si se llega a la carpeta por un enlace", () => {
  const dir = project("process.exit(0);\n");
  const link = `${dir}-enlace`;
  temps.push(link);
  fs.symlinkSync(dir, link, "junction");
  assert.equal(run(dir).status, 0);
  assert.deepEqual(receipt.missing(link), []);
});
