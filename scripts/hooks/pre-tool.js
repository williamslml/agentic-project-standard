#!/usr/bin/env node
// PreToolUse: bloquea, antes de que ocurra, lo que rompe una regla del estándar.
// - En un proyecto con el estándar, siempre: las reglas de Git (git.md) y el mapa de la raíz.
// - Mientras /aps: lo aplica, además: no se toca el código, no se ejecuta el proyecto y no se sube nada.
// En proyectos sin el estándar, y fuera de /aps:, no hace nada.

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { input, loadState, deny } = require("../lib/hook");
const { hasStandard, ignored } = require("../lib/standard");

const data = input();
const cwd = data.cwd || process.cwd();
const state = loadState(data.session_id);
const aps = Boolean(state.aps);
if (!aps && !hasStandard(cwd)) process.exit(0);

const ROOT_DOCS = new Set(["README.md", "AGENTS.md", "CLAUDE.md", "CHANGELOG.md"]);
const AFFIRM = /^\s*(s[ií]|ok|okay|dale|de acuerdo|adelante|hazlo|hazl[oa]s|claro|perfecto|va|listo|yes|y|go)(?=[\s,.!;:]|$)/i;
const ACTIONS = [
  { run: /\bgit\b[^\n]*?\bcommit\b/, asked: /\bcommit/i, label: "el commit", upload: true },
  { run: /\bgit\b[^\n]*?\bpush\b/, asked: /\b(push|sub[eoi]r?|s[uú]bel[oa]s?|sube)\b/i, label: "el push", upload: true },
  { run: /\bgh\s+pr\s+create\b/, asked: /(solicitud|pull request|\bpr\b)/i, label: "abrir la solicitud de cambios", upload: true },
  { run: /\bgh\s+pr\s+merge\b/, asked: /\b(merge|mergea\w*|fusiona\w*)/i, label: "el merge", upload: true },
];
const AI_SIGNATURE = /(Co-Authored-By:[^\n]*(Claude|Anthropic|Codex|OpenAI|GPT|Copilot|noreply@anthropic)|Generated with \[?(Claude|Codex))/i;
const COMMIT_FORMAT = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([^)]+\))?!?: \S/;
const PROJECT_RUN =
  /\b(npm|pnpm|yarn|bun)\s+(install|i|add|ci|run|test|start|build|exec)\b|\b(npx|bunx)\s|\b(pip3?|poetry|uv|pipenv)\s+(install|add|sync|run)\b|\b(cargo|go|mvn|gradle|dotnet)\s+(build|run|test|install|get|add)\b|^(make|task)\b|\bcomposer\s+(install|require)\b|\bbundle\s+(install|exec)\b/;
const CODE_FILE =
  /\.(js|mjs|cjs|ts|tsx|jsx|py|go|rs|java|kt|kts|rb|php|cs|c|cc|cpp|h|hpp|swift|sh|bash|ps1|sql|vue|svelte)$|(^|\/)(package\.json|pyproject\.toml|go\.mod|Cargo\.toml|pom\.xml|build\.gradle(\.kts)?|composer\.json|Gemfile|Makefile|Taskfile\.ya?ml|Dockerfile|compose\.ya?ml|docker-compose\.ya?ml)$/;

function approved(action) {
  const prompt = state.prompt || "";
  if (action.asked.test(prompt)) return true;
  return AFFIRM.test(prompt) && action.asked.test(state.prevAssistant || "");
}

