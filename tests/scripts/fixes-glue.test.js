// Lo que une los arreglos de los filtros: el recibo desde una subcarpeta o un worktree, y volver a crear una rama.
// Uso: node --test "tests/scripts/*.test.js"

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const receipt = require("../../scripts/lib/receipt");

const HOOKS = path.resolve(__dirname, "..", "..", "scripts", "hooks");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
const git = (dir, ...args) => execFileSync("git", ["-c", "user.name=a", "-c", "user.email=a@b.c", ...args], { cwd: dir, stdio: "ignore" });
const posix = (dir) => dir.replaceAll("\\", "/");

function project() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-union-"));
  temps.push(dir);
  git(dir, "init", "-q", "-b", "feat/prueba");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), `${MARK}\n| Acción | Comando |\n|---|---|\n| Probar | \`node tests.js\` |\n`);
  fs.writeFileSync(path.join(dir, "tests.js"), `// ${dir}\n`);
  fs.mkdirSync(path.join(dir, "src"));
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "docs: inicio");
  return dir;
}

function decide(cwd, command) {
  const data = { cwd, session_id: `union-${process.pid}-${Math.random()}`, tool_name: "Bash", tool_input: { command }, permission_mode: "default" };
  const out = spawnSync(process.execPath, [path.join(HOOKS, "pre-tool.js")], { cwd, input: JSON.stringify(data), encoding: "utf8", env: { ...process.env, APS_LANG: "es" } }).stdout;
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision || "note" : "pass";
}

test("recibo: el de las pruebas lanzadas en una subcarpeta es el del proyecto", () => {
  const dir = project();
  const data = { cwd: path.join(dir, "src"), session_id: `sub-${process.pid}`, tool_name: "Bash", tool_input: { command: "node tests.js" }, tool_response: {} };
  spawnSync(process.execPath, [path.join(HOOKS, "post-tool.js")], { input: JSON.stringify(data), encoding: "utf8" });
  assert.deepEqual(receipt.missing(dir), []);
});

test("recibo: el commit en otro worktree mira sus archivos y su recibo", () => {
  const [session, other] = [project(), project()];
  fs.writeFileSync(path.join(other, "nuevo.js"), "// sin probar\n");
  fs.writeFileSync(path.join(other, "nuevo.test.js"), "// su prueba\n");
  const command = `cd ${posix(other)} && git add nuevo.js nuevo.test.js && git commit -m "feat: algo"`;
  assert.equal(decide(session, command), "deny");
  receipt.save(other, receipt.codeHash(other), ["node tests.js"]);
  assert.notEqual(decide(session, command), "deny");
});

test("ramas: volver a crear una con commits que nadie más tiene pregunta; una nueva, no", () => {
  const dir = project();
  // Desde la principal: así la única duda es lo que se pierde.
  git(dir, "switch", "-q", "-c", "main");
  git(dir, "switch", "-q", "-c", "feat/con-trabajo");
  git(dir, "commit", "-q", "--allow-empty", "-m", "docs: solo aquí");
  git(dir, "switch", "-q", "main");
  for (const command of ["git switch -C feat/con-trabajo", "git checkout -B feat/con-trabajo", "git switch --force-create feat/con-trabajo main"]) assert.equal(decide(dir, command), "ask", command);
  assert.notEqual(decide(dir, "git switch -C feat/otra-nueva"), "ask");
});

const { resolvePath } = require("../../scripts/lib/hook");

// Un proyecto en la principal, con un documento preparado para confirmar.
function onMain() {
  const dir = project();
  git(dir, "switch", "-q", "-c", "main");
  fs.writeFileSync(path.join(dir, "nota.md"), "nota\n");
  git(dir, "add", "nota.md");
  return dir;
}

test("principal: escribir por un enlace que apunta a una subcarpeta del proyecto se rechaza", () => {
  const dir = onMain();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "aps-enlace-"));
  temps.push(outside);
  const link = path.join(outside, "enlace");
  fs.symlinkSync(path.join(dir, "src"), link, "junction");
  assert.equal(decide(dir, `echo 1 > "${posix(link)}/z.py"`), "deny");
});

test("rutas: /tmp solo se traduce a la carpeta temporal en Windows", () => {
  const expected = process.platform === "win32" ? path.join(os.tmpdir(), "x") : path.resolve("/tmp/x");
  assert.equal(resolvePath(process.cwd(), "/tmp/x"), expected);
});
