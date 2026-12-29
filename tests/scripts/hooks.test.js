// Pruebas de los hooks y del validador. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { checkReadme, classify, riskOf } = require("../../scripts/lib/standard");
const { loadState, saveState } = require("../../scripts/lib/hook");

const ROOT = path.resolve(__dirname, "..", "..");
const HOOKS = path.join(ROOT, "scripts", "hooks");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

// Las carpetas temporales de las pruebas se borran al terminar.
const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function temp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temps.push(dir);
  return dir;
}

function project({ standard = true, branch = "feat/prueba" } = {}) {
  const dir = temp("aps-test-");
  if (standard) fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  execFileSync("git", ["init", "-q", "-b", branch], { cwd: dir });
  return dir;
}

// Preguntar a la persona es pasar las reglas; cuándo pregunta lo comprueba permission.test.js.
const passed = (decision) => (decision === "ask" ? "allow" : decision || "allow");
function raw(sessionId, dir, command) {
  return run("pre-tool", { session_id: sessionId, cwd: dir, tool_name: "Bash", tool_input: { command } })?.hookSpecificOutput?.permissionDecision || "allow";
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
  run("prompt", { session_id: sessionId, cwd: dir, prompt, transcript_path: transcript(dir, assistantText) });
}

function bash(sessionId, dir, command) {
  const out = run("pre-tool", { session_id: sessionId, cwd: dir, tool_name: "Bash", tool_input: { command } });
  return passed(out?.hookSpecificOutput?.permissionDecision);
}

// Sin `passed`: al escribir un archivo, saltar una regla se pregunta directamente.
// La forma no bloquea: la orden pasa y la nota dice qué corregir (ADR 0021).
function noted(sessionId, dir, command) {
  const out = run("pre-tool", { session_id: sessionId, cwd: dir, tool_name: "Bash", tool_input: { command } })?.hookSpecificOutput;
  return out?.permissionDecision === "deny" ? "" : out?.additionalContext || "";
}

// Lo que PostToolUse le anota al asistente sobre un documento.
const context = (out) => out?.hookSpecificOutput?.additionalContext || "";

function write(sessionId, dir, file) {
  const out = run("pre-tool", { session_id: sessionId, cwd: dir, tool_name: "Write", tool_input: { file_path: path.join(dir, file) } });
  return out?.hookSpecificOutput?.permissionDecision || "allow";
}

function written(sessionId, dir, file, content) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), content);
  return run("post-tool", { session_id: sessionId, cwd: dir, tool_name: "Write", tool_input: { file_path: path.join(dir, file) } });
}

test("en un proyecto sin el estándar y fuera de /aps:, los hooks no hacen nada", () => {
  const dir = project({ standard: false });
  const id = session();
  say(id, dir, "arregla el login");
  assert.equal(bash(id, dir, 'git commit -m "lo que sea"'), "allow");
  assert.equal(bash(id, dir, "git add ."), "allow");
  assert.equal(write(id, dir, "NOTAS.md"), "allow");
  assert.equal(written(id, dir, "README.md", "# App\n\nPor definir.\n"), null);
});

test("en un proyecto con el estándar, el trabajo normal sigue libre", () => {
  const dir = project();
  const id = session();
  say(id, dir, "arregla el login");
  assert.equal(bash(id, dir, "npm install"), "allow");
  assert.equal(write(id, dir, "src/index.js"), "allow");
  assert.equal(bash(id, dir, "git status --short"), "allow");
});

test("un texto que nombra git no es un commit, y un push con opciones -c sí lo es", () => {
  const dir = project();
  const id = session();
  say(id, dir, "corrige los documentos");
  assert.equal(bash(id, dir, "python - <<'EOF'\nrep('references/git.md', 'ver [git.md](git.md#commits)')\nEOF"), "allow");
  assert.equal(bash(id, dir, "python - <<'EOF'\nprint('`<aprobaciones>` son las de [git.md](git.md)')\nopen('x') > NOTAS.md\nEOF"), "allow");
  assert.equal(bash(id, dir, "cat > NOTAS.md <<'EOF'\nhola\nEOF"), "deny");
  assert.equal(bash(id, dir, "git -c credential.helper='!f() { echo username=x; echo password=y; }; f' push -u origin feat/prueba"), "allow");
});

test("un push --dry-run y la palabra commit en un texto no cuentan como subir en main", () => {
  const dir = project({ branch: "main" });
  const id = session();
  say(id, dir, "revisa que todo esté subido");
  assert.equal(bash(id, dir, 'echo "sin commit: $(git status --short | wc -l)"; git push --tags --dry-run origin'), "allow");
  assert.equal(bash(id, dir, 'git commit -m "fix: algo"'), "deny");
  say(id, dir, "súbelo");
  assert.equal(bash(id, dir, 'git commit -m "fix: algo"'), "deny");
});

test("en un proyecto con el estándar, los commits siguen git.md", () => {
  const dir = project();
  const id = session();
  say(id, dir, "haz el commit");
  assert.match(noted(id, dir, 'git commit -m "arreglos varios"'), /Conventional Commits/);
  assert.equal(bash(id, dir, 'git commit -m "fix: algo" -m "Co-Authored-By: Claude <noreply@anthropic.com>"'), "deny");
  assert.equal(bash(id, dir, "git add ."), "deny");
  assert.equal(bash(id, dir, "git add src/login.js"), "allow");
  assert.equal(bash(id, dir, "grep -c 'git add . ni git add -A' scripts/hooks/pre-tool.js"), "allow");
  assert.equal(bash(id, dir, 'git commit --no-verify -m "fix: algo"'), "deny");
  const main = project({ branch: "main" });
  say(id, main, "haz el commit");
  assert.equal(bash(id, main, 'git commit -m "fix: algo"'), "deny");
});

test("en un proyecto con el estándar, la raíz y los documentos se validan", () => {
  const dir = project();
  const id = session();
  say(id, dir, "mejora la documentación");
  assert.equal(write(id, dir, "NOTAS.md"), "ask");
  assert.equal(write(id, dir, "CHANGELOG.md"), "allow");
  const out = written(id, dir, "README.md", "# App\n\n## Instalación\n\nPor definir.\n");
  assert.match(context(out), /Por definir/);
});

test("un documento no va a un sitio que Git ignora", () => {
  const dir = project();
  const id = session();
  fs.writeFileSync(path.join(dir, ".gitignore"), "argoz/\n");
  say(id, dir, "mueve el diseño");
  assert.equal(bash(id, dir, "git mv BLUEPRINT.md docs/specs/argoz/spec.md"), "deny");
  assert.equal(bash(id, dir, "git mv BLUEPRINT.md docs/specs/diseno/spec.md"), "allow");
  const out = written(id, dir, "docs/specs/argoz/spec.md", "# Diseño\n");
  assert.match(context(out), /Git ignora/);
});

