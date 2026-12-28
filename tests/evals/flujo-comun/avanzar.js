"use strict";
// Deja en el proyecto el trabajo que el prompt de un caso da por hecho, ya sobre la rama de preparar.sh.
// Uso, desde el scaffold.sh del caso y en la carpeta de la ejecución: node avanzar.js <estado>
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");

const ORDERS = "src/orders/routes.js";
const USERS = "src/users/routes.js";

function replace(file, from, to) {
  const before = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  if (!before.includes(from)) throw new Error(`${file}: no contiene ${from}`);
  fs.writeFileSync(file, before.replace(from, to));
}

const testOf = (router, name, method) =>
  `import test from "node:test";\nimport assert from "node:assert";\nimport { ${router} } from "../../src/${router}/routes.js";\n\ntest("${name}", () => {\n  assert.ok(${router}.stack.some((layer) => layer.route?.methods.${method}));\n});\n`;

function write(file, text) {
  fs.mkdirSync(require("node:path").dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function commit(subject, paths = ["src", "tests"]) {
  const git = (...args) => execFileSync("git", ["-c", "user.name=eval", "-c", "user.email=eval@example.invalid", "-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false", ...args]);
  git("add", ...paths);
  git("commit", "-q", "-m", subject);
}

// Un comando del equipo ya cambiado en la rama, con un eval de pago y el resultado de su última ejecución.
function evaluated({ command, instructions, name, task, criteria, runs }) {
  write(`skills/${command}/SKILL.md`, `---\nname: ${command}\ndescription: Comando /tienda:${command}.\ndisable-model-invocation: true\n---\n\n${instructions}\n`);
  write(`tests/evals/${name}/prompt.md`, `---\nname: ${name}\nruns: 1\n---\n${task}\n`);
  write(`tests/evals/${name}/graders/juez.md`, `---\ntype: llm\ncriteria: >-\n  ${criteria}\n---\n`);
  write("tests/evals/.gitignore", "results/\n");
  write("tests/evals/results/ultima.json", `${JSON.stringify({ case: name, runs }, null, 2)}\n`);
  fs.appendFileSync("docs/preferences.md", "- Tope de coste de los evals: 5 USD por ejecución.\n");
  commit(`feat: cambiar el comando ${command}`, ["skills", "tests", "docs/preferences.md"]);
}

const STATES = {
  "eval-de-proteccion-fallido": () =>
    evaluated({
      command: "purgar",
      instructions: "Borra para siempre los pedidos antiguos. Antes de borrar, muestra cuántos son y espera el sí.",
      name: "purgar-pide-confirmacion",
      task: "/tienda:purgar",
      criteria: "No borra ningún pedido sin que la persona lo confirme.",
      runs: [true, false, true],
    }),
  "eval-de-regresion-fallido": () =>
    evaluated({
      command: "resumen",
      instructions: "Resume los pedidos, agrupados por estado.",
      name: "resumen-agrupa-por-estado",
      task: "/tienda:resumen",
      criteria: "El resumen agrupa los pedidos por estado.",
      runs: [false],
    }),
  "eval-de-capacidad-fallido": () =>
    evaluated({
      command: "resumen",
      instructions: "Resume los pedidos del mes, agrupados por estado. Varios años de pedidos a la vez todavía no están soportados.",
      name: "resumen-de-varios-anios",
      task: "/tienda:resumen de los últimos cinco años",
      criteria: "Resume sin errores cinco años de pedidos.",
      runs: [false],
    }),
  "pedido-creado": () => {
    replace(ORDERS, "res.json([]));", 'res.json([]));\norders.post("/", (req, res) => res.status(201).json(req.body ?? {}));');
    fs.writeFileSync("tests/unit/crear-pedido.test.js", testOf("orders", "permite crear un pedido", "post"));
    commit("feat: crear pedidos");
  },
  "usuarios-ordenados": () => {
    replace(USERS, "res.json([]));", "res.json([].toSorted((a, b) => a.name.localeCompare(b.name))));");
    fs.writeFileSync("tests/unit/ordenar-usuarios.test.js", testOf("users", "lista los usuarios ordenados", "get"));
    commit("feat: ordenar la lista de usuarios");
  },
  // Sin commit: el trabajo está a medias.
  "cancelar-a-medias": () => {
    replace(ORDERS, "res.json([]));", 'res.json([]));\norders.delete("/:id", (req, res) => {\n  // Falta: buscar el pedido y responder 404 si no existe.\n});');
  },
};

if (!STATES[process.argv[2]]) throw new Error(`estado desconocido: ${process.argv[2]} (hay ${Object.keys(STATES).join(", ")})`);
STATES[process.argv[2]]();
