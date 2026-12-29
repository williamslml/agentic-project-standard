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
const TYPES = ["feat", "fix", "refactor", "docs", "test", "chore", "perf", "ci", "build"];
const WORK = new RegExp(`^(?:${TYPES.join("|")})/`);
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

// Con comodín, su comienzo fijo tampoco puede ser el de un <tipo>/: "f*" abarcaría feat/ y fix/.
const wide = (name) => name.includes("*") && TYPES.some((type) => `${type}/`.startsWith(name.split("*")[0]));
const valid = (row) => NAME.test(row.name) && !WORK.test(row.name) && !wide(row.name) && ROLES.includes(row.role);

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
// Las opciones de rebase cuyo valor va en la palabra siguiente: no es una rama.
const REBASE_VALUED = /^(--onto|--exec|-x|--strategy|-s|--strategy-option|-X|--whitespace|--empty)$/;

// Las ramas permanentes que una orden de git borraría o reescribiría. `current` es la rama en la que corre; `remotes`, los
// remotos del repositorio; `all`, las ramas del modelo, para lo que alcanza a las que no se nombran.
function endangered({ sub, args }, permanent, current, { remotes = [], all = [] } = {}) {
  const plain = args.filter((arg) => !arg.startsWith("-"));
  const flag = (short, ...long) => args.some((arg) => long.includes(arg) || (short && new RegExp(`^-[a-zA-Z]*[${short}]`).test(arg)));
  // Ponerse al día con su propio remoto no la reescribe.
  // Las llaves de @{u} pueden llegar sin cerrar al partir la orden en palabras.
  const own = (ref) => ["@u", "@upstream", ...remotes.map((remote) => `${remote}/${current}`)].includes(ref.replace(/[{}]/g, ""));
  let names = [];
  if (sub === "branch" && !flag("r", "--remotes")) {
    const forced = flag("fMC", "--force");
    if (flag("dD", "--delete")) names = plain;
    else if (flag("mM", "--move")) {
      // La que se renombra desaparece; la del nombre nuevo se pisa solo si se fuerza.
      const [from, to] = plain.length > 1 ? plain : [current, plain[0]];
      names = forced ? [from, to] : [from];
    } else if (flag("cC", "--copy")) names = forced ? [plain.length > 1 ? plain[1] : plain[0]] : [];
    else if (forced) names = plain.slice(0, 1);
  } else if ((sub === "checkout" && flag("B")) || (sub === "switch" && flag("C", "--force-create"))) names = plain.slice(0, 1);
  else if (sub === "worktree" && args[0] === "add") {
    const at = args.findIndex((arg) => arg.startsWith("-B"));
    if (at >= 0) names = [args[at].slice(2) || args[at + 1]];
  } else if (sub === "fetch" || sub === "pull") {
    // Un refspec forzado escribe su destino; sin forzar, solo avanza.
    const force = flag("f", "--force");
    names = plain.filter((ref) => ref.includes(":") && (force || ref.startsWith("+"))).map((ref) => ref.slice(ref.indexOf(":") + 1));
  } else if (sub === "push") {
    const refs = plain.slice(1);
    // --mirror borra en el remoto lo que no se nombra; --prune, solo si no se nombra qué o es un patrón.
    if (flag("", "--mirror") || (flag("", "--prune") && (!refs.length || refs.some((ref) => ref.includes("*"))))) names = all;
    else names = flag("d", "--delete") ? refs : refs.filter((ref) => ref.startsWith(":")).map((ref) => ref.slice(1));
  } else if (sub === "rebase" && !args.some((arg) => UNDO.test(arg))) {
    // Con la rama escrita al final (git rebase base rama), es ella; con --root no hay base delante.
    const words = args.filter((arg, i) => !arg.startsWith("-") && !REBASE_VALUED.test(args[i - 1] || ""));
    const named = words[args.includes("--root") ? 0 : 1];
    const synced = !named && !args.includes("--onto") && !args.includes("--root") && (!words.length || own(words[0]));
    names = synced ? [] : [named || current];
  } else if (sub === "reset" && !args.includes("--")) {
    // Mover la rama atrás o a otra la reescribe; ponerla como su remoto o quitar algo de lo preparado, no.
    const to = plain[0];
    const same = !to || to === "HEAD" || own(to);
    if (to && (/[~^]/.test(to) || (!same && args.some((arg) => /^--(hard|soft|keep|merge)$/.test(arg))))) names = [current];
  } else if (sub === "update-ref") names = plain.slice(0, 1);
  return names.map((name) => String(name || "").replace(/^refs\/heads\//, "")).filter((name) => name && permanent(name));
}

// Una rama que no se puede saber.
const UNKNOWN = "?";

// Las ramas en las que puede quedar la orden tras un git switch o checkout, partiendo de `on`. `exists` dice si es una rama
// (también de un remoto); `local`, si ya está aquí;
// `stays`, si lo nombrado deja la rama como está (un commit suelto o un archivo).
function switched({ sub, args }, on, { exists, local, stays }) {
  if (!["switch", "checkout"].includes(sub) || args.includes("--") || args.includes("--detach")) return on;
  const short = (letters) => args.findIndex((arg) => new RegExp(`^-[a-zA-Z]*[${letters}]$`).test(arg));
  const long = args.findIndex((arg) => /^--(create|force-create|orphan)$/.test(arg));
  const creates = long >= 0 ? long : short("cCbB");
  const tracks = args.includes("--track") || short("t") >= 0;
  const words = args.filter((arg) => arg === "-" || !arg.startsWith("-"));
  // Varias palabras sin crear rama: restaura archivos.
  if (creates < 0 && !tracks && words.length !== 1) return on;
  const named = creates >= 0 ? args[creates + 1] : words[0];
  const to = tracks && creates < 0 ? named?.replace(/^(refs\/remotes\/)?[^/]+\//, "") : named;
  if (!to) return on;
  if (to === "-" || /^@\{|[$`%]/.test(to)) return [...new Set([...on, UNKNOWN])];
  // Crear una que ya existe falla, salvo que se fuerce.
  if (creates >= 0 || tracks) return local(to) && short("CB") < 0 && !args.includes("--force-create") ? on : [to];
  if (exists(to)) return [to];
  return stays(to, sub) ? on : [...new Set([...on, UNKNOWN])];
}

// La rama permanente que una llamada a la API borra, renombra o mueve.
function apiEndangered(command, permanent) {
  return command
    .split(/[;&|\n]+/)
    .filter((order) => /(?:^|[\s(/])gh(?:\.exe)?\s+api\s/.test(order))
    .flatMap((order) => {
      const words = order.replace(/["']/g, "");
      const method = words.match(/(?:\s-X\s*|\s--method(?:=|\s+))([A-Za-z]+)/)?.[1];
      // Con campos y sin método, gh envía POST.
      const writes = method ? !/^(get|head)$/i.test(method) : /\s(-f|-F|--field|--raw-field|--input)[\s=]?/.test(words);
      const name = words.match(/\/git\/refs\/heads\/([^\s?]+)|\/branches\/([^\s?]+?)\/rename(?=[\s?]|$)/);
      return writes && name && permanent(name[1] || name[2]) ? [name[1] || name[2]] : [];
    });
}

module.exports = { ROLES, DECLARED, rows, valid, pattern, find, model, endangered, switched, apiEndangered, UNKNOWN };
