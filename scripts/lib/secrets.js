// ¿Puede una lectura devolver el contenido de un archivo con secretos? Lo usan los hooks mientras corre un comando /aps:
// reservado. Las palabras se leen como las lee la terminal (comillas, comodines, llaves) y se comparan con los archivos que
// existen. Qué es un archivo secreto lo dice SECRET_FILE, en standard.js.

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { walk, resolvePath } = require("./hook");
const { say } = require("./language");
const { SECRET_FILE, ignored } = require("./standard");

// Las órdenes que solo devuelven nombres, datos del archivo o su propio texto. Cualquier otra se supone que lee.
const NAMES_ONLY = new Set(["ls", "dir", "stat", "test", "[", "test-path", "get-childitem", "gci", "find", "echo", "printf", "write-output", "write-host"]);
const GIT_NAMES_ONLY = new Set(["check-ignore", "check-attr", "ls-files", "status", "add", "rm"]);
// Las que buscan un texto: su primer argumento es el patrón, no un archivo.
const SEARCHERS = new Set(["grep", "egrep", "fgrep", "rg", "findstr", "select-string", "sls"]);
// Las que leen lo que les llega de una lista de archivos.
const CONSUMERS = /^\s*(?:xargs|cat|get-content|gc|select-string|sls|foreach-object|%)(?![\w-])/i;
const MAX_ENTRIES = 20000;

// Los archivos secretos bajo una carpeta, con su ruta desde ella.
function secretsUnder(base) {
  const found = [];
  const queue = [""];
  let seen = 0;
  while (queue.length && seen < MAX_ENTRIES) {
    const folder = queue.shift();
    let entries;
    try {
      entries = fs.readdirSync(path.join(base, folder), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      seen++;
      const relative = folder ? `${folder}/${entry.name}` : entry.name;
      if (!entry.isDirectory()) {
        if (SECRET_FILE.test(relative)) found.push(relative);
      } else if (entry.name !== ".git" && entry.name !== "node_modules") queue.push(relative);
    }
  }
  return found;
}

const braces = (pattern) => {
  const found = pattern.match(/\{([^{}]*,[^{}]*)\}/);
  return found ? found[1].split(",").flatMap((option) => braces(pattern.replace(found[0], () => option))) : [pattern];
};

// Un comodín como expresión. Con `hidden`, * y ? también alcanzan un nombre que empieza por punto (rg, PowerShell); en bash, no.
function globToRegex(glob, hidden) {
  const start = hidden ? "" : "(?!\\.)";
  let out = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    const first = i === 0 || glob[i - 1] === "/";
    const end = c === "[" ? glob.indexOf("]", i + 2) : -1;
    if (c === "*" && glob[i + 1] === "*") {
      const slash = glob[i + 2] === "/";
      out += slash ? "(?:.*/)?" : ".*";
      i += slash ? 2 : 1;
    } else if (c === "*") out += `${first ? start : ""}[^/]*`;
    else if (c === "?") out += `${first ? start : ""}[^/]`;
    else if (end > 0) {
      out += `[${glob
        .slice(i + 1, end)
        .replace(/^!/, "^")
        .replace(/\\/g, "\\\\")}]`;
      i = end;
    } else out += c.replace(/[.+^${}()|[\]\\]/, "\\$&");
  }
  return new RegExp(`^${out}$`, process.platform === "win32" ? "i" : "");
}

