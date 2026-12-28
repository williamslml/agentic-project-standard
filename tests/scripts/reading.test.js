// Pruebas de la lectura mínima: el mapa de lectura, los índices de las guías y los topes de tamaño. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { checkFile, checkAll } = require("../../scripts/lib/standard");

const ROOT = path.resolve(__dirname, "..", "..");
const START = "<!-- agentic-project-standard:start -->";
const END = "<!-- agentic-project-standard:end -->";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project(map = "| Cualquier cambio | `docs/preferences.md` |\n") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-read-"));
  temps.push(dir);
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  fs.mkdirSync(path.join(dir, "docs", "guidelines"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "preferences.md"), "# Preferencias\n\n- Ramas: troncal.\n- Historial: por cambio.\n");
  fs.writeFileSync(
    path.join(dir, "AGENTS.md"),
    `${START}\n## Organización del proyecto\n\nEstándar: agentic-project-standard 0.1.0. Perfil: **API**.\n\n### Qué leer según la tarea\n\n| Tarea | Lee |\n|---|---|\n${map}\n### Reglas\n\n- Una regla.\n${END}\n`,
  );
  return dir;
}
const guide = (dir, name, text = "# Guía\n\nUna regla.\n") => fs.writeFileSync(path.join(dir, "docs", "guidelines", name), text);

test("lectura: AGENTS.md tiene tope de 8 KB y cada guía, de 6 KB; el índice de las guías no cuenta", () => {
  const dir = project();
  assert.deepEqual(checkFile(dir, "AGENTS.md"), []);
  fs.appendFileSync(path.join(dir, "AGENTS.md"), `\n${"Una frase corta de relleno para pasar del tope.\n".repeat(200)}`);
  assert.match(checkFile(dir, "AGENTS.md").join("\n"), /pesa \d\.\d KB y el tope es 8 KB/);
  guide(dir, "coding.md", `# Código\n\n${"Una regla corta de relleno.\n\n".repeat(260)}`);
  assert.match(checkFile(dir, "docs/guidelines/coding.md").join("\n"), /el tope es 6 KB/);
  guide(dir, "README.md", `# Guías\n\n${"| fila | aplica |\n".repeat(400)}`);
  assert.doesNotMatch(checkFile(dir, "docs/guidelines/README.md").join("\n"), /tope/);
});

test("lectura: el mapa existe, nombra archivos que existen y no deja ninguna guía fuera", () => {
  const dir = project("| Código | `docs/guidelines/coding.md` |\n");
  assert.match(checkFile(dir, "AGENTS.md").join("\n"), /nombra docs\/guidelines\/coding\.md, que no existe/);
  guide(dir, "coding.md");
  guide(dir, "git.md");
  assert.deepEqual(
    checkFile(dir, "AGENTS.md").filter((p) => /mapa/.test(p)),
    ["docs/guidelines/git.md no está en el mapa de lectura"],
  );
  fs.writeFileSync(path.join(dir, "AGENTS.md"), `${START}\n## Organización\n\n### Reglas\n\n- Una.\n${END}\n`);
  assert.match(checkFile(dir, "AGENTS.md").join("\n"), /falta el apartado "Qué leer según la tarea"/);
});

test("lectura: las guías tienen su índice, y el validador lo pide", () => {
  const dir = project("| Código | `docs/guidelines/coding.md` |\n");
  guide(dir, "coding.md");
  assert.deepEqual(checkAll(dir)["docs/guidelines/README.md"], ["falta el índice de la carpeta"]);
  guide(dir, "README.md", "# Guías\n\n| Guía | Aplica |\n|---|---|\n| [coding](coding.md) | Al escribir código |\n");
  assert.equal(checkAll(dir)["docs/guidelines/README.md"], undefined);
});

test("lectura: un hook anota al escribir una guía que pasa del tope", () => {
  const dir = project();
  const big = `# Código\n\n${"Una regla corta de relleno.\n\n".repeat(260)}`;
  guide(dir, "coding.md", big);
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", "post-tool.js")], {
    input: JSON.stringify({ session_id: "lectura-1", cwd: dir, tool_name: "Write", tool_input: { file_path: path.join(dir, "docs", "guidelines", "coding.md") } }),
    encoding: "utf8",
  }).stdout;
  assert.match(JSON.parse(out).hookSpecificOutput.additionalContext, /el tope es 6 KB/);
});

test("lectura: la plantilla, el repositorio y los ejemplos cumplen su propio mapa y sus topes", () => {
  const template = fs.readFileSync(path.join(ROOT, "assets", "templates", "AGENTS.md"), "utf8");
  const marks = fs.readFileSync(path.join(ROOT, "references", "files.md"), "utf8");
  assert.match(marks, /\{\{READING_MAP\}\}.*nivel orgánico.*alto riesgo/, "el mapa escala con ODD");
  assert.match(template, /^\{\{READING_MAP\}\}$/m);
  assert.ok(Buffer.byteLength(template) < 8 * 1024);
  for (const dir of [ROOT, ...fs.readdirSync(path.join(ROOT, "examples")).map((e) => path.join(ROOT, "examples", e))]) {
    const name = path.relative(ROOT, dir) || "(este repositorio)";
    assert.deepEqual(checkFile(dir, "AGENTS.md"), [], `${name}: AGENTS.md`);
    assert.match(fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8"), /^\| Un cambio solo de documentos \(nivel orgánico\)/m, `${name}: el mapa escala con ODD`);
    const guides = fs.readdirSync(path.join(dir, "docs", "guidelines"));
    for (const file of guides) assert.deepEqual(checkFile(dir, `docs/guidelines/${file}`), [], `${name}: ${file}`);
    assert.equal(checkAll(dir)["docs/guidelines/README.md"], undefined, `${name}: índice de guías`);
  }
  for (const file of fs.readdirSync(path.join(ROOT, "assets", "templates", "docs", "guidelines"))) {
    assert.ok(fs.statSync(path.join(ROOT, "assets", "templates", "docs", "guidelines", file)).size < 6 * 1024, `la plantilla ${file} pasa del tope`);
  }
});
