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
  hook("prompt", { session_id: id, prompt, transcript_path: transcript });
  const out = hook("pre-tool", { session_id: id, cwd: dir, tool_name: "Bash", tool_input: { command } });
  return out?.hookSpecificOutput?.permissionDecision || "allow";
}

const FIX = '"fix(login): aceptar correos con +"';
// [comando, mensaje de la persona, resultado]
const COMMANDS = [
  // Sin que la persona lo pida, lo que sube o cambia algo se bloquea, con cualquier forma de llamar a git.
  [`git commit -m ${FIX}`, "arregla el login", "deny"],
  [`git -C . commit -m ${FIX}`, "arregla el login", "deny"],
  [`git -C "C:\\Users\\ana\\mi proyecto" commit -m ${FIX}`, "arregla el login", "deny"],
  [`git -c user.name=ana -c core.editor=true commit -m ${FIX}`, "arregla el login", "deny"],
  [`cd sub && git commit -m ${FIX}`, "arregla el login", "deny"],
  [`git add src/a.js; git commit -m ${FIX}`, "arregla el login", "deny"],
  [`git commit -F - <<'EOF'\nfix(login): aceptar correos con +\nEOF`, "arregla el login", "deny"],
  ["git push -u origin feat/prueba", "arregla el login", "deny"],
  ["git -C ../otro push origin feat/prueba", "arregla el login", "deny"],
  ['gh pr create --title "fix(login): aceptar correos" --body "x"', "arregla el login", "deny"],
  ["gh pr merge 3 --squash", "arregla el login", "deny"],
  ["git add .", "arregla el login", "deny"],
  ["git add -A", "arregla el login", "deny"],
  ["git add src/a.js .env", "arregla el login", "deny"],
  ["git checkout -b Mi_Rama", "arregla el login", "deny"],
  ["git switch -c wip", "arregla el login", "deny"],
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
  ["git checkout -b fix/registro-duplicado", "arregla el login", "deny"],
  ["gh pr view 3 --json state", "arregla el login", "allow"],
  ["gh pr checks 3 --watch", "arregla el login", "allow"],
  ["Get-ChildItem -Recurse | Select-String 'git commit'", "arregla el login", "allow"],
  // Pedido de forma explícita, pasa con cualquier forma de llamar a git.
  [`git -C . commit -m ${FIX}`, "haz el commit", "allow"],
  [`git commit -m 'fix(login): aceptar correos con +'`, "haz el commit", "allow"],
  [`git commit -m "fix(login): aceptar correos" -m "cuerpo\\ncon dos líneas"`, "haz el commit", "allow"],
  [`git commit -F - <<'EOF'\nfix(login): aceptar correos con +\nEOF`, "haz el commit", "allow"],
  [`git commit -m @'\nfix(login): aceptar correos con +\n'@`, "haz el commit", "allow"],
  ["git push -u origin feat/prueba", "súbelo", "allow"],
  ["git push -u origin feat/prueba", "haz push", "allow"],
  // Pedir una acción no autoriza otra.
  ["git push -u origin feat/prueba", "haz el commit", "deny"],
  [`git commit -m ${FIX}`, "sube la rama", "allow"],
  ['gh pr merge 3 --squash --delete-branch --subject "fix(login): aceptar correos"', "haz el commit y súbelo", "deny"],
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

// [lo que dijo la persona, lo que preguntó el asistente antes, si el commit pasa]
const APPROVALS = [
  ["sí", "¿Hago el commit, subo la rama y abro la solicitud?", "allow"],
  ["Sí, hazlo", "¿Hago el commit, subo la rama y abro la solicitud?", "allow"],
  ["dale", "¿Hago el commit y subo la rama?", "allow"],
  ["ok", "¿Hago el commit?", "allow"],
  ["adelante, con el commit", "Listo para subir.", "allow"],
  ["no", "¿Hago el commit, subo la rama y abro la solicitud?", "deny"],
  ["sí", "Revisé los archivos y todo está en orden. ¿Sigo con las pruebas?", "deny"],
  ["sí", "", "deny"],
  ["quizá luego", "¿Hago el commit?", "deny"],
  ["revisa el diff antes", "¿Hago el commit?", "deny"],
];

test("corpus de aprobaciones: solo una respuesta afirmativa a la pregunta del commit lo aprueba", () => {
  const dir = project();
  const wrong = [];
  for (const [prompt, previous, expected] of APPROVALS) {
    const got = verdict(dir, `git commit -m ${FIX}`, prompt, previous);
    if (got !== expected) wrong.push(`${expected} esperado y ${got} obtenido: "${prompt}" tras "${previous}"`);
  }
  assert.deepEqual(wrong, []);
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
