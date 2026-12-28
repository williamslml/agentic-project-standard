// Lo que comparten los hooks: leer la entrada, guardar el estado de la sesión, responder a Claude Code
// y no romper nunca la sesión por un fallo propio.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const DIR = path.join(os.tmpdir(), "aps-hooks");
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

// Cada comando /aps: y su contrato. Un comando nuevo es una fila aquí: los hooks no nombran comandos por su cuenta.
//   enters  → el paso con el que empieza: "plan" (nada cambia hasta el sí de la persona) o "lectura" (nunca se escribe).
//   issues  → tras el sí a su informe, puede abrir los issues que ofreció; otra respuesta lo cierra.
//   frees   → tras el sí a su plan, el comando se cierra: siguen las reglas normales del proyecto, que sí tocan el código.
//   linter  → su plan nombra el linter que le falta al proyecto.
//   summary → su resumen dice que no hubo commits y termina con Siguiente.
//   score   → su informe empieza con la puntuación.
const COMMANDS = {
  init: { enters: "plan", linter: true, summary: true },
  update: { enters: "plan", linter: true, summary: true },
  remove: { enters: "plan", summary: true },
  fix: { enters: "plan", frees: true },
  audit: { enters: "lectura", issues: true, score: true },
  check: { enters: "lectura" },
};
// La puntuación con la que empieza el informe de audit: "Cumple 25 de 31 puntos".
const SCORE = /cumple \d+ de \d+ puntos/i;
// Un comando que el plugin no conoce se trata como el más prudente: primero el plan.
const commandOf = (name) => (Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : { enters: "plan" });

// Ejecuta el hook. Si falla por un error propio, lo anota y deja seguir: un filtro roto no bloquea a nadie.
function logError(error) {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.appendFileSync(path.join(DIR, "errores.log"), `${new Date().toISOString()} ${path.basename(process.argv[1])}: ${error.stack || error}\n`);
  } catch {
    // Ni siquiera se puede anotar: se deja seguir igual.
  }
}

function main(fn) {
  try {
    fn();
  } catch (error) {
    logError(error);
  }
  process.exit(0);
}

function input() {
  try {
    return JSON.parse(fs.readFileSync(0, "utf8") || "{}");
  } catch {
    return {};
  }
}

function stateFile(sessionId) {
  return path.join(DIR, `${String(sessionId || "sin-sesion").replace(/[^\w-]/g, "")}.json`);
}

// El estado de la sesión; uno de más de 12 horas se ignora, por si quedó de una sesión cortada.
function loadState(sessionId) {
  try {
    const state = JSON.parse(fs.readFileSync(stateFile(sessionId), "utf8"));
    return Date.now() - (state.at || 0) > MAX_AGE_MS ? {} : state;
  } catch {
    return {};
  }
}

function saveState(sessionId, state) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(stateFile(sessionId), JSON.stringify({ ...state, at: Date.now() }));
}

// El texto del último mensaje del asistente en la transcripción, si se puede leer.
function lastAssistantText(transcriptPath) {
  let lines;
  try {
    lines = fs.readFileSync(transcriptPath, "utf8").trim().split("\n");
  } catch {
    return "";
  }
  for (let i = lines.length - 1; i >= 0; i--) {
    let entry;
    try {
      entry = JSON.parse(lines[i]);
    } catch {
      continue;
    }
    if (entry.type === "user" && typeof entry.message?.content === "string") return "";
    if (entry.type !== "assistant") continue;
    const content = entry.message?.content;
    const text =
      typeof content === "string"
        ? content
        : (content || [])
            .filter((c) => c.type === "text")
            .map((c) => c.text)
            .join("\n");
    if (text.trim()) return text;
  }
  return "";
}

