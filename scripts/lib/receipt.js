// RDD: el recibo de que las pruebas se ejecutaron con el código que se va a subir. Sin dependencias.
// - El comando de pruebas sale de su fila de AGENTS.md, en cualquiera de los idiomas del filtro (lib/language.js).
// - El hash SHA-256 cubre los archivos de código y los manifiestos, con los saltos de línea normalizados, para que
//   dé lo mismo en Windows, macOS y Linux.
// - El recibo vive en la carpeta temporal del sistema: detecta un olvido o un cambio accidental, no un engaño.

const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { TESTED } = require("./code");
const { projectRoot } = require("./standard");
const { LANGUAGES } = require("./language");
const { walk, split, withoutHeredocs, resolvePath } = require("./hook");

const DIR = path.join(os.tmpdir(), "aps-hooks", "recibos");
const MAX_AGE_MS = 12 * 60 * 60 * 1000;
const MAX_FILES = 5000;
const MAX_BYTES = 2 * 1024 * 1024;
const THIRD_PARTY = /(^|\/)(node_modules|vendor)\/|^\.(claude|agents)\/skills\//;

function isCode(relative) {
  const file = relative.replace(/\\/g, "/");
  return TESTED.test(file) && !THIRD_PARTY.test(file);
}

function git(cwd, args) {
  return execFileSync("git", ["-c", "core.quotepath=false", ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 });
}

// La fila de pruebas de la tabla de comandos de AGENTS.md, con su nombre en cada idioma del filtro (lib/language.js).
// Es la tabla de comandos la que tiene una columna de comando o va bajo el título de comandos: una tabla de otra cosa
// (convenciones, mapa de lectura) puede tener una fila "Test" que no es una orden.
const named = (key) =>
  Object.values(LANGUAGES)
    .map((language) => language[key])
    .join("|");
const TEST_ROW = new RegExp(String.raw`^\|\s*(?:${named("testRow")})\s*\|`, "i");
const COMMAND_HEADER = new RegExp(String.raw`\|\s*(?:${named("commandColumn")})\s*(?=\|)`, "i");
const COMMAND_TITLE = new RegExp(String.raw`^#+\s*(?:${named("commandColumn")})\s*$`, "i");
const UNDEFINED = new RegExp(`^(?:${named("undefinedCommand")})$`, "i");

// Las pruebas y su recibo son del proyecto, se lancen desde la carpeta que se lancen.
const home = (dir) => projectRoot(dir) || dir;

function agentsLines(cwd) {
  try {
    return fs.readFileSync(path.join(home(cwd), "AGENTS.md"), "utf8").split(/\r?\n/);
  } catch {
    return [];
  }
}

// Las filas de las tablas de comandos; vacío si no hay ninguna.
function commandRows(lines) {
  const rows = [];
  let title = "";
  let inside = null;
  for (const line of lines) {
    if (line.startsWith("#")) title = line;
    if (!line.startsWith("|")) inside = null;
    else if (inside === null) inside = COMMAND_TITLE.test(title) || COMMAND_HEADER.test(line);
    if (inside) rows.push(line);
  }
  return rows;
}

// Sus comandos; vacío si no hay fila o está por definir.
function testCommands(cwd) {
  const lines = agentsLines(cwd);
  // La fila "Probar" del estándar manda, esté donde esté: otra con otro nombre no puede quitarle el recibo.
  const row = lines.find((line) => /^\|\s*Probar\s*\|/.test(line)) || commandRows(lines).find((line) => TEST_ROW.test(line));
  if (!row) return [];
  return [...row.slice(row.indexOf("|", 1) + 1).matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()).filter((c) => c && !UNDEFINED.test(c));
}

