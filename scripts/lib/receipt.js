// RDD: el recibo de que las pruebas se ejecutaron con el código que se va a subir. Sin dependencias.
// - El comando de pruebas sale de la fila "Probar" de AGENTS.md.
// - El hash SHA-256 cubre los archivos de código y los manifiestos, con los saltos de línea normalizados, para que
//   dé lo mismo en Windows, macOS y Linux.
// - El recibo vive en la carpeta temporal del sistema: detecta un olvido o un cambio accidental, no un engaño.

const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const DIR = path.join(os.tmpdir(), "aps-hooks", "recibos");
const MAX_AGE_MS = 12 * 60 * 60 * 1000;
const MAX_FILES = 5000;
const MAX_BYTES = 2 * 1024 * 1024;
const CODE =
  /\.(js|mjs|cjs|ts|tsx|jsx|py|go|rs|java|kt|kts|rb|php|cs|c|cc|cpp|h|hpp|swift|sh|bash|ps1|vue|svelte)$|(^|\/)(package\.json|pyproject\.toml|go\.mod|Cargo\.toml|pom\.xml|build\.gradle(\.kts)?|composer\.json|Gemfile)$/;
const THIRD_PARTY = /(^|\/)(node_modules|vendor)\/|^\.(claude|agents)\/skills\//;

function isCode(relative) {
  const file = relative.replace(/\\/g, "/");
  return CODE.test(file) && !THIRD_PARTY.test(file);
}

function git(cwd, args) {
  return execFileSync("git", ["-c", "core.quotepath=false", ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 });
}

// Los comandos de la fila "Probar" de la tabla de comandos de AGENTS.md; vacío si no hay o dice "Por definir".
function testCommands(cwd) {
  let text;
  try {
    text = fs.readFileSync(path.join(cwd, "AGENTS.md"), "utf8");
  } catch {
    return [];
  }
  const row = text.split(/\r?\n/).find((line) => /^\|\s*Probar\s*\|/.test(line));
  if (!row) return [];
  return [...row.slice(row.indexOf("|", 1) + 1).matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()).filter((c) => c && !/^por definir$/i.test(c));
}

// El hash de todo el código del proyecto (versionado o sin versionar y no ignorado), o null si no se puede calcular.
function codeHash(cwd) {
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

function receiptFile(cwd) {
  return path.join(DIR, `${crypto.createHash("sha1").update(path.resolve(cwd)).digest("hex")}.json`);
}

function load(cwd) {
  try {
    const receipt = JSON.parse(fs.readFileSync(receiptFile(cwd), "utf8"));
    return Date.now() - (receipt.at || 0) > MAX_AGE_MS ? { commands: {} } : receipt;
  } catch {
    return { commands: {} };
  }
}

// Anota que un comando de pruebas terminó bien con el código de ahora.
function record(cwd, data) {
  const wanted = testCommands(cwd);
  const command = String(data.tool_input?.command || "");
  const matched = wanted.filter((c) => command.includes(c));
  if (!matched.length) return;
  const code = exitCodeOf(data.tool_response);
  if (code !== undefined && code !== 0) return;
  const hash = codeHash(cwd);
  if (!hash) return;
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

module.exports = { isCode, testCommands, codeHash, exitCodeOf, record, missing, commitFiles };
