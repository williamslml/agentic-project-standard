// El flujo de Git (ADR 0021): qué falta para poder subir, qué no se puede deshacer y cuándo la corrección de la CI sube
// sin diálogo. Ante la duda, cada función responde lo que hace preguntar. Sin dependencias.

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { DIR, split, walk, resolvePath } = require("./hook");
const receipt = require("./receipt");
const branches = require("./branches");

// La salida de git, o null si falla: no saber no es lo mismo que no haber nada.
const git = (dir, ...args) => {
  try {
    return execFileSync("git", ["-c", "core.quotepath=false", ...args], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 16 * 1024 * 1024 }).trim();
  } catch {
    return null;
  }
};
const lines = (text) =>
  String(text || "")
    .split("\n")
    .filter(Boolean);

// ── Lo que falta antes de subir ────────────────────────────────────────────

// Los archivos en seguimiento con cambios sin confirmar. Los que no se siguen no cuentan.
function dirty(dir) {
  const out = git(dir, "status", "--porcelain", "--untracked-files=no");
  return lines(out).map((line) => line.replace(/^.{1,2}\s+/, "").replace(/^.* -> /, ""));
}

// ¿Lleva código lo que se sube? Frente a la rama remota o, sin ella, la principal. Si no se puede saber, sí.
function pushesCode(dir) {
  const branch = receipt.branchOf(dir);
  const mains = receipt.mainBranches(dir);
  const base = ["@{upstream}", "origin/HEAD", ...mains.map((name) => `origin/${name}`), ...mains].find((ref) => ref !== branch && git(dir, "rev-parse", "--verify", "-q", ref) !== null);
  const changed = base ? git(dir, "diff", "--name-only", `${base}...HEAD`) : null;
  return changed === null || lines(changed).some(receipt.isCode);
}

// Los comandos de pruebas sin recibo para el código que se va a subir.
const untested = (dir) => (pushesCode(dir) ? receipt.missing(dir) : []);

// ── Las órdenes de una línea ───────────────────────────────────────────────

