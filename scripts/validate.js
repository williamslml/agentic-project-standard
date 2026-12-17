#!/usr/bin/env node
// Comprueba lo que la skill crea en un proyecto, sin cambiar nada.
// Uso: node validate.js [readme|agents|raiz|gitignore|hooks|herramientas|todo] [carpeta del proyecto]
// Sale con 1 si hay algo que corregir, y lo lista.

const path = require("node:path");
const { checkAll, checkFile, checkRoot, checkGitignore, checkHookErrors } = require("./lib/standard");
const { checkTools } = require("./lib/tools");

const [part = "todo", folder = "."] = process.argv.slice(2);
const dir = path.resolve(folder);

const checks = {
  readme: () => ({ "README.md": checkFile(dir, "README.md") }),
  agents: () => ({ "AGENTS.md": checkFile(dir, "AGENTS.md") }),
  raiz: () => ({ "(raíz)": checkRoot(dir) }),
  gitignore: () => ({ ".gitignore": checkGitignore(dir) }),
  hooks: () => ({ "hooks (aps-hooks/errores.log)": checkHookErrors() }),
  herramientas: () => ({ herramientas: checkTools(dir) }),
  todo: () => ({ ...checkAll(dir), ".gitignore": checkGitignore(dir), herramientas: checkTools(dir), "hooks (aps-hooks/errores.log)": checkHookErrors() }),
};

if (!checks[part]) {
  console.error(`Parte desconocida: ${part}. Usa ${Object.keys(checks).join(", ")}.`);
  process.exit(2);
}

const found = Object.entries(checks[part]()).filter(([, problems]) => problems.length);
if (!found.length) {
  console.log("Todo correcto.");
  process.exit(0);
}
for (const [file, problems] of found) {
  console.log(`${file}:`);
  for (const p of problems) console.log(`  - ${p}`);
}
process.exit(1);
