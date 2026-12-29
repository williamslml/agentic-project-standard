// Las reglas de fluidez y de retomar (ADR 0028), en la plantilla y en sus copias. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..", "..");
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8").replace(/\r\n/g, "\n");
const examples = fs.readdirSync(path.join(ROOT, "examples")).map((name) => path.join("examples", name));
const PROJECTS = [path.join("assets", "templates"), "", ...examples];

test("lo que se puede averiguar no se pregunta, y lo que se pregunta se entiende solo", () => {
  for (const base of PROJECTS) {
    const text = read(base, "docs", "guidelines", "writing.md");
    assert.match(text, /que se entiende sin leer lo anterior, sola en la última línea/, base);
    assert.match(text, /no se pregunta: se decide y se dice\. Publicar, borrar o gastar no se decide así\./, base);
  }
});

test("fuera del mapa no se anuncia, y lo no resuelto no obliga a abrir un issue", () => {
  for (const base of PROJECTS) {
    const agents = read(base, "AGENTS.md");
    assert.match(agents, /se abre solo si la tarea lo pide, sin anunciarlo/, base);
    assert.match(agents, /El issue se abre solo si la persona lo pide/, base);
    assert.doesNotMatch(agents, /dilo antes de abrirlo|El resultado va en un issue/, base);
  }
});