const WORD = /(?:[^\s"']|"(?:\\[\s\S]|[^"\\])*"|'[^']*')+/g;
const nameOf = (word) =>
  word
    .replace(/^.*[\\/]/, "")
    .replace(/(?<=.)@[^@]*$/, "")
    .replace(/\.(?:cmd|exe)$/i, "")
    .toLowerCase();

const wordsOf = (text) => (text.match(WORD) || []).map((word) => word.replace(/^[($`{]+|[)`}]+$/g, "").replace(/^(["'])([\s\S]*)\1$/, "$2"));

// Cada orden en sus palabras y en qué carpeta corre. `loosen` quita las comillas de lo que ejecuta otra terminal.
function orders(text, cwd, loosen) {
  return walk(loosen(text), cwd).map((order) => ({
    dir: order.dir,
    sep: order.sep,
    comment: order.text.startsWith("#"),
    words: wordsOf(order.text),
  }));
}

// Las órdenes de git: su subcomando, sus argumentos y su carpeta, con -C. `dir` es null si no se puede saber. `joins`,
// los separadores desde la orden de git anterior (también los de las que no son de git), el último justo delante.
function gitOrders(text, cwd, loosen = (t) => t) {
  const found = [];
  let joins = [];
  for (const { words, dir, sep, comment } of orders(text, cwd, loosen)) {
    // El salto de línea de un comentario no corta lo que venía unido.
    const join = () => comment || joins.push(sep);
    let i = words.findIndex((word) => nameOf(word) === "git");
    if (i < 0) {
      join();
      continue;
    }
    let at = dir;
    for (i++; i < words.length && words[i].startsWith("-"); i++) {
      if (words[i] === "-C") at = resolvePath(at, words[++i] || "");
      else if (words[i] === "-c" || /^--(git-dir|work-tree|namespace)$/.test(words[i])) i++;
    }
    if (words[i]) {
      found.push({ sub: words[i], args: words.slice(i + 1).filter((word) => !/^\d*[<>]/.test(word)), dir: at, joins });
      joins = [];
    }
    join();
  }
  return found;
}

// ── Lo que no se puede deshacer ────────────────────────────────────────────

const has = (args, long, short) =>
  args.some((arg) => arg === long || arg.startsWith(`${long}=`) || (arg.length > 3 && arg.startsWith("--") && long.startsWith(arg)) || (short && new RegExp(`^-[a-zA-Z]*${short}`).test(arg)));
const plain = (args) => args.filter((arg) => !arg.startsWith("-"));
// Hay trabajo que perder si la consulta devuelve algo, o si no se pudo hacer.
const some = (dir, ...args) => git(dir, ...args) !== "";

// Las ramas locales a las que los switch y checkout anteriores pueden llevar a una orden; "$", si no se puede saber. Sobran
// antes que faltan: solo sirven para preguntar. Se consulta Git una vez, y solo si hay algo que perder después.
function destinations(earlier, at) {
  const words = new Set(earlier.filter(({ sub, args }) => ["switch", "checkout"].includes(sub) && !args.includes("--")).flatMap(({ args }) => args));
  if (!words.size) return [];
  if ([...words].some((word) => /[$`]/.test(word))) return ["$"];
  const locals = new Set(
    String(git(at, "for-each-ref", "--format=%(refname)", "refs/heads") || "")
      .split("\n")
      .map((ref) => ref.trim().replace(/^refs\/heads\//, "")),
  );
  if (words.has("-"))
    words.add(
      String(git(at, "rev-parse", "--symbolic-full-name", "@{-1}") || "$")
        .replace(/^refs\/heads\//, "")
        .trim(),
    );
  return [...words].filter((word) => word === "$" || locals.has(word));
}

// Las ramas que crea la aplicación para cada agente: su trabajo se integra en la rama del coordinador, no en la principal.
const AGENT = /^worktree-agent-[\w-]+$/;
// Lo único que puede acompañar a su branch -D sin preguntar: nada de esto cambia qué hay en HEAD. Lista cerrada.
const KEEPS_HEAD = /^(worktree|branch|status|log|diff|show|rev-parse|rev-list|merge-base)$/;
const HARMLESS = /^(cd|pushd|chdir|set-location|sl|echo|tail|head|select-object)$/;
function keepsHead(text, cwd, loosen) {
  if (!gitOrders(text, cwd, loosen).every(({ sub }) => KEEPS_HEAD.test(sub))) return false;
  return orders(text, cwd, loosen).every(({ words, comment }) => {
    const name = words.length ? nameOf(words[0]) : "";
    return comment || !name || name === "git" || (name === "rtk" && nameOf(words[1] || "") === "git") || HARMLESS.test(name);
  });
}

// ¿Se perdería trabajo? Una orden de git que descarta cambios, borra archivos o deja commits sin rama. `earlier`, las
// órdenes de la misma línea que corrieron antes en esa carpeta: pudieron cambiar de rama.
function loses({ sub, args, dir }, cwd, earlier = [], still = () => false) {
  if (!["reset", "clean", "checkout", "switch", "restore", "branch", "stash", "rm", "checkout-index", "worktree"].includes(sub) || has(args, "--help")) return false;
  const at = dir || cwd;
  const unsure = !dir || args.some((arg) => /[$`]/.test(arg));
  const dash = args.indexOf("--");
  const before = dash < 0 ? args : args.slice(0, dash);
  const after = dash < 0 ? [] : args.slice(dash + 1);
  const tracked = (...paths) => some(at, "status", "--porcelain", "--untracked-files=no", "--", ...(paths.length ? paths : ["."]));
  if (sub === "stash") return /^(clear|drop)$/.test(args[0] || "") && (unsure || some(at, "stash", "list"));
  if (sub === "rm") {
    // --cached deja el archivo en disco.
    if (!has(before, "--force", "f") || has(before, "--cached") || has(before, "--dry-run", "n")) return false;
    return unsure || tracked(...plain(before), ...after);
  }
  if (sub === "checkout-index") {
    if (!has(before, "--force", "f")) return false;
    const paths = [...plain(before), ...after];
    return unsure || some(at, "diff", "--name-only", "--", ...(paths.length ? paths : ["."]));
  }
  if (sub === "worktree") {
    if (args[0] !== "remove" || !has(before, "--force", "f")) return false;
    const target = plain(args)[1];
    if (unsure || !target) return true;
    const tree = path.resolve(at, target);
    // Cambios, archivos sin seguimiento o commits que ninguna rama tiene.
    return some(tree, "status", "--porcelain") || some(tree, "rev-list", "-n", "1", "HEAD", "--not", "--branches", "--remotes");
  }
  if (sub === "reset") {
    if (!has(before, "--hard")) return false;
    const target = plain(before)[0] || "HEAD";
    // Quedan sin rama los commits de `head` que no tengan el destino, el remoto ni otra rama.
    const strands = (head, branch) => {
      // HEAD y @ en el destino son los de la rama en la que corre.
      const to = head === "HEAD" ? target : target.replace(/^(?:(?:HEAD|@)(?=$|[~^]|@\{)|(?=@\{))/, head);
      return some(at, "rev-list", "-n", "1", head, "--not", to, "--remotes", ...(branch ? [`--exclude=${branch}`] : []), "--branches");
    };
    if (unsure || some(at, "status", "--porcelain", "--untracked-files=no") || strands("HEAD", receipt.branchOf(at))) return true;
    const visited = destinations(earlier, at);
    return visited.includes("$") || visited.some((name) => strands(name, name));
  }
  if (sub === "clean") {
    if (!has(before, "--force", "f") || has(before, "--dry-run", "n")) return false;
    const kept = before.filter((arg) => /^-[a-zA-Z]*[dxX]/.test(arg)).map((arg) => `-${arg.replace(/[^dxX]/g, "")}`);
    return unsure || some(at, "clean", "-n", ...kept, "--", ...plain(before), ...after);
  }
  if (sub === "restore") {
    if (has(before, "--staged", "S") && !has(before, "--worktree", "W")) return false;
    const from = has(before, "--source", "s");
    const valued = before.findIndex((arg) => arg === "--source" || arg === "-s");
    const paths = [...plain(before.filter((_, i) => valued < 0 || i !== valued + 1)), ...after];
    // Con --staged y --worktree a la vez, o desde un commit, lo preparado también se pisa.
    return unsure || (from || has(before, "--staged", "S") ? tracked(...paths) : some(at, "diff", "--name-only", "--", ...paths));
  }
  if (sub === "checkout" || sub === "switch") {
    if (has(before, "--force", "f") || has(before, "--discard-changes")) return unsure || tracked();
    // -B y -C vuelven a crear una rama que ya existe: sus commits se pierden si nadie más los tiene.
    const again = before.findIndex((arg) => (sub === "switch" ? /^(-C|--force-create)/ : /^-B/).test(arg));
    if (again >= 0) {
      const joined = before[again].replace(/^(-[BC]|--force-create=?)/, "");
      const rest = plain(before.slice(again + 1));
      const name = joined || rest[0];
      const target = (joined ? rest[0] : rest[1]) || "HEAD";
      if (unsure) return true;
      return (
        git(at, "rev-parse", "--verify", "-q", `refs/heads/${name}`) !== null && some(at, "rev-list", "-n", "1", `refs/heads/${name}`, "--not", target, `--exclude=${name}`, "--branches", "--remotes")
      );
    }
    if (sub === "switch" || has(before, "-b")) return false;
    if (after.length) return unsure || (plain(before).length ? tracked(...after) : some(at, "diff", "--name-only", "--", ...after));
    // Sin --, un nombre que no es una rama ni un commit es una ruta.
    // Un patrón (*.txt) o una ruta mágica (:/) los resuelve git, no el disco.
    const isPath = (arg) =>
      arg === "." || arg.startsWith(":") || (git(at, "rev-parse", "--verify", "-q", arg) === null && (fs.existsSync(path.resolve(at, arg)) || Boolean(git(at, "ls-files", "--", arg))));
    const paths = plain(before).filter(isPath);
    // Desde un commit (git checkout HEAD archivo) se pisa también lo preparado.
    const from = plain(before).some((arg) => !paths.includes(arg));
    return paths.length > 0 && (unsure || (from ? tracked(...paths) : some(at, "diff", "--name-only", "--", ...paths)));
  }
  // branch -D: sus commits se pierden si ninguna otra rama ni el remoto los tiene.
  if (!(has(before, "-D") || (has(before, "--delete", "d") && has(before, "--force", "f"))) || has(before, "--remotes", "r")) return false;
  const names = plain(args);
  if (unsure) return true;
  // Tras un squash sus commits no están en otra parte, pero su contenido sí: en una principal que no se borra.
  const mains = () =>
    receipt
      .mainBranches(at)
      .flatMap((main) => [...(names.includes(main) ? [] : [`refs/heads/${main}`]), `refs/remotes/origin/${main}`])
      .filter((ref) => git(at, "rev-parse", "--verify", "-q", ref) !== null);
  const alone = names.filter(
    (name) =>
      git(at, "rev-parse", "--verify", "-q", `refs/heads/${name}`) !== null &&
      some(at, "rev-list", "-n", "1", `refs/heads/${name}`, "--not", ...names.map((n) => `--exclude=${n}`), "--branches", "--remotes"),
  );
  if (!alone.length) return false;
  // Comprobar cada una cuesta varias órdenes de git: con muchas, o si tarda, se pregunta antes de que corten el filtro.
  if (alone.length > 10) return true;
  const refs = mains();
  const until = Date.now() + 3000;
  // Una rama de agente puede estar ya en la rama actual aunque aún no en la principal.
  const head = names.some((name) => AGENT.test(name)) && !names.includes(receipt.branchOf(at)) && still();
  const into = (name) => (head && AGENT.test(name) ? [...refs, "HEAD"] : refs);
  return alone.some((name) => Date.now() >= until || !into(name).some((ref) => branches.provablyIn(at, `refs/heads/${name}`, ref)));
}

// Publicar o desplegar no se deshace: pregunta siempre, salvo que sea un ensayo. Lista cerrada: `words` es la regla de
// Codex que la cubre.
// "publish" como palabra suelta, salvo que antes haya una orden que solo lee o ejecuta un script del proyecto.
// npm admite abreviarla (pub).
const PUBLISH = /^pub(l(i(sh?)?)?)?$/;
const publishes = (args) => {
  const at = args.findIndex((arg) => PUBLISH.test(arg));
  return at >= 0 && !args.slice(0, at).some((arg) => /^(run|run-script|view|info|show|search|help|config|exec|x|test)$/.test(arg));
};
// Un ensayo: --dry-run que no diga después que no.
const rehearsal = (args) => args.some((arg, i) => /^--dry-run(=(?!none\b|false\b)|$)/.test(arg) && !(arg === "--dry-run" && /^(false|none)$/.test(args[i + 1] || "")));
const releases = (args) => {
  const at = args.indexOf("release");
  const rest = args.slice(at + 1).filter((arg, i, all) => !arg.startsWith("-") && !/^(-R|--repo)$/.test(all[i - 1] || ""));
  return at >= 0 && /^(create|new)$/.test(rest[0] || "");
};
const production = (args) => args.some((arg, i) => /^(--prod(=true)?|--target=production)$/.test(arg) || (arg === "--target" && args[i + 1] === "production"));
const ALWAYS = [
  { tools: ["npm", "pnpm", "yarn", "bun"], words: ["npm", "publish"], match: publishes },
  { tools: ["gh"], words: ["gh", "release", "create"], match: releases },
  { tools: ["terraform"], words: ["terraform", "apply"], match: (args) => plain(args)[0] === "apply" },
  { tools: ["kubectl"], words: ["kubectl", "apply"], match: (args) => plain(args).includes("apply") },
  { tools: ["vercel"], words: ["vercel", "--prod"], match: production },
];

// Lo irreversible de una orden: cómo llamarlo y, si la tiene, su regla de Codex.
function irreversible(text, cwd, loosen) {
  const found = [];
  const run = new Map();
  // Recorrer otra vez la línea cuesta: solo si hay una rama de agente que borrar.
  let kept;
  const still = () => (kept ??= keepsHead(text, cwd, loosen));
  for (const order of gitOrders(text, cwd, loosen)) {
    const at = order.dir || cwd;
    if (!run.has(at)) run.set(at, []);
    if (loses(order, cwd, run.get(at), still)) found.push({ name: `git ${order.sub} ${order.args.join(" ")}`.trim().slice(0, 80) });
    run.get(at).push(order);
  }
  for (const { words } of orders(text, cwd, loosen)) {
    for (const { tools, words: rule, match } of ALWAYS) {
      const at = words.findIndex((word) => tools.includes(nameOf(word)));
      if (at < 0) continue;
      const args = words.slice(at + 1);
      if (match(args) && !args.includes("--help") && !rehearsal(args)) found.push({ name: rule.join(" "), rule, words });
    }
  }
  return found;
}

// ── Las ramas de los agentes ya integradas ─────────────────────────────────

// ¿Hay alguna rama de agente? Se lee del disco: sin ninguna, no se lanza git.
function hasAgentBranches(dir) {
  const read = (file) => {
    try {
      return fs.readFileSync(file, "utf8").trim();
    } catch {
      return "";
    }
  };
  for (let at = path.resolve(dir); ; at = path.dirname(at)) {
    let own = path.join(at, ".git");
    const stat = fs.statSync(own, { throwIfNoEntry: false });
    if (stat) {
      if (stat.isFile()) own = path.resolve(at, read(own).replace(/^gitdir:\s*/, ""));
      const common = path.resolve(own, read(path.join(own, "commondir")) || ".");
      const heads = path.join(common, "refs", "heads");
      return (fs.existsSync(heads) && fs.readdirSync(heads).some((name) => AGENT.test(name))) || read(path.join(common, "packed-refs")).includes("refs/heads/worktree-agent-");
    }
    if (at === path.dirname(at)) return false;
  }
}

// ¿Está en HEAD el trabajo de la rama? Sin commits propios no hay trabajo: puede ser un agente que aún no empezó.
function arrived(dir, ref) {
  if (git(dir, "merge-base", "--is-ancestor", ref, "HEAD") === null) return branches.provablyIn(dir, ref, "HEAD");
  // Tras un merge o un fast-forward, lo que dice que hubo trabajo es su historial. Ponerse al día no es trabajo.
  return lines(git(dir, "reflog", "show", "--format=%gs", ref)).some((entry) => /^(commit|cherry-pick|revert)\b|^merge .*: Merge made/.test(entry));
}

// ¿Está una carpeta dentro de otra? Con sus rutas reales: un enlace no la saca.
function inside(folder, file) {
  const real = (at) => {
    try {
      return fs.realpathSync.native(at);
    } catch {
      return path.resolve(at);
    }
  };
  const rel = path.relative(real(folder), real(file));
  return !path.isAbsolute(rel) && rel.split(path.sep)[0] !== "..";
}

// Lo único ignorado que se puede borrar con un worktree: se vuelve a generar. Un enlace con ese nombre lleva a otro sitio.
const CACHE = /^(?:.*?\/)??(?:node_modules|__pycache__|\.ruff_cache|\.pytest_cache)(?=\/)/;

// Sin un solo enlace dentro, a cualquier profundidad: git worktree remove sigue las uniones de Windows y borra lo enlazado.
// Si no se termina de mirar a tiempo, no se sabe: false.
function linkless(folder, until) {
  if (Date.now() >= until || fs.lstatSync(folder).isSymbolicLink()) return false;
  return fs.readdirSync(folder, { withFileTypes: true }).every((entry) => !entry.isSymbolicLink() && (!entry.isDirectory() || linkless(path.join(folder, entry.name), until)));
}

// Lo propio que queda en el worktree, como [español, inglés]; "" si no queda nada y null si no se puede saber (git no
// responde o no hay tiempo de mirar). Son cambios, sin seguimiento, ignorados que no sean cachés, cambios que status no
// mira (assume-unchanged, skip-worktree) o enlaces dentro de una caché.
function leftover(tree, until) {
  const status = git(tree, "status", "--porcelain", "-z", "--ignored=matching", "--untracked-files=normal");
  const index = git(tree, "ls-files", "-v");
  if (status === null || index === null) return null;
  if (lines(index).some((line) => !line.startsWith("H "))) return ["cambios ocultos a git status", "changes hidden from git status"];
  for (const entry of String(status).split("\0").filter(Boolean)) {
    const cache = entry.startsWith("!! ") && entry.slice(3).match(CACHE)?.[0];
    if (cache && linkless(path.resolve(tree, cache), until)) continue;
    if (cache && Date.now() >= until) return null;
    // La salida llega recortada: la primera entrada puede haber perdido el espacio inicial. El nombre es texto del
    // proyecto: se acorta y se limpia para que no hable con la voz del plugin.
    const name = (cache || entry.replace(/^.{1,2} /, "")).replace(/[^\w./-]/g, "?").slice(0, 40);
    if (cache) return [`enlaces (${name})`, `links (${name})`];
    if (entry.startsWith("!!")) return [`ignorado que no es caché (${name})`, `ignored and not a cache (${name})`];
    if (entry.startsWith("??")) return [`sin seguimiento (${name})`, `untracked (${name})`];
    return [`cambios sin confirmar (${name})`, `uncommitted changes (${name})`];
  }
  return "";
}

// Con una integración a medias, lo que parece estar en HEAD puede no quedar allí.
const halfway = (dir) =>
  ["CHERRY_PICK_HEAD", "MERGE_HEAD", "REVERT_HEAD", "sequencer", "rebase-merge", "rebase-apply"].some((name) => {
    const file = git(dir, "rev-parse", "--git-path", name);
    return !file || fs.existsSync(path.resolve(dir, file));
  });

// Borra los worktrees de agente que ya no aportan nada, con su rama: el trabajo está en la rama actual de `dir`, no queda
// nada propio, no tienen lock (así guarda el suyo un agente vivo) y la sesión no está dentro (`used`). Sin --force, y la
// rama solo si el worktree se quitó. Devuelve lo borrado y lo integrado que se conserva, con su motivo; con muchos o sin
// tiempo, lo demás queda para la siguiente orden.
function cleanAgents(dir, used) {
  // Desde la rama de otro agente no se limpia: que él la contenga no dice que el coordinador la tenga.
  if (!hasAgentBranches(dir) || git(dir, "symbolic-ref", "-q", "HEAD") === null || AGENT.test(receipt.branchOf(dir)) || halfway(dir)) return { removed: [], kept: [] };
  const until = Date.now() + 3000;
  const removed = [];
  const kept = [];
  for (const block of String(git(dir, "worktree", "list", "--porcelain") || "").split(/\r?\n\r?\n/)) {
    const tree = block.match(/^worktree (.+)$/m)?.[1];
    const branch = block.match(/^branch refs\/heads\/(.+)$/m)?.[1];
    if (!tree || !branch || !AGENT.test(branch) || /^(locked|prunable)\b/m.test(block) || used.some((folder) => inside(tree, folder))) continue;
    if (Date.now() >= until) break;
    const sha = git(dir, "rev-parse", "--short", `refs/heads/${branch}`);
    try {
      if (!sha || !arrived(dir, `refs/heads/${branch}`)) continue;
      const why = leftover(tree, until);
      if (why === null) continue;
      if (why || git(dir, "worktree", "remove", tree) === null) {
        kept.push({ branch, why: why || ["git no pudo quitarlo", "git could not remove it"] });
        continue;
      }
      if (git(dir, "branch", "-D", branch) !== null) removed.push({ branch, sha });
    } catch {
      // Lo que no se puede mirar se conserva, sin perder el aviso de lo ya borrado.
    }
  }
  return { removed, kept };
}

// ── La solicitud y la corrección de la CI ──────────────────────────────────

// Como mucho dos consultas a gh por orden: si el filtro agota sus 10 segundos, la orden pasa sin revisar.
const GH_MS = 3000;
const asked = new Map();
// La solicitud de una rama: si se sabe, si está abierta, su número y si alguna comprobación falló.
const gh = (dir, args) => {
  const [file, first] = process.env.APS_GH ? [process.execPath, [process.env.APS_GH]] : ["gh", []];
  return JSON.parse(execFileSync(file, [...first, ...args], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: GH_MS }));
};
const prState = (dir, branch) => {
  const key = `${dir}\0${branch}`;
  if (!asked.has(key)) asked.set(key, askPr(dir, branch));
  return asked.get(key);
};
function askPr(dir, branch) {
  try {
    const pr = gh(dir, ["pr", "view", branch, "--json", "number,state,statusCheckRollup"]);
    const failed = (pr.statusCheckRollup || []).some((check) => [check.conclusion, check.state].some((value) => /^(FAILURE|ERROR|TIMED_OUT|STARTUP_FAILURE)$/i.test(value || "")));
    return { known: true, open: pr.state === "OPEN", number: pr.number, failed };
  } catch (error) {
    return { known: /no pull requests found/i.test(String(error.stderr || "")), open: false };
  }
}

// De qué rama a qué rama va una solicitud, o null si no se puede saber.
function prRefs(dir, selector) {
  try {
    const pr = gh(dir, ["pr", "view", ...(selector ? [selector] : []), "--json", "headRefName,baseRefName,isCrossRepository"]);
    const { headRefName: head, baseRefName: base, isCrossRepository: fork } = pr;
    return head && base ? { head, base, fork: Boolean(fork) } : null;
  } catch {
    return null;
  }
}

// ¿Apunta a esta rama otra solicitud abierta? Entonces otros parten de ella. Si no se puede saber, se cuenta que sí.
function mayBeBase(dir, branch) {
  try {
    return gh(dir, ["pr", "list", "--base", branch, "--state", "open", "--json", "number"]).length > 0;
  } catch {
    return true;
  }
}

// Solo una rama de trabajo como las de git.md sube sin diálogo: cualquier otra puede ser permanente.
const WORK_BRANCH = /^(?:(?:feat|fix|refactor|docs|test|chore|perf|ci|build)\/[a-z0-9]+(?:-[a-z0-9]+)*)$/;

// El push que la persona aprobó de cada rama, y cuántas correcciones subieron después sin preguntar.
const FIXES = 1;
const MAX_AGE_MS = 12 * 60 * 60 * 1000;
const recordFile = (dir, branch) =>
  path.join(
    DIR,
    "pushes",
    `${crypto
      .createHash("sha1")
      .update(`${path.resolve(git(dir, "rev-parse", "--show-toplevel") || dir)}\0${branch}`)
      .digest("hex")}.json`,
  );

function load(dir, branch) {
  try {
    return JSON.parse(fs.readFileSync(recordFile(dir, branch), "utf8"));
  } catch {
    return null;
  }
}

function save(dir, record) {
  fs.mkdirSync(path.join(DIR, "pushes"), { recursive: true });
  fs.writeFileSync(recordFile(dir, record.branch), JSON.stringify(record));
}

// A qué direcciones sube un remoto, o null si no se puede saber.
const pushUrls = (dir, remote) => git(dir, "remote", "get-url", "--push", "--all", remote);

// Un push aprobado que subió abre la excepción para corregir la CI. La cuenta de correcciones no vuelve a cero con otro sí.
function approved(dir, session, push) {
  if (git(dir, "rev-parse", "--verify", "-q", `refs/remotes/${push.remote}/${push.branch}`) !== push.head) return;
  const previous = load(dir, push.branch);
  save(dir, { session, branch: push.branch, remote: push.remote, urls: pushUrls(dir, push.remote), at: Date.now(), fixes: previous?.session === session ? previous.fixes : 0 });
}

// Lo que no puede acompañar al push sin diálogo: solo el push, y como mucho recortando su salida.
function alone(command) {
  // Sin redirecciones: "git push > archivo" lo sobrescribiría sin preguntar.
  const unredirected = command.replace(/\s2>&1(?=\s|$)/g, "").trim();
  if (/[<>]/.test(unredirected)) return false;
  const parts = split(unredirected);
  // Detrás del push solo tuberías: con ; o && se ejecutaría otra orden sin diálogo.
  if (!parts.slice(0, -1).every(({ sep }) => sep === "|")) return false;
  const [first, ...rest] = parts.filter(({ tokens }) => tokens.join("").trim());
  const text = first.tokens.join("").trim();
  if (!/^git\s+push(\s|$)/.test(text) || command.includes("#")) return false;
  return !rest.length || rest.every(({ tokens }) => /^\s*(?:tail|head|cat|Select-Object)\b[\w\s.-]*$/i.test(tokens.join("")));
}

// ¿Sube sin diálogo la corrección de la CI? Misma sesión, rama y remoto de un push aprobado; solicitud abierta con la CI
// en rojo; sin forzar, etiquetas ni cambios en la propia CI; y una sola vez. Si algo no se puede comprobar, no.
function ciFix(dir, session, command) {
  const target = alone(command) ? receipt.pushTarget(command) : null;
  const branch = receipt.branchOf(dir);
  const mains = receipt.mainBranches(dir);
  if (!target || !branch || !WORK_BRANCH.test(branch) || mains.includes(branch) || !receipt.sameBranch(target.ref, branch)) return false;
  // Ni una permanente del modelo del proyecto, se llame como se llame.
  if (branches.find(branches.model(dir, mains), branch)) return false;
  const record = load(dir, branch);
  if (!record || record.session !== session || record.fixes >= FIXES || Date.now() - record.at > MAX_AGE_MS) return false;
  const config = (key) => git(dir, "config", "--get", key);
  const remote = target.remote || config(`branch.${branch}.pushRemote`) || config("remote.pushDefault") || config(`branch.${branch}.remote`) || "origin";
  const urls = pushUrls(dir, remote);
  if (remote !== record.remote || !urls || urls !== record.urls) return false;
  // Git dice a qué rama subiría: si no es la suya (push.default, branch.<rama>.merge), pregunta.
  if (git(dir, "rev-parse", "--abbrev-ref", "@{push}") !== `${remote}/${branch}`) return false;
  const on = (key) => git(dir, "config", "--type=bool", "--get", key) === "true";
  if (on("push.followTags") || on(`remote.${remote}.mirror`) || config("push.default") === "matching" || config(`remote.${remote}.push`)) return false;
  const sent = `refs/remotes/${remote}/${branch}`;
  const changed = git(dir, "merge-base", "--is-ancestor", sent, "HEAD") === null ? null : git(dir, "diff", "--no-renames", "--name-only", sent, "HEAD");
  if (!changed || lines(changed).some((file) => file.startsWith(".github/"))) return false;
  const pr = prState(dir, branch);
  if (!pr.open || !pr.failed || mayBeBase(dir, branch)) return false;
  save(dir, { ...record, fixes: record.fixes + 1 });
  return true;
}

// ¿Es una etiqueta lo que se nombra en un push?
const isTag = (dir, ref) =>
  ref.startsWith("refs/tags/") || (git(dir, "rev-parse", "--verify", "-q", `refs/tags/${ref}`) !== null && git(dir, "rev-parse", "--verify", "-q", `refs/heads/${ref}`) === null);

module.exports = { gh, wordsOf, nameOf, dirty, untested, gitOrders, irreversible, cleanAgents, prState, prRefs, approved, ciFix, isTag };
