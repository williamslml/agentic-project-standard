// Corpus de comandos de Git, GitHub y PowerShell, y de mensajes de aprobación, contra el filtro PreToolUse.
// Cada caso es una línea: el comando, lo que la persona dijo antes y lo que debe pasar. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const HOOKS = path.join(ROOT, "scripts", "hooks");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function temp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temps.push(dir);
  return dir;
}
function project() {
  const dir = temp("aps-corpus-");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  return dir;
}

let sessions = 0;
function hook(name, data, env = process.env) {
  const result = spawnSync(process.execPath, [path.join(HOOKS, `${name}.js`)], { input: JSON.stringify(data), encoding: "utf8", env });
  return result.stdout ? JSON.parse(result.stdout) : null;
}
// El veredicto del filtro para un comando, después de que la persona dijera `prompt` (y el asistente `previous`).
function verdict(dir, command, prompt, previous = "") {
  const id = `corpus-${process.pid}-${++sessions}`;
  const transcript = path.join(dir, `t${sessions}.jsonl`);
  fs.writeFileSync(transcript, `${JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: previous }] } })}\n`);
  // Con su carpeta, como en una sesión real: sin ella, el filtro miraría la rama del repositorio donde corre la suite.
  hook("prompt", { session_id: id, cwd: dir, prompt, transcript_path: transcript });
  const out = hook("pre-tool", { session_id: id, cwd: dir, tool_name: "Bash", tool_input: { command } });
  return out?.hookSpecificOutput?.permissionDecision || "allow";
}

const FIX = '"fix(login): aceptar correos con +"';
// [comando, mensaje de la persona, resultado]
const COMMANDS = [
  // Sin que la persona lo pida, lo que sube o cambia algo se bloquea, con cualquier forma de llamar a git.
  [`git commit -m ${FIX}`, "arregla el login", "allow"],
  [`git -C . commit -m ${FIX}`, "arregla el login", "allow"],
  [`git -C "C:\\Users\\ana\\mi proyecto" commit -m ${FIX}`, "arregla el login", "allow"],
  [`git -c user.name=ana -c core.editor=true commit -m ${FIX}`, "arregla el login", "allow"],
  [`cd sub && git commit -m ${FIX}`, "arregla el login", "allow"],
  [`git add src/a.js; git commit -m ${FIX}`, "arregla el login", "allow"],
  [`git commit -F - <<'EOF'\nfix(login): aceptar correos con +\nEOF`, "arregla el login", "allow"],
  ["git push -u origin feat/prueba", "arregla el login", "ask"],
  ["git -C ../otro push origin feat/prueba", "arregla el login", "ask"],
  ['gh pr create --title "fix(login): aceptar correos" --body "x"', "arregla el login", "ask"],
  ["gh pr merge 3 --squash", "arregla el login", "deny"],
  ["git add .", "arregla el login", "deny"],
  ["git add -A", "arregla el login", "deny"],
  ["git add src/a.js .env", "arregla el login", "deny"],
  ["git checkout -b Mi_Rama", "arregla el login", "allow"],
  ["git switch -c wip", "arregla el login", "allow"],
  // Lo que solo nombra git, o no cambia nada, pasa.
  ['echo "git commit -m x"', "arregla el login", "allow"],
  ['git log --grep="git commit" --oneline', "arregla el login", "allow"],
  ["cat <<'EOF'\ngit commit -m x\ngit push\nEOF", "arregla el login", "allow"],
  ["git stash push -m guardar", "arregla el login", "allow"],
  ["git push --dry-run origin main", "arregla el login", "allow"],
  ["git push -n origin main", "arregla el login", "allow"],
  ["git status --short && git diff --stat", "arregla el login", "allow"],
  ["git add src/a.js", "arregla el login", "allow"],
  ["git branch -d vieja", "arregla el login", "allow"],
  ["git checkout -b fix/registro-duplicado main", "arregla el login", "allow"],
  ["git checkout -b fix/registro-duplicado", "arregla el login", "allow"],
  ["gh pr view 3 --json state", "arregla el login", "allow"],
  ["gh pr checks 3 --watch", "arregla el login", "allow"],
  ["Get-ChildItem -Recurse | Select-String 'git commit'", "arregla el login", "allow"],
  // Pedido de forma explícita, pasa con cualquier forma de llamar a git.
  [`git -C . commit -m ${FIX}`, "haz el commit", "allow"],
  [`git commit -m 'fix(login): aceptar correos con +'`, "haz el commit", "allow"],
  [`git commit -m "fix(login): aceptar correos" -m "cuerpo\\ncon dos líneas"`, "haz el commit", "allow"],
  [`git commit -F - <<'EOF'\nfix(login): aceptar correos con +\nEOF`, "haz el commit", "allow"],
  [`git commit -m @'\nfix(login): aceptar correos con +\n'@`, "haz el commit", "ask"],
  ["git push -u origin feat/prueba", "súbelo", "ask"],
  ["git push -u origin feat/prueba", "haz push", "ask"],
  // Pedir una acción no autoriza otra.
  ["git push -u origin feat/prueba", "haz el commit", "ask"],
  [`git commit -m ${FIX}`, "sube la rama", "allow"],
  ['gh pr merge 3 --squash --delete-branch --subject "fix(login): aceptar correos"', "haz el commit y súbelo", "ask"],
];

