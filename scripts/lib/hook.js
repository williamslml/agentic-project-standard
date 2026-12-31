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
//   files   → su informe lleva un bloque por archivo: sus títulos no son los estándar.
//   reserved → lo que entrega va en un bloque de código para enviarlo fuera: no lee archivos con secretos, y lo del bloque
//              no cuenta como pregunta ni como formato de la respuesta.
const COMMANDS = {
  init: { enters: "plan", linter: true, summary: true },
  update: { enters: "plan", linter: true, summary: true },
  remove: { enters: "plan", summary: true },
  fix: { enters: "plan", frees: true },
  audit: { enters: "lectura", issues: true, score: true },
  check: { enters: "lectura", files: true },
  prompt: { enters: "lectura", reserved: true },
  squash: { enters: "plan", frees: true },
};
// La puntuación con la que empieza el informe de audit: "Cumple 25 de 31 puntos: 81 %". En otro idioma se reconoce por sus
// cifras: cumplidos, total, dos puntos y porcentaje. Sin los dos puntos, un avance ("3 de 12, un 25 %") no es un informe.
const SCORE = /cumple \d+ de \d+ puntos|\b\d+\b[^\d\n]{1,20}\b\d+\b[^\d\n]{0,40}:\s*\d+(?:[.,]\d+)?\s*%/i;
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

