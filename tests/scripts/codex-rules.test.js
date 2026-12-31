// Este repositorio cumple su propio estándar: sus reglas de Codex son las de la plantilla. Si cambian allí, cambian aquí.
// Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..", "..");
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8").replace(/\r\n/g, "\n");

test("las reglas de Codex del repositorio son las de la plantilla", () => {
  assert.strictEqual(read(".codex", "rules", "git.rules"), read("assets", "templates", ".codex", "rules", "git.rules"));
});
