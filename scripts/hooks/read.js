#!/usr/bin/env node
// PreToolUse de Read, Glob y Grep: avisa, sin bloquear, de una lectura costosa que el mapa de lectura de AGENTS.md no nombra
// (node_modules, lockfiles, dist/, examples/ o un archivo enorme). Solo en un proyecto con el apartado "Qué leer según la tarea".
// Aparte, y en cualquier proyecto, un comando /aps: reservado no lee archivos con secretos: ahí sí bloquea.

const fs = require("node:fs");
const path = require("node:path");
const { main, input, loadState, commandOf, deny } = require("../lib/hook");
const { hasStandard } = require("../lib/standard");
const { secretTool } = require("../lib/secrets");
const { useLanguage, say } = require("../lib/language");

const FOLDERS = /(^|\/)(node_modules|dist|build|\.next|\.venv|vendor|coverage|examples)(\/|$)/;
const LOCKFILE = /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|uv\.lock|poetry\.lock|Cargo\.lock|go\.sum|composer\.lock|Gemfile\.lock)$/;
const MAX_BYTES = 200 * 1024;

main(() => {
  const data = input();
  const cwd = data.cwd || process.cwd();
  const state = loadState(data.session_id);
  const args = data.tool_input || {};
  // Glob solo lista nombres.
  if (state.aps && commandOf(state.aps).reserved && data.tool_name !== "Glob") {
    useLanguage({ dir: cwd, prompt: state.prompt });
    const secret = secretTool(data.tool_name, args, cwd);
    if (secret) deny(secret);
  }
  if (!hasStandard(cwd)) return;
  useLanguage({ dir: cwd, prompt: state.prompt });
  let agents;
  try {
    agents = fs.readFileSync(path.join(cwd, "AGENTS.md"), "utf8");
  } catch {
    return;
  }
  const map = (agents.match(/^### Qué leer según la tarea\r?\n([\s\S]*?)(?=^### |<!-- agentic-project-standard:end -->)/m) || [])[1];
  if (map === undefined) return;

  const target = args.file_path || args.path || "";
  const rel = target ? path.relative(cwd, path.resolve(cwd, target)).split(path.sep).join("/") : "";
  if (!rel || rel.startsWith("..") || map.includes(rel) || map.includes(rel.split("/")[0] + "/")) return;

  let why = "";
  const folder = rel.match(FOLDERS);
  if (folder) why = say(`está en ${folder[2]}/`, `is in ${folder[2]}/`);
  else if (LOCKFILE.test(rel)) why = say("es un lockfile", "is a lockfile");
  else if (data.tool_name === "Read" && !args.limit) {
    try {
      const size = fs.statSync(path.resolve(cwd, target)).size;
      if (size > MAX_BYTES) why = say(`pesa ${Math.round(size / 1024)} KB`, `is ${Math.round(size / 1024)} KB`);
    } catch {
      return;
    }
  }
  if (!why) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        additionalContext: say(
          `Fuera del mapa de lectura: ${rel} ${why}. Si no lo necesitas para la tarea, evítalo; si lo necesitas, dilo antes de abrirlo (AGENTS.md, Qué leer según la tarea).`,
          `Outside the reading map: ${rel} ${why}. If you do not need it for the task, avoid it; if you do, say so before opening it (AGENTS.md, Qué leer según la tarea).`,
        ),
      },
    }),
  );
});
