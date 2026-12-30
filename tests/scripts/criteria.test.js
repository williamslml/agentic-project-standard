// Criterio antes que casos fijos (ADR 0024): lo que es del proyecto se lee del proyecto, lo que protege vive en un solo
// sitio y lo que pide juicio avisa. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const receipt = require("../../scripts/lib/receipt");
const standard = require("../../scripts/lib/standard");
const { loadState, saveState } = require("../../scripts/lib/hook");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project(rows = "") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-criterio-"));
  temps.push(dir);
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  const table = rows ? `| Acción | Comando |\n|---|---|\n${rows}\n` : "";
  fs.writeFileSync(path.join(dir, "AGENTS.md"), `${MARK}${table}<!-- agentic-project-standard:end -->\n`);
  return dir;
}
let sessions = 0;
const session = () => `criterio-${process.pid}-${++sessions}`;
function hook(name, data) {
  const result = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${name}.js`)], { input: JSON.stringify(data), encoding: "utf8" });
  return result.stdout ? JSON.parse(result.stdout) : null;
}

test("qué es código está en un solo sitio y vale igual para el recibo, el riesgo y el paso de aplicar", () => {
  for (const file of ["a/b.sql", "a/b.ps1", "a/b.vue", "a/b.swift"]) {
    assert.ok(receipt.isCode(file), `recibo: ${file}`);
    assert.ok(standard.classify(file), `riesgo: ${file}`);
  }
  assert.ok(!receipt.isCode("docs/b.md") && !standard.classify("docs/b.md"));
  const own = fs.readdirSync(path.join(ROOT, "scripts"), { recursive: true }).filter((file) => String(file).endsWith(".js"));
  const lists = own.filter((file) => /js\|mjs\|cjs/.test(fs.readFileSync(path.join(ROOT, "scripts", String(file)), "utf8")));
  assert.deepEqual(
    lists.map((file) => path.basename(String(file))),
    ["code.js"],
  );
});

test("la fila de pruebas se reconoce en cualquiera de los idiomas del filtro", () => {
  assert.deepEqual(receipt.testCommands(project("| Test | `mix test` |")), ["mix test"]);
  assert.deepEqual(receipt.testCommands(project("| Probar | `mix test` |")), ["mix test"]);
  assert.deepEqual(receipt.testCommands(project("| Test | `to be defined` |")), []);
  assert.deepEqual(receipt.testCommands(project("| Build | `mix compile` |")), []);
  // Una fila del mapa de lectura no es la de pruebas: exigiría como comando un documento y bloquearía el commit.
  assert.deepEqual(receipt.testCommands(project("| Pruebas | `docs/guidelines/testing.md` |\n| Tests | `docs/x.md` |")), []);
});

test("la fila de pruebas se lee solo de la tabla de comandos", () => {
  const conventions = "| Tipo | Patrón |\n|---|---|\n| Test | `*.spec.ts` |\n\n";
  const dir = project();
  const write = (text) => fs.writeFileSync(path.join(dir, "AGENTS.md"), `${MARK}${text}`);
  write(conventions);
  assert.deepEqual(receipt.testCommands(dir), []);
  write(`${conventions}| Action | Command |\n|---|---|\n| Test | \`mix test\` |\n`);
  assert.deepEqual(receipt.testCommands(dir), ["mix test"]);
  write(`${conventions}### Comandos\n\n| Acción | Ejecuta |\n|---|---|\n| Probar | \`mix test\` |\n`);
  assert.deepEqual(receipt.testCommands(dir), ["mix test"]);
  // Sin tabla de comandos, el mapa de lectura no es motivo de aviso.
  write("| Tarea | Lee |\n|---|---|\n| Cualquier cambio | `docs/preferences.md` |\n");
  assert.equal(receipt.unknownTestRow(dir), false);
});

test("la puntuación de la auditoría vale en cualquier idioma y sigue exigiendo las cifras", () => {
  for (const report of ["Cumple 25 de 31 puntos: 81 %", "The project meets 25 of 31 points: 81%", "README : 6 points sur 8 respectés : 75 %"]) {
    assert.equal(stop("audit", "lectura", report), "", report);
  }
  for (const report of ["The project meets most points.", "I read 3 files and 2 folders."]) {
    assert.match(stop("audit", "lectura", report), /puntuación|score/, report);
  }
});

