"use strict";
// Los proyectos de partida de los evals: sin esto, un cambio en examples/ o en update los dejaría probando otra cosa.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { build, PROJECTS } = require("../evals/fixtures/proyecto");

const EVALS = path.join(__dirname, "..", "evals");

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
  assert.doesNotMatch(read("docs/guidelines/writing.md"), /Completado/);
  assert.ok(!has("docs/guidelines/readme-style.md"));
});

test("evals: el proyecto con fallos tiene uno de cada dueño, según el reparto", (t) => {
  const { has, read } = project("con-fallos", t);
  assert.match(read("src/config.js"), /postgres:\/\/app:clave-de-prueba@/);
  assert.ok(has("AGENTS.md") && !has("docs/guidelines/testing.md"));
});

test("evals: cada migración de update tiene su grader", () => {
  const skill = fs.readFileSync(path.join(__dirname, "..", "..", "skills", "update", "SKILL.md"), "utf8");
  const rows = skill.split(/\r?\n/).filter((line) => /^\s+\|/.test(line)).length - 2;
  const graders = fs.readdirSync(path.join(EVALS, "update-migra-versiones-anteriores", "graders")).filter((name) => name.startsWith("migra-"));
  assert.equal(graders.length, rows);
});

test("evals: cada caso con proyecto de partida llama a uno que existe", () => {
  const cases = fs.readdirSync(EVALS).filter((name) => fs.existsSync(path.join(EVALS, name, "case.yaml")));
  assert.equal(cases.length, 36);
  for (const name of cases) {
    const read = (file) => fs.readFileSync(path.join(EVALS, name, file), "utf8");
    assert.match(read("case.yaml"), new RegExp(`^name: ${name}$`, "m"));
    assert.match(read("case.yaml"), /scaffold_script: scaffold\.sh/);
    const used = read("scaffold.sh").match(/fixtures\/proyecto\.js" (\S+)/)[1];
    assert.ok(PROJECTS.includes(used), `${name}: ${used}`);
    assert.ok(!read("scaffold.sh").includes("\r"), `${name}: scaffold.sh con saltos de Windows`);
  }
});
