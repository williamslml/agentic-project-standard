#!/usr/bin/env node
// PreToolUse: mientras se ejecuta un comando /aps:, bloquea antes de que ocurra lo que rompe una regla del estándar.
// Fuera de los comandos /aps: no hace nada.

const fs = require("node:fs");
const path = require("node:path");
const { input, loadState, deny } = require("../lib/hook");

const data = input();
if (!loadState(data.session_id).aps) process.exit(0);
const cwd = data.cwd || process.cwd();

const ROOT_DOCS = new Set(["README.md", "AGENTS.md", "CLAUDE.md", "CHANGELOG.md"]);
const GIT_UPLOAD = /\bgit\b[^\n]*?\b(commit|push)\b|\bgh\s+pr\s+(create|merge)\b/;
const PROJECT_RUN =
  /\b(npm|pnpm|yarn|bun)\s+(install|i|add|ci|run|test|start|build|exec)\b|\b(npx|bunx)\s|\b(pip3?|poetry|uv|pipenv)\s+(install|add|sync|run)\b|\b(cargo|go|mvn|gradle|dotnet)\s+(build|run|test|install|get|add)\b|^(make|task)\b|\bcomposer\s+(install|require)\b|\bbundle\s+(install|exec)\b/;
const CODE_FILE =
  /\.(js|mjs|cjs|ts|tsx|jsx|py|go|rs|java|kt|kts|rb|php|cs|c|cc|cpp|h|hpp|swift|sh|bash|ps1|sql|vue|svelte)$|(^|\/)(package\.json|pyproject\.toml|go\.mod|Cargo\.toml|pom\.xml|build\.gradle(\.kts)?|composer\.json|Gemfile|Makefile|Taskfile\.ya?ml|Dockerfile|compose\.ya?ml|docker-compose\.ya?ml)$/;

function checkCommand(command) {
  for (const segment of command.split(/&&|\|\||;|\n/)) {
    const s = segment.trim();
    if (GIT_UPLOAD.test(s)) {
      deny("Los comandos /aps: no hacen commits, push ni solicitudes de cambios (regla 4). Di en el resumen que revise los cambios con git status.");
    }
    if (PROJECT_RUN.test(s)) {
      deny(`Mientras se aplica el estándar no se ejecuta nada del proyecto ni se instalan dependencias (regla 2). Propón "${s}" en el resumen, en Pendiente.`);
    }
  }
}

function checkWrite(file) {
  const rel = path.relative(cwd, path.resolve(cwd, file)).split(path.sep).join("/");
  if (rel.startsWith("..") || path.isAbsolute(rel)) return;
  if (!rel.includes("/") && rel.toLowerCase().endsWith(".md") && !ROOT_DOCS.has(rel) && !fs.existsSync(path.join(cwd, rel))) {
    deny(`En la raíz solo van README.md, AGENTS.md, CLAUDE.md y CHANGELOG.md. ${rel} va en su sitio del mapa (docs/) o, si es un borrador, en la carpeta temporal del sistema.`);
  }
  if (!/^\.(claude|agents)\/skills\//.test(rel) && CODE_FILE.test(rel)) {
    deny(`Mientras se aplica el estándar no se toca el código ni los archivos que se ejecutan (regla 2): ${rel}. Propón el cambio en el resumen, en Pendiente.`);
  }
}

const tool = data.tool_name;
const args = data.tool_input || {};
if (tool === "Bash" || tool === "PowerShell") checkCommand(String(args.command || ""));
if (["Write", "Edit", "MultiEdit"].includes(tool) && args.file_path) checkWrite(args.file_path);
