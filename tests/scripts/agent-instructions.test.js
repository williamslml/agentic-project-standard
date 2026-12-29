// Las instrucciones de los asistentes que estorban al estándar: la regla vive en un solo sitio y los comandos que la aplican
// la enlazan. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", "..", file), "utf8");

test("instrucciones de asistentes: init, update, audit y fix enlazan la única regla, y tiene un dueño", () => {
  for (const [file, heading] of [
    ["references/structure.md", /^### Instrucciones que estorban$/m],
    ["references/en/structure.md", /^### Instructions that get in the way$/m],
  ])
    assert.match(read(file), heading, file);
  for (const skill of ["init", "update", "audit", "fix"]) assert.match(read(`skills/${skill}/SKILL.md`), /structure\.md#instrucciones-que-estorban/, skill);
  assert.match(read("references/rules.md"), /^\| Una instrucción de un asistente [^|]+\| `\/aps:fix` \|$/m);
  assert.match(read("references/rules.md"), /structure\.md#instrucciones-que-estorban/);
});