test("código sin fila de pruebas reconocible avisa sin bloquear, y con la fila por definir calla", () => {
  const commit = (dir) => {
    fs.writeFileSync(path.join(dir, "a.py"), "x = 1\n");
    const command = "git add a.py && git commit -m 'refactor: mover la constante'";
    return hook("pre-tool", { session_id: session(), cwd: dir, tool_name: "Bash", tool_input: { command } })?.hookSpecificOutput;
  };
  const unknown = commit(project("| Comprovar | `mix test` |"));
  assert.notEqual(unknown?.permissionDecision, "deny");
  assert.match(unknown?.additionalContext || "", /fila de pruebas/);
  assert.doesNotMatch(commit(project("| Probar | Por definir |"))?.additionalContext || "", /fila de pruebas/);
});

function stop(command, step, text) {
  const dir = project();
  const id = session();
  saveState(id, { aps: command, step, prompt: "please apply the standard to this project for me" });
  const reason = hook("stop", { session_id: id, cwd: dir, last_assistant_message: text })?.reason;
  return reason || (loadState(id).notes || []).join("\n");
}

test("el formato de un comando no exige las palabras de un idioma", () => {
  const summary = "Done: I set up the project.\n\n**Documents**\n\nI created 3 files.\n\nI made no commits: check git status.\n\n**Next**\n\nRead them.";
  assert.equal(stop("init", "aplicar", summary), "");
  assert.match(stop("init", "aplicar", "Done: I set up the project.\n\n**Next**\n\nRead them."), /commits/);
  assert.match(stop("init", "aplicar", "Done: I set up the project.\n\nI made no commits: check git status."), /Next/);
  // En la misma línea también vale: no se hace repetir un resumen por eso.
  assert.equal(stop("init", "aplicar", "Done: I set up the project.\n\nI made no commits.\n\n**Next**: read them."), "");
});

test("el voseo y las fórmulas de informe avisan, no son faltas", () => {
  const dir = project();
  fs.mkdirSync(path.join(dir, "docs"));
  fs.writeFileSync(path.join(dir, "docs", "glossary.md"), "# Glosario\n\n## Introducción\n\nSi querés, es importante destacar esto.\n");
  assert.deepEqual(standard.checkFile(dir, "docs/glossary.md"), []);
  const warnings = standard.wordingWarnings(standard.read(path.join(dir, "docs", "glossary.md"))).join("\n");
  assert.match(warnings, /voseo/);
  assert.match(warnings, /relleno/);
  assert.match(warnings, /título de informe/);
  const validate = spawnSync(process.execPath, [path.join(ROOT, "scripts", "validate.js"), "glossary", dir], { encoding: "utf8" });
  assert.equal(validate.status, 0, validate.stdout);
  assert.match(validate.stdout, /Avisos \(no bloquean\):\ndocs\/glossary\.md:/);
});

test("las herramientas que comprueba el validador son las del catálogo", () => {
  const catalog = fs.readFileSync(path.join(ROOT, "references", "catalog.md"), "utf8");
  const source = fs.readFileSync(path.join(ROOT, "scripts", "lib", "tools.js"), "utf8");
  const named = [...source.matchAll(/(?:"([^"]+)"|\b([A-Z]\w+)): (?:"[\w-]+"|\{ id:)/g)].map((m) => m[1] || m[2]);
  assert.ok(named.length >= 5, named.join());
  for (const name of named) assert.ok(catalog.includes(`## ${name}\n`) || catalog.includes(`## ${name}\r\n`), name);
  for (const [, install] of source.matchAll(/install: "([^"]+)"/g)) assert.ok(catalog.includes(install), install);
});

test("recibo: una fila Test no le quita la exigencia a la fila Probar", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-probar-"));
  const table = "## Comandos\n\n| Acción | Comando |\n|---|---|\n";
  for (const other of ["| Test | `npm run unit` |", "| Test | to be defined |", "| test | `NODE_ENV=test` |"]) {
    fs.writeFileSync(path.join(dir, "AGENTS.md"), `${table}${other}\n\n${table}| Probar | \`npm test\` |\n`);
    assert.deepEqual(require("../../scripts/lib/receipt").testCommands(dir), ["npm test"], other);
  }
  fs.rmSync(dir, { recursive: true, force: true });
});

test("audit: un avance con porcentaje no es el informe", () => {
  const { SCORE } = require("../../scripts/lib/hook");
  assert.ok(!SCORE.test("He leído 3 de 12 partes, un 25 % del total. ¿Sigo?"));
  assert.ok(SCORE.test("Meets 25 of 31 points: 81 %"));
});
