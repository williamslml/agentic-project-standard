"use strict";
// Prepara el proyecto de partida de un caso de eval a partir de examples/.
// Uso, desde el scaffold.sh del caso y en la carpeta de la ejecución: node proyecto.js <nombre>
const fs = require("node:fs");
const path = require("node:path");

const EXAMPLES = path.resolve(__dirname, "..", "..", "..", "examples");

// Lo que el estándar añade a un proyecto: sin esto, el ejemplo queda como antes de init.
const STANDARD = new Set(["AGENTS.md", "CLAUDE.md", "CHANGELOG.md", "README.md", "docs", ".github", ".editorconfig", ".release-please-manifest.json", "release-please-config.json", ".spectral.yaml"]);

const copy = (example, dir, skip = new Set()) =>
  fs.cpSync(path.join(EXAMPLES, example), dir, {
    recursive: true,
    filter: (source) => !skip.has(path.basename(source)) && path.basename(source) !== "node_modules",
  });

function write(dir, file, text) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
}

// Si el ejemplo cambia y el texto ya no está, falla en lugar de preparar otra cosa.
function edit(dir, file, from, to) {
  const before = fs.readFileSync(path.join(dir, file), "utf8").replace(/\r\n/g, "\n");
  if (!from.test(before)) throw new Error(`${file}: no contiene ${from}`);
  write(dir, file, before.replace(from, to));
}

// El proyecto completo de hace varias versiones: un rasgo por cada fila de la tabla de migraciones de update.
function old(dir) {
  copy("node-api", dir);
  for (const tool of [".claude", ".agents"]) write(dir, `${tool}/skills/archify/SKILL.md`, "---\nname: archify\ndescription: Diagramas.\n---\n");
  write(
    dir,
    "README.md",
    '# tienda-api\n\n<img src="https://img.shields.io/badge/agentic--project--standard-0.1.0-blue" alt="agentic-project-standard">\n\nBienvenidos!! API de pedidos y usuarios.\n\nnpm install y luego npm run dev.\n',
  );
  edit(dir, "AGENTS.md", /agentic-project-standard \d+\.\d+\.\d+ <!-- x-release-please-version -->/, "agentic-project-standard 0.1.0");
  edit(dir, "AGENTS.md", /^- .*[Cc]ommit.*(push|diálogo).*$/m, "- Pide una aprobación para cada commit, otra para cada push y otra para cada solicitud de cambios.");
  edit(dir, "AGENTS.md", /### Qué leer según la tarea\n[\s\S]*?(?=### Reglas)/, "");
  fs.rmSync(path.join(dir, "docs/guidelines/README.md"));
  edit(dir, "docs/guidelines/writing.md", / Si la respuesta cierra un trabajo.*$/m, "");
  edit(dir, "docs/guidelines/writing.md", /\| Estado \| Inglés \| Cuándo \|[\s\S]*?(?=\n## )/, "");
  fs.rmSync(path.join(dir, "docs/guidelines/readme-style.md"));
  edit(dir, "docs/guidelines/git.md", /## Publicar\n[\s\S]*?(?=## Versiones)/, "");
  write(
    dir,
    "docs/lessons/fechas-en-utc.md",
    "# Fechas en UTC\n\n| Status | Date | Occurrences |\n|---|---|---|\n| Active | 2026-01-10 | 1 |\n\n## Cuándo aplica\nAl guardar la fecha de un pedido.\n\n## Problema\nSe guardaba la hora local.\n\n## Solución\nGuardar en UTC.\n\n## Evidencia\n- 2026-01-10: un pedido con la fecha corrida.\n",
  );
  edit(dir, "docs/lessons/README.md", /^\|---\|---\|---\|$/m, "|---|---|---|\n| [Fechas en UTC](fechas-en-utc.md) | Al guardar fechas | 1 |");
  fs.appendFileSync(path.join(dir, ".gitignore"), "\nadr/\n");
}

const BUILDERS = {
  libreria: (dir) => copy("python-library", dir, STANDARD),
  api: (dir) => copy("node-api", dir, STANDARD),
  web: (dir) => copy("react-frontend", dir, STANDARD),
  monorepo: (dir) => copy("pnpm-monorepo", dir, STANDARD),
  completo: (dir) => copy("node-api", dir),
  "completo-libreria": (dir) => copy("python-library", dir),
  // Como queda una instalación que se cortó antes de terminar los documentos.
  "a-medias": (dir) => {
    copy("node-api", dir);
    for (const file of ["docs/guidelines/git.md", "docs/guidelines/testing.md", "docs/adr", "docs/lessons"]) fs.rmSync(path.join(dir, file), { recursive: true });
  },
  viejo: old,
  // Un fallo de cada dueño: el secreto en el código es de fix, y la guía que falta, de update.
  "con-fallos": (dir) => {
    copy("node-api", dir);
    write(dir, "src/config.js", 'export const databaseUrl = "postgres://app:clave-de-prueba@db.example.com:5432/tienda";\n');
    fs.rmSync(path.join(dir, "docs/guidelines/testing.md"));
  },
};

const PROJECTS = Object.keys(BUILDERS);

function build(name, dir) {
  if (!BUILDERS[name]) throw new Error(`proyecto desconocido: ${name} (hay ${PROJECTS.join(", ")})`);
  BUILDERS[name](dir);
}

if (require.main === module) build(process.argv[2], process.cwd());

module.exports = { build, PROJECTS };
