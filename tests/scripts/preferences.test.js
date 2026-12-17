// Pruebas de las preferencias de respuesta (Detalle e Idioma). Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { checkFile, checkPreferences } = require("../../scripts/lib/standard");

const ROOT = path.resolve(__dirname, "..", "..");
const HOOKS = path.join(ROOT, "scripts", "hooks");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";
const BASE = "- Ramas: troncal.\n- Historial: por cambio.\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-pref-"));
  temps.push(dir);
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  return dir;
}
function run(hook, data) {
  const out = spawnSync(process.execPath, [path.join(HOOKS, `${hook}.js`)], { input: JSON.stringify(data), encoding: "utf8" }).stdout;
  return out ? JSON.parse(out) : null;
}
let sessions = 0;
const session = () => `pref-${process.pid}-${++sessions}`;
const stop = (dir, text) => run("stop", { session_id: session(), cwd: dir, last_assistant_message: text });

test("preferencias: Detalle e Idioma son un conjunto cerrado", () => {
  assert.deepEqual(checkPreferences(`${BASE}- Detalle: breve.\n- Idioma: español.\n`), []);
  assert.deepEqual(checkPreferences(`${BASE}- Detalle: detallado.\n- Idioma: inglés.\n`), []);
  assert.deepEqual(checkPreferences(BASE), [], "son opcionales");
  assert.match(checkPreferences(`${BASE}- Detalle: lo que quiera.\n`).join("\n"), /Detalle.*breve, normal o detallado/);
  assert.match(checkPreferences(`${BASE}- Idioma: klingon.\n`).join("\n"), /Idioma.*español o inglés/);
  assert.match(checkPreferences(`${BASE}- Detalle: breve.\n- Detalle: normal.\n`).join("\n"), /dos veces/);
});

test("preferencias: docs/preferences.md con un valor fuera del conjunto no pasa el validador", () => {
  const dir = project();
  fs.mkdirSync(path.join(dir, "docs"));
  fs.writeFileSync(path.join(dir, "docs", "preferences.md"), `# Preferencias\n\n${BASE}- Detalle: mínimo.\n`);
  assert.match(checkFile(dir, "docs/preferences.md").join("\n"), /Detalle/);
  fs.writeFileSync(path.join(dir, "docs", "preferences.md"), `# Preferencias\n\n${BASE}- Detalle: breve.\n`);
  assert.deepEqual(checkFile(dir, "docs/preferences.md"), []);
});

test("preferencias: una respuesta breve sigue el formato del hook, y breve no excusa una segunda pregunta", () => {
  const dir = project();
  const brief = "Corregí el login.\n\n**Cambios**\n- El correo con + ya se acepta.\n\n**Siguiente**\nRevisa el cambio con git status.\n\n¿Hago el commit, subo la rama y abro la solicitud?";
  assert.equal(stop(dir, brief), null);
  assert.equal(stop(dir, "Corregí el login.\n\n**Siguiente**\nRevisa el cambio.\n\n¿Hago el commit?\n¿Y el push?")?.decision, "block");
  assert.equal(stop(dir, "Corregí el login.\n\n**Resumen corto**\n- Listo.")?.decision, "block");
});

test("preferencias: una preferencia personal solo se escribe con la aprobación de la persona", () => {
  const dir = project();
  const personal = path.join(dir, ".claude", "CLAUDE.md");
  const write = (id) =>
    run("pre-tool", { session_id: id, cwd: dir, tool_name: "Write", tool_input: { file_path: personal, content: "## Preferencias\n\n- Detalle: breve.\n" } })?.hookSpecificOutput?.permissionDecision ||
    "allow";
  const id = session();
  run("prompt", { session_id: id, prompt: "arregla el login" });
  assert.equal(write(id), "deny");
  run("prompt", { session_id: id, prompt: "anota mi preferencia: respuestas breves" });
  assert.equal(write(id), "allow");
});
