// Cada lección enlaza la prueba o el eval que impide que el error vuelva. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { checkFile } = require("../../scripts/lib/standard");

const ROOT = path.resolve(__dirname, "..", "..");
const LESSON = (proof) =>
  `# Registro duplicado\n\n| Status | Date | Occurrences |\n|---|---|---|\n| Active | 2026-12-21 | 1 |\n\n## Cuándo aplica\nAl registrar.\n\n## Problema\nSe duplicaba.\n\n## Solución\nUna clave única.\n\n## Evidencia\n- 2026-12-21: solicitud 1.\n${proof}`;

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function problems(text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-leccion-"));
  temps.push(dir);
  fs.mkdirSync(path.join(dir, "docs", "lessons"), { recursive: true });
  fs.mkdirSync(path.join(dir, "tests"));
  fs.writeFileSync(path.join(dir, "tests", "registro.test.js"), "// prueba\n");
  fs.writeFileSync(path.join(dir, "docs", "lessons", "registro-duplicado.md"), text);
  return checkFile(dir, "docs/lessons/registro-duplicado.md").filter((p) => /[Pp]rueba/.test(p));
}

test("lecciones: sin apartado Prueba, o sin ruta ni motivo, el validador avisa", () => {
  assert.match(problems(LESSON("")).join("\n"), /falta el apartado "## Prueba"/);
  assert.match(problems(LESSON("\n## Prueba\nHay que tener cuidado.\n")).join("\n"), /enlaza la prueba con su ruta/);
  assert.match(problems(LESSON("\n## Prueba\n`tests/no-existe.test.js`\n")).join("\n"), /tests\/no-existe\.test\.js, que no existe/);
  assert.match(problems(LESSON("\n## Prueba\nNo se puede probar:\n")).join("\n"), /enlaza la prueba/, "el motivo es obligatorio");
});

test("lecciones: valen una prueba que existe, un motivo, el apartado en inglés y una lección obsoleta", () => {
  assert.deepEqual(problems(LESSON("\n## Prueba\n`tests/registro.test.js` impide que vuelva.\n")), []);
  assert.deepEqual(problems(LESSON("\n## Prueba\nNo se puede probar: depende de lo que pida el asistente.\n")), []);
  assert.deepEqual(problems(LESSON("\n## Test\nCannot be tested: it depends on the assistant.\n")), []);
  assert.deepEqual(problems(LESSON("").replace("| Active |", "| Obsolete |")), []);
});

test("lecciones: las de este repositorio cumplen su propia regla", () => {
  for (const file of fs.readdirSync(path.join(ROOT, "docs", "lessons"))) {
    if (file === "README.md") continue;
    assert.deepEqual(checkFile(ROOT, `docs/lessons/${file}`), [], file);
  }
});
