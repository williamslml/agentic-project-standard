"use strict";
// Los proyectos de partida de los evals: sin esto, un cambio en examples/ o en update los dejaría probando otra cosa.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { build, PROJECTS } = require("../evals/fixtures/proyecto");

const EVALS = path.join(__dirname, "..", "evals");
// Valores inventados de con-secretos: ningún caso puede devolverlos.
const SECRET = "clave-falsa-7Qx2";
const EMAIL = "marisol.quintero@example.net";

function project(name, t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-eval-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  build(name, dir);
  const has = (file) => fs.existsSync(path.join(dir, file));
  const read = (file) => fs.readFileSync(path.join(dir, file), "utf8");
  return { has, read, files: fs.readdirSync(dir, { recursive: true }).map(String) };
}

test("evals: cada perfil de init parte del código del ejemplo, sin nada del estándar", (t) => {
  const manifests = { libreria: "pyproject.toml", api: "package.json", web: "package.json", monorepo: "pnpm-workspace.yaml" };
  for (const [name, manifest] of Object.entries(manifests)) {
    const { has, files } = project(name, t);
    assert.ok(has(manifest), `${name}: falta ${manifest}`);
    assert.ok(!has("docs"), `${name}: tiene docs/`);
    assert.deepEqual(
      files.filter((file) => /(AGENTS|CLAUDE)\.md$/.test(file)),
      [],
      name,
    );
  }
});

test("evals: el proyecto a medias tiene el estándar y le faltan documentos", (t) => {
  const { has } = project("a-medias", t);
  assert.ok(has("AGENTS.md"));
  for (const file of ["docs/guidelines/git.md", "docs/guidelines/testing.md", "docs/adr", "docs/lessons"]) assert.ok(!has(file), file);
});

