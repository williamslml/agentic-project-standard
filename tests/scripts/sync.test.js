// La puesta al día no es un comando: es references/sync.md, sin skill ni fila en los filtros.
// Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { COMMANDS } = require("../../scripts/lib/hook");

const ROOT = path.resolve(__dirname, "..", "..");
const read = (...file) => fs.readFileSync(path.join(ROOT, ...file), "utf8");

test("sync no es un comando: sin skill, sin fila y sin que nada lo invoque", () => {
  assert.ok(!fs.existsSync(path.join(ROOT, "skills", "sync")));
  assert.ok(!("sync" in COMMANDS));
  const tracked = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  const invoke = /aps:sync/;
  const found = tracked.filter((file) => file !== "tests/scripts/sync.test.js" && fs.existsSync(path.join(ROOT, file)) && invoke.test(read(file)));
  assert.deepEqual(found, []);
});

test("el procedimiento está en los dos idiomas y dice qué pregunta y qué no se actualiza solo", () => {
  for (const file of [
    ["references", "sync.md"],
    ["references", "en", "sync.md"],
  ]) {
    const text = read(...file);
    assert.match(text, /^## (Pregunta|Asks)$/m);
    assert.match(text, /VERSION/);
    assert.match(text, /\$aps:update/);
  }
});
