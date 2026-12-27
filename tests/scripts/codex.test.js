// Contrato con Codex: los payloads reales de Codex 0.172.0 (hooks de PreToolUse y PostToolUse) y lo que hacen con ellos los hooks.
// Se capturaron el 2026-12-18 con `codex exec --trust` en un proyecto temporal. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { edits } = require("../../scripts/lib/hook");

const ROOT = path.resolve(__dirname, "..", "..");
const fixture = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", name), "utf8"));
const PROBAR =
  "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n\n### Comandos\n\n| Acción | Comando |\n|---|---|\n| Probar | `echo hola` |\n<!-- agentic-project-standard:end -->\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-codex-"));
  temps.push(dir);
  fs.writeFileSync(path.join(dir, "AGENTS.md"), PROBAR);
  fs.mkdirSync(path.join(dir, "src"));
  fs.writeFileSync(path.join(dir, "src", "app.js"), "module.exports = 1;\n");
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  execFileSync("git", ["add", "src/app.js"], { cwd: dir });
  return dir;
}
// Preguntar a la persona es pasar las reglas; cuándo pregunta lo comprueba permission.test.js.
const passed = (decision) => (decision === "ask" ? "allow" : decision || "allow");
function hook(name, data) {
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${name}.js`)], { input: JSON.stringify(data), encoding: "utf8" }).stdout;
  return out ? JSON.parse(out) : null;
}
let sessions = 0;
const session = () => `codex-${process.pid}-${++sessions}`;
const commit = (dir, id) => {
  hook("prompt", { session_id: id, prompt: "haz el commit" });
  return passed(
    hook("pre-tool", { session_id: id, cwd: dir, tool_name: "Bash", tool_input: { command: 'git commit -m "refactor(app): separar la lectura"' } })?.hookSpecificOutput?.permissionDecision,
  );
};

test("contrato de Codex: las herramientas se llaman Bash y apply_patch, y el parche va en tool_input.command", () => {
  assert.equal(fixture("codex-0.172.0-pretooluse-bash.json").tool_name, "Bash");
  const patch = fixture("codex-0.172.0-pretooluse-apply-patch.json");
  assert.equal(patch.tool_name, "apply_patch");
  assert.deepEqual(edits(patch), [{ file: "hecho.txt", content: "ok\n" }]);
});

test("contrato de Codex: PostToolUse de Bash trae solo la salida, como texto y sin código de salida", () => {
  const ok = fixture("codex-0.172.0-posttooluse-bash.json");
  const failed = fixture("codex-0.172.0-posttooluse-bash-exit-3.json");
  assert.equal(typeof ok.tool_response, "string");
  assert.equal(failed.tool_input.command, 'node -e "process.exit(3)"');
  assert.equal(failed.tool_response, "", "un comando que sale con 3 llega como texto vacío: no hay forma de distinguirlo de un éxito");
  assert.match(fixture("codex-0.172.0-posttooluse-apply-patch.json").tool_response, /^Exit code: 0/, "apply_patch sí lo trae, como texto");
});

test("recibo en Codex: con la respuesta real de un éxito se anota, y un fallo sin código también (límite conocido)", () => {
  const ok = fixture("codex-0.172.0-posttooluse-bash.json");
  const dir = project();
  const id = session();
  assert.equal(commit(dir, id), "deny", "sin recibo");
  hook("post-tool", { ...ok, session_id: id, cwd: dir, tool_input: { command: "echo hola" } });
  assert.equal(commit(dir, id), "allow", "con la respuesta real de Codex, el recibo se anota");
  // Límite conocido, medido el 2026-12-18: Codex no entrega el código de salida, así que un fallo da recibo igual.
  // Si esta prueba falla, Codex ya lo entrega: hay que leerlo en scripts/lib/receipt.js (exitCodeOf) y quitar el límite del ADR 0012.
  const other = project();
  const otherId = session();
  hook("post-tool", { ...fixture("codex-0.172.0-posttooluse-bash-exit-3.json"), session_id: otherId, cwd: other, tool_input: { command: "echo hola" } });
  assert.equal(commit(other, otherId), "allow");
});
