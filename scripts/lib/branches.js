// Las ramas del proyecto: el modelo que declara en docs/preferences.md ("Ramas: según modelo" y su tabla) y dónde no se
// puede trabajar. Lo que importa de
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

// El nombre de una rama, escrito con o sin refs/ o heads/ (git completa lo que falta) y con el + de un refspec.
const branchName = (ref) => String(ref || "").replace(/^\+?(refs\/)?(heads\/)?/, "");

// ¿Es la opción larga, entera, con su valor (=x) o abreviada como la acepta git? --force es otra opción, no una
// abreviatura de --force-create.
function isLong(arg, long) {
  const name = arg.split("=")[0];
  return name === long || (name.length > 3 && name.startsWith("--") && long.startsWith(name) && name !== "--force");
}
const flagged = (args, short, ...long) => args.some((arg) => long.some((name) => isLong(arg, name)) || (short && new RegExp(`^-[a-zA-Z]*[${short}]`).test(arg)));

// La rama que crea a la fuerza checkout -B o switch -C, también pegada a su opción: -Bmain, --force-create=main.
function glued(sub, args) {
  if (sub !== "checkout" && sub !== "switch") return null;
  const short = new RegExp(`^-[a-zA-Z]*?${sub === "checkout" ? "B" : "C"}(.+)$`);
  for (const arg of args) {
    const found = arg.match(short)?.[1] ?? (sub === "switch" && arg.includes("=") && isLong(arg, "--force-create") ? arg.slice(arg.indexOf("=") + 1) : null);
    if (found) return found;
  }
  return null;
}

// Las palabras de symbolic-ref: la referencia y, si la escribe, su destino. El valor de -m no es ninguna.
const symbolic = (args) => args.filter((arg, i) => !arg.startsWith("-") && args[i - 1] !== "-m");

// Las ramas permanentes que una orden de git borraría o reescribiría. `current` es la rama en la que corre; `remotes`, los
// remotos del repositorio; `all`, las ramas del modelo, para lo que alcanza a las que no se nombran; `isPath`, si una
// palabra es un archivo o una carpeta; `trunk`, que no hay modelo: ahí un reset de rutas desde un commit anterior pasa.
function endangered({ sub, args }, permanent, current, { remotes = [], all = [], isPath = () => false, trunk = false } = {}) {
  const plain = args.filter((arg) => !arg.startsWith("-"));
  const flag = (short, ...long) => flagged(args, short, ...long);
  // Ponerse al día con su propio remoto no la reescribe.
  // Las llaves de @{u} pueden llegar sin cerrar al partir la orden en palabras.
  const own = (ref) => ["@u", "@upstream", ...remotes.map((remote) => `${remote}/${current}`)].includes(ref.replace(/[{}]/g, ""));
  let names = [];
  // --remotes exacto: abreviarlo no puede saltarse la revisión.
  if (sub === "branch" && !args.some((arg) => arg === "--remotes" || /^-[a-zA-Z]*r/.test(arg))) {
    const forced = flag("fMC", "--force");
    if (flag("dD", "--delete")) names = plain;
    else if (flag("mM", "--move")) {
      // La que se renombra desaparece; la del nombre nuevo se pisa solo si se fuerza.
      const [from, to] = plain.length > 1 ? plain : [current, plain[0]];
      names = forced ? [from, to] : [from];
    } else if (flag("cC", "--copy")) names = forced ? [plain.length > 1 ? plain[1] : plain[0]] : [];
    else if (forced) names = plain.slice(0, 1);
  } else if ((sub === "checkout" && flag("B")) || (sub === "switch" && flag("C", "--force-create"))) names = [glued(sub, args), ...plain.slice(0, 1)];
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
    // Mover la rama atrás o a otra la reescribe, con modo o sin él; ponerla como su remoto o quitar algo de lo preparado
    // (archivos que existen o un patrón), no.
    const to = plain[0];
    const same = !to || to === "HEAD" || to === "@" || own(to);
    const path = (word) => /[*?]/.test(word) || isPath(word);
    const after = () => plain.length > 1 && plain.slice(1).every(path);
    const paths = () => path(to) || after();
    if (to && !(trunk && after() && !flag("", "--hard", "--soft", "--keep", "--merge")) && (/[~^]/.test(to) || (!same && (flag("", "--hard", "--soft", "--keep", "--merge") || !paths()))))
      names = [current];
  } else if (sub === "update-ref") names = plain.slice(0, 1);
  else if (sub === "symbolic-ref") {
    // Con un destino o con -d escribe la referencia, como update-ref; con un solo nombre, la lee.
    const words = symbolic(args);
    if (words.length > 1 || flag("d", "--delete")) names = words.slice(0, 1);
  }
  return names.map(branchName).filter((name) => name && permanent(name));
}

