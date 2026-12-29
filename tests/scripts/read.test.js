// Pruebas del aviso de lecturas costosas (scripts/hooks/read.js): avisa, sin bloquear, de lo que el mapa de lectura no nombra.
// Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const START = "<!-- agentic-project-standard:start -->";
const END = "<!-- agentic-project-standard:end -->";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project({ map = "| Cualquier cambio | `docs/preferences.md` |" } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-lectura-"));
  temps.push(dir);
  const section = map === null ? "" : `### Qué leer según la tarea\n\n| Tarea | Lee |\n|---|---|\n${map}\n\n`;
  fs.writeFileSync(path.join(dir, "AGENTS.md"), `${START}\nEstándar: agentic-project-standard 0.1.0\n\n${section}### Reglas\n${END}\n`);
  for (const file of ["src/app.js", "node_modules/x/index.js", "examples/a/README.md", "package-lock.json", "dist/app.js"]) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), "x\n");
  }
  fs.writeFileSync(path.join(dir, "enorme.log"), "x".repeat(300 * 1024));
  return dir;
}
function hook(dir, tool, input) {
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", "read.js")], {
    input: JSON.stringify({ session_id: "lectura", cwd: dir, tool_name: tool, tool_input: input }),
    encoding: "utf8",
  }).stdout;
  return out ? JSON.parse(out) : null;
}
const warning = (out) => out?.hookSpecificOutput?.additionalContext || "";

test("lectura costosa: avisa de node_modules, lockfiles, dist, examples y archivos enormes, sin bloquear", () => {
  const dir = project();
  for (const [file, why] of [
    ["node_modules/x/index.js", /node_modules/],
    ["package-lock.json", /lockfile/],
    ["dist/app.js", /dist/],
    ["examples/a/README.md", /examples/],
    ["enorme.log", /KB/],
  ]) {
    const out = hook(dir, "Read", { file_path: path.join(dir, file) });
    assert.match(warning(out), why, file);
    assert.equal(out.hookSpecificOutput.hookEventName, "PreToolUse");
    assert.equal(out.hookSpecificOutput.permissionDecision, undefined, "avisa, no decide: el contrato validado con Claude Code 2.1.332");
  }
  assert.match(warning(hook(dir, "Glob", { pattern: "**/*.js", path: path.join(dir, "node_modules") })), /node_modules/);
  assert.match(warning(hook(dir, "Grep", { pattern: "x", path: path.join(dir, "dist") })), /dist/);
});

test("lectura costosa: la nota no pide anunciar la lectura", () => {
  const dir = project();
  const note = warning(hook(dir, "Read", { file_path: path.join(dir, "package-lock.json") }));
  assert.match(note, /Ábrelo solo si la tarea lo pide|Open it only if the task needs it/);
  assert.doesNotMatch(note, /dilo antes|say so before/);
});

test("lectura costosa: no avisa de lo normal, de lo que el mapa nombra ni sin el mapa de lectura", () => {
  const dir = project();
  assert.equal(hook(dir, "Read", { file_path: path.join(dir, "src", "app.js") }), null);
  assert.equal(hook(dir, "Read", { file_path: path.join(dir, "enorme.log"), limit: 50 }), null, "con límite de líneas no es una lectura entera");
  assert.equal(hook(dir, "Grep", { pattern: "x" }), null);
  assert.equal(hook(project({ map: "| Ejemplos | `examples/a/README.md` |" }), "Read", { file_path: "examples/a/README.md" }), null);
  const sinMapa = project({ map: null });
  assert.equal(hook(sinMapa, "Read", { file_path: path.join(sinMapa, "node_modules", "x", "index.js") }), null, "sin el apartado del mapa la regla no existe");
  const sinEstandar = fs.mkdtempSync(path.join(os.tmpdir(), "aps-lectura-"));
  temps.push(sinEstandar);
  assert.equal(hook(sinEstandar, "Read", { file_path: path.join(sinEstandar, "node_modules", "x") }), null, "sin el estándar no hace nada");
});

test("lectura costosa: está registrado para Read, Glob y Grep, con su tiempo máximo", () => {
  const hooks = JSON.parse(fs.readFileSync(path.join(ROOT, "hooks", "hooks.json"), "utf8")).hooks.PreToolUse;
  const entry = hooks.find((h) => h.hooks.some((c) => c.command.includes("read.js")));
  assert.equal(entry.matcher, "Read|Glob|Grep");
  assert.ok(entry.hooks[0].timeout <= 10);
});