// Los archivos que toca una edición, en Claude Code (Write, Edit, MultiEdit, NotebookEdit) o en Codex (apply_patch,
// con el parche en tool_input.command): su ruta y el texto que se escribe.
function edits(data) {
  const tool = data.tool_name;
  const args = data.tool_input || {};
  if (["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(tool)) {
    const file = args.file_path || args.notebook_path;
    const content = [args.content, args.new_string, args.new_source, ...(args.edits || []).map((e) => e.new_string)].filter(Boolean).join("\n");
    return file ? [{ file, content }] : [];
  }
  const patch = typeof args.command === "string" ? args.command : typeof args.patch === "string" ? args.patch : "";
  if ((tool === "Bash" || tool === "PowerShell") && !/^\*\*\* Begin Patch/m.test(patch)) return shellWrites(patch);
  if (tool !== "apply_patch" && !/^\*\*\* Begin Patch/m.test(patch)) return [];
  const result = [];
  let current = null;
  for (const line of patch.split(/\r?\n/)) {
    const header = line.match(/^\*\*\* (Add|Update|Delete) File: (.+)$/) || line.match(/^\*\*\* Move to: (.+)$/);
    if (header) {
      current = { file: (header[2] || header[1]).trim(), content: "" };
      result.push(current);
    } else if (current && line.startsWith("+") && !line.startsWith("+++")) {
      current.content += `${line.slice(1)}\n`;
    }
  }
  return result;
}

// Separa los heredocs (<<'EOF' … EOF) y los here-strings de PowerShell (@' … '@) del resto de la orden: cada uno con la línea
// que lo abre y su contenido.
function heredocs(command) {
  const kept = [];
  const found = [];
  let open = null;
  for (const line of String(command || "").split("\n")) {
    if (open) {
      const closed = line.trimStart();
      if (line.trim() !== open.end && !(open.end.endsWith("@") && closed.startsWith(open.end))) open.body.push(line);
      else {
        // Detrás del cierre puede seguir la orden: '@; git push
        kept.push(closed.slice(open.end.length));
        open = null;
      }
      continue;
    }
    kept.push(line);
    const heredoc = line.match(/(?<!<|\(\([^)]{0,99})<<-?\s*(['"]?)([A-Za-z_][\w-]*)\1/);
    if (heredoc) open = { line, end: heredoc[2], body: [] };
    else if (/@['"]\s*$/.test(line)) open = { line, end: /@'\s*$/.test(line) ? "'@" : '"@', body: [] };
    if (open) found.push(open);
  }
  return { rest: kept.join("\n"), found: found.map(({ line, body }) => ({ line, body: body.join("\n") })) };
}
// Su contenido son datos que recibe un comando, no comandos: no debe contar como escrituras ni como git commit.
const withoutHeredocs = (command) => heredocs(command).rest;

// Los archivos que escribe un comando de terminal (bash o PowerShell), lo mejor posible: redirecciones,
// Set-Content, Out-File, New-Item, tee, touch y el destino de cp, mv, Copy-Item o Move-Item. Así Codex,
// que suele escribir desde la terminal, pasa por los mismos filtros que una edición.
function shellWrites(command) {
  const targets = [];
  const clean = (t) => t.replace(/^["']|["']$/g, "");
  for (const segment of withoutHeredocs(command).split(/&&|\|\||;|\n/)) {
    const s = segment.trim();
    for (const m of s.matchAll(/(?:^|[^2&>])>>?\s*("[^"]+"|'[^']+'|[^\s|;&<>]+)/g)) targets.push(clean(m[1]));
    const ps = s.match(/\b(Set-Content|Add-Content|Out-File|New-Item)\b(.*)$/i);
    if (ps) {
      const named = ps[2].match(/-(?:LiteralPath|Path|FilePath)\s+("[^"]+"|'[^']+'|\S+)/i);
      const positional = ps[2].match(/^\s+("[^"]+"|'[^']+'|[^-\s]\S*)/);
      const target = named || positional;
      if (target) targets.push(clean(target[1]));
    }
    const tee = s.match(/\b(?:tee|touch)\s+(?:-a\s+)?("[^"]+"|'[^']+'|\S+)/);
    if (tee) targets.push(clean(tee[1]));
    const copy = s.match(/\b(?:cp|mv|copy|move|Copy-Item|Move-Item)\b(?:\s+-\S+)*\s+("[^"]+"|'[^']+'|\S+)\s+(?:-Destination\s+)?("[^"]+"|'[^']+'|\S+)\s*$/i);
    if (copy) targets.push(clean(copy[2]));
  }
  return [...new Set(targets)].filter((t) => t && !/^(\/dev\/null|\$null|nul|NUL)$/.test(t) && !t.startsWith("&")).map((file) => ({ file, content: "" }));
}

// Guarda el último mensaje del asistente, para saber a qué responde la persona aunque la transcripción no se pueda leer (Codex).
function rememberAnswer(sessionId, text) {
  if (!text) return;
  const state = loadState(sessionId);
  saveState(sessionId, { ...state, lastAssistant: String(text).slice(-4000), scored: SCORE.test(text) });
}

// Anota cada bloqueo en la carpeta temporal (aps-hooks/bloqueos.log), solo en esta máquina, para revisar los falsos
// positivos. Guarda la razón, no el comando, y oculta el comienzo de un posible secreto.
function logBlock(kind, reason) {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    const text = String(reason)
      .replace(/\([^()\s]{4,12}…\)/g, "(…)")
      .replace(/\s+/g, " ")
      .slice(0, 160);
    fs.appendFileSync(path.join(DIR, "bloqueos.log"), `${new Date().toISOString()} ${path.basename(process.argv[1])} ${kind}: ${text}\n`);
  } catch {
    // Anotar es opcional: un fallo aquí no cambia la respuesta.
  }
}

// El motivo puede citar una orden enorme. Al salir enseguida, en Linux solo llega lo que cabe en la tubería (64 KB): un JSON
// cortado no bloquea nada. Se quita el centro y quedan el principio y el final, que dicen qué hacer.
const MAX_REASON = 8000;
const short = (reason) => {
  const text = String(reason);
  return text.length > MAX_REASON ? `${text.slice(0, MAX_REASON / 2)} […] ${text.slice(-MAX_REASON / 2)}` : text;
};

function deny(reason) {
  logBlock("deny", reason);
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: short(reason) } }));
  process.exit(0);
}

// La aplicación muestra su diálogo de permiso con el motivo y la orden: aprueba la persona, no una frase del chat.
function ask(reason) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: short(reason) } }));
  process.exit(0);
}

function block(reason) {
  logBlock("block", reason);
  process.stdout.write(JSON.stringify({ decision: "block", reason: short(reason) }));
  process.exit(0);
}

// Contexto para el asistente después de una herramienta, sin bloquearlo.
function note(context) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: short(context) } }));
  process.exit(0);
}

// Un aviso que ve la persona, sin bloquear nada (Claude Code y Codex muestran `systemMessage`).
function warn(message) {
  logBlock("warn", message);
  process.stdout.write(JSON.stringify({ systemMessage: short(message) }));
  process.exit(0);
}

// ¿El mensaje termina preguntando? Vale una pregunta en su último párrafo: la del plan sigue con las respuestas posibles
// ("¿Lo aplico? Responde sí, no…") y no acaba en "?".
const asks = (text) => {
  const last = String(text || "")
    .trim()
    .split(/\n[^\S\n]*\n/)
    .pop();
  return /\?(?=[\s*_)"'`]|$)/.test(last);
};

module.exports = {
  COMMANDS,
  SCORE,
  commandOf,
  asks,
  ask,
  note,
  DIR,
  heredocs,
  withoutHeredocs,
  shellWrites,
  main,
  logError,
  input,
  loadState,
  saveState,
  lastAssistantText,
  edits,
  rememberAnswer,
  deny,
  block,
  warn,
};
