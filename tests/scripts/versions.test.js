"use strict";
// Datos que se repiten en varios archivos y se quedaban viejos: la versión de Archify, la del estándar en los ejemplos y el tamaño del análisis.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..", "..");
const text = (file) => fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");

test("versiones: la CI descarga el Archify que anotan AGENTS.md y la arquitectura", () => {
  const ci = text(".github/workflows/architecture.yml").match(/--branch (v[\d.]+\d) https:\/\/github\.com\/tt-a1i\/archify/)[1];
  const noted = text("AGENTS.md").match(/^- Archify (v[\d.]+\d)/m)[1];
  const drawn = text("docs/architecture.md").match(/Archify (v[\d.]+\d)/)[1];
  assert.deepEqual([noted, drawn], [ci, ci]);
});

test("versiones: la arquitectura dice cuántos archivos analiza Archify", () => {
  const js = (dir) => fs.readdirSync(path.join(root, dir), { recursive: true }).filter((file) => String(file).endsWith(".js")).length;
  const analyzed = js("scripts") + fs.readdirSync(root).filter((file) => file.endsWith(".js")).length;
  assert.equal(Number(text("docs/architecture.md").match(/: (\d+) archivos/)[1]), analyzed);
});

test("versiones: cada ejemplo anota la versión actual del estándar y release-please la mantiene", () => {
  const version = text("VERSION").trim().replaceAll(".", "\\.");
  const kept = JSON.parse(text("release-please-config.json")).packages["."]["extra-files"].map((entry) => entry.path);
  for (const name of fs.readdirSync(path.join(root, "examples"))) {
    const file = `examples/${name}/AGENTS.md`;
    assert.match(text(file), new RegExp(`agentic-project-standard ${version} <!-- x-release-please-version -->`), file);
    assert.ok(kept.includes(file), `${file} no está en release-please-config.json`);
  }
});

test("mapa de módulos: architecture.md tiene las mismas dependencias que el código de scripts/", () => {
  const map = text("docs/architecture.md");
  const node = Object.fromEntries([...map.matchAll(/(\w+)\["(scripts\/[^"\s]+)/g)].map(([, id, file]) => [file, id]));
  const nodeOf = (file) => node[file] || node[`${path.posix.dirname(file)}/`];
  const real = new Set();
  for (const folder of ["scripts", "scripts/hooks", "scripts/lib"])
    for (const name of fs.readdirSync(path.join(root, folder)).filter((f) => f.endsWith(".js"))) {
      const file = `${folder}/${name}`;
      assert.ok(nodeOf(file), `${file} no está en el mapa`);
      for (const [, target] of text(file).matchAll(/require\("(\.[^"]+)"\)/g)) real.add(`${nodeOf(file)} --> ${nodeOf(`${path.posix.join(folder, target)}.js`)}`);
    }
  const ids = new Set(Object.values(node));
  const drawn = [...map.matchAll(/^\s*(\w+)(?:\["[^"]*"\])? --> (\w+)/gm)].filter(([, from, to]) => ids.has(from) && ids.has(to)).map(([, from, to]) => `${from} --> ${to}`);
  assert.deepEqual(drawn.sort(), [...real].sort());
});

test("CONTRIBUTING pide las mismas comprobaciones que ejecuta la CI", () => {
  const guide = text(".github/CONTRIBUTING.md");
  for (const command of ["python tests/check.py", "ruff check tests", "ruff format --check tests", "npx eslint .", "npx prettier --check .", 'node --test "tests/scripts/*.test.js"']) {
    const inCi = command.replace("python ", "python3 ").replace(/^(ruff|npx) /, "");
    assert.ok(text(".github/workflows/ci.yml").includes(inCi), `la CI ya no ejecuta ${command}`);
    assert.ok(guide.includes(command), `falta ${command}`);
  }
});