// Hay una tabla de comandos, pero ninguna fila se reconoce como la de pruebas: el recibo no puede pedir nada, y se dice.
function unknownTestRow(cwd) {
  const lines = agentsLines(cwd);
  const rows = commandRows(lines);
  return !testCommands(cwd).length && !rows.some((line) => TEST_ROW.test(line)) && rows.some((line) => /^\|[^|]+\|[^|]*`[^`]+`/.test(line));
}

// El hash de todo el código del proyecto (versionado o sin versionar y no ignorado), o null si no se puede calcular.
function codeHash(dir) {
  const cwd = home(dir);
  let list;
  try {
    list = git(cwd, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]).split("\0").filter(Boolean);
  } catch {
    return null;
  }
  const files = [...new Set(list)].filter(isCode).sort().slice(0, MAX_FILES);
  const hash = crypto.createHash("sha256");
  for (const file of files) {
    try {
      const full = path.join(cwd, file);
      if (fs.statSync(full).size > MAX_BYTES) continue;
      hash.update(`${file}\0${fs.readFileSync(full, "utf8").replace(/\r\n/g, "\n")}\0`);
    } catch {
      // Un archivo borrado o ilegible no cuenta.
    }
  }
  return hash.digest("hex");
}

// El código de salida de una respuesta de herramienta, si lo trae: un número (Codex, si lo da), el texto "Exit code N"
// o una interrupción. Claude Code no lo entrega en PostToolUse: allí un fallo llega por PostToolUseFailure y no se registra.
function exitCodeOf(response) {
  if (typeof response === "string") {
    const m = response.match(/\bexit code:?\s*(-?\d+)/i);
    return m ? Number(m[1]) : undefined;
  }
  if (!response || typeof response !== "object") return undefined;
  if (response.interrupted === true) return 130;
  for (const value of [response.exit_code, response.exitCode, response.code, response.metadata?.exit_code, response.metadata?.exitCode]) {
    if (Number.isInteger(value)) return value;
  }
  const text = [response.output, response.stdout, response.stderr].filter((t) => typeof t === "string").join("\n");
  const m = text.match(/^Exit code:?\s*(-?\d+)/im);
  return m ? Number(m[1]) : undefined;
}

// La misma carpeta por un enlace (en macOS, /var es /private/var) es una sola. Si no existe todavía, vale la ruta tal cual.
function real(dir) {
  try {
    return fs.realpathSync(dir);
  } catch {
    return path.resolve(dir);
  }
}
const sameFolder = (a, b) => path.relative(real(a), real(b)) === "";

function receiptFile(cwd) {
  const dir = real(home(cwd));
  return path.join(DIR, `${crypto.createHash("sha1").update(dir).digest("hex")}.json`);
}

function load(cwd) {
  try {
    const receipt = JSON.parse(fs.readFileSync(receiptFile(cwd), "utf8"));
    return Date.now() - (receipt.at || 0) > MAX_AGE_MS ? { commands: {} } : receipt;
  } catch {
    return { commands: {} };
  }
}

// Lo que lanza aparte: no se sabe cómo termina.
const LAUNCHERS = /(?:^|[\s;&|({])(?:Start-Job|Start-ThreadJob|Start-Process|sajb|saps|nohup|setsid)(?=\s)/i;

// ¿Quedan las pruebas corriendo detrás? Entonces aún no se sabe cómo terminan. Cuenta lo que pide la herramienta, lo que
// responde, lo que las lanza aparte y un & suelto que alcance al comando o al grupo que lo encierra: ni &&, ni los de una
// redirección, un comentario o un texto entre comillas.
function inBackground(data, command, test) {
  if (data.tool_input?.run_in_background || data.tool_response?.backgroundTaskId) return true;
  const at = command.indexOf(test);
  if (LAUNCHERS.test(command.slice(0, at))) return true;
  const rest = command
    .slice(at + test.length)
    .replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, "")
    .replace(/(^|\s)#[^\n]*/g, "$1")
    .replace(/&&|\d*>&\d*-?|&>>?|\$\{[^}\n]*\}/g, " ")
    .replace(/\b(fi|done|esac)\b/g, "}");
  let depth = 0;
  let reaches = true;
  for (const char of rest) {
    if (char === "(" || char === "{") depth++;
    else if (char === ")" || char === "}") {
      if (depth) depth--;
      else reaches = true;
    } else if ((char === ";" || char === "\n") && !depth) reaches = false;
    else if (char === "&" && !depth && reaches) return true;
  }
  return false;
}

// ── Dónde corrieron las pruebas ───────────────────────────────────────────
// Ante cualquier duda no se sabe, y no se anota: un recibo solo certifica el código que se probó.
const CD_ORDER = /^(?:cd|pushd|chdir|set-location|sl)(?![\w-])/i;
const MOVES = /(?<![\w.-])(?:cd|pushd|popd|chdir|set-location|sl)(?![\w.-])/i;

// La aplicación puede dar como carpeta de la sesión la de después de la orden. Entonces un `cd` relativo ya está aplicado.
function mayBeApplied(word, cwd, dir) {
  if (sameFolder(dir, cwd)) return false;
  const tail = word
    .replace(/["']/g, "")
    .replace(/\\/g, "/")
    .replace(/^(?:\.\.?(?:\/|$))+/, "")
    .replace(/\/+$/, "");
  return !tail || `${path.resolve(cwd).replace(/\\/g, "/")}/`.toLowerCase().endsWith(`/${tail.toLowerCase()}/`);
}

// La carpeta desde la que arranca la orden `start` (las de la prueba llegan hasta `end`), o null.
function sureFolder(orders, start, end, cwd) {
  const { text, dir, also } = orders[start] || {};
  if (!dir || also.length || !fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory()) return null;
  // Un cambio de carpeta que no se sigue: bash -c "cd x && …", builtin cd, eval…
  if (!CD_ORDER.test(text) && MOVES.test(text)) return null;
  let anchored = false;
  for (const [i, order] of orders.entries()) {
    const moves = MOVES.test(order.text);
    if (i < start && moves) {
      if (!CD_ORDER.test(order.text)) return null;
      const word = (order.text.match(/^\S+\s+(?:-(?:LiteralPath|Path)\s+)?("[^"]*"|'[^']*'|\S+)/i) || [])[1] || "";
      if (resolvePath(null, word) !== null) anchored = true;
      else if (!anchored && mayBeApplied(word, cwd, dir)) return null;
    } else if (i > end && moves && !anchored) return null;
  }
  return dir;
}

// Todas las veces que la orden nombra la prueba tienen que correr en la misma carpeta.
function testFolder(command, test, cwd) {
  const orders = walk(command, cwd);
  const first = split(test)[0].tokens.join("").trim();
  let folder = null;
  for (let at = command.indexOf(test); at >= 0; at = command.indexOf(test, at + 1)) {
    const before = command.slice(0, at);
    const dir = sureFolder(orders, walk(before + first, cwd).length - 1, walk(before + test, cwd).length - 1, cwd);
    if (!dir || (folder && !sameFolder(folder, dir))) return null;
    folder = dir;
  }
  return folder;
}

// Anota que un comando de pruebas terminó bien con el código de ahora, en la carpeta en la que corrió (`cd otra && …`).
// `allowed` dice en qué carpetas se anota.
function record(cwd, data, allowed = () => true) {
  const code = exitCodeOf(data.tool_response);
  if (code !== undefined && code !== 0) return;
  // Lo de un heredoc son datos, no órdenes que hayan corrido.
  const command = withoutHeredocs(String(data.tool_input?.command || ""));
  const folders = new Set([cwd, ...walk(command, cwd).map((order) => order.dir)].filter(Boolean).map((dir) => path.resolve(dir)));
  for (const dir of folders) {
    if (!allowed(dir)) continue;
    const ranHere = (test) => {
      const folder = testFolder(command, test, cwd);
      return folder !== null && sameFolder(folder, dir);
    };
    const matched = testCommands(dir).filter((c) => command.includes(c) && !inBackground(data, command, c) && ranHere(c));
    const hash = matched.length && codeHash(dir);
    if (hash) save(dir, hash, matched);
  }
}

// Anota los comandos que terminaron bien con ese código.
function save(cwd, hash, matched) {
  const current = load(cwd);
  const commands = current.hash === hash ? current.commands : {};
  for (const c of matched) commands[c] = Date.now();
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(receiptFile(cwd), JSON.stringify({ hash, commands, at: Date.now() }));
}

// Los comandos de pruebas sin recibo con el código de ahora; vacío si todos lo tienen o no hay nada que pedir.
function missing(cwd) {
  const wanted = testCommands(cwd);
  if (!wanted.length) return [];
  const hash = codeHash(cwd);
  if (!hash) return [];
  const receipt = load(cwd);
  return receipt.hash === hash ? wanted.filter((c) => !receipt.commands?.[c]) : wanted;
}

// Los archivos de un commit: los preparados, los modificados si lleva -a y las rutas que añade el mismo comando.
function commitFiles(cwd, command, all) {
  const run = (args) => {
    try {
      return git(cwd, args).split("\n").filter(Boolean);
    } catch {
      return [];
    }
  };
  const files = new Set([...run(["diff", "--cached", "--name-only"]), ...(all ? run(["diff", "--name-only"]) : [])]);
  for (const m of String(command).matchAll(/(?:^|[\s;&|(])git\s+add\s+([^;&|\n]+)/g)) {
    for (const f of m[1].split(/\s+/)) if (f && !f.startsWith("-")) files.add(f.replace(/^["']|["']$/g, ""));
  }
  return [...files];
}

// El recibo del push (ADR 0021): la solicitud no vuelve a preguntar si en el mismo turno se aprobó un push que terminó y
// la referencia remota apunta al HEAD de entonces. No se fía del código de salida: una tubería o un ; lo esconden.
const turnOf = (data) => (data.prompt_id ? `${data.prompt_id}/${data.agent_id || ""}` : "");
const SAFE_FLAG = /^(-u|--set-upstream|-q|--quiet|-v|--verbose|--progress|--no-progress|--porcelain)$/;

// Las palabras del único push de una orden escrito tal cual, o null.
function pushArgs(code) {
  const orders = code.split(/&&|\|\||;|\n|\|/).filter((order) => /\bpush\b/.test(order) && /\bgit\b/.test(order));
  if (orders.length !== 1) return null;
  const plain = orders[0]
    .trim()
    .replace(/\s+\d*>>?\s*(?:&\d|[\w./-]+)/g, "")
    .replace(/\s*&$/, "")
    .replace(/\s*#.*$/, "");
  const match = plain.match(/^git\s+push((?:\s+[\w./:+-]+)*)$/);
  return match ? match[1].split(/\s+/).filter(Boolean) : null;
}
const ELSEWHERE = /(?:^|[\s;&|(])(?:cd|pushd|popd|chdir|set-location|git\s+switch|git\s+checkout)(?:\s|$)|\bgit\s+-/i;

// `git -C <carpeta> push`: solo vale la de la propia sesión, que es la que miran el diálogo y la solicitud. El hook corre
// en ella; confirmPush lo comprueba otra vez con la que da la aplicación.
const IN_FOLDER = /\bgit\s+-C\s+("[^"]*"|'[^']*'|[^\s"';&|<>]+)(?=\s+push(?:\s|$))/;
const isFolder = (cwd, word) => {
  const dir = resolvePath(cwd, word);
  return dir !== null && sameFolder(dir, cwd);
};

// Qué sube una orden con un solo push, o null: otra carpeta, otra rama o una opción que no sube la actual.
function pushTarget(code) {
  const named = code.match(IN_FOLDER);
  if (named && !isFolder(process.cwd(), named[1])) return null;
  const here = named ? code.replace(IN_FOLDER, "git") : code;
  const words = ELSEWHERE.test(here) ? null : pushArgs(here);
  if (!words) return null;
  const names = words.filter((word) => !word.startsWith("-"));
  if (names.length > 2 || words.some((word) => word.startsWith("-") && !SAFE_FLAG.test(word))) return null;
  return { remote: names[0] || "", ref: names[1] || "", ...(named && { dir: named[1] }) };
}

// Lo que un push borra (`drop`) y sube (`to`; vacío, la rama actual), para decirlo en el diálogo; null si no se sabe.
function pushWhat(code) {
  const words = ELSEWHERE.test(code) ? null : pushArgs(code);
  if (!words) return null;
  const flags = words.filter((word) => word.startsWith("-"));
  const removes = flags.some((flag) => flag === "-d" || flag === "--delete");
  if (flags.some((flag) => !SAFE_FLAG.test(flag) && !/^(-d|--delete|-f|--force.*)$/.test(flag))) return null;
  const refs = words.filter((word) => !word.startsWith("-")).slice(1);
  if (removes) return { drop: refs, to: [] };
  return { drop: refs.filter((ref) => ref.startsWith(":")).map((ref) => ref.slice(1)), to: refs.filter((ref) => !ref.startsWith(":")) };
}

const sameBranch = (ref, branch) => ["", branch, "HEAD", `HEAD:${branch}`, `${branch}:${branch}`].includes(ref);
const ask = (cwd, ...args) => {
  try {
    return git(cwd, args).trim();
  } catch {
    return "";
  }
};
const branchOf = (cwd) => ask(cwd, "symbolic-ref", "--short", "HEAD");
// Las ramas principales: main y master, la que marque el remoto y, sin él, la de init.defaultBranch si existe.
// Se preguntan una vez por hook, que dura una sola orden: cada llamada a Git cuenta contra su tiempo límite.
const known = new Map();
function mainBranches(cwd) {
  if (!known.has(cwd)) known.set(cwd, readMainBranches(cwd));
  return known.get(cwd);
}
function readMainBranches(cwd) {
  const remote = ask(cwd, "for-each-ref", "--format=%(symref)", "refs/remotes/*/HEAD")
    .split("\n")
    .map((ref) => ref.replace(/^refs\/remotes\/[^/]+\//, ""));
  // Sin remoto que la marque se pregunta por la local; con él no se gasta la llamada.
  const set = remote.some(Boolean) ? "" : ask(cwd, "config", "--get", "init.defaultBranch");
  const local = set && ask(cwd, "rev-parse", "--verify", "-q", `refs/heads/${set}`) ? [set] : [];
  return [...new Set(["main", "master", ...remote, ...local].filter(Boolean))];
}
const headOf = (cwd) => ask(cwd, "rev-parse", "--verify", "-q", "HEAD");

// Tras correr la orden aprobada: la rama y el HEAD que se subían.
function confirmPush(cwd, data, push) {
  if (!push || push.ran || push.id !== data.tool_use_id || push.turn !== turnOf(data) || push.command !== data.tool_input?.command) return push;
  if (push.dir && !isFolder(cwd, push.dir)) return undefined;
  const branch = branchOf(cwd);
  const head = headOf(cwd);
  if (!branch || !head || !sameBranch(push.ref, branch)) return undefined;
  const config = (key) => ask(cwd, "config", "--get", key);
  const remote = push.remote || config(`branch.${branch}.pushRemote`) || config("remote.pushDefault") || config(`branch.${branch}.remote`) || "origin";
  return { turn: push.turn, branch, head, remote, solo: push.solo, ran: true };
}

function pushedNow(cwd, data, push) {
  if (!push?.ran || !turnOf(data) || push.turn !== turnOf(data)) return false;
  if (branchOf(cwd) !== push.branch || headOf(cwd) !== push.head) return false;
  return ask(cwd, "rev-parse", "--verify", "-q", `refs/remotes/${push.remote}/${push.branch}`) === push.head;
}

module.exports = {
  isCode,
  testCommands,
  unknownTestRow,
  codeHash,
  exitCodeOf,
  record,
  save,
  missing,
  commitFiles,
  turnOf,
  pushTarget,
  pushWhat,
  sameBranch,
  branchOf,
  mainBranches,
  confirmPush,
  pushedNow,
};