// La pregunta del plan, tal como la manda rules.md: acaba en punto, no en "?".
const QUESTION = fs.readFileSync(path.join(__dirname, "..", "..", "references", "rules.md"), "utf8").match(/La pregunta: `(¿Lo aplico\?[^`]+)`/)[1];
const PLAN = `Propuesta: voy a organizar x así:\n\n**Avisos**\n- algo\n\n${QUESTION}`;

test("paso plan: hasta el sí, no se cambia nada", () => {
  const dir = project({ standard: false });
  const id = session();
  say(id, dir, "/aps:init");
  assert.equal(write(id, dir, "docs/glossary.md"), "deny");
  assert.equal(bash(id, dir, "mkdir -p docs"), "deny");
  assert.equal(bash(id, dir, "echo hola > notas.txt"), "deny");
  assert.equal(bash(id, dir, "claude plugin install agent-skills@addy-agent-skills"), "deny");
  assert.equal(bash(id, dir, "gh api -X PUT repos/a/b/private-vulnerability-reporting"), "deny");
  assert.equal(bash(id, dir, "git status --short 2>&1"), "allow");
  assert.equal(bash(id, dir, "gh release view --repo tt-a1i/archify --json tagName"), "allow");
  assert.equal(bash(id, dir, "claude plugin list --json"), "allow");
  say(id, dir, "detalle", PLAN);
  assert.equal(write(id, dir, "docs/glossary.md"), "deny");
});

test("paso aplicar: tras el sí, se escribe sin tocar código, sin ejecutar el proyecto y sin subir nada", () => {
  const dir = project({ standard: false });
  const id = session();
  say(id, dir, "/aps:init");
  say(id, dir, "sí", PLAN);
  assert.equal(write(id, dir, "docs/glossary.md"), "allow");
  assert.equal(write(id, dir, ".claude/skills/ponytail/SKILL.md"), "allow");
  assert.equal(bash(id, dir, "mkdir -p docs/adr"), "allow");
  assert.equal(write(id, dir, "src/index.js"), "deny");
  assert.equal(write(id, dir, "package.json"), "deny");
  assert.equal(write(id, dir, "NOTAS.md"), "ask");
  assert.equal(bash(id, dir, "npm install"), "deny");
  assert.equal(bash(id, dir, 'bash -c "npm test"'), "deny");
  for (const run of [
    'cd "app" && npm install && echo "listo"',
    'powershell -ExecutionPolicy Bypass -Command "npm install"',
    'bash -euo pipefail -c "npm test"',
    'cmd /d /s /c "npm test"',
    'iex "npm test"',
    "pytest -q",
    "python -m pytest",
    "node --test",
    "npm --prefix app test",
    '"C:/Program Files/Git/bin/bash.exe" -c "npm test"',
    'cd "C:\\my dir\\" && npm test && echo "all done"',
  ])
    assert.equal(bash(id, dir, run), "deny", run);
  assert.equal(bash(id, dir, 'grep -q "test" package.json && npm test && echo "ok"'), "deny");
  assert.equal(bash(id, dir, 'echo "$(npm test 2>&1 | tail -3)"'), "deny");
  assert.equal(bash(id, dir, 'grep -c "npm test" AGENTS.md'), "allow");
  assert.equal(bash(id, dir, 'cd "mi carpeta" && npm test'), "deny");
  assert.equal(bash(id, dir, "sed 's/{{TEST_COMMAND}}/npm test/' plantilla.md > docs/guidelines/testing.md"), "allow");
  assert.equal(bash(id, dir, 'git commit -m "docs: estándar"'), "deny");
  assert.equal(bash(id, dir, "gh pr create --fill"), "deny");
});

test("paso lectura: /aps:audit no cambia nada; tras el sí, solo abre los issues", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:audit readme");
  assert.equal(write(id, dir, "README.md"), "deny");
  assert.equal(bash(id, dir, "gh issue create --title x"), "deny");
  say(id, dir, "sí", "Cumple 6 de 8 puntos.\n\n¿Abro los issues?");
  assert.equal(bash(id, dir, "gh issue create --title x"), "allow");
  assert.equal(write(id, dir, "README.md"), "deny");
  assert.equal(bash(id, dir, "git commit -m x"), "deny");
  assert.equal(bash(id, dir, "git log --oneline -5"), "allow");
  assert.equal(bash(id, dir, "git tag -l"), "allow");
  assert.equal(bash(id, dir, 'grep -ln "Status" docs/*.md'), "allow");
  assert.equal(bash(id, dir, "ls -la && rm -rf docs"), "deny");
  assert.equal(bash(id, dir, "git tag --list v*"), "allow");
  assert.equal(bash(id, dir, "git tag v1.0.0"), "deny");
});

test("el comando sigue en curso mientras se responde a su pregunta, y no después", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:init");
  say(id, dir, "sí", PLAN);
  assert.equal(write(id, dir, "src/index.js"), "deny");
  say(id, dir, "gracias, ahora arregla el login", "Organicé x.\n\n**Siguiente**\n- Revisa los cambios con git status.");
  assert.equal(write(id, dir, "src/index.js"), "allow");
});

test("tras el sí al plan, el resumen lleva los títulos de /aps:, no los de las respuestas", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:init");
  say(id, dir, "sí, todo menos oasdiff", PLAN);
  assert.equal(write(id, dir, "src/index.js"), "deny");
  const summary =
    "Completado: organicé x.\n\n**Documentos**\n- Creé 14 documentos.\n\nNo hice commits: revisa los cambios con git status, o retíralos con /aps:remove.\n\n**Siguiente**\n- Rota la clave.";
  assert.equal(run("stop", { session_id: id, cwd: dir, last_assistant_message: summary }), null);
});

test("el mensaje de un commit se revisa igual en un heredoc, en un archivo y al fusionar", () => {
  const dir = project();
  const id = session();
  spawnSync("git", ["switch", "-q", "-c", "docs/guia-de-uso"], { cwd: dir });
  say(id, dir, "haz el commit, el push, la solicitud y el merge");
  const good = "docs(guia): explicar cómo se usa";
  const long = `docs(guia): ${"a".repeat(61)}`;
  const forms = {
    "-m": (text) => `git commit -m "${text}"`,
    "-am": (text) => `git commit -am "${text}"`,
    "-m con heredoc": (text) => `git commit -m "$(cat <<'EOF'\n${text}\nEOF\n)"`,
    "-F -": (text) => `git add docs && git commit -q -F - <<'EOF'\n${text}\nEOF\ngit log -1`,
    "archivo de la misma orden": (text) => `cat > mensaje.txt <<'EOF'\n${text}\nEOF\ngit commit -F mensaje.txt`,
    PowerShell: (text) => `git commit -m @'\n${text}\n'@`,
  };
  for (const [name, form] of Object.entries(forms)) {
    assert.equal(bash(id, dir, form(`${good}\n\nCuerpo.`)), "allow", name);
    assert.match(noted(id, dir, form(long)), /72/, `${name}: asunto largo`);
    assert.match(noted(id, dir, form("cambios varios")), /Conventional Commits/, `${name}: sin formato`);
    assert.equal(bash(id, dir, form(`${good}\n\nCo-Authored-By: Claude <noreply@anthropic.com>`)), "deny", `${name}: firma`);
  }
  // Un heredoc de otra orden no es el mensaje.
  assert.equal(bash(id, dir, `cat > notas.txt <<'EOF'\n${"a".repeat(90)}\nEOF\ngit commit -m "${good}"`), "allow");
  const merge = (quote, subject) => `gh pr merge 3 --squash --delete-branch --subject ${quote}${subject}${quote}`;
  assert.equal(bash(id, dir, merge('"', good)), "allow");
  assert.equal(bash(id, dir, merge("'", good)), "allow");
  assert.equal(bash(id, dir, merge('"', long)), "deny");
  const body = "## Por qué\n\nx\n\n## Qué cambia\n\n- x\n\n## Cómo probarlo\n\n1. x";
  fs.mkdirSync(path.join(dir, ".github"), { recursive: true });
  fs.writeFileSync(path.join(dir, ".github", "pull_request_template.md"), `${body}\n\n## Riesgos\n`);
  const create = (title) => `gh pr create --title "${title}" --body "$(cat <<'EOF'\n${body}\nEOF\n)"`;
  assert.equal(bash(id, dir, create(good)), "allow");
  assert.match(noted(id, dir, create(long)), /72/);
  assert.equal(bash(id, dir, `cat > cuerpo.txt <<'EOF'\n${body}\nEOF\ngh pr create --title "${good}" --body-file cuerpo.txt`), "allow");
});

test("cada orden de una línea se revisa por separado, y un ensayo no cuenta", () => {
  const dir = project();
  const id = session();
  const good = 'git commit -m "docs: aclarar el uso"';
  say(id, dir, "haz el commit");
  assert.equal(bash(id, dir, 'git commit -m "docs: explicar git push y git add ."'), "allow", "nombrarlo en el mensaje no es hacerlo");
  assert.equal(bash(id, dir, 'git commit -m "docs: \\"git push\\" y \\`git push\\`"'), "allow");
  for (const more of ["git push --force", "bash -c 'git push --force'", "(git push -f)", "sleep 1; git push --force"]) assert.equal(bash(id, dir, `${good} && ${more}`), "deny", more);
  assert.equal(bash(id, dir, `${good} # don't\ngit push --force\necho 'x'`), "deny", "un apóstrofo en un comentario no esconde la orden");
  assert.equal(bash(id, dir, 'git commit -n -m "docs: aclarar el uso"'), "deny", "-n en un commit salta los hooks");
});

test("una rama nueva sale de main si la misma orden vuelve antes a main", () => {
  const dir = project();
  const id = session();
  say(id, dir, "arregla el registro");
  assert.equal(bash(id, dir, "git switch main && git pull && git switch -c fix/registro-duplicado"), "allow");
  assert.equal(bash(id, dir, "git pull && git switch -c fix/registro-duplicado"), "deny");
  say(id, dir, "haz el commit");
  assert.equal(bash(id, dir, 'git switch main && git commit -m "docs: aclarar el uso"'), "deny");
});