// Una rama que no se puede saber.
const UNKNOWN = "?";
// Un nombre que git rechaza (git check-ref-format): crear esa rama falla y la actual sigue siendo la misma.
const REJECTED = /\.\.|@\{|\/\/|\/\.|\.lock(\/|$)|[\p{Cc} ~^:?*[\\]|^[-./]|[/.]$|^(@|HEAD)$/u;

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
  if ((creates >= 0 || tracks) && REJECTED.test(to)) return on;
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
      const branch = branchName(name?.[1] || name?.[2]);
      return writes && name && permanent(branch) ? [branch] : [];
    });
}

const git = (dir, ...args) => {
  try {
    return execFileSync("git", args, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
};
const lines = (text) =>
  String(text || "")
    .split("\n")
    .filter(Boolean);

// ¿Está ya en `into` todo lo que `ref` cambia desde `base`? Entonces fusionarla (también tras un squash) no cambiaría nada.
function contained(dir, ref, base, into) {
  // Los tres árboles de una vez: si el trabajo no cambia nada desde la base, no hay nada que dar por integrado.
  const [mine, common, theirs] = lines(git(dir, "rev-parse", `${ref}^{tree}`, `${base}^{tree}`, `${into}^{tree}`));
  return mine !== common && lines(git(dir, "merge-tree", "--write-tree", into, ref))[0] === theirs;
}

// ¿Está probado que `into` tiene el contenido de `ref`? Un merge driver propio puede descartar cambios en el ensayo.
function provablyIn(dir, ref, into) {
  const base = git(dir, "merge-base", ref, into);
  return Boolean(base) && git(dir, "config", "--get-regexp", "^merge\\..+\\.driver$") === null && plainMerge(dir, ref, base) && contained(dir, ref, base, into);
}

// ¿Se fusionan como siempre los archivos que cambia `ref`? Con el atributo merge (union, binary…) el ensayo puede dar por
// integrado lo que no está.
function plainMerge(dir, ref, base) {
  // Desde la raíz: diff da rutas desde ella y check-attr las lee desde la carpeta en la que corre.
  const top = git(dir, "rev-parse", "--show-toplevel") || dir;
  const changed = git(dir, "diff", "--name-only", "--no-renames", "-z", base, ref);
  if (!changed) return changed === "";
  try {
    const out = execFileSync("git", ["check-attr", "--stdin", "-z", "merge"], { cwd: top, encoding: "utf8", input: changed, stdio: ["pipe", "pipe", "ignore"] });
    return out.split("\0").every((value, i) => i % 3 !== 2 || value === "unspecified" || value === "set");
  } catch {
    return false;
  }
}

// La permanente en la que el trabajo de la rama actual ya está, o null. Con commit de merge, HEAD es un padre que no es el
// primero y no está en la línea de ninguna permanente (una rama recién creada sí lo está). Tras un squash, fusionarla no
// cambiaría nada. Un fast-forward no se distingue de una rama nueva, y sin traer los cambios del remoto no se ve: entonces
// no se dice que esté integrada.
function integrated(dir, permanent, head) {
  // Las que apuntan al mismo commit (la local y la del remoto) dan la misma respuesta: se mira la primera. Cada llamada a
  // git cuesta, y un filtro sin tiempo deja pasar.
  const seen = new Set();
  const refs = [];
  for (const line of lines(git(dir, "for-each-ref", "--format=%(objectname) %(refname)", "refs/remotes", "refs/heads"))) {
    const [commit, ref] = line.split(" ");
    if (ref.endsWith("/HEAD") || seen.has(commit) || !permanent(ref.replace(/^refs\/(heads|remotes\/[^/]+)\//, ""))) continue;
    seen.add(commit);
    refs.push(ref);
  }
  let own = null;
  for (const ref of refs) {
    let done = false;
    const base = git(dir, "merge-base", "HEAD", ref);
    if (base === head) {
      const merged = lines(git(dir, "rev-list", "--merges", "--parents", "--max-count=500", `HEAD..${ref}`)).some((line) => line.split(" ").slice(2).includes(head));
      if (merged) own ??= new Set(lines(git(dir, "rev-list", "--first-parent", "--max-count=5000", ...refs)));
      done = merged && !own.has(head);
    } else if (base) done = contained(dir, "HEAD", base, ref);
    if (done) return ref.replace(/^refs\/(heads|remotes\/[^/]+)\//, "");
  }
  return null;
}

// Por qué en esta carpeta no se puede trabajar: su rama es permanente ({ name }) o ya se integró ({ name, into }); o null.
// Sin commits, sin rama o resolviendo un merge que la persona aprobó, se puede: entonces ni se pregunta por las
// principales (`mainsOf`).
function closed(dir, mainsOf) {
  // Todo en una llamada: cada git cuesta, y un filtro sin tiempo deja pasar.
  const [head, ref, gitDir] = lines(git(dir, "rev-parse", "HEAD", "--symbolic-full-name", "HEAD", "--absolute-git-dir"));
  if (!ref?.startsWith("refs/heads/") || ["MERGE_HEAD", "CHERRY_PICK_HEAD"].some((file) => fs.existsSync(path.join(gitDir, file)))) return null;
  const name = ref.slice("refs/heads/".length);
  const mains = mainsOf(dir);
  const found = model(dir, mains);
  const permanent = (branch) => mains.includes(branch) || Boolean(find(found, branch));
  if (permanent(name)) return { name };
  const into = integrated(dir, permanent, head);
  return into ? { name, into } : null;
}

// La rama compartida de los cambios pequeños (git.md, Agrupar lo pequeño). Solo donde el proyecto tiene la regla escrita.
const DAY_BRANCH = /^chore\/dia-(\d{4}-\d{2}-\d{2})(-\d+)?$/;
// Con la fecha local de la persona.
const today = () => new Date().toLocaleDateString("sv-SE");
function grouping(dir) {
  try {
    return /^## Agrupar lo pequeño/m.test(fs.readFileSync(path.join(dir, "docs", "guidelines", "git.md"), "utf8"));
  } catch {
    return false;
  }
}

// Las ramas del día de fechas anteriores con commits que ningún remoto tiene y que la principal aún no recibió.
function pendingDays(dir, mains) {
  if (!git(dir, "remote")) return [];
  const old = lines(git(dir, "for-each-ref", "--format=%(refname:short)", "refs/heads/chore")).filter((name) => (name.match(DAY_BRANCH)?.[1] || today()) < today());
  if (!old.length) return [];
  const main = mains.flatMap((name) => [`origin/${name}`, name]).find((ref) => git(dir, "rev-parse", "--verify", "-q", ref));
  if (!main) return [];
  return old.flatMap((name) => {
    const count = Number(git(dir, "rev-list", "--count", name, "--not", "--remotes"));
    const base = git(dir, "merge-base", name, main);
    return count && base && !contained(dir, name, base, main) ? [{ name, count }] : [];
  });
}

// Las opciones de merge, rebase y sus parientes cuyo valor va en la palabra siguiente.
const VALUED = /^(-m|-F|-s|--strategy|-X|--strategy-option|--cleanup|--onto|--exec|-x|--whitespace|--empty|--mainline)$/;

// Las ramas a las que una orden de git lleva trabajo de otro sitio, sin solicitud. Ponerse al día con su remoto no cuenta.
function brings({ sub, args }, current, remotes) {
  if (args.some((arg) => /^--(abort|continue|quit|skip)$/.test(arg))) return [];
  const words = args.filter((arg, i) => !arg.startsWith("-") && !VALUED.test(args[i - 1] || ""));
  const mirrors = (ref, name) => remotes.some((remote) => ref === `${remote}/${name}`);
  const own = (ref) => ["@u", "@upstream", "HEAD"].includes(ref.replace(/[{}]/g, "")) || mirrors(ref, current);
  const flag = (short, ...long) => flagged(args, short, ...long);
  const short = branchName;
  if (sub === "merge") return words.every(own) ? [] : [current];
  if (sub === "rebase") return words.length && (args.includes("--onto") || !own(words[0])) ? [words[1] || current] : [];
  if (sub === "cherry-pick" || sub === "revert") return words.length ? [current] : [];
  if (sub === "am") return [current];
  if (sub === "pull" || sub === "fetch") {
    // Un refspec origen:destino escribe su destino, sea cual sea la rama actual.
    const into = words
      .slice(1)
      .filter((ref) => ref.includes(":"))
      .map((ref) => ref.split(":").map(short))
      .filter(([from, to]) => from && to && from !== to && !mirrors(from.replace(/^refs\/remotes\//, ""), to))
      .map(([, to]) => to);
    const merges = sub === "pull" && words.slice(1).some((ref) => ref !== current && !own(ref));
    return [...new Set([...(merges ? [current] : []), ...into])];
  }
  if (sub === "reset") return words[0] && !own(words[0]) && flag("", "--hard", "--soft", "--keep", "--merge") ? [current] : [];
  const excluded = args.some((arg) => ["--delete", "--move", "--remotes"].includes(arg) || /^-[a-zA-Z]*[dDmMr]/.test(arg));
  if ((sub === "branch" && flag("f", "--force") && !excluded) || (sub === "checkout" && flag("B")) || (sub === "switch" && flag("C", "--force-create"))) {
    const attached = glued(sub, args);
    const [name, start = current] = attached ? [attached, words[0]] : words;
    return name && start !== name && !mirrors(start, name) ? [short(name)] : [];
  }
  if (sub === "push")
    return words
      .slice(1)
      .filter((ref) => ref.includes(":"))
      .map((ref) => ref.split(":").map(short))
      .filter(([from, to]) => from && to && (from === "HEAD" ? current : from) !== to)
      .map(([, to]) => to);
  if (sub === "symbolic-ref") return symbolic(args).length > 1 ? [short(symbolic(args)[0])] : [];
  return sub === "update-ref" && words[0] ? [short(words[0])] : [];
}

// Lo que una orden cambia sin redirigir su salida; las redirecciones y las copias las dice shellWrites. Es la única lista.
// `paths`, lo que nombra; `any`, cambia archivos sin nombrarlos; `loss`, solo cuenta si Git ya los sigue. `name` es el
// programa y `git`, su orden si es git. Lo que no está aquí (otro programa que escriba) queda para el bloqueo del commit.
// Una orden sin nada de esto no escribe: así una línea enorme no se recorre orden por orden.
const MAY_WRITE =
  />|\b(set-content|add-content|out-file|new-item|tee|touch|cp|mv|copy|move|copy-item|move-item|ren|rename-item|rm|rmdir|unlink|del|erase|ri|remove-item|truncate|clear-content|sed|perl|apply|stash|restore|checkout)\b/i;
const REMOVES = /^(rm|rmdir|unlink|del|erase|ri|remove-item|truncate|clear-content|mv|move|move-item|ren|rename-item)$/;
function rewrites(name, args, git) {
  const plain = (list) => list.filter((arg) => !arg.startsWith("-") && !/[<>]/.test(arg));
  const has = (pattern) => args.some((arg) => pattern.test(arg));
  if (git) {
    const at = args.indexOf("--");
    if (git === "rm" || git === "mv") return { paths: plain(args) };
    if (git === "apply") return has(/^--(check|stat|numstat|summary|cached)$/) ? null : { any: true };
    if (git === "stash") return /^(pop|apply)$/.test(args[0]) ? { any: true } : null;
    // Sin otro origen, restaurar solo deshace lo que está sin confirmar.
    if (git === "restore") {
      if (!has(/^(--source|-s)/) || (has(/^(--staged|-S)$/) && !has(/^(--worktree|-W)$/))) return null;
      return { paths: plain(args.filter((arg, i) => !/^(--source|-s)$/.test(args[i - 1] || ""))) };
    }
    if (git !== "checkout" || has(/^-[bB]$/)) return null;
    const refs = plain(at < 0 ? args : args.slice(0, at));
    const paths = at < 0 ? refs.slice(1) : refs.length ? args.slice(at + 1) : [];
    return paths.length ? { paths } : null;
  }
  if (REMOVES.test(name)) return { paths: plain(args), loss: true };
  // Los editores en sitio: sed -i y perl -i.
  if (!/^(sed|perl)$/.test(name) || !has(/^(--in-place|-[a-zA-Z]*i)/)) return null;
  const scripted = has(/^-[a-zA-Z]*[ef]$/);
  const files = plain(args.filter((arg, i) => !/^-[a-zA-Z]*[ef]$/.test(args[i - 1] || "")));
  return { paths: scripted ? files : files.slice(1) };
}

module.exports = { today, grouping, pendingDays, MAY_WRITE, rewrites, closed, brings, ROLES, DECLARED, rows, valid, pattern, find, model, endangered, switched, apiEndangered, UNKNOWN, provablyIn };
