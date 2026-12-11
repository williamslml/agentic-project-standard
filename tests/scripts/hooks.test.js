// Pruebas de los hooks y del validador. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { checkReadme } = require("../../scripts/lib/standard");

const ROOT = path.resolve(__dirname, "..", "..");
const HOOKS = path.join(ROOT, "scripts", "hooks");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

function project({ standard = true, branch = "feat/prueba" } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-test-"));
  if (standard) fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  execFileSync("git", ["init", "-q", "-b", branch], { cwd: dir });
  return dir;
}

function transcript(dir, assistantText) {
  const file = path.join(dir, "transcript.jsonl");
  const line = { type: "assistant", message: { content: [{ type: "text", text: assistantText }] } };
  fs.writeFileSync(file, `${JSON.stringify(line)}\n`);
  return file;
}

let sessions = 0;
function session() {
  return `prueba-${process.pid}-${++sessions}`;
}

function run(hook, data) {
  const result = spawnSync(process.execPath, [path.join(HOOKS, `${hook}.js`)], { input: JSON.stringify(data), encoding: "utf8" });
  return result.stdout ? JSON.parse(result.stdout) : null;
}

function say(sessionId, dir, prompt, assistantText = "") {
  run("prompt", { session_id: sessionId, prompt, transcript_path: transcript(dir, assistantText) });
}

function bash(sessionId, dir, command) {
  const out = run("pre-tool", { session_id: sessionId, cwd: dir, tool_name: "Bash", tool_input: { command } });
  return out?.hookSpecificOutput?.permissionDecision || "allow";
}

function write(sessionId, dir, file) {
  const out = run("pre-tool", { session_id: sessionId, cwd: dir, tool_name: "Write", tool_input: { file_path: path.join(dir, file) } });
  return out?.hookSpecificOutput?.permissionDecision || "allow";
}

test("fuera de los comandos /aps:, los hooks no hacen nada", () => {
  const dir = project();
  const id = session();
  say(id, dir, "arregla el login");
  assert.equal(bash(id, dir, 'git commit -m "lo que sea"'), "allow");
  assert.equal(bash(id, dir, "npm install"), "allow");
  assert.equal(write(id, dir, "src/index.js"), "allow");
  assert.equal(write(id, dir, "NOTAS.md"), "allow");
  fs.writeFileSync(path.join(dir, "README.md"), "# App\n\nPor definir.\n");
  const out = run("post-tool", { session_id: id, cwd: dir, tool_name: "Write", tool_input: { file_path: path.join(dir, "README.md") } });
  assert.equal(out, null);
});

test("durante /aps: no se toca el código, no se ejecuta el proyecto y no se sube nada", () => {
  const dir = project({ standard: false });
  const id = session();
  say(id, dir, "/aps:init");
  assert.equal(write(id, dir, "src/index.js"), "deny");
  assert.equal(write(id, dir, "package.json"), "deny");
  assert.equal(write(id, dir, "docs/glossary.md"), "allow");
  assert.equal(write(id, dir, ".claude/skills/ponytail/SKILL.md"), "allow");
  assert.equal(write(id, dir, "NOTAS.md"), "deny");
  assert.equal(bash(id, dir, "npm install"), "deny");
  assert.equal(bash(id, dir, "git status --short"), "allow");
  assert.equal(bash(id, dir, 'git commit -m "docs: estándar"'), "deny");
  assert.equal(bash(id, dir, "gh pr create --fill"), "deny");
});

test("el comando sigue en curso mientras se responde a su pregunta, y no después", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:init");
  say(id, dir, "sí", "Voy a organizar x así:\n\n**Avisos**\n- algo\n\n¿Lo aplico?");
  assert.equal(write(id, dir, "src/index.js"), "deny");
  say(id, dir, "gracias, ahora arregla el login", "Organicé x.\n\n**Siguiente**\n- Revisa los cambios con git status.");
  assert.equal(write(id, dir, "src/index.js"), "allow");
});

test("durante /aps:, al escribir un README que no cumple, se pide corregirlo", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:init");
  fs.writeFileSync(path.join(dir, "README.md"), "# App\n\n## Instalación\n\nPor definir.\n");
  const out = run("post-tool", { session_id: id, cwd: dir, tool_name: "Write", tool_input: { file_path: path.join(dir, "README.md") } });
  assert.equal(out?.decision, "block");
  assert.match(out.reason, /Por definir/);
});

test("el mensaje de /aps: usa títulos estándar y una sola pregunta", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:init");
  const bad = transcript(dir, "Voy a organizar x así:\n\n**Para que lo sepas antes de empezar:**\n- algo\n\n¿Lo aplico?\n\n¿Seguro?");
  const out = run("stop", { session_id: id, transcript_path: bad });
  assert.equal(out?.decision, "block");
  const good = transcript(dir, "Voy a organizar x así:\n\n**Documentos** (3 nuevos)\n- algo\n\n**Avisos**\n- algo\n\n¿Lo aplico?");
  assert.equal(run("stop", { session_id: id, transcript_path: good }), null);
  assert.equal(run("stop", { session_id: id, transcript_path: bad, stop_hook_active: true }), null);
});

test("los README de este repositorio y de los ejemplos cumplen el estándar", () => {
  const readmes = [path.join(ROOT, "README.md"), ...fs.readdirSync(path.join(ROOT, "examples")).map((e) => path.join(ROOT, "examples", e, "README.md"))];
  for (const file of readmes) {
    assert.deepEqual(checkReadme(fs.readFileSync(file, "utf8"), path.dirname(file)), [], file);
  }
});

test("el validador detecta lo que los modelos no hacen", () => {
  const readme = [
    '<div align="center">',
    "",
    "# Producto · Otro nombre",
    "",
    "**Una herramienta que mide tu sitio.**",
    "",
    "*An English sales pitch.*",
    "",
    "[Instalación](#instalación) · [Uso](#uso) · [Desarrollo](#desarrollo)",
    "",
    "</div>",
    "",
    "---",
    "",
    "## Instalación",
    "",
    "Necesitas Node.js.",
    "",
    "```bash",
    "npm ci",
    "```",
    "",
    "## Uso",
    "",
    "Pones el script y navegas.",
    "",
    "| Parte | Contenido |",
    "|---|---|",
    "| Panel | Los eventos |",
    "",
    "Primera frase del cierre. Segunda frase del cierre.",
    "",
    "## Desarrollo",
    "",
    "| Carpeta | Contenido |",
    "|---|---|",
    "| `src/` | Código |",
  ].join("\n");
  const problems = checkReadme(readme, null).join("\n");
  assert.match(problems, /un solo nombre/);
  assert.match(problems, /sobra "\*An English/);
  assert.match(problems, /Uso: después de la tabla/);
});
