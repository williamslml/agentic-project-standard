// Un eval consume cupo o saldo: el filtro pide confirmación antes de ejecutarlo. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-eval-"));
process.on("exit", () => fs.rmSync(dir, { recursive: true, force: true }));
fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });

function decide(command, extra = {}) {
  const input = JSON.stringify({ session_id: `eval-${process.pid}`, cwd: dir, tool_name: "Bash", tool_input: { command }, ...extra });
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", "pre-tool.js")], { input, encoding: "utf8" }).stdout;
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision || "allow" : "allow";
}

test("evals: ejecutar uno pide confirmación, porque consume cupo o saldo", () => {
  assert.equal(decide("claude plugin eval . --runs 1 --max-cost-usd 2"), "ask");
  assert.equal(decide('cd sub && claude plugin eval . --case "squash-*"'), "ask");
});

test("evals: sin diálogo no se ejecuta", () => {
  assert.equal(decide("claude plugin eval .", { permission_mode: "bypassPermissions" }), "deny");
  assert.equal(decide("claude plugin eval .", { turn_id: "t1" }), "deny");
});

test("evals: leer la ayuda o nombrar la orden no gasta y no pregunta", () => {
  assert.equal(decide("claude plugin eval --help"), "allow");
  assert.equal(decide('grep -rn "claude plugin eval" docs'), "allow");
  assert.equal(decide('echo "claude plugin eval ."'), "allow");
});

test("evals: la orden se reconoce con comillas, rutas, otra terminal o npx", () => {
  for (const command of [
    '"claude" plugin eval .',
    'claude "plugin" "eval" .',
    "/usr/local/bin/claude plugin eval .",
    "$HOME/.local/bin/claude plugin eval .",
    '"C:\\Program Files\\claude\\claude.exe" plugin eval .',
    "C:\\tools\\claude.exe plugin eval .",
    '& "C:\\Users\\a b\\claude.exe" plugin eval .',
    "Claude plugin eval .",
    "claude.ps1 plugin eval .",
    "$CLAUDE plugin eval .",
    '"$CLAUDE" plugin eval .',
    'bash -c "claude plugin eval ."',
    "cmd /c claude plugin eval .",
    'cmd /c "claude plugin eval ."',
    'pwsh -Command "claude plugin eval ."',
    'echo "claude plugin eval ." | bash',
    "x=`claude plugin eval .`",
    'echo "$(claude plugin eval .)"',
    "bash <<'FIN'\nclaude plugin eval .\nFIN",
    "Start-Process claude -ArgumentList 'plugin','eval','.'",
    'Start-Process claude "plugin eval ."',
    "npx @anthropic-ai/claude-code plugin eval .",
    "npx -y @anthropic-ai/claude-code@2.1.0 plugin eval .",
    "claude --debug plugin eval .",
    "claude plugins eval .",
  ])
    assert.equal(decide(command), "ask", command);
});

test("evals: un comentario o una opción parecida no cuentan como --help", () => {
  assert.equal(decide("claude plugin eval . # --help"), "ask");
  assert.equal(decide("claude plugin eval . --help-none"), "ask");
  assert.equal(decide("claude plugin eval -h"), "allow");
});

test("evals: un texto que nombra la orden no la ejecuta", () => {
  for (const command of [
    "echo claude plugin eval cuesta",
    'echo "antes de claude plugin eval ." >> docs/nota.md',
    'grep -c eval x; echo "antes de claude plugin eval"',
    "printf '`claude plugin eval` cuesta\\n' >> docs/nota.md",
    'git log --grep "claude plugin eval"',
    'git commit -m "docs: explicar claude plugin eval"',
    "ls # claude plugin eval .",
  ])
    assert.equal(decide(command), "allow", command);
});

test("evals: un subagente no los ejecuta", () => {
  assert.equal(decide("claude plugin eval .", { agent_id: "a1" }), "deny");
  assert.equal(decide("claude plugin eval --help", { agent_id: "a1" }), "allow");
});