// Las líneas fuera de los bloques de código. Una valla (``` o ~~~, de tres o más) solo la cierra otra del mismo signo, igual
// o más larga y sin nada detrás: así un bloque puede llevar otros dentro. Sin cierre no es un bloque y no oculta nada.
function outsideFences(text) {
  const all = String(text || "").split(/\r?\n/);
  const lines = [];
  for (let i = 0; i < all.length; i++) {
    const fence = (all[i].match(/^ {0,3}(`{3,}(?=[^`]*$)|~{3,})/) || [])[1];
    const end = fence ? all.findIndex((line, at) => at > i && (line.match(/^ {0,3}(`{3,}|~{3,})\s*$/) || [])[1]?.startsWith(fence)) : -1;
    if (end < 0) lines.push(all[i]);
    else i = end;
  }
  return lines;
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
  if ((tool === "Bash" || tool === "PowerShell") && !/^\*\*\* Begin Patch/m.test(patch)) return shellWrites(patch, data.cwd);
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

// ¿Hay un comentario? Un << escrito en él no abre nada: las líneas siguientes se ejecutan.
// Tampoco el que está entre comillas, salvo dentro de $(…): "$(cat <<'EOF'.
const unquoted = (text) => text.replace(/"(?:\\[\s\S]|[^"\\])*"|'[^']*'/g, "Q");
const commented = (text) => /(?:^|\s)#/.test(unquoted(text));
const opens = (before) => !commented(before) && (!/["']/.test(unquoted(before)) || before.includes("$("));
const hereString = (line) => {
  const found = line.match(/(?<![^\s=(,;|])@['"]\s*$/);
  return Boolean(found) && opens(line.slice(0, found.index));
};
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
    if (heredoc && opens(line.slice(0, heredoc.index))) open = { line, end: heredoc[2], body: [] };
    else if (hereString(line)) open = { line, end: /@'\s*$/.test(line) ? "'@" : '"@', body: [] };
    if (open) found.push(open);
  }
  return { rest: kept.join("\n"), found: found.map(({ line, body }) => ({ line, body: body.join("\n") })) };
}
// Su contenido son datos que recibe un comando, no comandos: no debe contar como escrituras ni como git commit.
const withoutHeredocs = (command) => heredocs(command).rest;

// Una orden de terminal en sus órdenes, sin partir lo que va entre comillas: cada una con sus piezas y el separador que la
// sigue. No recorta comentarios: un # no siempre lo es (${x:- #}, <# #>), y esconder texto escondería órdenes.
// Una barra fuera de comillas lleva su carácter: así unas comillas escapadas no se releen una y otra vez.
const TOKEN = /\\[\s\S]?|"(?:\\[\s\S]|[^"\\])*"|'[^']*'|&&|\|\||(?<![<>])&(?![>&\d])|[;|\n]|[^"';&|\n\\]+|[\s\S]/g;
const SEPARATOR = /^(?:&&|\|\||&|;|\||\n)$/;
function split(command) {
  const orders = [{ tokens: [], sep: "" }];
  for (const [token] of String(command).matchAll(TOKEN)) {
    if (!SEPARATOR.test(token)) orders[orders.length - 1].tokens.push(token);
    else {
      orders[orders.length - 1].sep = token;
      orders.push({ tokens: [], sep: "" });
    }
  }
  return orders;
}

// La ruta que nombra una orden, desde la carpeta en la que corre; null si no se puede saber (variables, comodines).
// Una variable de la carpeta temporal solo vale si tiene valor y la orden no la cambia (`temps`).
function resolvePath(dir, word, temps = true) {
  let target = String(word).replace(/["']/g, "");
  // En Windows, /tmp es de Git Bash y apunta a la carpeta temporal; en el resto es una carpeta como otra.
  if (process.platform === "win32") target = target.replace(/^\/tmp(?=$|[\\/])/, () => os.tmpdir());
  if (temps) target = target.replace(/^(?:\$\{?(TMPDIR|TEMP|TMP)\}?|\$env:(TEMP|TMP))(?=$|[\\/])/i, (all, name, env) => process.env[name || env] || all);
  target = target.replace(/^(?:~|\$HOME)(?=$|[\\/])/, () => os.homedir());
  if (!target || target === "-" || /[$`*?%]/.test(target)) return null;
  // Git Bash escribe C:\ como /c/.
  if (process.platform === "win32") target = target.replace(/^\/([a-zA-Z])(?=$|\/)/, "$1:");
  return dir || path.isAbsolute(target) ? path.resolve(dir || "", target) : null;
}

// En qué carpeta corre cada orden, siguiendo los cd. `dir` es null si no es seguro (subshells, condiciones, cd sin una ruta
// clara) y `also` son las carpetas en las que además podría correr: quien pide aplica lo más estricto.
const CD = /^(?:cd|pushd|chdir|Set-Location|sl)(?:\s+-(?:LiteralPath|Path))?\s+("[^"]*"|'[^']*'|[^\s"';&|<>]+)(?:\s+\d?>\s*(?:\/dev\/null|\$null))?(?:\s+#[^"'\n]*)?$/i;
const CHANGES_TEMPS =
  /\b(?:TMPDIR|TEMP|TMP)\s*\+?=|(?:^|[\s;&|(])(?:(?:unset|read|for|local|declare|export|typeset|mapfile|printf\s+-v)\b[^;&|\n]*\b(?:TMPDIR|TEMP|TMP)\b|(?:Remove-Item|Clear-Item)\s+env:)/;
// ¿Hay unas comillas detrás de un # sin comillas, en la misma línea? Entonces no se sabe qué es comentario y qué no. Un #
// entre comillas (sed 's#a#b#') es texto.
function quoteAfterHash(text) {
  let hash = false;
  for (const [token] of text.matchAll(TOKEN)) {
    if (token === "\n") hash = false;
    else if (hash && /["']/.test(token)) return true;
    else hash ||= !/^(["'])[\s\S]*\1$/.test(token) && token.includes("#");
  }
  return false;
}
// ¿La orden anterior acaba de crear esa carpeta, fuera de todo repositorio? Con mkdir -p sin condiciones y sobre una
// carpeta que existe, el cd no falla: lo que sigue ya no puede correr en la de partida.
function justMade(orders, target) {
  const [before, made] = [orders.at(-3), orders.at(-2)];
  const word = made?.text.match(/^mkdir\s+-p\s+("[^"]*"|'[^']*'|[^\s"';&|<>]+)$/)?.[1];
  if (!word || !["&&", ";", "\n"].includes(made.sep) || (before && !["", ";", "\n"].includes(before.sep))) return false;
  if (resolvePath(made.dir, word, made.temps) !== target) return false;
  let existing = null;
  for (let at = target; ; at = path.dirname(at)) {
    existing ??= fs.statSync(at, { throwIfNoEntry: false });
    if (fs.existsSync(path.join(at, ".git"))) return false;
    if (at === path.dirname(at)) return Boolean(existing?.isDirectory());
  }
}
// `made` permite dar por segura una carpeta recién creada; solo lo pide quien mira dónde se escribe.
function walk(command, cwd, { made = false } = {}) {
  const text = String(command);
  const unquoted = text.replace(/"[^"]*"|'[^']*'/g, "Q");
  // Con un solo cambio de carpeta, lo que viene después (||, paréntesis, bucles) no puede mover lo que ya se unió a él.
  const moves = [...unquoted.matchAll(/(?<![\w.-])(?:cd|pushd|popd|chdir|set-location|sl)(?![\w.-])/gi)];
  const scope = moves.length === 1 ? unquoted.slice(0, moves[0].index) : unquoted;
  const tracked = !/\\["']|`["']|\$'|<#/.test(text) && !quoteAfterHash(text) && !/\|\||[(){}]|(?:^|[\s;&|])(?:popd|if|for|while|until|case|function)\b/.test(scope);
  const temps = !CHANGES_TEMPS.test(text);
  let dir = cwd;
  let also = [];
  // Un cd que cuelga de la orden anterior, o a una carpeta que aún no existe, solo vale mientras todo vaya unido con &&.
  let ifJoined = false;
  let previous = "";
  // Tras un # en la misma línea, lo que sigue puede ser un comentario.
  let comment = false;
  const orders = [];
  for (const { tokens, sep } of split(text)) {
    const order = tokens.join("").trim();
    if (order) {
      orders.push({ text: order, dir, also, sep, temps });
      if (/^(?:cd|pushd|chdir|Set-Location|sl)(?![\w-])/i.test(order)) {
        const word = (order.match(CD) || [])[1] || "";
        const sure = tracked && !comment && previous !== "|" && previous !== "||" && sep !== "|" && sep !== "||" && sep !== "&" ? resolvePath(dir, word, temps) : null;
        const possible = sure || resolvePath(dir || cwd, word, temps);
        if (!sure && possible) also = [...also, possible];
        else if (previous !== "&&") also = [];
        dir = sure;
        ifJoined = Boolean(sure) && !(made && justMade(orders, sure)) && (previous === "&&" || !fs.statSync(sure, { throwIfNoEntry: false })?.isDirectory());
      }
    }
    // Tras un || se corre tanto si lo anterior falló como si no: ya no se sabe en qué carpeta.
    if (dir !== cwd && (sep === "||" || (ifJoined && sep && sep !== "&&"))) [also, dir, ifJoined] = [[...also, dir || cwd], null, false];
    // Tras && o |, un salto de línea o un comentario no terminan la orden: la siguiente sigue colgando de la anterior.
    if (sep !== "\n" || (order && !order.startsWith("#"))) previous = sep;
    comment = sep !== "\n" && (comment || tokens.some((token) => !/^["']/.test(token) && token.includes("#")));
  }
  return orders;
}

// Los archivos que escribe un comando de terminal (bash o PowerShell), lo mejor posible: redirecciones,
// Set-Content, Out-File, New-Item, tee, touch y el destino de cp, mv, Copy-Item o Move-Item. Así Codex,
// que suele escribir desde la terminal, pasa por los mismos filtros que una edición. Tras un cd, una ruta relativa es de allí.
function shellWrites(command, cwd) {
  const targets = [];
  const clean = (t) => t.replace(/^["']|["']$/g, "");
  let at = { dir: null, also: [] };
  // Sin saber la carpeta, cuentan la de la sesión y las demás posibles.
  const add = (target) => {
    const relative = cwd && !/^[$~&]|^[\\/]|^\w:|^(?:nul|NUL)$/.test(target);
    targets.push(relative && at.dir && at.dir !== cwd ? path.join(at.dir, target) : target);
    if (relative && !at.dir) targets.push(...at.also.map((folder) => path.join(folder, target)));
  };
  const segments = walk(withoutHeredocs(command), cwd || "").flatMap((order) => order.text.split(/&&|\|\||;|\n/).map((segment) => [segment, order]));
  for (const [segment, order] of segments) {
    at = order;
    const s = segment.trim();
    for (const m of s.matchAll(/(?:^|[^2&>])>>?\s*("[^"]+"|'[^']+'|[^\s|;&<>]+)/g)) add(clean(m[1]));
    const ps = s.match(/\b(Set-Content|Add-Content|Out-File|New-Item)\b(.*)$/i);
    if (ps) {
      const named = ps[2].match(/-(?:LiteralPath|Path|FilePath)\s+("[^"]+"|'[^']+'|\S+)/i);
      const positional = ps[2].match(/^\s+("[^"]+"|'[^']+'|[^-\s]\S*)/);
      const target = named || positional;
      if (target) add(clean(target[1]));
    }
    const tee = s.match(/\b(?:tee|touch)\s+(?:-a\s+)?("[^"]+"|'[^']+'|\S+)/);
    if (tee) add(clean(tee[1]));
    const copy = s.match(/\b(?:cp|mv|copy|move|Copy-Item|Move-Item)\b(?:\s+-\S+)*\s+("[^"]+"|'[^']+'|\S+)\s+(?:-Destination\s+)?("[^"]+"|'[^']+'|\S+)\s*$/i);
    if (copy) add(clean(copy[2]));
  }
  return [...new Set(targets)].filter((t) => t && !/^(\/dev\/null|\$null|nul|NUL)$/.test(t) && !t.startsWith("&")).map((file) => ({ file, content: "" }));
}

// Guarda el último mensaje del asistente, para saber a qué responde la persona aunque la transcripción no se pueda leer (Codex).
function rememberAnswer(sessionId, text) {
  if (!text) return;
  const state = loadState(sessionId);
  // Sin lo entregado antes de recortar: un recorte que empieza dentro de un bloque lo leería al revés.
  const kept = commandOf(state.aps).reserved ? outsideFences(text).join("\n") : String(text);
  saveState(sessionId, { ...state, lastAssistant: kept.slice(-4000), scored: SCORE.test(text) });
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
function ask(reason, context) {
  const extra = context ? { additionalContext: short(context) } : {};
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: short(reason), ...extra } }));
  process.exit(0);
}

function block(reason) {
  logBlock("block", reason);
  process.stdout.write(JSON.stringify({ decision: "block", reason: short(reason) }));
  process.exit(0);
}

// Contexto para el asistente, sin bloquearlo ni decidir nada.
function note(context, hookEventName = "PostToolUse") {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName, additionalContext: short(context) } }));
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

// ¿Queda una pregunta del comando sin responder? En uno `reserved` no cuenta lo del bloque entregado, y vale una pregunta
// fuera de él aunque sus opciones vayan debajo.
const pendingQuestion = (name, text) =>
  commandOf(name).reserved
    ? outsideFences(text)
        .join("\n")
        .split(/\n[^\S\n]*\n/)
        .some(asks)
    : asks(text);

module.exports = {
  COMMANDS,
  SCORE,
  commandOf,
  asks,
  pendingQuestion,
  outsideFences,
  ask,
  note,
  DIR,
  heredocs,
  withoutHeredocs,
  shellWrites,
  split,
  walk,
  quoteAfterHash,
  resolvePath,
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
