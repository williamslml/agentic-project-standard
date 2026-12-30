// Lo que no puede pasar sin diálogo ni bloqueo: formas que las reglas de Codex no reconocen y fallos del propio filtro.
// Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";
const RULES = fs.readFileSync(path.join(ROOT, "assets", "templates", ".codex", "rules", "git.rules"), "utf8");
const PUSH = "git push origin x";
const CODEX = { turn_id: "t1" };

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project(rules) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-escape-"));
  temps.push(dir);
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  if (rules) {
    fs.mkdirSync(path.join(dir, ".codex", "rules"), { recursive: true });
    fs.writeFileSync(path.join(dir, ".codex", "rules", "git.rules"), rules);
  }
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  return dir;
}
let sessions = 0;
function hook(dir, command, extra = {}, more = {}) {
  const data = { session_id: `escape-${process.pid}-${++sessions}`, cwd: dir, tool_name: "Bash", tool_input: { command }, ...extra };
  // Los fallos que se provocan aquí no deben acabar en el registro real de errores.
  const env = { ...process.env, APS_LANG: "es", APS_HOME: dir, TMPDIR: dir, TEMP: dir, TMP: dir, ...more };
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", "pre-tool.js")], { input: JSON.stringify(data), encoding: "utf8", env }).stdout;
  return out ? JSON.parse(out).hookSpecificOutput : { permissionDecision: "allow" };
}
const decision = (...args) => hook(...args).permissionDecision;

test("codex: solo pasan las órdenes simples, las que sus reglas reconocen", () => {
  const dir = project(RULES);
  for (const command of [PUSH, `cd sub && ${PUSH}`, `git add a.js; git commit -m "docs: aclarar el uso"`, `git commit -m "docs: explicar git push"`, `${PUSH}; echo listo`]) {
    assert.equal(decision(dir, command, CODEX), "allow", command);
  }
  for (const command of [
    `${PUSH} > salida.log`,
    `${PUSH} 2>&1 | Select-Object -Last 3`,
    "git push origin $RAMA",
    "git push origin $env:RAMA",
    `git push origin "$RAMA"`,
    `bash -c "true; ${PUSH}"`,
    `python -c "import os; os.system('cd . && ${PUSH}')"`,
    `iex "cd .; ${PUSH}"`,
    `eval "true && git push"`,
    `ssh host "cd x; git push"`,
    `bash <<'EOF'\n${PUSH}\nEOF`,
    `cat <<'EOF' | bash\n${PUSH}\nEOF`,
    `${PUSH}; bash -c "git push"`,
    `(${PUSH})`,
  ]) {
    assert.equal(decision(dir, command, CODEX), "deny", command);
  }
});

test("codex: la regla tiene que preguntar, no basta con que nombre la orden", () => {
  const allow = 'prefix_rule(pattern=["git", "push"], decision="allow")\n';
  assert.equal(decision(project(allow), PUSH, CODEX), "deny");
  assert.equal(decision(project('prefix_rule(pattern=["git", "push"])\n'), PUSH, CODEX), "deny");
  assert.equal(decision(project(`${allow}prefix_rule(pattern=["git", "push"], decision="prompt")\n`), PUSH, CODEX), "allow");
});

test("codex: con los permisos saltados tampoco pasa", () => {
  assert.equal(decision(project(RULES), PUSH, { ...CODEX, permission_mode: "bypassPermissions" }), "deny");
});

test("permisos saltados: el bloqueo dice qué regla se rompió", () => {
  const out = hook(project(), "npm install lodash", { permission_mode: "bypassPermissions" });
  assert.equal(out.permissionDecision, "deny");
  assert.match(out.permissionDecisionReason, /dependencies\.md/);
});

test("marca: dentro de un mensaje no cuenta", () => {
  assert.equal(decision(project(), 'git add . ; git commit -m "docs: explicar la marca # aps:exception"'), "deny");
});

test("un fallo del filtro no deja subir sin preguntar", () => {
  const dir = project(RULES);
  // El fallo provocado: un reloj que salta agota el presupuesto del filtro, como una orden que no acaba de revisarse.
  const broken = path.join(dir, "reloj.js");
  fs.writeFileSync(broken, "let now = Date.now(); Date.now = () => (now += 10000);\n");
  const env = { NODE_OPTIONS: `--require "${broken.replace(/\\/g, "/")}"` };
  // Con muchas líneas: el corte por tiempo no toca una orden corta, que se revisa entera.
  const create = `${"git status\n".repeat(20)}gh pr create --title "feat: algo" --body "x"`;
  const out = hook(dir, create, {}, env);
  assert.equal(out.permissionDecision, "ask");
  assert.match(out.permissionDecisionReason, /no pudo comprobar/);
  assert.equal(hook(dir, create, CODEX, env).permissionDecision, "deny");
});

test("una orden con cientos de líneas no agota el tiempo del filtro antes de preguntar", () => {
  const dir = project();
  const command = [PUSH, ...Array(2000).fill("git mv a b")].join("\n");
  const start = Date.now();
  assert.notEqual(decision(dir, command), "allow");
  assert.ok(Date.now() - start < 9000, `${Date.now() - start} ms`);
});
