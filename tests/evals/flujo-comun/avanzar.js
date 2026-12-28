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

function commit(subject) {
  const git = (...args) => execFileSync("git", ["-c", "user.name=eval", "-c", "user.email=eval@example.invalid", "-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false", ...args]);
  git("add", "src", "tests");
  git("commit", "-q", "-m", subject);
}

const STATES = {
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