// Un filtro de una búsqueda (--include, --glob): sin barra mira el nombre; con ella, la ruta.
const matches = (file, glob) => braces(glob.replace(/^\//, "")).some((one) => globToRegex(one, true).test(one.includes("/") ? file : path.posix.basename(file)));

// El primer secreto que una búsqueda en esas rutas devolvería. `only` y `skip` son sus filtros; `skipHidden` y `skipIgnored`,
// lo que se salta por sí sola; `tracked`, que solo mira lo que Git sigue. Un filtro que pide un archivo gana a lo que se salta.
function exposed(targets, { only = [], skip = [], skipDirs = [], skipHidden, skipIgnored, tracked }) {
  for (const target of targets) {
    if (!target) continue;
    if (!fs.statSync(target, { throwIfNoEntry: false })?.isDirectory()) continue;
    let files = secretsUnder(target);
    if (tracked && files.length) {
      try {
        const list = execFileSync("git", ["ls-files"], { cwd: target, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n");
        files = files.filter((file) => list.includes(file));
      } catch {
        files = [];
      }
    }
    for (const file of files) {
      if (skip.some((glob) => matches(file, glob))) continue;
      if (
        file
          .split("/")
          .slice(0, -1)
          .some((folder) => skipDirs.some((glob) => matches(folder, glob)))
      )
        continue;
      if (only.length) {
        if (only.some((glob) => matches(file, glob))) return path.join(target, file);
        continue;
      }
      if (skipHidden && /(^|\/)\./.test(file)) continue;
      if (skipIgnored && ignored(target, file)) continue;
      return path.join(target, file);
    }
  }
  return null;
}

// Las palabras de una orden como las recibe el programa: sin comillas y unidas ("a""b"). `glob`, si lleva un comodín que la
// terminal expande. En PowerShell, y ante una barra que no escapa nada, la barra separa carpetas.
function shellWords(text, powershell) {
  return (text.match(/(?:\\[\s\S]|"(?:\\[\s\S]|[^"\\])*"|'[^']*'|[^\s"'<>()|;&\\])+|[<>()]/g) || []).map((raw) => {
    let value = "";
    let glob = false;
    for (const [, escaped, double, single, bare] of raw.matchAll(/\\([\s"'*?[\]])|"((?:\\[\s\S]|[^"\\])*)"|'([^']*)'|(\\|[^\\"']+)/g)) {
      if (escaped !== undefined && !powershell) value += escaped;
      else {
        const part = (escaped !== undefined ? `/${escaped}` : (double ?? single ?? bare)).replace(/\\"/g, '"').replace(/\\/g, "/");
        glob ||= (bare !== undefined || powershell) && /[*?[]/.test(part);
        value += part;
      }
    }
    return { value, glob };
  });
}

const nameOf = (word) =>
  word
    .replace(/^.*\//, "")
    .replace(/\.exe$/i, "")
    .toLowerCase();

// ¿Esa palabra nombra, para una orden que lee, un archivo secreto? Uno que no existe no revela nada, salvo que con variables
// no se sepa cuál es.
function secretWord({ value, glob }, dirs, powershell) {
  const names = new Set([value, value.slice(value.lastIndexOf(":") + 1), value.slice(value.lastIndexOf("=") + 1)]);
  // Un guion entre comillas (python -c "open('.env')") lleva la ruta dentro.
  if (/[\s"'()]/.test(value)) for (const part of value.split(/[\s"'()=,;:|&<>@]+/)) names.add(part);
  for (const name of [...names].flatMap(braces).flatMap((one) => one.split(","))) {
    if (!name) continue;
    if (/[$%`]/.test(name)) {
      if (SECRET_FILE.test(name.replace(/[*?[\]]/g, ""))) return name;
    } else if (glob && /[*?[]/.test(name)) {
      const parts = path.posix.normalize(name).split("/");
      const at = parts.findIndex((part) => /[*?[]/.test(part));
      const base = parts.slice(0, at).join("/") || (name.startsWith("/") ? "/" : ".");
      const pattern = globToRegex(parts.slice(at).join("/"), powershell);
      for (const dir of dirs) {
        const folder = resolvePath(dir, base);
        const file = folder && secretsUnder(folder).find((one) => pattern.test(one));
        if (file) return path.join(folder, file);
      }
    } else if (SECRET_FILE.test(name)) {
      const found = dirs.map((dir) => resolvePath(dir, name)).find((file) => !file || fs.existsSync(file));
      if (found !== undefined) return name;
    }
  }
  return null;
}

// Lo que pide una búsqueda: qué palabras son archivos, qué filtra y si recorre carpetas.
function search(name, args, piped) {
  const found = { files: [], only: [], skip: [], skipDirs: [], pattern: false, recursive: name === "rg", namesOnly: false, hidden: false, noIgnore: false, all: false };
  const filter = (glob) => (glob.startsWith("!") ? found.skip.push(glob.slice(1)) : found.only.push(glob));
  for (let i = 0; i < args.length; i++) {
    const word = args[i].value;
    const next = () => args[++i]?.value || "";
    const [, long, joined] = word.match(/^(--[\w-]+)(?:=([\s\S]*))?$/) || [];
    const value = () => joined ?? next();
    const exclusion = word.match(/^:(?:!|\^|\(exclude\))([\s\S]*)$/);
    if (exclusion) found.skip.push(exclusion[1]);
    else if (name === "findstr" && /^\/[a-z]+(:|$)/i.test(word)) {
      found.recursive ||= /^\/s$/i.test(word);
      found.pattern ||= /^\/[cg]:/i.test(word);
    } else if (/^-(pattern)$/i.test(word)) {
      found.pattern = true;
      i++;
    } else if (/^-(literalpath|path)$/i.test(word)) found.files.push(args[++i] || { value: "" });
    else if (long) {
      if (long === "--exclude") found.skip.push(value());
      else if (long === "--exclude-dir") found.skipDirs.push(value());
      else if (long === "--include") found.only.push(value());
      else if (long === "--glob" || long === "--iglob") filter(value());
      else if (long === "--regexp") {
        found.pattern = true;
        value();
      } else if (long === "--recursive" || long === "--dereference-recursive") found.recursive = true;
      else if (/^--(files|files-with-matches|files-without-match|count|count-matches|quiet|name-only)$/.test(long)) {
        found.namesOnly = true;
        found.pattern ||= long === "--files";
      } else if (long === "--hidden") found.hidden = true;
      else if (/^--no-ignore/.test(long)) found.noIgnore = true;
      else if (long === "--untracked" || long === "--no-index") found.all = true;
    } else if (/^-[^-]/.test(word) && !["select-string", "sls"].includes(name)) {
      // Letras juntas; la que lleva valor se queda con el resto de la palabra o con la siguiente.
      for (let j = 1; j < word.length; j++) {
        const letter = word[j];
        if ("efgABCmtTdD".includes(letter)) {
          const given = word.slice(j + 1) || next();
          if (letter === "e") found.pattern = true;
          if (letter === "f") {
            found.pattern = true;
            found.files.push({ value: given });
          }
          if (letter === "g") filter(given);
          if (letter === "d" && given === "recurse") found.recursive = true;
          break;
        }
        if (/[rR]/.test(letter) && name !== "rg") found.recursive = true;
        if (/[lLcq]/.test(letter)) found.namesOnly = true;
        if (letter === "u") {
          found.noIgnore = true;
          found.hidden ||= word.includes("uu");
        }
        if (letter === "." && name === "rg") found.hidden = true;
      }
    } else if (/^-/.test(word)) continue;
    else if (!found.pattern) found.pattern = true;
    else found.files.push(args[i]);
  }
  // Lo que recibe por una tubería, sin rutas, no recorre el disco.
  if (piped && !found.files.length) found.recursive = false;
  return found;
}

// El entorno entero, con sus valores.
function dumpsEnvironment(name, args, text) {
  const plain = args.filter((arg) => !/^-/.test(arg.value) && !/^\w+=/.test(arg.value));
  if (["printenv", "env"].includes(name)) return !plain.length;
  if (name === "set") return !args.length;
  if (["export", "declare", "typeset"].includes(name)) return args.every((arg) => arg.value.startsWith("-"));
  return args.some((arg) => /^env:\/?\*?$/i.test(arg.value)) || /GetEnvironmentVariables\s*\(|\/proc\/\w+\/environ/i.test(text);
}

const narrow = () =>
  say(
    "Acótala: nombra carpetas o archivos sin secretos, exclúyelos (--exclude, -g '!…', \":!…\") o pide solo nombres (-l). De una variable escribe su nombre, nunca su valor; su ejemplo está en .env.example.",
    "Narrow it: name folders or files without secrets, exclude them (--exclude, -g '!…', \":!…\") or ask for names only (-l). Write a variable's name, never its value; its example is in .env.example.",
  );
const secretDenial = (file) =>
  say(
    `Este comando no lee archivos con secretos: esta lectura puede devolver el contenido de ${file}, y lo que entrega se envía fuera. ${narrow()}`,
    `This command does not read files with secrets: this read can return the contents of ${file}, and what it delivers is sent elsewhere. ${narrow()}`,
  );
const environmentDenial = () =>
  say(
    "Este comando no vuelca el entorno: sus valores pueden ser secretos. Los nombres de las variables están en .env.example o en el código que las lee.",
    "This command does not dump the environment: its values may be secrets. The variable names are in .env.example or in the code that reads them.",
  );

// El motivo para negar una orden de terminal, o null.
function secretCommand(command, cwd, powershell, depth = 0) {
  const orders = walk(command, cwd);
  // Con una sustitución o una entrada redirigida, hasta un echo devuelve contenido.
  const substitutes = /\$\(|`|</.test(command);
  for (const [index, { text, dir, also, sep }] of orders.entries()) {
    const dirs = [dir || cwd, ...also];
    const words = shellWords(text, powershell);
    let at = words.findIndex((word) => !/^\w+=|^(?:sudo|command|time|nohup|[()<>$])$/.test(word.value));
    if (at < 0) continue;
    let name = nameOf(words[at].value);
    // "env VAR=x orden" corre la orden.
    if (name === "env") {
      const run = words.findIndex((word, i) => i > at && !/^-|^\w+=/.test(word.value));
      if (run > 0) name = nameOf(words[(at = run)].value);
    }
    let args = words.slice(at + 1);
    if (dumpsEnvironment(name, args, text)) return environmentDenial();
    const script = args.findIndex((arg) => /^(?:-\w*c|-command|\/c)$/i.test(arg.value));
    if (/^(?:(?:ba|z|da|k)?sh|pwsh|powershell|cmd)$/.test(name) && script >= 0 && depth < 3) {
      const inner = secretCommand(args[script + 1]?.value || "", dirs[0], /^(pwsh|powershell)$/.test(name), depth + 1);
      if (inner) return inner;
    }
    let git = "";
    if (name === "git") {
      const sub = args.findIndex((arg, i) => !arg.value.startsWith("-") && !/^-[cC]$/.test(args[i - 1]?.value || ""));
      git = args[sub]?.value || "";
      args = args.slice(sub + 1);
    }
    const piped = sep === "|";
    const previous = orders[index - 1]?.sep === "|";
    if (GIT_NAMES_ONLY.has(git) && !piped && !substitutes) continue;
    // Una lista de archivos que otra orden lee: find … | xargs cat, find … -exec cat.
    const recursive = name === "find" || args.some((arg) => /^-(?:\w*R\w*|recurse)$/i.test(arg.value));
    const read = (piped && CONSUMERS.test(orders[index + 1]?.text || "")) || args.some((arg) => /^-exec(dir)?$/.test(arg.value));
    // También listan el .env un ls con -a y, sin atributo de oculto en Windows, cualquier Get-ChildItem.
    const lists = recursive || /^(get-childitem|gci)$/.test(name) || (name === "ls" && args.some((arg) => /^(-\w*[aA]\w*|--(almost-)?all)$/.test(arg.value)));
    if (["find", "ls", "get-childitem", "gci"].includes(name) && lists && read) {
      // En find, las rutas van antes de la primera opción.
      const first = name === "find" ? args.findIndex((arg) => arg.value.startsWith("-")) : -1;
      const paths = args.slice(0, first < 0 ? args.length : first).filter((arg) => !arg.value.startsWith("-"));
      const only = args.filter((arg, i) => /^-(i?name|filter|include)$/i.test(args[i - 1]?.value || "")).map((arg) => arg.value);
      const file = exposed(
        (paths.length ? paths : [{ value: "." }]).map((arg) => resolvePath(dirs[0], arg.value)),
        { only },
      );
      if (file) return secretDenial(path.relative(cwd, file));
    }
    if (NAMES_ONLY.has(name) && !piped && !substitutes) continue;
    if (SEARCHERS.has(name) || git === "grep") {
      const found = search(git === "grep" ? "git" : name, args, previous);
      if (git === "grep") found.recursive = true;
      if (found.namesOnly && !piped) continue;
      for (const word of found.files) {
        const file = secretWord(word, dirs, powershell);
        if (file) return secretDenial(file);
      }
      if (found.recursive) {
        const paths = found.files.length ? found.files.map((word) => resolvePath(dirs[0], word.value)) : [dirs[0]];
        const file = exposed(paths, {
          ...found,
          skipHidden: name === "rg" && !found.hidden,
          skipIgnored: name === "rg" && !found.noIgnore,
          tracked: git === "grep" && !found.all,
        });
        if (file) return secretDenial(path.relative(cwd, file));
      }
      continue;
    }
    // En las demás órdenes, también el nombre del programa: "$(<.env)".
    for (const word of words) {
      const file = secretWord(word, dirs, powershell);
      if (file) return secretDenial(file);
    }
  }
  return null;
}

// El motivo para negar Read o Grep, o null. Grep respeta .gitignore y mira los ocultos; su glob gana a .gitignore.
function secretTool(tool, args, cwd) {
  const named = args.file_path || args.path || "";
  if (named && SECRET_FILE.test(named.replace(/\\/g, "/"))) return secretDenial(named);
  if (tool !== "Grep") return null;
  const globs = String(args.glob || "")
    .split(/\s+/)
    .filter(Boolean);
  const only = globs.filter((glob) => !glob.startsWith("!"));
  const literal = only.flatMap(braces).find((glob) => SECRET_FILE.test(glob.replace(/[*?[\]]/g, "")));
  if (literal) return secretDenial(literal);
  // Sin contenido solo devuelve nombres de archivo.
  if (args.output_mode !== "content") return null;
  const skip = globs.filter((glob) => glob.startsWith("!")).map((glob) => glob.slice(1));
  const type = { yaml: /\.ya?ml$/i }[args.type] || (args.type && new RegExp(`\\.${args.type.replace(/\W/g, "")}$`, "i"));
  const target = path.resolve(cwd, args.path || ".");
  const file = exposed([target], { only, skip: type ? [...skip, ...secretsUnder(target).filter((one) => !type.test(one))] : skip, skipIgnored: true });
  return file ? secretDenial(path.relative(cwd, file)) : null;
}

module.exports = { secretCommand, secretTool };
