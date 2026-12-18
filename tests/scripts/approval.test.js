// Pruebas de la aprobación del merge y de los avisos de la aplicación, que no son mensajes de la persona.
// Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";
const MERGE = 'gh pr merge 72 --squash --delete-branch --subject "test(hooks): contrato con Codex"';

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-merge-"));
  temps.push(dir);
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  return dir;
}
function hook(name, data) {
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${name}.js`)], { input: JSON.stringify(data), encoding: "utf8" }).stdout;
  return out ? JSON.parse(out) : null;
}
let sessions = 0;
const session = () => `merge-${process.pid}-${++sessions}`;
function say(dir, id, prompt, previous = "") {
  const transcript = path.join(dir, "t.jsonl");
  fs.writeFileSync(transcript, `${JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: previous }] } })}\n`);
  hook("prompt", { session_id: id, prompt, transcript_path: transcript });
}
const merge = (dir, id) => hook("pre-tool", { session_id: id, cwd: dir, tool_name: "Bash", tool_input: { command: MERGE } })?.hookSpecificOutput?.permissionDecision || "allow";

test("merge: se aprueba con las formas en que se pide, con tilde o sin ella", () => {
  const dir = project();
  const cases = [
    ["Sí, fusiónala", ""],
    ["fusiónalas", ""],
    ["sí", "La PR está en verde. ¿Fusiono la solicitud 72?"],
    ["sí", "¿Fusionamos la solicitud 72?"],
  ];
  for (const [prompt, previous] of cases) {
    const id = session();
    say(dir, id, prompt, previous);
    assert.equal(merge(dir, id), "allow", `"${prompt}" tras "${previous}"`);
  }
});

test("merge: ni una negación, ni hablar de una fusión, ni contar que ya se hizo lo aprueban", () => {
  const dir = project();
  const cases = [
    ["no la fusiones", ""],
    ["todavía no la fusiono yo, espera", ""],
    ["revisa la fusión de los dos archivos", ""],
    ["sí", "Ayer fusioné la 71. ¿Sigo con las pruebas?"],
  ];
  for (const [prompt, previous] of cases) {
    const id = session();
    say(dir, id, prompt, previous);
    assert.equal(merge(dir, id), "deny", `"${prompt}" tras "${previous}"`);
  }
});

// Así llegan los avisos de la aplicación: un mensaje que es entero una etiqueta, a veces precedido de una advertencia.
const NOTICES = [
  "<task-notification>\n<task-id>b1</task-id>\n<status>completed</status>\n<summary>merge y commit terminados</summary>\n</task-notification>",
  "[SYSTEM NOTIFICATION - NOT USER INPUT]\nThis is an automated background-task event.\n\n<task-notification>\n<task-id>b2</task-id>\n</task-notification>",
  '<ci-monitor-event pr="72">\nComprobaciones pass. merge listo.\n</ci-monitor-event>',
];

test("avisos: no reemplazan la aprobación de la persona, ni la dan", () => {
  const dir = project();
  for (const notice of NOTICES) {
    const approved = session();
    say(dir, approved, "haz el merge");
    say(dir, approved, notice);
    assert.equal(merge(dir, approved), "allow", `la aprobación sigue tras ${notice.slice(0, 30)}`);
    const alone = session();
    say(dir, alone, "revisa la CI");
    say(dir, alone, notice);
    assert.equal(merge(dir, alone), "deny", `el aviso no aprueba: ${notice.slice(0, 30)}`);
  }
});

test("avisos: un mensaje de la persona que cita un aviso y añade algo suyo sí cuenta", () => {
  const dir = project();
  const id = session();
  say(dir, id, "haz el merge");
  say(dir, id, `${NOTICES[0]}\n\nno hagas el merge todavía`);
  assert.equal(merge(dir, id), "deny");
});