test("listar las ramas no es crear una, aunque la orden siga", () => {
  const dir = project();
  const id = session();
  say(id, dir, "¿qué ramas hay?");
  for (const list of ["git branch", "git branch | cat", "git branch && ls", "git branch; ls", "git branch 2>/dev/null", "git branch > ramas.txt", "git branch # ver", "(git branch)"])
    assert.equal(bash(id, dir, list), "allow", list);
  for (const create of ["git branch mala | cat", "git branch && git branch mala", "git switch -c 2-mala", 'git branch "mala"']) assert.equal(bash(id, dir, create), "deny", create);
});

test("el motivo de un bloqueo es corto aunque la orden sea enorme: entero, no cabe en la tubería y el bloqueo se pierde", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:update contributing");
  say(id, dir, "sí", PLAN);
  const out = run("pre-tool", { session_id: id, cwd: dir, tool_name: "Bash", tool_input: { command: `npm test ${"a".repeat(200000)}` } });
  const { permissionDecision, permissionDecisionReason } = out.hookSpecificOutput;
  assert.equal(permissionDecision, "deny");
  assert.ok(permissionDecisionReason.length < 9000, `${permissionDecisionReason.length} caracteres`);
  assert.match(permissionDecisionReason, /regla 2.*Pendiente/s);
});

test("un no repetido o unas comillas sin cerrar no agotan el tiempo del hook", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:update contributing");
  say(id, dir, "sí", PLAN);
  const start = performance.now();
  say(id, dir, "no ".repeat(60) + "x", PLAN);
  bash(id, dir, "echo " + '\\"'.repeat(60000) + " && npm test");
  assert.ok(performance.now() - start < 3000);
});

test("un no al plan cierra el comando; un no con cambios, no", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:init");
  say(id, dir, "no, quita oasdiff", PLAN);
  assert.equal(write(id, dir, "src/index.js"), "deny");
  say(id, dir, "no", "¿Quieres cambiar algo antes de aplicarlo?");
  assert.equal(write(id, dir, "src/index.js"), "deny");
  say(id, dir, "no, continúa", PLAN);
  assert.equal(write(id, dir, "src/index.js"), "deny");
  say(id, dir, "No, gracias.", PLAN);
  say(id, dir, "arregla src/index.js", "De acuerdo, no aplico nada. ¿Qué quieres hacer ahora?");
  assert.equal(write(id, dir, "src/index.js"), "allow");
});

test("durante /aps:, al escribir un README que no cumple, se pide corregirlo", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:init");
  say(id, dir, "sí", PLAN);
  const out = written(id, dir, "README.md", "# App\n\n## Instalación\n\nPor definir.\n");
  assert.match(context(out), /Por definir/);
});

test("cada paso revisa su mensaje", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:init");
  const bad = transcript(dir, "Voy a organizar x así:\n\n**Para que lo sepas antes de empezar:**\n- algo\n\n¿Lo aplico?\n\n¿Seguro?");
  assert.equal(run("stop", { session_id: id, transcript_path: bad })?.decision, "block");
  assert.equal(run("stop", { session_id: id, transcript_path: transcript(dir, PLAN) }), null);
  assert.equal(run("stop", { session_id: id, transcript_path: bad, stop_hook_active: true }), null);
  say(id, dir, "sí", PLAN);
  const noSummary = transcript(dir, "Organicé x.\n\n**Documentos**\n- Creé 3.");
  assert.match(run("stop", { session_id: id, transcript_path: noSummary })?.reason || "", /No hice commits/);
  const summary = transcript(
    dir,
    "Completado: organicé x.\n\n**Documentos**\n- Creé 3.\n\nNo hice commits: revisa los cambios con git status, o retíralos con /aps:remove.\n\n**Siguiente**\n- Haz el commit.",
  );
  assert.equal(run("stop", { session_id: id, transcript_path: summary }), null);
});

test("un fallo propio o un estado viejo no bloquean a nadie", () => {
  const dir = project({ standard: false });
  const id = session();
  const stateDir = path.join(os.tmpdir(), "aps-hooks");
  fs.mkdirSync(stateDir, { recursive: true });
  fs.writeFileSync(path.join(stateDir, `${id}.json`), "{ esto no es JSON");
  assert.equal(write(id, dir, "src/index.js"), "allow");
  fs.writeFileSync(path.join(stateDir, `${id}.json`), JSON.stringify({ aps: "init", step: "plan", at: 0 }));
  assert.equal(write(id, dir, "src/index.js"), "allow");
  const out = spawnSync(process.execPath, [path.join(HOOKS, "pre-tool.js")], { input: "no es JSON", encoding: "utf8" });
  assert.equal(out.status, 0);
  assert.equal(out.stdout, "");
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

test("validate.js herramientas comprueba lo instalado frente a AGENTS.md", () => {
  const { checkTools } = require("../../scripts/lib/tools");
  const dir = project();
  const home = temp("aps-home-");
  const plugins = path.join(home, "plugins.json");
  fs.writeFileSync(plugins, JSON.stringify([{ id: "agent-skills@addy-agent-skills", version: "0.6.18" }]));
  fs.appendFileSync(
    path.join(dir, "AGENTS.md"),
    "\n### Herramientas del proyecto\n\n- agent-skills 0.6.19, por persona.\n- Ponytail v5.3.3, en el proyecto.\n- Archify v3.3.5, por persona.\n- Modern Web Guidance: pendiente de /aps:update.\n",
  );
  for (const base of [".claude/skills/ponytail", ".agents/skills/ponytail"]) {
    fs.mkdirSync(path.join(dir, base), { recursive: true });
    fs.writeFileSync(path.join(dir, base, "SKILL.md"), "# ponytail\n");
  }
  fs.writeFileSync(path.join(dir, ".claude/skills/ponytail/LICENSE"), "MIT");
  fs.mkdirSync(path.join(dir, ".agents/skills/archify"), { recursive: true });
  process.env.APS_HOME = home;
  process.env.APS_PLUGINS_JSON = plugins;
  try {
    const problems = checkTools(dir).join("\n");
    assert.match(problems, /Ponytail: falta la licencia en \.agents\/skills\/ponytail/);
    assert.match(problems, /Archify: no va dentro del proyecto/);
    assert.match(problems, /Archify: falta en ~\/\.claude\/skills\/archify/);
    assert.match(problems, /agent-skills: está la 0\.6\.18 y AGENTS\.md anota la 0\.6\.19/);
    assert.doesNotMatch(problems, /Modern Web Guidance/);
  } finally {
    delete process.env.APS_HOME;
    delete process.env.APS_PLUGINS_JSON;
  }
});

test("validate.js herramientas compara la versión de Archify aunque su línea diga cómo instalarla", () => {
  const { checkTools } = require("../../scripts/lib/tools");
  const dir = project();
  const home = temp("aps-home-");
  // Así anota la skill la línea de Archify: con su versión y con el comando que la instala.
  fs.appendFileSync(path.join(dir, "AGENTS.md"), "\n### Herramientas del proyecto\n\n- Archify v3.4.0, por persona: cada persona la instala con `/aps:update` en `~/.claude/skills/archify/`.\n");
  for (const base of [".claude/skills/archify", ".agents/skills/archify"]) {
    fs.mkdirSync(path.join(home, base), { recursive: true });
    fs.writeFileSync(path.join(home, base, "SKILL.md"), "# archify\n");
    fs.writeFileSync(path.join(home, base, "LICENSE"), "Apache-2.0");
    fs.writeFileSync(path.join(home, base, "skill-release.json"), JSON.stringify({ version: "3.3.5" }));
  }
  process.env.APS_HOME = home;
  try {
    assert.match(checkTools(dir).join("\n"), /Archify: en ~\/\.claude\/skills\/archify\/ está la 3\.3\.5 y AGENTS\.md anota la 3\.4\.0/);
    // Sin versión anotada, una línea que remite a /aps:update sigue sin exigirse: la herramienta se instala más tarde.
    fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK + "\n### Herramientas del proyecto\n\n- Archify: por persona; cada persona la instala con `/aps:update`.\n");
    fs.rmSync(path.join(home, ".claude"), { recursive: true });
    assert.deepEqual(checkTools(dir), []);
  } finally {
    delete process.env.APS_HOME;
  }
});

test("Codex: las ediciones con apply_patch y el último mensaje pasan por los mismos filtros", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:init");
  const patch = (file, line) => ({ session_id: id, cwd: dir, tool_name: "apply_patch", tool_input: { command: `*** Begin Patch\n*** Add File: ${file}\n+${line}\n*** End Patch` } });
  const decision = (out) => out?.hookSpecificOutput?.permissionDecision || "allow";
  assert.equal(decision(run("pre-tool", patch("docs/glossary.md", "# Glosario"))), "deny");
  run("stop", { session_id: id, last_assistant_message: PLAN });
  run("prompt", { session_id: id, prompt: "sí", transcript_path: null });
  assert.equal(decision(run("pre-tool", patch("docs/glossary.md", "# Glosario"))), "allow");
  assert.equal(decision(run("pre-tool", patch("src/index.js", "x"))), "deny");
  assert.equal(decision(run("pre-tool", patch("docs/notas.md", "token ghp_" + "a".repeat(36)))), "deny");
  fs.writeFileSync(path.join(dir, "README.md"), "# App\n\nPor definir.\n");
  const out = run("post-tool", { ...patch("README.md", "Por definir."), tool_response: {} });
  assert.match(context(out), /Por definir/);
});