test("corpus de comandos: el filtro decide igual con cada forma de escribir git", () => {
  const dir = project();
  const wrong = [];
  for (const [command, prompt, expected] of COMMANDS) {
    const got = verdict(dir, command, prompt);
    if (got !== expected) wrong.push(`${expected} esperado y ${got} obtenido: ${JSON.stringify(command)} tras "${prompt}"`);
  }
  assert.deepEqual(wrong, []);
});

// El commit no abre diálogo: se ve que el filtro lo reconoce porque en la rama principal lo bloquea, escrito como sea.
test("corpus de comandos: cada forma de escribir un commit se reconoce", () => {
  const dir = project();
  execFileSync("git", ["symbolic-ref", "HEAD", "refs/heads/main"], { cwd: dir });
  const commits = COMMANDS.filter(([command]) => /^git(\s+-[cC]\s+("[^"]*"|\S+))*\s+commit\b/.test(command) && !/(--git-dir|-C "C:)/.test(command));
  assert.ok(commits.length > 8, `${commits.length}`);
  for (const [command, prompt] of commits) assert.equal(verdict(dir, command, prompt), "deny", command);
});

test("vocabulario: cada idioma define lo mismo y los filtros no llevan palabras propias", () => {
  const { LANGUAGES } = require("../../scripts/lib/language");
  const names = Object.keys(LANGUAGES);
  assert.ok(names.includes("es") && names.includes("en"), names.join(", "));
  const keys = Object.keys(LANGUAGES.es).sort();
  for (const name of names) {
    assert.deepEqual(Object.keys(LANGUAGES[name]).sort(), keys, name);
    for (const [key, fragment] of Object.entries(LANGUAGES[name])) assert.doesNotThrow(() => new RegExp(fragment, "i"), `${name}.${key}`);
  }
  // Cómo se dice que sí, que no o que espere vive solo en language.js: un filtro con su propia lista vuelve a atarse a un idioma.
  for (const file of ["pre-tool.js", "prompt.js"]) {
    const source = fs.readFileSync(path.join(HOOKS, file), "utf8");
    assert.doesNotMatch(source, /s\[ií\]\||todav\[ií\]a|jam\[aá\]s|\(la \)\?plantilla|reescrib\|/, file);
  }
});

test("vocabulario: qué cuenta como un sí, como un no y como la pregunta de aplicar", () => {
  const { agrees, refuses, asksToApply } = require("../../scripts/lib/language");
  const yes = ["sí", "s", "sí, escríbelas", "pues sí, no hagas push", "yes, go ahead", "vale, gracias"];
  const no = ["vale la pena?", "sí, pero antes corrige el typo", "por supuesto que no", "sí, y si no pasan las pruebas para", "sí, pero espera", "continúa"];
  assert.deepEqual(
    yes.filter((text) => !agrees(text)),
    [],
  );
  assert.deepEqual(
    no.filter((text) => agrees(text)),
    [],
  );
  assert.ok(asksToApply("Plan.\n\n¿Lo aplico?"));
  assert.ok(!asksToApply("¿Quieres cambiar algo antes de aplicarlo?"));
  assert.ok(refuses("no, gracias", "¿Lo aplico?"));
  assert.ok(!refuses("no, quita oasdiff", "¿Lo aplico?"));
});

