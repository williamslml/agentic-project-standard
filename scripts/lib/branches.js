// El modelo de ramas que un proyecto declara en docs/preferences.md ("Ramas: según modelo" y su tabla). Lo que importa de
// una rama es su papel, no su nombre: aquí no hay ninguno escrito. Sin modelo, todo sigue como en desarrollo troncal.
// Sin dependencias.

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const FILE = "docs/preferences.md";
const ROLES = ["integración", "producción", "entorno", "versión"];
const DECLARED = /^- Ramas: según modelo\./m;
const HEADER = /^\|\s*Rama\s*\|\s*Papel\s*\|/;
// Una fila no puede abarcar las ramas de trabajo (git.md): con ella se borrarían las reglas que las protegen. Un comodín
// pide un comienzo fijo.
const WORK = /^(?:feat|fix|refactor|docs|test|chore|perf|ci|build)\//;
const NAME = /^[\w.-][\w./-]*(?:\*[\w./-]*)?$/;

const cell = (text) => text.trim().replace(/`/g, "");

// Las filas de la tabla, válidas o no.
function rows(text) {
  const lines = String(text || "").split(/\r?\n/);
  const start = lines.findIndex((line) => HEADER.test(line));
  if (start < 0) return [];
  const found = [];
  for (const line of lines.slice(start + 2)) {
    if (!line.startsWith("|")) break;
    const [name = "", role = "", origin = "", target = "", means = ""] = line.split("|").slice(1).map(cell);
    found.push({ name, role: role.toLowerCase(), origin, target, means });
  }
  return found;
}

const valid = (row) => NAME.test(row.name) && !WORK.test(row.name) && ROLES.includes(row.role);

const pattern = (row) => row.name.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[\\w./-]*");

// La fila que declara una rama, o undefined.
const find = (model, name) => (model || []).find((row) => new RegExp(`^${pattern(row)}$`).test(name));

// El modelo vigente, o null. Cuenta la copia de la carpeta y la confirmada en cada rama principal: quitar una fila en una
// rama de trabajo no quita la protección.
function model(dir, mains) {
  const texts = [];
  try {
    texts.push(fs.readFileSync(path.join(dir, FILE), "utf8"));
  } catch {
    // Sin el archivo en la carpeta, quedan las copias confirmadas.
  }
  try {
    const refs = [...mains.flatMap((name) => [name, `origin/${name}`]), "origin/HEAD"];
    // Una sola llamada a git para todas las copias; la que no existe responde "missing".
    texts.push(
      ...execFileSync("git", ["cat-file", "--batch"], {
        cwd: dir,
        input: refs.map((ref) => `${ref}:${FILE}\n`).join(""),
        encoding: "utf8",
        stdio: ["pipe", "pipe", "ignore"],
      }).split(/^(?:[0-9a-f]{40,64} blob \d+|.* missing)$/m),
    );
  } catch {
    // Sin Git no hay copias confirmadas.
  }
  const found = new Map();
  for (const text of texts) if (DECLARED.test(text)) for (const row of rows(text).filter(valid)) if (!found.has(row.name)) found.set(row.name, row);
  return found.size ? [...found.values()] : null;
}

const UNDO = /^--(abort|continue|skip|quit|edit-todo|show-current-patch)$/;

// Las ramas permanentes que una orden de git borraría o reescribiría. `current` es la rama en la que corre.
function endangered({ sub, args }, permanent, current) {
  const plain = args.filter((arg) => !arg.startsWith("-"));
  const flag = (short, ...long) => args.some((arg) => long.includes(arg) || new RegExp(`^-[a-zA-Z]*[${short}]`).test(arg));
  let names = [];
  if (sub === "branch" && !flag("r", "--remotes")) {
    if (flag("dD", "--delete")) names = plain;
    else if (flag("mM", "--move")) names = plain.length > 1 ? [plain[0]] : [current];
    else if (flag("f", "--force")) names = plain.slice(0, 1);
  } else if ((sub === "checkout" && flag("B")) || (sub === "switch" && flag("C", "--force-create"))) names = plain.slice(0, 1);
  else if (sub === "push") {
    const refs = plain.slice(1);
    names = flag("d", "--delete") ? refs : refs.filter((ref) => ref.startsWith(":")).map((ref) => ref.slice(1));
  } else if (sub === "rebase" && !args.some((arg) => UNDO.test(arg))) {
    // Con la rama escrita al final (git rebase base rama), es ella; --onto lleva delante su propio valor.
    const own = plain.filter((arg) => arg !== args[args.indexOf("--onto") + 1] || !args.includes("--onto"));
    names = [own.length > 1 ? own.at(-1) : current];
  } else if (sub === "reset" && !args.includes("--")) {
    // Mover la rama atrás o a otra la reescribe; ponerla como su remoto o quitar algo de lo preparado, no.
    const to = plain[0];
    const same = !to || ["HEAD", "@{u}", "@{upstream}", `origin/${current}`].includes(to);
    if (to && (/[~^]/.test(to) || (!same && args.some((arg) => /^--(hard|soft|keep|merge)$/.test(arg))))) names = [current];
  } else if (sub === "update-ref") names = plain.slice(0, 1);
  return names.map((name) => name.replace(/^refs\/heads\//, "")).filter((name) => name && permanent(name));
}

module.exports = { ROLES, DECLARED, rows, valid, pattern, find, model, endangered };