test("Git: rama, solicitud, merge y secretos siguen git.md y security.md", () => {
  const dir = project({ branch: "main" });
  const id = session();
  say(id, dir, "crea la rama, haz el commit, sube, abre la solicitud y mergea");
  assert.match(noted(id, dir, "git switch -c arreglos"), /arreglos/);
  assert.match(noted(id, dir, "git switch -c feat/wip-cosas"), /wip-cosas/);
  assert.equal(bash(id, dir, "git switch -c fix/registro-duplicado"), "allow");
  assert.equal(bash(id, dir, "git add .env"), "deny");
  assert.equal(bash(id, dir, "git add .env.example"), "allow");
  assert.match(noted(id, dir, "gh pr create --fill"), /--fill/);
  assert.match(noted(id, dir, 'gh pr create --title "arreglos" --body "x"'), /título/);
  assert.equal(bash(id, dir, 'gh pr create --title "fix(registro): evitar duplicados" --body "x"'), "allow");
  fs.mkdirSync(path.join(dir, ".github"), { recursive: true });
  fs.writeFileSync(path.join(dir, ".github", "pull_request_template.md"), "## Por qué\n\n## Qué cambia\n<!-- aps:required -->\n");
  assert.match(noted(id, dir, 'gh pr create --title "fix(registro): evitar duplicados" --body "## Por qué"'), /Qué cambia/);
  assert.equal(bash(id, dir, 'gh pr create --title "fix(registro): evitar duplicados" --body "## Por qué y ## Qué cambia"'), "allow");
  assert.equal(bash(id, dir, "gh pr merge 3"), "deny");
  assert.equal(bash(id, dir, 'gh pr merge 3 --squash --subject "fix(registro): evitar duplicados (#3)"'), "deny");
  assert.equal(bash(id, dir, 'gh pr merge 3 --squash --subject "fix(registro): evitar duplicados"'), "deny");
  assert.equal(bash(id, dir, 'gh pr merge 3 --squash --delete-branch --subject "fix(registro): evitar duplicados"'), "allow");
  assert.equal(write(id, dir, "src/config.js"), "allow");
});

test("de la plantilla de solicitud se piden los apartados que ella marca, con cualquier título; los demás se omiten si no dicen nada", () => {
  const dir = project();
  const id = session();
  say(id, dir, "abre la solicitud");
  const template = path.join(dir, ".github", "pull_request_template.md");
  fs.mkdirSync(path.dirname(template), { recursive: true });
  const noteFor = (body) => noted(id, dir, `gh pr create --title "fix(registro): evitar duplicados" --body "${body}"`);
  const section = (title, required) => `## ${title}\r\n\r\n${required ? "<!-- aps:required -->\r\n" : ""}<!-- guía -->\r\n`;
  fs.writeFileSync(template, [section("Motive", true), section("Effects", true), section("Untouched"), section("Check it", true), section("Dangers")].join("\r\n"));
  assert.equal(noteFor("## Motive x ## Effects y ## Check it z"), "");
  assert.match(noteFor("## Motive x ## Untouched y"), /## Effects, ## Check it\./);
  assert.match(noteFor("x"), /## Motive, ## Effects, ## Check it\./);
  // Sin marcas no se sabe cuál es obligatorio: solo se avisa si no sigue la plantilla en nada.
  fs.writeFileSync(template, [section("Riesgos"), section("Otra cosa")].join("\r\n"));
  assert.equal(noteFor("## Otra cosa x"), "");
  assert.match(noteFor("x"), /## Riesgos, ## Otra cosa/);
});

test("las plantillas de solicitud del estándar marcan por qué, qué cambia y cómo probarlo", () => {
  const root = path.resolve(__dirname, "..", "..");
  for (const file of [".github", "assets/templates/.github", "examples/node-api/.github"]) {
    const text = fs.readFileSync(path.join(root, file, "pull_request_template.md"), "utf8").replace(/\r/g, "");
    const marked = text.split(/^(?=## )/m).filter((part) => part.includes("<!-- aps:required -->"));
    assert.deepEqual(
      marked.map((part) => part.split("\n")[0]),
      ["## Por qué", "## Qué cambia", "## Cómo probarlo"],
      file,
    );
  }
});

test("el validador revisa índices, formatos, enlaces y CHANGELOG, y avisa del voseo", () => {
  const { checkAll } = require("../../scripts/lib/standard");
  const dir = project();
  fs.mkdirSync(path.join(dir, "docs", "adr"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "adr", "README.md"), "| [0002](0002-b.md) | b |\n| [0001](0001-a.md) | a |\n");
  fs.writeFileSync(path.join(dir, "docs", "adr", "0001-a.md"), "# A\n\n## Contexto\n");
  fs.writeFileSync(path.join(dir, "docs", "adr", "0002-b.md"), "# B\n");
  fs.writeFileSync(path.join(dir, "docs", "adr", "0003-c.md"), "# C\n");
  fs.writeFileSync(path.join(dir, "docs", "glossary.md"), "Si querés, mirá [esto](nada.md) y [aquello](adr/0001-a.md#no-existe).\n");
  fs.writeFileSync(path.join(dir, "CHANGELOG.md"), "# Cambios\n");
  const all = JSON.stringify(checkAll(dir));
  assert.match(all, /falta 0003-c.md en el índice/);
  assert.match(all, /no van en orden/);
  assert.match(all, /falta la tabla de estado/);
  assert.match(all, /nada.md apunta a algo que no existe/);
  assert.match(all, /sección que no existe/);
  assert.match(all, /Unreleased/);
  assert.match(require("../../scripts/lib/standard").wordingWarnings("Si querés, sigue.").join(), /voseo/);
});

test("lo que se escribe desde la terminal pasa por los mismos filtros", () => {
  const dir = project();
  const id = session();
  say(id, dir, "toma notas");
  assert.equal(bash(id, dir, 'powershell -Command "Set-Content -LiteralPath NOTAS.md -Value hola"'), "deny");
  assert.equal(bash(id, dir, "echo hola > NOTAS.md"), "deny");
  assert.equal(bash(id, dir, "echo hola > docs/notas.md"), "allow");
  assert.equal(bash(id, dir, "git status 2>&1"), "allow");
  say(id, dir, "/aps:init");
  say(id, dir, "sí", PLAN);
  assert.equal(bash(id, dir, "echo x > src/index.js"), "deny");
  assert.equal(bash(id, dir, "cp -r /tmp/ponytail .claude/skills/ponytail"), "allow");
});

test("toda la skill se lee bien: sin estilo de informe, párrafos y frases cortos", () => {
  const { checkReadable, wordingWarnings } = require("../../scripts/lib/standard");
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".md") ? [path.join(d, e.name)] : []));
  const files = ["references", "skills", "assets/templates", "docs", "examples"].flatMap((d) => walk(path.join(ROOT, d)));
  for (const file of [...files, path.join(ROOT, "README.md"), path.join(ROOT, "AGENTS.md")]) {
    const text = fs.readFileSync(file, "utf8");
    assert.deepEqual([...checkReadable(text), ...wordingWarnings(text)], [], path.relative(ROOT, file));
  }
  const report = "# Guía\n\n## Introducción\n\nEs importante destacar que esto funciona.\n\n#### Salto\n";
  const problems = [...checkReadable(report), ...wordingWarnings(report)].join("\n");
  assert.match(problems, /título de informe/);
  assert.match(problems, /relleno de informe/);
  assert.match(problems, /salta del nivel 2 al 4/);
});

test("el logotipo propio va en la cabecera, con versión oscura si la hay; el genérico no cuenta", () => {
  const dir = project();
  const base =
    '<div align="center">\n\n# App\n\n**Una app que mide tu sitio.**\n\n[Instalación](#instalación) · [Uso](#uso) · [Desarrollo](#desarrollo)\n\n</div>\n\n---\n\n## Instalación\n\nNecesitas Node.js.\n\n```bash\nnpm ci\n```\n\n## Uso\n\nPones el script.\n\n| Parte | Contenido |\n|---|---|\n| Panel | Eventos |\n\n## Desarrollo\n\n| Carpeta | Contenido |\n|---|---|\n| `src/` | Código |\n';
  fs.mkdirSync(path.join(dir, "public"), { recursive: true });
  fs.writeFileSync(path.join(dir, "public", "vite.svg"), "<svg/>");
  assert.doesNotMatch(checkReadme(base, dir).join(), /Logotipo/);
  fs.mkdirSync(path.join(dir, "docs", "images"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "images", "logo.svg"), "<svg/>");
  assert.match(checkReadme(base, dir).join(), /Logotipo: el proyecto tiene docs\/images\/logo.svg/);
  fs.writeFileSync(path.join(dir, "docs", "images", "logo-dark.svg"), "<svg/>");
  const withImg = base.replace("# App", '<img src="docs/images/logo.svg" alt="App" width="300">');
  assert.match(checkReadme(withImg, dir).join(), /prefers-color-scheme/);
  const withPicture = base.replace(
    "# App",
    '<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">\n  <img src="docs/images/logo.svg" alt="App" width="300">\n</picture>',
  );
  assert.doesNotMatch(checkReadme(withPicture, dir).join(), /Logotipo/);
});

test("una regla se salta con la marca, no con una frase", () => {
  const dir = project({ branch: "main" });
  const id = session();
  say(id, dir, "haz el commit directamente en main, con push --force");
  for (const command of ['git commit -m "fix: algo"', "git push --force origin main"]) {
    assert.equal(raw(id, dir, command), "deny", command);
    assert.equal(raw(id, dir, `${command} # aps:exception`), "ask", command);
  }
});

test("las preferencias solo cambian con aprobación, y el modo por día pide la rama del día", () => {
  const dir = project({ branch: "main" });
  const id = session();
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "preferences.md"), "# Preferencias\n\n- Historial: por día.\n");
  say(id, dir, "arregla el login");
  assert.equal(write(id, dir, "docs/preferences.md"), "ask");
  assert.equal(bash(id, dir, "git switch -c fix/login-roto"), "deny");
  assert.equal(bash(id, dir, "git switch -c chore/dia-2026-12-11"), "allow");
});