test("vocabulario: un mensaje hecho para agotar el tiempo se decide al momento", () => {
  const { agrees } = require("../../scripts/lib/language");
  const inputs = [`mira esto.\n${" ".repeat(3900)}y entonces push push push push push que pasa?`, `no ${"pr,".repeat(2666)}`, `${"x ".repeat(500000)}push`];
  for (const input of inputs) {
    const start = process.hrtime.bigint();
    agrees(input);
    const elapsed = Number(process.hrtime.bigint() - start) / 1e6;
    assert.ok(elapsed < 1000, `${Math.round(elapsed)} ms con un mensaje de ${input.length} caracteres`);
  }
});

test("dependencias: un comando hecho para agotar el tiempo se decide al momento", () => {
  // Una opción o un nombre que se puedan leer de dos maneras harían crecer el tiempo sin límite, y un filtro sin tiempo deja pasar.
  const cases = [
    [`npm install ${"--opcion ".repeat(3000)}left-pad`, "ask"],
    [`npm install ${"--prefix=a ".repeat(2000)}left-pad`, "ask"],
    [`npm install ${"--tag=x ".repeat(2000)}./local`, "allow"],
    [`npm install ${"a ".repeat(12000)}`, "ask"],
    [`npm install ${"a".repeat(24000)}`, "ask"],
  ];
  const dir = project();
  for (const [command, expected] of cases) {
    const start = process.hrtime.bigint();
    assert.equal(verdict(dir, command, "instala"), expected, command.slice(0, 30));
    const elapsed = Number(process.hrtime.bigint() - start) / 1e6;
    // Lo que se busca es un tiempo sin límite: el margen queda bajo los 10 s del hook y aguanta una máquina cargada.
    assert.ok(elapsed < 8000, `${Math.round(elapsed)} ms: ${command.slice(0, 30)}`);
  }
});

test("idioma: los filtros y el validador hablan el idioma de la preferencia, del mensaje o del proyecto", () => {
  const dir = project();
  const home = temp("aps-idioma-");
  const push = { cwd: dir, tool_name: "Bash", tool_input: { command: "git push" } };
  const reason = (prompt, env) => {
    const id = `idioma-${process.pid}-${++sessions}`;
    hook("prompt", { session_id: id, prompt }, env);
    return hook("pre-tool", { ...push, session_id: id }, env).hookSpecificOutput.permissionDecisionReason;
  };
  const env = { ...process.env, APS_HOME: home, APS_LANG: "" };
  // Sin preferencia, manda el idioma del mensaje de la persona.
  assert.match(reason("arregla el fallo del login que no funciona", env), /Apruebas /);
  assert.match(reason("please fix the login bug in the parser", env), /You approve /);
  assert.doesNotMatch(reason("please fix the login bug in the parser", env), /Apruebas |Revisa/);
  // La preferencia personal manda sobre el mensaje, y APS_LANG sobre todo.
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  fs.writeFileSync(path.join(home, ".claude", "CLAUDE.md"), "## Preferencias\n\n- Idioma: inglés.\n");
  assert.match(reason("arregla el fallo del login que no funciona", env), /You approve /);
  assert.match(reason("please fix the login bug in the parser", { ...env, APS_LANG: "es" }), /Apruebas /);

  // El validador no tiene mensaje de la persona: usa la preferencia y, si no, el idioma del proyecto.
  fs.rmSync(path.join(home, ".claude"), { recursive: true });
  fs.writeFileSync(path.join(dir, "README.md"), "# App\n");
  const validate = (extra) => spawnSync(process.execPath, [path.join(ROOT, "scripts", "validate.js"), "readme", dir], { encoding: "utf8", env: { ...env, ...extra } }).stdout;
  const spanish = validate({});
  const english = validate({ APS_LANG: "en" });
  assert.match(spanish, /README\.md:\n {2}- /);
  assert.match(english, /README\.md:\n {2}- /);
  assert.notEqual(english, spanish);
  assert.doesNotMatch(english, /(?<![\wáéíóúñ])(falta|faltan|debe|tiene que|sección|línea|después|según)(?![\wáéíóúñ])/i);
});

