#!/usr/bin/env node
// Comprueba lo que la skill crea en un proyecto, sin cambiar nada.
// Uso: node validate.js [parte|todo] [carpeta del proyecto]
// La parte es una del registro (references/parts.md), por cualquiera de sus nombres: readme, runbooks, deploy, gitignore…
// Sale con 1 si hay algo que corregir, y lo lista; con 2 si no conoce la parte.

const path = require("node:path");
const { checkAll, checkPart, measures, checkRoot, checkGitignore, checkHookErrors, readmeWarnings, wordingWarnings, documents, read } = require("./lib/standard");
const { parts, findPart } = require("./lib/parts");
const { checkTools } = require("./lib/tools");
const { useLanguage, say } = require("./lib/language");

const [part = "todo", folder = "."] = process.argv.slice(2);
const dir = path.resolve(folder);
useLanguage({ dir });

// Las partes que no se miden como un archivo cualquiera; el resto, con las comprobaciones de sus rutas.
const special = {
  raíz: () => ({ "(raíz)": checkRoot(dir) }),
  gitignore: () => ({ ".gitignore": checkGitignore(dir) }),
  hooks: () => ({ "hooks (aps-hooks/errores.log)": checkHookErrors() }),
  herramientas: () => ({ herramientas: checkTools(dir) }),
};
const all = () => ({ ...checkAll(dir), ".gitignore": checkGitignore(dir), herramientas: checkTools(dir), "hooks (aps-hooks/errores.log)": checkHookErrors() });

const wanted = part === "todo" || part === "all" ? null : findPart(part);
if (part !== "todo" && part !== "all" && !wanted) {
  const names = ["todo", ...parts().map(({ name }) => name)].join(", ");
  console.error(say(`Parte desconocida: ${part}. Usa ${names}.`, `Unknown part: ${part}. Use ${names}.`));
  process.exit(2);
}

const checked = !wanted ? all() : special[wanted.part.name] ? special[wanted.part.name]() : checkPart(dir, wanted.routes);
if (checked === null) {
  // Falta la parte entera, o solo el archivo que se pidió de ella.
  const asked = wanted.routes.join(", ");
  const missing = wanted.routes === wanted.part.routes ? `${wanted.part.name} (${asked})` : asked;
  console.log(say(`El proyecto no tiene ${missing}.`, `The project has no ${missing}.`));
  process.exit(0);
}
if (wanted && !special[wanted.part.name] && !Object.keys(checked).length && !wanted.routes.some(measures)) {
  console.log(
    say(
      `De ${wanted.part.name} (${wanted.routes.join(", ")}) no se mide nada: se revisa con /aps:audit ${wanted.part.name}.`,
      `Nothing is measured about ${wanted.part.name} (${wanted.routes.join(", ")}): it is reviewed with /aps:audit ${wanted.part.name}.`,
    ),
  );
  process.exit(0);
}

// Los avisos no bloquean: se listan y el código de salida no cambia.
const readme = !wanted || wanted.routes.some((route) => route.toLowerCase() === "readme.md") ? read(path.join(dir, "README.md")) : null;
const warnings = new Map(readme === null ? [] : [["README.md", readmeWarnings(readme, dir)]]);
// La redacción, en cada documento de lo que se pidió.
const within = (file) => !wanted || wanted.routes.some((route) => (route.endsWith("/") ? file.startsWith(route) : file.toLowerCase() === route.toLowerCase()));
for (const file of documents(dir).filter(within)) {
  const text = file.endsWith(".md") ? read(path.join(dir, file)) : null;
  if (text !== null) warnings.set(file, [...(warnings.get(file) || []), ...wordingWarnings(text)]);
}
const warn = () => {
  const listed = [...warnings].filter(([, list]) => list.length).map(([file, list]) => `${file}:\n${list.map((w) => `  - ${w}`).join("\n")}`);
  if (listed.length) console.log(`${say("Avisos (no bloquean):", "Warnings (not blocking):")}\n${listed.join("\n")}`);
};

const found = Object.entries(checked).filter(([, problems]) => problems.length);
if (!found.length) {
  console.log(say("Todo correcto.", "All good."));
  warn();
  process.exit(0);
}
for (const [file, problems] of found) {
  console.log(`${file}:`);
  for (const p of problems) console.log(`  - ${p}`);
}
warn();
process.exit(1);