test("ramas desde main, dependencias con aprobación y documentos fuera del código", () => {
  const dir = project();
  const id = session();
  say(id, dir, "arregla el login");
  assert.equal(bash(id, dir, "git switch -c fix/login-roto"), "deny");
  assert.equal(bash(id, dir, "git switch -c fix/login-roto main"), "allow");
  assert.equal(raw(id, dir, "npm install left-pad"), "ask");
  assert.equal(bash(id, dir, "npm install"), "allow");
  assert.equal(write(id, dir, "src/notas.md"), "ask");
  assert.equal(write(id, dir, "src/README.md"), "allow");
  // claude plugin eval pide que cada caso sea un .md en tests/evals/.
  assert.equal(write(id, dir, "tests/evals/init-api/prompt.md"), "allow");
  assert.equal(write(id, dir, "tests/evals/init-api/graders/no-edita.md"), "allow");
  assert.equal(write(id, dir, "tests/evals/notas.md"), "ask");
  assert.equal(write(id, dir, "tests/notas.md"), "ask");
});

test("metodología troncal: sin develop ni hotfix, y release/X.Y solo con versiones mantenidas y solo con arreglos", () => {
  const dir = project({ branch: "main" });
  const id = session();
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "preferences.md"), "# Preferencias\n\n- Ramas: troncal.\n- Historial: por cambio.\n");
  say(id, dir, "prepara el arreglo");
  assert.equal(bash(id, dir, "git switch -c develop"), "deny");
  assert.equal(bash(id, dir, "git switch -c hotfix/caida-login"), "deny");
  assert.equal(bash(id, dir, "git switch -c release/1.2"), "deny");
  fs.writeFileSync(path.join(dir, "docs", "preferences.md"), "# Preferencias\n\n- Ramas: con versiones.\n- Historial: por cambio.\n");
  assert.equal(bash(id, dir, "git switch -c release/1.2"), "allow");
  execFileSync("git", ["switch", "-q", "-c", "release/1.2"], { cwd: dir });
  say(id, dir, "haz el commit");
  assert.equal(bash(id, dir, 'git commit -m "feat: algo nuevo"'), "deny");
  assert.equal(bash(id, dir, 'git commit -m "fix: corregir el total"'), "allow");
});

test("al trabajar en un proyecto con el estándar, la respuesta sigue writing.md", () => {
  const dir = project();
  const id = session();
  say(id, dir, "arregla el login");
  const bad = transcript(dir, "Listo.\n\n**Lo que hice**\n- algo\n\n¿Sigo?\n\n¿Seguro?");
  assert.match(stopped(id, dir, { transcript_path: bad })?.reason || "", /Lo que hice/);
  const good = transcript(dir, "Completado: arreglé el login.\n\n**Cambios**\n- algo\n\n**Pruebas**\n- pasan\n\n¿Hago el commit?");
  assert.equal(run("stop", { session_id: id, cwd: dir, transcript_path: good }), null);
  const other = project({ standard: false });
  assert.equal(run("stop", { session_id: session(), cwd: other, transcript_path: bad }), null);
});

test("al aplicar, solo se instala y revisa el linter que el plan aprobado nombra, sin reformatear", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:init");
  say(id, dir, "sí", "Herramientas: instalo ESLint en el proyecto. ¿Lo aplico?");
  assert.equal(bash(id, dir, "npm install --save-dev eslint @eslint/js globals"), "allow");
  assert.equal(bash(id, dir, "npx eslint ."), "allow");
  assert.equal(write(id, dir, "eslint.config.js"), "allow");
  assert.equal(bash(id, dir, "npx eslint . --fix"), "deny");
  assert.equal(bash(id, dir, "npm install --save-dev prettier"), "deny");
  assert.equal(bash(id, dir, "npm install --save-dev eslint left-pad"), "deny");
  assert.equal(bash(id, dir, "npm install --save-dev eslint && npm test"), "deny");
  assert.equal(write(id, dir, "package.json"), "deny");
  assert.equal(write(id, dir, "src/app.js"), "deny");
});

test("la guía de uso tiene sus apartados, pasos y resultado, sin código, y el README la enlaza", () => {
  const dir = project();
  const { checkFile, checkAll } = require("../../scripts/lib/standard");
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  const guide = path.join(dir, "docs", "user-guide.md");
  const problems = () => checkFile(dir, "docs/user-guide.md").join();
  fs.writeFileSync(guide, "# Guía de uso\n\n## Tareas\n\n### Pagar un pedido\n\nAbres `src/pay.js`.\n");
  assert.match(problems(), /sus apartados/);
  assert.match(problems(), /falta la entrada/);
  assert.match(problems(), /pasos numerados/);
  assert.match(problems(), /al terminar/);
  assert.doesNotMatch(problems(), /rutas de código/);
  fs.mkdirSync(path.join(dir, "docs", "guidelines"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "guidelines", "frontend.md"), "# Frontend\n");
  assert.match(problems(), /rutas de código/);
  assert.match((checkAll(dir)["README.md"] || []).join(), /guía de uso/);
  fs.writeFileSync(
    guide,
    "# Guía de uso\n\nPaga tus pedidos desde la web.\n\n## Antes de empezar\n\n- Un navegador.\n\n## Tareas\n\n### Pagar un pedido\n\n1. Abre el pedido.\n2. Toca **Pagar**.\n\nAl terminar, ves el recibo.\n\n## Problemas frecuentes\n\n| Aviso | Causa | Solución |\n|---|---|---|\n| «Pago rechazado» | El banco no lo aceptó | Prueba con otra tarjeta |\n\n## Ayuda\n\nEscribe a quien administra tu cuenta.\n",
  );
  assert.deepEqual(checkFile(dir, "docs/user-guide.md"), []);
});

