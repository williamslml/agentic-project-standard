// El recibo se anota en la carpeta en la que corrieron las pruebas, no en la de la sesión; si no se sabe con seguridad, no
// se anota. Y un push con `git -C` a la propia carpeta conserva la aprobación que ahorra el diálogo de la solicitud.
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
const TEST = "node tests.js";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
const git = (dir, ...args) => execFileSync("git", ["-c", "user.name=a", "-c", "user.email=a@b.c", ...args], { cwd: dir, stdio: "ignore" });

function project(base) {
  const dir = base || fs.mkdtempSync(path.join(os.tmpdir(), "aps-carpeta-"));
  if (!base) temps.push(dir);
  fs.mkdirSync(dir, { recursive: true });
  git(dir, "init", "-q", "-b", "feat/prueba");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), `${MARK}\n| Acción | Comando |\n|---|---|\n| Probar | \`${TEST}\` |\n`);
  fs.writeFileSync(path.join(dir, "tests.js"), `// ${dir}\n`);
  return dir;
}
const posix = (dir) => dir.replaceAll("\\", "/");

function hook(name, cwd, data) {
  const out = spawnSync(process.execPath, [path.join(HOOKS, `${name}.js`)], { cwd, input: JSON.stringify({ cwd, ...data }), encoding: "utf8", env: { ...process.env, APS_LANG: "es" } }).stdout;
  return out ? JSON.parse(out).hookSpecificOutput : undefined;
}
const run = (cwd, command) => hook("post-tool", cwd, { session_id: `carpeta-${process.pid}`, tool_name: "Bash", tool_input: { command }, tool_response: {} });
const certified = (dir) => receipt.missing(dir).length === 0;

test("recibo: tras `cd <otro> && pruebas` es de la carpeta en la que corrieron", () => {
  for (const command of [(wt) => `cd ${posix(wt)} && ${TEST}`, (wt) => `cd "${posix(wt)}"; ${TEST} 2>&1 | tail -3`, (wt) => `cd ${posix(wt)}\n${TEST}`]) {
    const [session, worktree] = [project(), project()];
    run(session, command(worktree));
    assert.ok(certified(worktree), command("wt"));
    assert.ok(!certified(session), command("wt"));
  }
});

test("recibo: una ruta relativa vale si la carpeta de la sesión no puede ser ya su resultado", () => {
  const session = project();
  const inner = project(path.join(session, "wt"));
  run(session, `cd wt && ${TEST}`);
  assert.ok(certified(inner));
  // La aplicación ya puede dar como carpeta la de después del cd: entonces wt/wt no es donde corrieron.
  const nested = project(path.join(inner, "wt"));
  run(inner, `cd wt && ${TEST}`);
  assert.ok(!certified(nested));
});

test("recibo: si no se sabe con seguridad dónde corrieron, no se anota en ningún sitio", () => {
  const session = project();
  const other = project();
  const to = posix(other);
  for (const command of [
    `cd $DESTINO && ${TEST}`,
    `cd ${to}/no-existe; ${TEST}`,
    `cd ${to} || true; ${TEST}`,
    `(cd ${to} && ${TEST})`,
    `bash -c "cd ${to} && ${TEST}"`,
    `builtin cd ${to} && ${TEST}`,
    `cd .. && ${TEST}`,
    `${TEST} && cd ${to}`,
    `cd ${to} && ${TEST}; cd ${posix(session)} && ${TEST}`,
    `cat <<'EOF'\n${TEST}\nEOF`,
  ]) {
    run(session, command);
    assert.ok(!certified(session), command);
    assert.ok(!certified(other), command);
  }
});

test("solicitud: un push con `git -C` a la propia carpeta conserva la aprobación; a otra, pregunta", () => {
  const PR = 'gh pr create --title "feat: algo" --body "cuerpo"';
  const after = (push) => {
    const dir = project();
    const other = project();
    git(dir, "add", "-A");
    git(dir, "commit", "-q", "-m", "docs: inicio");
    const command = push(posix(dir), posix(other));
    run(dir, TEST);
    const data = { session_id: `empuje-${process.pid}-${path.basename(dir)}`, prompt_id: "p1", tool_name: "Bash" };
    const pre = (command, id) => hook("pre-tool", dir, { ...data, tool_input: { command }, tool_use_id: id });
    const asked = pre(command, "u1")?.permissionDecision;
    // A otra carpeta, el filtro puede bloquear ya el push (allí no hay recibo).
    if (asked !== "ask") return asked;
    git(dir, "update-ref", "refs/remotes/origin/feat/prueba", "HEAD");
    hook("post-tool", dir, { ...data, tool_input: { command }, tool_response: {}, tool_use_id: "u1" });
    return pre(PR, "u2")?.permissionDecision;
  };
  assert.equal(
    after((own) => `git -C ${own} push -u origin feat/prueba`),
    undefined,
  );
  assert.equal(
    after((own) => `git -C "${own}" push`),
    undefined,
  );
  assert.equal(
    after(() => "git -C . push"),
    undefined,
  );
  // En la otra faltan las pruebas o la aprobación: no se deja pasar en silencio.
  assert.notEqual(
    after((own, other) => `git -C ${other} push`),
    undefined,
  );
  assert.notEqual(
    after((own, other) => `git -C ${own} -C ${other} push`),
    undefined,
  );
});
