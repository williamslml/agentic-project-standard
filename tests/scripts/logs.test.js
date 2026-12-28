// Pruebas de los registros locales de los hooks: bloqueos.log y errores.log. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function temp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temps.push(dir);
  return dir;
}
// El entorno con una carpeta temporal propia, para no tocar los registros reales de la máquina.
function sandbox() {
  const tmp = temp("aps-logs-");
  return { tmp, env: { ...process.env, TMPDIR: tmp, TMP: tmp, TEMP: tmp }, log: (name) => path.join(tmp, "aps-hooks", name) };
}
function project() {
  const dir = temp("aps-logproj-");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  return dir;
}

test("un bloqueo queda anotado en el registro local, sin el comando ni el comienzo de un secreto", () => {
  const { env, log } = sandbox();
  const dir = project();
  const secret = ["sk-ant-", "a".repeat(30)].join("");
  const hook = (name, data) => spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${name}.js`)], { input: JSON.stringify(data), encoding: "utf8", env });
  hook("prompt", { session_id: "logs-1", prompt: "arregla el login" });
  hook("pre-tool", { session_id: "logs-1", cwd: dir, tool_name: "Bash", tool_input: { command: 'git commit -m "fix(login): aceptar correos"' } });
  hook("pre-tool", { session_id: "logs-1", cwd: dir, tool_name: "Bash", tool_input: { command: "git push --force" } });
  hook("pre-tool", { session_id: "logs-1", cwd: dir, tool_name: "Write", tool_input: { file_path: path.join(dir, "src", "clave.js"), content: `const clave = "${secret}";\n` } });
  const lines = fs.readFileSync(log("bloqueos.log"), "utf8").trim().split("\n");
  assert.equal(lines.length, 2, "preguntar no es bloquear: el commit no se anota");
  assert.match(lines[0], /^\d{4}-\d\d-\d\dT[\d:.]+Z pre-tool\.js deny: No se reescribe la historia publicada/);
  assert.doesNotMatch(lines.join("\n"), /fix\(login\)|sk-ant/, "no guarda el comando ni el secreto");
});

test("validate.js hooks lista los errores de los hooks de las últimas 24 horas, y nada si no hay", () => {
  const { env, log } = sandbox();
  const validate = () => spawnSync(process.execPath, [path.join(ROOT, "scripts", "validate.js"), "hooks", "."], { encoding: "utf8", env });
  assert.equal(validate().status, 0, "sin registro, todo correcto");
  fs.mkdirSync(path.dirname(log("errores.log")), { recursive: true });
  const old = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const recent = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  fs.writeFileSync(log("errores.log"), `${old} pre-tool.js: Error: viejo\n    at x (a.js:1:1)\n${recent} stop.js: TypeError: nuevo\n    at y (b.js:2:2)\n`);
  const result = validate();
  assert.equal(result.status, 1);
  assert.match(result.stdout, /stop\.js: TypeError: nuevo/);
  assert.doesNotMatch(result.stdout, /viejo/);
  assert.match(result.stdout, /errores\.log/);
});