test("el material visual del README es opcional, va en una sección del proyecto, existe y tiene texto alternativo", () => {
  const dir = project();
  const { checkReadme } = require("../../scripts/lib/standard");
  const readme = (install, use) => `# X\n\n---\n\n## Instalación\n\n${install}\n\n## Uso\n\n${use}\n\n## Desarrollo\n\ntexto\n`;
  const images = (text) =>
    checkReadme(text, dir)
      .filter((p) => p.startsWith("Imágenes"))
      .join();
  fs.mkdirSync(path.join(dir, "docs", "images"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "images", "demo.gif"), "gif");
  assert.equal(images(readme("Necesitas Node.", "![Pago de un pedido](docs/images/demo.gif)")), "");
  assert.match(images(readme("![Demo](docs/images/demo.gif)", "texto")), /no en Instalación/);
  assert.match(images(readme("Necesitas Node.", "![](docs/images/falta.gif)")), /texto alternativo.*no existe/);
  assert.match(images(readme("Necesitas Node.", '<img src="docs/images/demo.gif" alt="a">\n<img src="docs/images/demo.gif" alt="b">')), /un GIF o carrusel/);
});

test("la guía vale en inglés, y el filtro de código no confunde un botón con una ruta", () => {
  const dir = project();
  const { checkFile } = require("../../scripts/lib/standard");
  fs.mkdirSync(path.join(dir, "docs", "guidelines"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "guidelines", "frontend.md"), "# Frontend\n");
  const guide = path.join(dir, "docs", "user-guide.md");
  const write_ = (step) =>
    fs.writeFileSync(
      guide,
      `# User guide\n\nPay your orders.\n\n## Before you start\n\n- A browser.\n\n## Tasks\n\n### Pay\n\n1. Open the order.\n2. ${step}\n\nWhen you finish, you see the receipt.\n\n## Troubleshooting\n\n| Message | Cause | Fix |\n|---|---|---|\n| Declined | The bank | Use another card |\n\n## Help\n\nAsk your admin.\n`,
    );
  write_("Tap `On` and/or `Activar/Desactivar`.");
  assert.deepEqual(checkFile(dir, "docs/user-guide.md"), []);
  for (const step of ["Run npm run dev.", "Open src/pay.js.", "Type `npm start`."]) {
    write_(step);
    assert.match(checkFile(dir, "docs/user-guide.md").join(), /rutas de código/, step);
  }
});

test("el plan de init nombra el linter que le falta al proyecto", () => {
  const dir = project({ standard: false });
  fs.writeFileSync(path.join(dir, "package.json"), '{ "name": "x" }\n');
  const id = session();
  say(id, dir, "/aps:init");
  const stop = (text) => run("stop", { session_id: id, cwd: dir, transcript_path: transcript(dir, text) })?.decision;
  assert.equal(stop("Voy a organizarlo.\n\n**Herramientas**\n- Ponytail.\n\n¿Lo aplico?"), "block");
  assert.equal(stop("Propuesta: voy a organizarlo.\n\n**Herramientas**\n- ESLint y Prettier: los instalo.\n\n¿Lo aplico?"), undefined);
});

// RDD: el recibo de que las pruebas se ejecutaron con este código.
const PROBAR = `${MARK.replace("\n<!-- agentic-project-standard:end -->\n", "")}\n| Acción | Comando |\n|---|---|\n| Probar | \`npm test\` |\n<!-- agentic-project-standard:end -->\n`;

function receiptProject({ tests = true } = {}) {
  const dir = project();
  if (tests) fs.writeFileSync(path.join(dir, "AGENTS.md"), PROBAR);
  fs.mkdirSync(path.join(dir, "src"));
  fs.writeFileSync(path.join(dir, "src", "login.js"), "module.exports = 1;\n");
  execFileSync("git", ["add", "src/login.js"], { cwd: dir });
  return dir;
}

function ran(sessionId, dir, command, response = { stdout: "ok", stderr: "", interrupted: false }) {
  run("post-tool", { session_id: sessionId, cwd: dir, tool_name: "Bash", tool_input: { command }, tool_response: response });
}

test("RDD: un commit con código pide el recibo de las pruebas con ese mismo código", () => {
  const dir = receiptProject();
  const id = session();
  const commit = 'git commit -m "refactor(login): separar la lectura"';
  say(id, dir, "haz el commit");
  assert.equal(bash(id, dir, commit), "deny");
  ran(id, dir, "npm run lint");
  assert.equal(bash(id, dir, commit), "deny");
  ran(id, dir, "npm test");
  assert.equal(bash(id, dir, commit), "allow");
  fs.writeFileSync(path.join(dir, "src", "login.js"), "module.exports = 2;\n");
  assert.equal(bash(id, dir, commit), "deny");
  ran(id, dir, "cd . && npm test -- --silent");
  assert.equal(bash(id, dir, commit), "allow");
  // Un cambio de saltos de línea no invalida el recibo: el mismo código da el mismo hash en Windows, macOS y Linux.
  fs.writeFileSync(path.join(dir, "src", "login.js"), "module.exports = 2;\r\n");
  assert.equal(bash(id, dir, commit), "allow");
});

test("RDD: una ejecución fallida no da recibo, y un cambio de documentos no lo pide", () => {
  const dir = receiptProject();
  const id = session();
  const commit = 'git commit -m "refactor(login): separar la lectura"';
  say(id, dir, "haz el commit");
  ran(id, dir, "npm test", { exit_code: 1, stdout: "1 failing" });
  assert.equal(bash(id, dir, commit), "deny");
  ran(id, dir, "npm test", "Exit code 2\nfailing");
  assert.equal(bash(id, dir, commit), "deny");
  ran(id, dir, "npm test", { stdout: "", stderr: "", interrupted: true });
  assert.equal(bash(id, dir, commit), "deny");
  assert.equal(bash(id, dir, `${commit} # aps:exception`), "allow");
  say(id, dir, "haz el commit");
  execFileSync("git", ["reset", "-q"], { cwd: dir });
  fs.writeFileSync(path.join(dir, "notas.md"), "# Notas\n");
  execFileSync("git", ["add", "notas.md"], { cwd: dir });
  assert.equal(bash(id, dir, 'git commit -m "docs: anotar el paso 3"'), "allow");
});

test("RDD: unas pruebas lanzadas en segundo plano no dan recibo: aún no se sabe cómo terminan", () => {
  const dir = receiptProject();
  const id = session();
  const commit = 'git commit -m "refactor(login): separar la lectura"';
  say(id, dir, "haz el commit");
  const post = (tool_input, tool_response = { stdout: "", stderr: "", interrupted: false }) => run("post-tool", { session_id: id, cwd: dir, tool_name: "Bash", tool_input, tool_response });
  post({ command: "npm test", run_in_background: true });
  // La aplicación también manda al fondo lo que tarda demasiado.
  post({ command: "npm test" }, { backgroundTaskId: "b1", stdout: "", stderr: "", interrupted: false });
  for (const command of ["npm test &", "npm test > salida.txt 2>&1 &", "npm test && echo listo &", "npm test & wait", 'bash -c "npm test" &']) post({ command });
  for (const command of ["{ npm test; } &", "(cd . && npm test) &", "{\n  npm test\n} > salida.txt &", "if true; then npm test; fi &"]) post({ command });
  for (const command of ["Start-Job { npm test }", 'Start-Process pwsh -ArgumentList "-c npm test"', "nohup npm test"]) post({ command });
  assert.equal(bash(id, dir, commit), "deny");
  const reason = (command) => run("pre-tool", { session_id: id, cwd: dir, tool_name: "Bash", tool_input: { command } })?.hookSpecificOutput.permissionDecisionReason || "";
  assert.match(reason(commit), /primer plano/);
  assert.match(reason(commit), /scripts\/test-receipt\.js/);
  post({ command: "npm test # unit & lint" });
  assert.equal(bash(id, dir, commit), "allow");
  fs.writeFileSync(path.join(dir, "src", "login.js"), "module.exports = 3;\n");
  post({ command: "(npm test); (npm run servidor) &" });
  assert.equal(bash(id, dir, commit), "allow");
  fs.writeFileSync(path.join(dir, "src", "login.js"), "module.exports = 4;\n");
  post({ command: 'npm test 2>&1 && echo "a & b" &> salida.txt; npm run servidor &' });
  assert.equal(bash(id, dir, commit), "allow");
});