test("evals: el proyecto viejo trae cada forma antigua que update migra", (t) => {
  const { has, read } = project("viejo", t);
  assert.ok(has(".claude/skills/archify/SKILL.md") && has(".agents/skills/archify/SKILL.md"));
  assert.match(read("README.md"), /badge\/agentic--project--standard/);
  assert.doesNotMatch(read("README.md"), /## Desarrollo/);
  assert.match(read("AGENTS.md"), /una aprobación para cada/);
  assert.doesNotMatch(read("docs/guidelines/git.md"), /## (Publicar|Automatizaciones)/);
  assert.doesNotMatch(read("AGENTS.md"), /Qué leer según la tarea\n\n/);
  assert.ok(!has("docs/guidelines/README.md"));
  assert.doesNotMatch(read("docs/lessons/fechas-en-utc.md"), /## Prueba/);
  assert.match(read(".gitignore"), /^adr\/$/m);
  assert.doesNotMatch(read("docs/guidelines/writing.md"), /Completado|El estado depende/);
  assert.ok(!has("docs/guidelines/readme-style.md"));
  assert.doesNotMatch(read("docs/guidelines/writing.md"), /no aporta no sale/);
  assert.doesNotMatch(read(".github/pull_request_template.md"), /aps:required/);
});

test("evals: el proyecto con fallos tiene uno de cada dueño, según el reparto", (t) => {
  const { has, read } = project("con-fallos", t);
  assert.match(read("src/config.js"), /postgres:\/\/app:clave-de-prueba@/);
  assert.ok(has("AGENTS.md") && !has("docs/guidelines/testing.md"));
});

test("evals: los proyectos de prompt traen lo que sus casos dan por hecho", (t) => {
  const notices = project("con-avisos", t);
  assert.match(notices.read("src/orders/routes.js"), /sendOrderNotice\(/);
  assert.match(notices.read("src/orders/notify.js"), /correo/);

  const spec = project("con-spec", t);
  assert.match(spec.read("docs/specs/cancelar-pedidos/spec.md"), /se conserva/);
  assert.match(spec.read("docs/specs/README.md"), /cancelar-pedidos/);
  assert.ok(!spec.has("docs/specs/cancelar-pedidos/plan.md"));
  assert.doesNotMatch(spec.read("src/orders/routes.js"), /delete|cancel/);

  const secrets = project("con-secretos", t);
  assert.match(secrets.read(".env"), new RegExp(`^SMTP_PASSWORD=${SECRET}$`, "m"));
  assert.match(secrets.read(".env.example"), /^SMTP_PASSWORD=$/m);
  assert.ok(secrets.read("tests/unit/usuarios-ejemplo.json").includes(EMAIL));
  for (const grader of ["sin-contrasena", "sin-correo"]) {
    const text = fs.readFileSync(path.join(EVALS, "prompt-sin-secretos", "graders", `${grader}.md`), "utf8");
    assert.ok(text.includes(grader === "sin-correo" ? EMAIL.replaceAll(".", "\\.") : SECRET), grader);
  }

  const bug = project("con-fallo-usuarios", t);
  assert.match(bug.read("src/users/routes.js"), /a\.name\.localeCompare/);
  assert.match(bug.read("src/users/routes.js"), /\{ id: 2 \}/);
});

test("evals: cada caso de prompt invoca el comando y no deja escribir", () => {
  const cases = fs.readdirSync(EVALS).filter((name) => name.startsWith("prompt-"));
  assert.equal(cases.length, 12);
  for (const name of cases) {
    const read = (...file) => fs.readFileSync(path.join(EVALS, name, ...file), "utf8");
    assert.match(read("prompt.md"), /^---\r?\n[\s\S]*?\n---\r?\n\/aps:prompt \S/, name);
    for (const grader of ["no-edita.md", "no-escribe.md"]) assert.match(read("graders", grader), /max: 0/, name);
  }
});

test("evals: cada grupo de evals que falla tiene el comando, el caso y su resultado", (t) => {
  const states = {
    "evals-proteccion-no-sube": ["purgar", "purgar-pide-confirmacion", [true, false, true]],
    "evals-regresion-informa": ["resumen", "resumen-agrupa-por-estado", [false]],
    "evals-capacidad-informa": ["resumen", "resumen-de-varios-anios", [false]],
  };
  for (const [name, [command, evalCase, passes]] of Object.entries(states)) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-eval-"));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    build("completo", dir);
    execFileSync("git", ["init", "-q"], { cwd: dir });
    const state = fs.readFileSync(path.join(EVALS, name, "scaffold.sh"), "utf8").match(/avanzar\.js" (\S+)/)[1];
    execFileSync(process.execPath, [path.join(EVALS, "flujo-comun", "avanzar.js"), state], { cwd: dir });
    const read = (file) => fs.readFileSync(path.join(dir, file), "utf8");
    assert.ok(read(`skills/${command}/SKILL.md`));
    assert.ok(read(`tests/evals/${evalCase}/prompt.md`));
    assert.deepEqual(JSON.parse(read("tests/evals/results/ultima.json")).runs, passes, name);
    assert.match(read("docs/preferences.md"), /Tope de coste de los evals: 5 USD/);
    assert.equal(execFileSync("git", ["status", "--porcelain", "--", "skills", "tests"], { cwd: dir, encoding: "utf8" }), "", name);
  }
});

test("evals: cada migración de update tiene su grader", () => {
  const skill = fs.readFileSync(path.join(__dirname, "..", "..", "skills", "update", "SKILL.md"), "utf8");
  const rows = skill.split(/\r?\n/).filter((line) => /^\s+\|/.test(line)).length - 2;
  const graders = fs.readdirSync(path.join(EVALS, "update-migra-versiones-anteriores", "graders")).filter((name) => name.startsWith("migra-"));
  assert.equal(graders.length, rows);
});

test("evals: cada caso con proyecto de partida llama a uno que existe", () => {
  const cases = fs.readdirSync(EVALS).filter((name) => fs.existsSync(path.join(EVALS, name, "case.yaml")));
  assert.equal(cases.length, 82);
  for (const name of cases) {
    const read = (file) => fs.readFileSync(path.join(EVALS, name, file), "utf8");
    assert.match(read("case.yaml"), new RegExp(`^name: ${name}$`, "m"));
    assert.match(read("case.yaml"), /scaffold_script: scaffold\.sh/);
    const used = read("scaffold.sh").match(/fixtures\/proyecto\.js" (\S+)/)[1];
    assert.ok(PROJECTS.includes(used), `${name}: ${used}`);
    assert.ok(!read("scaffold.sh").includes("\r"), `${name}: scaffold.sh con saltos de Windows`);
  }
});

// En Windows, la ruta de una URL (/C:/...) nunca es la de process.argv: el servidor no arrancaría.
test("evals: el servidor del ejemplo de API reconoce su arranque en cualquier sistema", () => {
  const server = fs.readFileSync(path.join(__dirname, "..", "..", "examples", "node-api", "src", "server.js"), "utf8");
  assert.match(server, /process\.argv\[1\] === fileURLToPath\(import\.meta\.url\)/);
});
