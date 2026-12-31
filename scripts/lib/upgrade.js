// Lo que se detecta al empezar la sesión: la versión del estándar del proyecto frente a la del plugin, los documentos
// obligatorios que faltan y el cerrojo para que, con varias sesiones en paralelo, solo una lo ponga al día.
// Del proyecto solo lee: el cerrojo va en el directorio común de Git, que comparten sus worktrees y no se sube.

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { mainBranches } = require("./receipt");
const { provablyIn } = require("./branches");
const { checkFile, read, START } = require("./standard");
const { say } = require("./language");

// Lo que tarda, de sobra, una puesta al día: pasado este tiempo, otra sesión puede tomar el relevo.
const EXPIRES_MS = 2 * 60 * 60 * 1000;
const TEMPLATES = path.join(__dirname, "..", "..", "assets", "templates");
// Un cerrojo recién creado puede estar aún sin contenido: mientras tanto, es de otra sesión.
const WRITING_MS = 60 * 1000;

const pluginVersion = () => JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", ".claude-plugin", "plugin.json"), "utf8")).version;

// La versión que anota el bloque del estándar en AGENTS.md, en cualquier idioma.
function projectVersion(dir) {
  const text = read(path.join(dir, "AGENTS.md")) || "";
  return text.slice(text.indexOf(START)).match(/agentic-project-standard (\d+\.\d+\.\d+)/)?.[1] || null;
}

const compare = (a, b) => {
  const [x, y] = [a, b].map((version) => version.split(".").map((part) => parseInt(part, 10)));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

// Solo lo que standard.js ya da por obligatorio: las preferencias y lo que nombra el mapa de lectura.
function missing(dir) {
  const found = fs.existsSync(path.join(dir, "docs", "preferences.md")) ? [] : ["docs/preferences.md"];
  // checkFile no devuelve las rutas sueltas: se sacan de su mensaje, en cualquiera de los dos idiomas (lo fija upgrade.test.js).
  for (const problem of checkFile(dir, "AGENTS.md")) {
    const file = problem.match(/(?:mapa de lectura nombra|reading map names) (\S+),/)?.[1];
    // Solo un documento que el plugin sabe crear: lo demás del mapa es texto del proyecto y no habla con la voz del plugin.
    if (file?.startsWith("docs/") && !file.includes("..") && fs.existsSync(path.join(TEMPLATES, file))) found.push(file);
  }
  return [...new Set(found)];
}

// El directorio común de Git, leído de sus archivos porque lanzar git cuesta cientos de milisegundos en Windows: en un
// worktree, .git es un archivo que apunta a su carpeta, y esta, con commondir, a la común.
function commonDir(dir) {
  for (let at = path.resolve(dir); ; at = path.dirname(at)) {
    const dot = path.join(at, ".git");
    const stat = fs.statSync(dot, { throwIfNoEntry: false });
    if (stat?.isDirectory()) return dot;
    if (stat) {
      const own = path.resolve(at, (read(dot) || "").match(/^gitdir:(.+)/)?.[1].trim() || ".");
      // Sin HEAD no es una carpeta de Git, y ahí no se escribe nada.
      if (!fs.existsSync(path.join(own, "HEAD"))) return null;
      return path.resolve(own, (read(path.join(own, "commondir")) || ".").trim());
    }
    if (at === path.dirname(at)) return null;
  }
}

// ¿Le toca a esta sesión? La primera que llega se queda el cerrojo de `name` para eso (`version`). Sin repositorio, siempre.
function claim(dir, session, version, name = "aps-upgrade.lock") {
  const common = commonDir(dir);
  if (!common) return true;
  const file = path.join(common, name);
  const lock = JSON.stringify({ session, version, at: Date.now() });
  try {
    fs.writeFileSync(file, lock, { flag: "wx" });
    return true;
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  let held = null;
  try {
    held = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    if (Date.now() - fs.statSync(file).mtimeMs < WRITING_MS) return false;
  }
  if (held && held.session !== session && held.version === version && Date.now() - held.at < EXPIRES_MS) return false;
  // ponytail: el relevo de un cerrojo caducado no es atómico; dos sesiones que arranquen a la vez recibirían el aviso.
  fs.writeFileSync(file, lock);
  return true;
}

// La rama de la puesta al día a `version` con trabajo que la principal aún no tiene, local o de un remoto; o null.
function pendingBranch(dir, version) {
  const git = (...args) => {
    try {
      return execFileSync("git", args, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    } catch {
      return "";
    }
  };
  const name = `chore/estandar-${version}`;
  const refs = git("for-each-ref", "--format=%(refname)", `refs/heads/${name}`, `refs/remotes/*/${name}`).split("\n").filter(Boolean);
  if (!refs.length) return null;
  const mains = mainBranches(dir)
    .flatMap((main) => [`refs/heads/${main}`, `refs/remotes/origin/${main}`])
    .filter((ref) => git("rev-parse", "--verify", "-q", ref));
  const targets = mains.length ? mains : ["HEAD"];
  // Integrada: sin commits propios en alguna principal, o con su contenido ya allí tras un squash.
  const pending = refs.some((ref) => targets.every((main) => git("rev-list", "-n", "1", ref, "--not", main) && !provablyIn(dir, ref, main)));
  return pending ? name : null;
}

// La nota para el asistente, o "" si no hay nada que decir.
function upgradeNote(dir, session) {
  const version = pluginVersion();
  const current = projectVersion(dir);
  const order = current ? compare(current, version) : 0;
  // Un proyecto más nuevo no se toca: este plugin no conoce su forma, ni puede decir qué le falta.
  if (order > 0)
    return say(
      `El proyecto usa agentic-project-standard ${current} y el plugin aps es ${version}: no reescribas el bloque del estándar de AGENTS.md; di a la persona que actualice el plugin.`,
      `The project uses agentic-project-standard ${current} and the aps plugin is ${version}: do not rewrite the standard block in AGENTS.md; tell the person to update the plugin.`,
    );
  const files = missing(dir);
  if (!order && !files.length) return "";
  const branch = pendingBranch(dir, version);
  if (branch)
    return say(
      `La puesta al día a ${version} ya está en la rama ${branch}, sin fusionar: no la repitas ni crees otra.`,
      `The update to ${version} is already on branch ${branch}, not merged yet: do not repeat it or create another.`,
    );
  if (!claim(dir, session, version)) return "";
  const reasons = [];
  if (order)
    reasons.push(
      say(`El proyecto usa agentic-project-standard ${current} y el plugin ya es ${version}.`, `The project uses agentic-project-standard ${current} and the plugin is already ${version}.`),
    );
  if (files.length) reasons.push(say(`Faltan documentos obligatorios: ${files.join(", ")}.`, `Missing required documents: ${files.join(", ")}.`));
  // La puesta al día no es un comando: el asistente lee el procedimiento que viaja en el plugin.
  const guide = path.join(__dirname, "..", "..", "references", say("", "en"), "sync.md");
  reasons.push(
    say(
      `Para ponerlo al día, lee ${guide} y aplica sin preguntar solo los cambios que añaden y se pueden deshacer, sin dejar de lado lo que pida la persona. Hazlos todos en este turno, sin ofrecerlos ni preguntar si los completas.`,
      `To bring it up to date, read ${guide} and apply without asking only the changes that add and can be undone, without setting aside what the person asks. Make all of them in this turn, without offering them or asking whether to finish.`,
    ),
  );
  return reasons.join(" ");
}

module.exports = { upgradeNote, claim };