test("RDD: sin comando de pruebas en AGENTS.md, el recibo no se pide", () => {
  const dir = receiptProject({ tests: false });
  const id = session();
  say(id, dir, "haz el commit");
  assert.equal(bash(id, dir, 'git commit -m "refactor(login): separar la lectura"'), "allow");
});

test("contrato: los payloads reales de Claude Code se leen como recibo o como fallo", () => {
  const fixture = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", name), "utf8"));
  const dir = receiptProject();
  const id = session();
  const ok = fixture("claude-code-posttooluse-bash.json");
  assert.equal(ok.hook_event_name, "PostToolUse");
  assert.equal(typeof ok.tool_response.stdout, "string");
  assert.equal(ok.tool_response.exit_code, undefined, "Claude Code no entrega un código de salida en PostToolUse");
  const failure = fixture("claude-code-posttoolusefailure-bash.json");
  assert.equal(failure.hook_event_name, "PostToolUseFailure");
  assert.match(failure.error, /^Exit code \d+/);
  const commit = 'git commit -m "refactor(login): separar la lectura"';
  say(id, dir, "haz el commit");
  run("post-tool", { ...ok, session_id: id, cwd: dir, tool_input: { command: "npm test" } });
  assert.equal(bash(id, dir, commit), "allow");
});

