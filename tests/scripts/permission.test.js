// La aprobación de commit, push, solicitud y merge la da la persona en el diálogo de permisos: el filtro pregunta y no
// interpreta el chat (ADR 0019). En Codex, donde un filtro no puede preguntar, pregunta una regla de .codex/rules/.
// Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";
const RULES = path.join(ROOT, "assets", "templates", ".codex", "rules", "git.rules");

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project(rules) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-permiso-"));
  temps.push(dir);
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  if (rules) {
    fs.mkdirSync(path.join(dir, ".codex", "rules"), { recursive: true });
    fs.copyFileSync(RULES, path.join(dir, ".codex", "rules", "git.rules"));
  }
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  return dir;
}
let sessions = 0;
function hook(dir, command, extra = {}) {
  const data = { session_id: `permiso-${process.pid}-${++sessions}`, cwd: dir, tool_name: "Bash", tool_input: { command }, ...extra };
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", "pre-tool.js")], { input: JSON.stringify(data), encoding: "utf8", env: { ...process.env, APS_LANG: "es" } }).stdout;
  return out ? JSON.parse(out).hookSpecificOutput : { permissionDecision: "allow" };
}
const decision = (...args) => hook(...args).permissionDecision;

const PUSH = "git push -u origin feat/prueba";
const PR = 'gh pr create --title "feat: algo" --body "cuerpo"';
const MERGE = 'gh pr merge 72 --squash --delete-branch --subject "feat: algo"';

test("permiso: cada acción abre el diálogo, que la nombra", () => {
  const dir = project();
  for (const [command, label] of [
    [PUSH, "el push"],
    [PR, "abrir la solicitud de cambios"],
    [MERGE, "el merge"],
  ]) {
    const out = hook(dir, command);
    assert.equal(out.permissionDecision, "ask", command);
    assert.ok(out.permissionDecisionReason.includes(label), out.permissionDecisionReason);
  }
});

test("permiso: varias acciones en una orden se preguntan una vez y se nombran todas", () => {
  const out = hook(project(), `git commit -m "docs: algo" && ${PUSH} && ${PR}`);
  assert.equal(out.permissionDecision, "ask");
  for (const label of ["el push", "abrir la solicitud"]) assert.ok(out.permissionDecisionReason.includes(label), label);
});

test("permiso: una regla rota bloquea, sin llegar a preguntar", () => {
  const dir = project();
  assert.equal(decision(dir, "git push --force"), "deny");
  assert.equal(decision(dir, `git commit -m "docs: algo" && git push --force`), "deny");
  assert.equal(decision(dir, 'gh pr merge 72 --merge --delete-branch --subject "feat: algo"'), "deny");
});

test("permiso: lo que no sube nada no pregunta", () => {
  const dir = project();
  for (const command of ["git status", "git push --dry-run", "gh pr view 72"]) assert.equal(decision(dir, command), "allow", command);
});

test("permiso: en Codex deja preguntar a las reglas del proyecto y, sin ellas, bloquea", () => {
  const codex = { turn_id: "t1", model: "gpt-6.1-terra" };
  assert.equal(decision(project(true), PUSH, codex), "allow");
  const out = hook(project(false), PUSH, codex);
  assert.equal(out.permissionDecision, "deny");
  assert.match(out.permissionDecisionReason, /\.codex\/rules/);
});

test("permiso: en Codex no se cuela la forma que la regla no reconoce junto a una bien escrita", () => {
  const dir = project(true);
  const codex = { turn_id: "t1" };
  assert.equal(decision(dir, "git -C otra push origin x", codex), "deny");
  assert.equal(decision(dir, `${PUSH}; git -C otra push origin x`, codex), "deny");
});

test("permiso: las reglas de Codex preguntan por las tres acciones que salen del equipo", () => {
  const rules = fs.readFileSync(RULES, "utf8");
  for (const pattern of ['["git", "push"]', '["gh", "pr", "create"]', '["gh", "pr", "merge"]']) assert.ok(rules.includes(`pattern = ${pattern}`), pattern);
  // Y por lo que no se deshace: publicar y desplegar (lo demás lo mide el filtro según se pierda trabajo).
  for (const pattern of ['["npm", "publish"]', '["gh", "release", "create"]', '["terraform", "apply"]', '["kubectl", "apply"]', '["vercel", "--prod"]'])
    assert.ok(rules.includes(`pattern = ${pattern}`), pattern);
  assert.equal(rules.match(/decision = "prompt"/g).length, 8);
});

test("excepción: una regla rota bloquea aunque el chat la pida, y la marca hace preguntar", () => {
  const dir = project();
  const forced = "git push --force origin feat/prueba";
  const out = hook(dir, forced);
  assert.equal(out.permissionDecision, "deny");
  assert.match(out.permissionDecisionReason, /# aps:exception/);
  const marked = hook(dir, `${forced} # aps:exception`);
  assert.equal(marked.permissionDecision, "ask");
  assert.match(marked.permissionDecisionReason, /No se reescribe/);
});

test("excepción: dependencias y preferencias preguntan sin marca", () => {
  const dir = project();
  assert.equal(decision(dir, "npm install lodash"), "ask");
  fs.mkdirSync(path.join(dir, "docs"));
  fs.writeFileSync(path.join(dir, "docs", "preferences.md"), "# Preferencias\n");
  const write = hook(dir, "", { tool_name: "Write", tool_input: { file_path: path.join(dir, "docs", "preferences.md"), content: "x\n" } });
  assert.equal(write.permissionDecision, "ask");
});

test("excepción: sin diálogo (bypassPermissions o Codex) no pasa nada que haya que preguntar", () => {
  const dir = project(true);
  for (const command of [PUSH, "npm install lodash", "git push --force # aps:exception"]) {
    assert.equal(decision(dir, command, { permission_mode: "bypassPermissions" }), "deny", command);
  }
  for (const command of ["npm install lodash", "git push --force origin feat/prueba # aps:exception"]) {
    assert.equal(decision(dir, command, { turn_id: "t1" }), "deny", command);
  }
  assert.equal(decision(dir, "git status", { permission_mode: "bypassPermissions" }), "allow");
});