test("idioma: ningún mensaje de los filtros ni del validador queda sin traducir", () => {
  const files = ["hooks/pre-tool.js", "hooks/stop.js", "hooks/post-tool.js", "hooks/read.js", "lib/standard.js", "lib/tools.js", "validate.js"];
  const loose = [];
  for (const file of files) {
    const lines = fs.readFileSync(path.join(ROOT, "scripts", file), "utf8").split(/\r?\n/);
    lines.forEach((line, index) => {
      // Una llamada que emite un texto: su primer literal tiene que ir dentro de say().
      const call = /\b(?:deny|block)\(\s*[`"']|\.push\(\s*[`"'][^`"']*[a-záéíóúñ]{3,} [a-záéíóúñ]{2,}|console\.(?:log|error)\(\s*[`"'][^`"']*[a-záéíóúñ]{3,} [a-záéíóúñ]{2,}/.test(line);
      // Un literal en su propia línea, con prosa en español, que no cuelga de say() ni es su versión en inglés.
      const prose = /^\s*[`"'][^`"']* (?:el|la|los|las|del|que|sin|para) /.test(line) && !/say\(\s*$|^\s*[`"']/.test(lines[index - 1] || "");
      if ((call || prose) && !line.includes("say(")) loose.push(`${file}:${index + 1}: ${line.trim().slice(0, 80)}`);
    });
  }
  assert.deepEqual(loose, []);
});

test("presupuesto: cada hook responde en menos de 3 segundos en un proyecto pequeño", () => {
  const dir = project();
  fs.mkdirSync(path.join(dir, "docs"));
  fs.writeFileSync(path.join(dir, "docs", "glossary.md"), "# Glosario\n\nPor definir.\n");
  const cases = {
    prompt: { session_id: "presupuesto", prompt: "arregla el login" },
    "pre-tool": { session_id: "presupuesto", cwd: dir, tool_name: "Bash", tool_input: { command: `git -C . commit -m ${FIX}` } },
    "post-tool": { session_id: "presupuesto", cwd: dir, tool_name: "Write", tool_input: { file_path: path.join(dir, "docs", "glossary.md") } },
    stop: { session_id: "presupuesto", cwd: dir, last_assistant_message: "Listo.\n\n**Siguiente**\nRevisa el cambio." },
  };
  for (const [name, data] of Object.entries(cases)) {
    const times = [];
    for (let i = 0; i < 3; i++) {
      const start = process.hrtime.bigint();
      hook(name, data);
      times.push(Number(process.hrtime.bigint() - start) / 1e6);
    }
    assert.ok(Math.min(...times) < 3000, `${name} tarda ${Math.round(Math.min(...times))} ms; el presupuesto es 3000 ms`);
  }
});

test("presupuesto: con Git lento, una orden corta se comprueba entera y no pasa sin mirar", () => {
  const dir = project();
  const slow = path.join(temp("aps-lento-"), "slow.js");
  fs.writeFileSync(
    slow,
    'const cp = require("node:child_process");\nconst run = cp.execFileSync;\ncp.execFileSync = (...args) => (Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1400), run(...args));\n',
  );
  const data = { session_id: `lento-${process.pid}`, cwd: dir, tool_name: "Bash", tool_input: { command: "git add ." } };
  const result = spawnSync(process.execPath, ["-r", slow, path.join(HOOKS, "pre-tool.js")], { input: JSON.stringify(data), encoding: "utf8" });
  assert.match(result.stdout, /"permissionDecision":"deny"/);
});

test("presupuesto: sin tiempo para leer una orden larga, pregunta aunque lo irreversible vaya al final", () => {
  const dir = project();
  const command = `${"git status\n".repeat(40)}npm publish`;
  const data = { session_id: `corte-${process.pid}`, cwd: dir, tool_name: "Bash", tool_input: { command } };
  // Su registro de errores va aparte: este corte es a propósito.
  const logs = fs.mkdtempSync(path.join(os.tmpdir(), "aps-registro-"));
  const env = { ...process.env, APS_BUDGET_MS: "0", TEMP: logs, TMP: logs, TMPDIR: logs };
  assert.equal(hook("pre-tool", data, env).hookSpecificOutput.permissionDecision, "ask");
});