test("ODD: la lista de alto riesgo es cerrada y coincide con la de la guía de pruebas", () => {
  const guide = fs.readFileSync(path.join(ROOT, "assets", "templates", "docs", "guidelines", "testing.md"), "utf8");
  const list = guide.split("### Alto riesgo")[1].split(/^##/m)[0];
  const examples = [...list.matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((e) => !e.includes("*") && !e.includes("!") && e !== ".env.example");
  assert.ok(examples.length >= 15, "la guía lista ejemplos de cada categoría");
  for (const example of examples) {
    const file = example.endsWith("/") ? `${example}x` : example;
    assert.ok(classify(file), `${example} figura en la lista de alto riesgo y el filtro no lo clasifica`);
  }
  for (const doc of ["README.md", "docs/glossary.md", "docs/adr/0001-algo.md", "docs/images/logo.png", ".env.example", "docs/roadmap.md", "src/leeme.md"]) {
    assert.equal(classify(doc), null, `${doc} es bajo riesgo`);
  }
  assert.equal(riskOf(["README.md", "docs/glossary.md"]).level, "orgánico");
  assert.equal(riskOf(["README.md", "src/a.js"]).level, "completo");
  assert.deepEqual(riskOf(["src/a.js", "tests/a.test.js"]).code, ["src/a.js"]);
  assert.deepEqual(riskOf(["src/a.js", "tests/a.test.js"]).tests, ["tests/a.test.js"]);
});

test("TDD: un feat o un fix con código lleva su prueba en el mismo commit", () => {
  const dir = project();
  const id = session();
  const git = (...args) => execFileSync("git", args, { cwd: dir });
  fs.mkdirSync(path.join(dir, "src"));
  fs.mkdirSync(path.join(dir, "tests"));
  fs.writeFileSync(path.join(dir, "src", "login.js"), "module.exports = 1;\n");
  fs.writeFileSync(path.join(dir, "tests", "login.test.js"), "// prueba\n");
  fs.writeFileSync(path.join(dir, "NOTAS-DEL-EQUIPO.txt"), "texto\n");
  git("add", "src/login.js");
  say(id, dir, "haz el commit");
  assert.equal(bash(id, dir, 'git commit -m "fix(login): aceptar correos con +"'), "deny");
  assert.equal(bash(id, dir, 'git commit -m "feat(login): recordar la sesión"'), "deny");
  assert.equal(bash(id, dir, 'git commit -m "refactor(login): separar la lectura"'), "allow");
  assert.equal(bash(id, dir, 'git commit -m "fix(login): aceptar correos con +" # aps:exception'), "allow");
  say(id, dir, "haz el commit");
  git("add", "tests/login.test.js");
  assert.equal(bash(id, dir, 'git commit -m "fix(login): aceptar correos con +"'), "allow");
  // Un commit que encadena git add: se miran también las rutas que añade el mismo comando.
  git("reset", "-q");
  assert.equal(bash(id, dir, 'git add src/login.js && git commit -m "fix(login): aceptar correos con +"'), "deny");
  assert.equal(bash(id, dir, 'git add src/login.js tests/login.test.js && git commit -m "fix(login): aceptar correos con +"'), "allow");
  // Un cambio solo de documentos (nivel orgánico) no pide prueba.
  git("reset", "-q");
  fs.mkdirSync(path.join(dir, "docs"));
  fs.writeFileSync(path.join(dir, "docs", "guia.md"), "# Guía\n");
  git("add", "docs/guia.md");
  assert.equal(bash(id, dir, 'git commit -m "fix(docs): corregir el paso 3 de la guía"'), "allow");
});

test("cada hook arranca en cualquier terminal, sin depender de que expanda variables", () => {
  const groups = Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, "hooks", "hooks.json"), "utf8")).hooks).flat();
  const commands = groups.flatMap((group) => group.hooks.map((hook) => hook.command));
  assert.equal(commands.length, 5);
  // Codex pasa CLAUDE_PLUGIN_ROOT como variable y lanza el comando tal cual: cmd.exe /C "<comando>" en Windows y sh -lc en el resto
  // (codex-rs/hooks/src/engine/command_runner.rs, 0.172.0). Ni cmd ni PowerShell expanden ${VARIABLE}.
  const launches =
    process.platform === "win32" ? [(command) => ["cmd.exe", ["/C", `"${command}"`]], (command) => ["powershell.exe", ["-NoProfile", "-Command", command]]] : [(command) => ["sh", ["-lc", command]]];
  for (const command of commands) {
    assert.doesNotMatch(command, /[$%`]/, command);
    for (const launch of launches) {
      const [program, args] = launch(command);
      const run = spawnSync(program, args, { input: "{}", encoding: "utf8", env: { ...process.env, CLAUDE_PLUGIN_ROOT: ROOT }, windowsVerbatimArguments: program === "cmd.exe" });
      assert.equal(run.status, 0, `${program}: ${command}\n${run.stderr}`);
    }
  }
});

// En el trabajo normal stop.js no pide reescribir: anota los fallos para el siguiente mensaje (ADR 0021).
function stopped(id, dir, data) {
  const out = run("stop", { session_id: id, cwd: dir, ...data });
  // Los pasos de /aps: sí piden la reescritura.
  if (out?.decision) return { noted: true, ...out };
  const state = loadState(id);
  if (!state.notes) return null;
  saveState(id, { ...state, notes: undefined });
  return { noted: true, reason: state.notes.join("\n"), systemMessage: out?.systemMessage };
}

// El estado de cierre: la primera línea dice si el trabajo está completo (writing.md, Respuestas).
const closing = (dir, id) => (text) => stopped(id, dir, { last_assistant_message: text });

test("estado: un cierre de trabajo empieza por el estado; una respuesta a una pregunta, no", () => {
  const dir = project();
  const id = session();
  const stop = closing(dir, id);
  say(id, dir, "¿cómo funciona el login?");
  assert.equal(stop("El login valida el correo y crea la sesión."), null);
  for (const block of ["Cambios", "Pruebas", "Hallazgos", "Pendiente"]) {
    assert.match(stop(`El login ya funciona.\n\n**${block}**\n- algo`)?.reason || "", /estado/, block);
  }
  for (const state of ["Completado", "Comprobar", "Pendiente", "Bloqueado", "Done", "Check"]) {
    assert.equal(stop(`${state}: el login funciona.\n\n**Cambios**\n- algo`), null, state);
  }
  assert.equal(stop("**Completado:** el login funciona.\n\n**Cambios**\n- algo")?.noted, true);
});

test("estado: si en el turno se escribió un archivo del proyecto, también; con el siguiente mensaje se olvida", () => {
  const dir = project();
  const id = session();
  const stop = closing(dir, id);
  say(id, dir, "corrige la nota");
  written(id, temp("aps-fuera-"), "nota.txt", "x");
  assert.equal(stop("La nota está en otra carpeta."), null);
  written(id, dir, "docs/nota.md", "# Nota\n");
  assert.match(stop("Corregí la nota.")?.reason || "", /estado/);
  assert.equal(stop("Completado: la nota está corregida."), null);
  assert.match(stop("Propuesta: corregir la nota.\n\n¿Sigo?")?.reason || "", /Propuesta/);
  assert.equal(stop("Bloqueado: la nota está corregida y falta tu sí para subirla.\n\n¿La subo?"), null);
  say(id, dir, "¿qué dice la nota?", "Completado: la nota está corregida.");
  assert.equal(stop("Dice hola."), null);
});

test("estado: con un bloque Pendiente no se cierra como Completado, en ningún idioma ni con el estado en negrita", () => {
  const dir = project();
  const id = session();
  const stop = closing(dir, id);
  say(id, dir, "arregla el login");
  for (const [state, block] of [
    ["Completado", "Pendiente"],
    ["Done", "Pending"],
    ["**Completado:**", "Pendiente"],
    ["**Done**:", "Pending"],
  ]) {
    const lead = state.includes(":") ? state : `${state}:`;
    const out = stop(`${lead} el login funciona.\n\n**${block}**\n- El correo de aviso.`);
    assert.equal(out?.noted, true, state);
    assert.doesNotMatch(out.reason, /título estándar/, state);
  }
  assert.equal(stop("Done: the login works.\n\n**Changes**\n- the form\n\n**Tests**\n- 3 pass"), null);
  // Lo que se cuenta con palabras no se adivina con una lista de frases: lo dice writing.md.
  assert.equal(stop("Completado: todo se probó; antes estaba sin probar."), null);
});

test("estado: los títulos de bloque son los de writing.md, ni uno más", () => {
  const { LANGUAGES } = require("../../scripts/lib/language");
  const rule = fs.readFileSync(path.join(__dirname, "../../assets/templates/docs/guidelines/writing.md"), "utf8").match(/^- Bloques con un título.*$/m)[0];
  // La guía nombra los títulos de cada idioma, uno detrás de otro y en el mismo orden.
  assert.deepEqual(
    [...LANGUAGES.es.titles.split("|"), ...LANGUAGES.en.titles.split("|")],
    [...rule.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]),
  );
  const dir = project();
  const id = session();
  say(id, dir, "arregla el login");
  assert.match(closing(dir, id)("Completado: listo.\n\n**Recomendación**\n- algo")?.reason || "", /título estándar/);
});

test("estado: con código cambiado sin las pruebas ejecutadas con él no se cierra como Completado", () => {
  const done = "Completado: el login funciona.";
  const dir = receiptProject();
  const id = session();
  say(id, dir, "arregla el login");
  written(id, dir, "docs/nota.md", "# Nota\n");
  assert.equal(closing(dir, id)(done), null, "solo documentos");
  written(id, dir, "src/login.js", "module.exports = 2;\n");
  assert.match(closing(dir, id)(done)?.reason || "", /npm test/);
  assert.equal(closing(dir, id)("Comprobar: el login está arreglado; falta ejecutar las pruebas."), null);
  ran(id, dir, "npm test");
  assert.equal(closing(dir, id)(done), null);

  const without = receiptProject({ tests: false });
  const other = session();
  say(other, without, "arregla el login");
  written(other, without, "src/login.js", "module.exports = 2;\n");
  assert.equal(closing(without, other)(done), null, "sin comando Probar");
});

test("estado: en /aps:, el plan es una Propuesta, el resumen lleva estado y el informe de audit no", () => {
  const dir = project();
  const id = session();
  const stop = closing(dir, id);
  say(id, dir, "/aps:init");
  assert.match(stop("Voy a organizar x así:\n\n¿Lo aplico?")?.reason || "", /Propuesta/);
  assert.equal(stop("Completado: voy a organizar x así:\n\n¿Lo aplico?")?.noted, true);
  assert.equal(stop("Propuesta: voy a organizar x así:\n\n¿Lo aplico?"), null);
  say(id, dir, "sí", "Propuesta: voy a organizar x así:\n\n¿Lo aplico?");
  const summary = "organicé x.\n\nNo hice commits: revisa los cambios con git status, o retíralos con /aps:remove.\n\n**Siguiente**\n- Revisa.";
  assert.match(stop(summary)?.reason || "", /estado/);
  assert.equal(stop(`Completado: ${summary}`), null);
  say(id, dir, "/aps:audit");
  assert.equal(stop("Cumple 6 de 8 puntos: 75 %\n\n**Pendiente**\n- algo"), null);
});

test("estado: el código sin probar no se olvida con el mensaje siguiente", () => {
  const dir = receiptProject();
  const id = session();
  const stop = closing(dir, id);
  say(id, dir, "arregla el login");
  written(id, dir, "src/login.js", "module.exports = 2;\n");
  for (const next of ["sí", "gracias", "haz el commit"]) {
    say(id, dir, next);
    assert.match(stop("Completado: el login funciona.")?.reason || "", /npm test/, next);
  }
  say(id, dir, "¿qué hace el login?");
  assert.equal(stop("Valida el correo."), null);
  ran(id, dir, "npm test");
  say(id, dir, "gracias");
  assert.equal(stop("Completado: el login funciona."), null);
});

test("estado: una orden de solo lectura con > no cuenta como escritura", () => {
  const dir = project();
  const id = session();
  const stop = closing(dir, id);
  fs.writeFileSync(path.join(dir, "log.txt"), "1\n");
  say(id, dir, "¿qué hay en el registro?");
  for (const command of ['node -e "[1].map(x => x)"', "jq 'select(.n > 1)' d.json", 'grep -rn "a -> b" src', "awk '$1 > 5' log.txt", 'npm test > "$TMPDIR/out.log"']) {
    ran(id, dir, command);
    assert.equal(stop("Hay una línea."), null, command);
  }
  fs.writeFileSync(path.join(dir, "salida.txt"), "x\n");
  ran(id, dir, "echo x > salida.txt");
  assert.match(stop("Guardé la salida.")?.reason || "", /estado/);
});

test("estado: un encabezado con # también es un bloque", () => {
  const dir = project();
  const id = session();
  say(id, dir, "revisa el login");
  assert.match(closing(dir, id)("Revisé el login.\n\n### Hallazgos\n- algo")?.reason || "", /estado/);
});

test("estado: un Completado incoherente se bloquea una vez más en la reescritura, y no más", () => {
  const dir = project();
  const id = session();
  say(id, dir, "/aps:init");
  say(id, dir, "sí", "Propuesta: x.\n\n¿Lo aplico?");
  const again = (text) => run("stop", { session_id: id, cwd: dir, stop_hook_active: true, last_assistant_message: text });
  const bad = "Completado: listo.\n\n**Pendiente**\n- algo";
  assert.equal(run("stop", { session_id: id, cwd: dir, last_assistant_message: bad })?.decision, "block");
  assert.equal(again("Listo.\n\n**Cambios**\n- algo"), null, "en la reescritura solo se revisa Completado");
  assert.equal(again(bad)?.decision, "block");
  // Sin más bloqueos, la persona ve el aviso: el cierre falso no pasa en silencio.
  const warned = again(bad);
  assert.equal(warned?.decision, undefined);
  assert.match(warned?.systemMessage || "", /no está completado.*Pendiente/is);
  assert.match(again("Done: ready.\n\n**Pending**\n- something")?.systemMessage || "", /./);
  assert.equal(again("Comprobar: falta probarlo."), null);
  assert.equal(run("stop", { session_id: id, cwd: dir, last_assistant_message: bad })?.decision, "block");
  assert.equal(again(bad)?.decision, "block");
});

test("estado: con un bloque Pendiente, el filtro dice cuándo es Pendiente y cuándo Bloqueado", () => {
  const dir = project();
  const id = session();
  say(id, dir, "haz una de las dos y deja la otra para después");
  const reason = closing(dir, id)("Completado: hice la primera.\n\n**Pendiente**\n- La segunda.")?.reason || "";
  assert.match(reason, /"Pendiente" si puedes terminar/);
  assert.match(reason, /"Bloqueado" solo si no puedes seguir sin algo de la persona/);
});