function branch() {
  try {
    return execFileSync("git", ["symbolic-ref", "--short", "HEAD"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

// El texto del mensaje de un commit o de una solicitud: -m, --body o el archivo de -F / --body-file.
function messageText(segment) {
  const parts = [];
  for (const m of segment.matchAll(/(?:-m|--message|--body|--title|--subject)\s+("([^"]*)"|'([^']*)')/g)) parts.push(m[2] ?? m[3]);
  const file = segment.match(/(?:-F|--file|--body-file)\s+("([^"]+)"|'([^']+)'|(\S+))/);
  if (file) {
    const name = file[2] || file[3] || file[4];
    if (name !== "-") {
      try {
        parts.push(fs.readFileSync(path.resolve(cwd, name), "utf8"));
      } catch {
        // Un archivo que no se puede leer no se comprueba.
      }
    }
  }
  return parts.join("\n");
}

function checkCommand(command) {
  const segments = command.split(/&&|\|\||;|\n/).map((s) => s.trim());
  if (segments.some((s) => ACTIONS.some((a) => a.run.test(s))) && AI_SIGNATURE.test(command)) {
    deny("Sin firmas de asistentes de IA en commits ni en solicitudes (Co-Authored-By de un modelo, Generated with…). Quítala y vuelve a intentarlo.");
  }
  for (const s of segments) {
    if (aps && PROJECT_RUN.test(s)) {
      deny(`Mientras se aplica el estándar no se ejecuta nada del proyecto ni se instalan dependencias (regla 2). Propón "${s}" en el resumen, en Pendiente.`);
    }
    const move = s.match(/\bgit\s+mv\s+(?:-\S+\s+)*("[^"]+"|\S+)\s+("[^"]+"|\S+)\s*$/);
    if (move) {
      const target = move[2].replace(/"/g, "");
      if (ignored(cwd, target)) deny(`Git ignora ${target}: el documento movido no se subiría. Ajusta antes la línea del .gitignore que lo cubre (git check-ignore -v ${target}).`);
    }
    if (/\bgit\s+add\s+(\.|-A|--all)(\s|$)/.test(s)) deny("Añade rutas concretas, nunca git add . ni git add -A (git.md, Commits).");
    const action = ACTIONS.find((a) => a.run.test(s));
    if (!action) continue;
    if (aps) deny("Los comandos /aps: no hacen commits, push ni solicitudes de cambios (regla 4). Di en el resumen que revise los cambios con git status.");
    if (!approved(action)) {
      deny(`Falta la aprobación de la persona para ${action.label}. Muestra qué cambió y propón en una sola pregunta el commit, el push y la solicitud, nombrando cada uno; el merge, aparte (git.md, Merge).`);
    }
    if (/\bpush\b/.test(s) && /(--force\b|--force-with-lease|\s-f\b)/.test(s)) deny("No se reescribe la historia publicada: nada de push --force (git.md, Merge).");
    if (/--no-verify\b/.test(s)) deny("No se saltan los hooks del repositorio (--no-verify).");
    const text = messageText(s);
    if (AI_SIGNATURE.test(text)) deny("El mensaje lleva una firma de asistente de IA. Quítala y vuelve a intentarlo.");
    if (/\bcommit\b/.test(s) && /\bgit\b/.test(s)) {
      const current = branch();
      if (["main", "master"].includes(current)) deny(`Estás en ${current}. Todo cambio empieza en su rama: crea una (git switch -c <tipo>/<descripción>) y haz el commit allí.`);
      const subject = text.split("\n").find((l) => l.trim());
      if (subject && !/^Merge /.test(subject)) {
        if (!COMMIT_FORMAT.test(subject)) deny(`El asunto "${subject}" no sigue Conventional Commits: <tipo>(<ámbito>): <asunto> (git.md, Commits).`);
        if (subject.length >= 72) deny(`El asunto tiene ${subject.length} caracteres; deben ser menos de 72 (git.md, Commits).`);
      }
    }
  }
}

function checkWrite(file) {
  const rel = path.relative(cwd, path.resolve(cwd, file)).split(path.sep).join("/");
  if (rel.startsWith("..") || path.isAbsolute(rel)) return;
  if (!rel.includes("/") && rel.toLowerCase().endsWith(".md") && !ROOT_DOCS.has(rel) && !fs.existsSync(path.join(cwd, rel))) {
    deny(`En la raíz solo van README.md, AGENTS.md, CLAUDE.md y CHANGELOG.md. ${rel} va en su sitio del mapa (docs/) o, si es un borrador, en la carpeta temporal del sistema.`);
  }
  if (aps && !/^\.(claude|agents)\/skills\//.test(rel) && CODE_FILE.test(rel)) {
    deny(`Mientras se aplica el estándar no se toca el código ni los archivos que se ejecutan (regla 2): ${rel}. Propón el cambio en el resumen, en Pendiente.`);
  }
}

const tool = data.tool_name;
const args = data.tool_input || {};
if (tool === "Bash" || tool === "PowerShell") checkCommand(String(args.command || ""));
if (["Write", "Edit", "MultiEdit"].includes(tool) && args.file_path) checkWrite(args.file_path);
