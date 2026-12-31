// La tabla de severidad de pre-tool.js: lo que solo avisa no detiene ni pregunta, y una dependencia pregunta solo si cambia
// lo que el proyecto declara. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const HOOK = path.resolve(__dirname, "..", "..", "scripts", "hooks", "pre-tool.js");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project(branch = "feat/prueba") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-severidad-"));
  temps.push(dir);
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  execFileSync("git", ["init", "-q", "-b", branch], { cwd: dir });
  return dir;
}
let sessions = 0;
const id = () => `severidad-${process.pid}-${++sessions}`;
function hook(dir, tool_name, tool_input, extra = {}) {
  const data = { session_id: id(), cwd: dir, tool_name, tool_input, ...extra };
  const out = spawnSync(process.execPath, [HOOK], { input: JSON.stringify(data), encoding: "utf8", env: { ...process.env, APS_LANG: "es" } }).stdout;
  return out ? JSON.parse(out).hookSpecificOutput : {};
}
const bash = (dir, command, extra) => hook(dir, "Bash", { command }, extra);
const write = (dir, file, extra) => hook(dir, "Write", { file_path: path.join(dir, file), content: "x\n" }, extra);
// Sin diálogo, Codex o permisos saltados: una nota tampoco detiene nada allí.
const MODES = [{}, { turn_id: "t1" }, { permission_mode: "bypassPermissions" }];

function noted(out, pattern, label) {
  assert.equal(out.permissionDecision, undefined, label);
  assert.match(out.additionalContext || "", pattern, label);
}

test("severidad: cada regla usada está en la tabla, y cada fila se usa", () => {
  const source = fs.readFileSync(HOOK, "utf8");
  const table = source.slice(source.indexOf("const SEVERITY = {"), source.indexOf("\n};", source.indexOf("const SEVERITY = {")));
  const rows = [...table.matchAll(/^ {2}"?([\w-]+)"?: "(block|ask|note)",$/gm)].map((m) => m[1]);
  const code = source.slice(source.indexOf("\n};", source.indexOf("const SEVERITY = {")));
  for (const rule of rows) assert.ok(code.includes(`"${rule}"`), `fila sin uso: ${rule}`);
  const used = [...code.matchAll(/\b(?:flag|checkLength)\(\s*(?:subject, )?"([\w-]+)"/g)].map((m) => m[1]);
  assert.ok(used.length > 30);
  for (const rule of used) assert.ok(rows.includes(rule), `regla sin fila: ${rule}`);
});

test("nota: un .md nuevo en la raíz, en el código o en las pruebas no detiene ni pregunta", () => {
  const dir = project();
  for (const extra of MODES) {
    noted(write(dir, "NOTAS.md", extra), /En la raíz solo van/, "raíz");
    noted(write(dir, "tests/fixtures/caso.md", extra), /va en docs/, "tests");
    noted(write(dir, "src/notas.md", extra), /va en docs/, "src");
    noted(bash(dir, "echo hola > NOTAS.md", extra), /En la raíz solo van/, "desde la terminal");
  }
});

test("nota: la primera escritura del README pasa con sus reglas, una vez por sesión", () => {
  for (const extra of MODES) {
    const dir = project();
    const session = { session_id: id(), ...extra };
    noted(write(dir, "README.md", session), /Reglas del README[\s\S]*readme-style\.md/, "primera");
    assert.deepEqual(write(dir, "README.md", session), {}, "segunda");
  }
});

test("nota: una rama desde otra que no es la principal se crea", () => {
  const dir = project("feat/prueba");
  for (const extra of MODES) noted(bash(dir, "git switch -c fix/otra-cosa", extra), /salen de la rama principal/, "rama");
});

test("nota: un feat o un fix sin prueba se confirma", () => {
  const dir = project();
  fs.mkdirSync(path.join(dir, "src"));
  fs.writeFileSync(path.join(dir, "src", "suma.py"), "x = 1\n");
  execFileSync("git", ["add", "src/suma.py"], { cwd: dir });
  for (const extra of MODES) noted(bash(dir, 'git commit -m "feat: sumar dos"', extra), /sin ninguna prueba/, "commit");
});

test("dependencias: lo que no cambia lo que el proyecto declara no pregunta", () => {
  const dir = project();
  for (const command of [
    "pip install --upgrade pip",
    "python -m pip install -U pip setuptools wheel",
    "npm install -g typescript",
    "npm i --global pnpm",
    "npm install --location=global serve",
    "npm install --location global serve",
    "pnpm add -g serve",
    "yarn global add serve",
    "composer global require laravel/installer",
    "npm install --no-save lodash",
    "poetry add requests --dry-run",
    "uv tool install ruff",
    "pipx install ruff",
  ])
    for (const extra of MODES) assert.deepEqual(bash(dir, command, extra), {}, command);
});

test("dependencias: lo que añade o cambia una del proyecto pregunta, y sin diálogo se deniega", () => {
  const dir = project();
  for (const command of [
    "npm install lodash",
    "npm install -D vitest",
    "pip install --upgrade requests",
    "pip install --upgrade pip requests",
    "uv add setuptools",
    "bundle add rails -g test",
    "npm install -g serve && npm install lodash",
    "yarn workspace app add lodash",
  ]) {
    assert.equal(bash(dir, command).permissionDecision, "ask", command);
    for (const extra of MODES.slice(1)) assert.equal(bash(dir, command, extra).permissionDecision, "deny", command);
  }
});

test("dependencias: una opción anulada con false o un --save explícito sí cambia lo declarado y pregunta", () => {
  const dir = project();
  for (const command of [
    "npm install --global false express",
    "npm install -g false express",
    "npm install --dry-run false express",
    "npm install express --no-save --save",
    "npm install express --no-save --save-dev",
  ])
    assert.equal(bash(dir, command).permissionDecision, "ask", command);
});
