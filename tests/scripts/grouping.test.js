// Agrupar lo pequeño (git.md): tres cambios pequeños de sesiones distintas y uno grande el mismo día, por los hooks reales y
// con Git real, dejan dos commits en la principal, y la solicitud de la rama del día cuesta un solo push y una sola CI.
// Los filtros ni piden subir lo pequeño ni estorban, y avisan de una rama del día de otra fecha sin subir.
// Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { today } = require("../../scripts/lib/branches");

const ROOT = path.resolve(__dirname, "..", "..");
const BASE = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "aps-agrupar-")));
process.on("exit", () => fs.rmSync(BASE, { recursive: true, force: true, maxRetries: 3 }));
const slash = (file) => file.split(path.sep).join("/");
const DAY = `chore/dia-${today()}`;

// Un gh de mentira que lee las solicitudes de gh.json, junto al remoto.
const GH = path.join(BASE, "gh.js");
const PRS = path.join(BASE, "gh.json");
fs.writeFileSync(
  GH,
  `const prs = JSON.parse(require("node:fs").readFileSync(${JSON.stringify(PRS)}, "utf8"));
const [action, which] = process.argv.slice(3);
const found = prs.find((pr) => String(pr.number) === which || pr.headRefName === which);
if (action !== "list" && !found) process.exit(1);
console.log(JSON.stringify(action === "list" ? prs : found));
`,
);
fs.writeFileSync(path.join(BASE, "gitconfig"), "[user]\n\tname = prueba\n\temail = prueba@example.com\n[core]\n\tautocrlf = false\n\tlogAllRefUpdates = true\n");
fs.mkdirSync(path.join(BASE, "home"));
const ENV = {
  ...process.env,
  HOME: path.join(BASE, "home"),
  USERPROFILE: path.join(BASE, "home"),
  APS_HOME: path.join(BASE, "home"),
  APS_LANG: "es",
  APS_GH: GH,
  GIT_CONFIG_GLOBAL: path.join(BASE, "gitconfig"),
  GIT_CONFIG_NOSYSTEM: "1",
};
const git = (dir, ...args) => execFileSync("git", args, { cwd: dir, env: ENV, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const put = (dir, file, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
};

const GUIDE = fs
  .readFileSync(path.join(ROOT, "assets", "templates", "docs", "guidelines", "git.md"), "utf8")
  .replace("{{DEFAULT_BRANCH}}", "main")
  .replace("{{CHANGELOG_RULE}}", "CHANGELOG.");

// Un proyecto de ejemplo con el estándar, su remoto local y la CI que corre con cada push a una rama de trabajo.
let projects = 0;
function project({ guide = GUIDE, preferences } = {}) {
  const home = path.join(BASE, `p${++projects}`);
  const dir = path.join(home, "repo");
  const remote = path.join(home, "remoto.git");
  fs.mkdirSync(dir, { recursive: true });
  git(home, "init", "-q", "--bare", "-b", "main", "remoto.git");
  git(remote, "config", "core.logAllRefUpdates", "true");
  git(dir, "init", "-q", "-b", "main");
  put(dir, "AGENTS.md", "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.3.2\n<!-- agentic-project-standard:end -->\n");
  put(dir, "docs/guidelines/git.md", guide);
  if (preferences) put(dir, "docs/preferences.md", preferences);
  put(dir, "README.md", "# demo\n");
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "chore: inicio");
  git(dir, "remote", "add", "origin", "../remoto.git");
  git(dir, "push", "-q", "-u", "origin", "main");
  return { home, dir, remote };
}

function hook(name, data) {
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${name}.js`)], { input: JSON.stringify(data), encoding: "utf8", env: ENV }).stdout;
  return out ? JSON.parse(out) : {};
}

test("un día: tres cambios pequeños y uno grande dejan dos commits en la principal, con un push y una CI para lo pequeño", () => {
  const { home, dir, remote } = project();
  fs.writeFileSync(PRS, "[]");
  const count = { dialogs: 0, blocks: 0 };
  let sessions = 0;
  let calls = 0;
  function session(cwd) {
    const session_id = `agrupar-${process.pid}-${++sessions}`;
    // Cada orden pasa por el filtro y, si no la deniega, corre de verdad; un diálogo se acepta.
    const run = (at, command, effect) => {
      const data = { session_id, cwd: at, tool_name: "Bash", tool_input: { command }, tool_use_id: `u${++calls}`, permission_mode: "default", prompt_id: "p1" };
      const out = hook("pre-tool", data);
      const decision = out.hookSpecificOutput?.permissionDecision;
      if (decision === "ask") count.dialogs++;
      if (decision === "deny") {
        count.blocks++;
        assert.fail(`${command}: ${out.hookSpecificOutput.permissionDecisionReason}`);
      }
      effect?.();
      hook("post-tool", { ...data, tool_response: {} });
      return decision;
    };
    const gitRun = (at, ...args) => run(at, ["git", ...args].map((word) => (/\s/.test(word) ? `"${word}"` : word)).join(" "), () => git(at, ...args));
    return {
      run,
      git: gitRun,
      say: (prompt) => hook("prompt", { session_id, cwd, prompt, prompt_id: "p1" }).hookSpecificOutput?.additionalContext || "",
      change(at, file, text, message) {
        put(at, file, text);
        gitRun(at, "add", file);
        gitRun(at, "commit", "-q", "-m", message);
        return git(at, "rev-parse", "HEAD");
      },
      close: (text) => hook("stop", { session_id, cwd, last_assistant_message: text }),
      openPr(at, branch, title) {
        run(at, `gh pr create --head ${branch} --title "${title}" --body "x"`, () => {
          const prs = JSON.parse(fs.readFileSync(PRS, "utf8"));
          prs.push({
            number: prs.length + 1,
            title,
            headRefName: branch,
            headRefOid: git(dir, "rev-parse", branch),
            baseRefName: "main",
            state: "OPEN",
            statusCheckRollup: [{ conclusion: "SUCCESS" }],
          });
          fs.writeFileSync(PRS, JSON.stringify(prs));
        });
      },
    };
  }

  const dayTree = path.join(home, "dia");
  const small = [
    ["README.md", "# Demo\n", "docs: corregir el título"],
    ["src/saludo.py", "SALUDO = 'hola'\n", "fix: saludar sin errata"],
    ["docs/nota.md", "# Nota\n", "docs: explicar el saludo"],
  ];
  small.forEach(([file, text, message], index) => {
    const own = index ? path.join(home, `s${index}`) : dayTree;
    const s = session(dir);
    const advice = s.say("corrige esa errata");
    assert.ok(advice.includes(DAY), advice);
    assert.match(advice, /Lo pequeño espera en local/);
    if (!index) s.git(dir, "worktree", "add", "-q", "-b", DAY, slash(dayTree), "main");
    else s.git(dir, "worktree", "add", "-q", "-b", `chore/ajuste-numero-${index}`, slash(own), DAY);
    const commit = s.change(own, file, text, message);
    // La sesión en paralelo lleva su commit a la rama del día en el worktree que la tiene.
    if (index) s.git(dayTree, "cherry-pick", commit);
    assert.deepEqual(s.close("Completado: la errata está corregida y confirmada en la rama del día."), {}, file);
  });
  assert.equal(git(dir, "rev-list", "--count", `main..${DAY}`), "3");
  assert.deepEqual(count, { dialogs: 0, blocks: 0 }, "lo pequeño no abre diálogos");
  assert.equal(git(remote, "branch", "--list", "chore/*"), "", "ni sube nada");

  const big = session(dir);
  big.say("añade la función de restar");
  const bigTree = path.join(home, "grande");
  big.git(dir, "worktree", "add", "-q", "-b", "feat/restar-dos-numeros", slash(bigTree), "main");
  big.change(bigTree, "src/resta.py", "def resta(a, b):\n    return a - b\n", "feat: restar dos números");
  big.git(bigTree, "push", "-q", "-u", "origin", "feat/restar-dos-numeros");
  big.openPr(bigTree, "feat/restar-dos-numeros", "feat: restar dos números");

  const person = session(dir);
  person.say("sube la rama del día y abre su solicitud");
  person.git(dayTree, "push", "-q", "-u", "origin", DAY);
  person.openPr(dayTree, DAY, "fix: saludar sin errata");

  // El servidor fusiona con squash lo que la persona aprueba en su diálogo.
  const server = path.join(home, "servidor");
  git(home, "clone", "-q", "remoto.git", "servidor");
  const merge = (number, branch, subject, body) => {
    person.run(dir, `gh pr merge ${number} --squash --delete-branch --subject "${subject}" --body "${body}"`);
    git(server, "merge", "-q", "--squash", `origin/${branch}`);
    git(server, "commit", "-q", "-m", subject, "-m", body);
    git(server, "push", "-q", "origin", "main");
  };
  merge(1, "feat/restar-dos-numeros", "feat: restar dos números", "Resta.");
  merge(2, DAY, "fix: saludar sin errata", "docs: corregir el título");

  assert.equal(git(remote, "rev-list", "--count", "main"), "3", "el inicio y dos commits");
  // Cada push a una rama con solicitud es una ejecución de la CI: la rama del día tuvo uno.
  assert.equal(git(remote, "reflog", "show", DAY).split("\n").length, 1);
  assert.deepEqual(count, { dialogs: 4, blocks: 0 }, "dos push y dos merges");
});

test("al empezar la sesión, una rama del día de otra fecha sin subir se avisa; subida, integrada o de hoy, no", () => {
  const start = (dir) => hook("session", { session_id: `agrupar-s-${process.pid}-${++projects}`, cwd: dir }).hookSpecificOutput?.additionalContext || "";
  const old = "chore/dia-2000-01-01";
  const pending = (options) => {
    const made = project(options);
    git(made.dir, "switch", "-q", "-c", old);
    put(made.dir, "README.md", "# Demo\n");
    git(made.dir, "commit", "-q", "-a", "-m", "docs: corregir el título");
    git(made.dir, "switch", "-q", "main");
    return made;
  };
  const { dir } = pending();
  assert.match(start(dir), /chore\/dia-2000-01-01 quedó sin subir \(commits pendientes: 1\)[\s\S]*diálogo del push/);
  // En paralelo solo una sesión lo recibe: si no, habría dos push y dos solicitudes.
  assert.doesNotMatch(start(dir), /quedó sin subir/, "otra sesión en paralelo");
  git(dir, "push", "-q", "origin", old);
  assert.doesNotMatch(start(dir), /quedó sin subir/, "subida");
  // Fusionada con squash y borrada en el remoto: ya no está pendiente.
  git(dir, "merge", "-q", "--squash", old);
  git(dir, "commit", "-q", "-m", "docs: corregir el título");
  git(dir, "push", "-q", "origin", "main", `:${old}`);
  assert.doesNotMatch(start(dir), /quedó sin subir/, "integrada");

  const fresh = project();
  git(fresh.dir, "switch", "-q", "-c", DAY);
  put(fresh.dir, "README.md", "# Demo\n");
  git(fresh.dir, "commit", "-q", "-a", "-m", "docs: corregir el título");
  assert.doesNotMatch(start(fresh.dir), /quedó sin subir/, "la de hoy espera");
  assert.doesNotMatch(start(pending({ guide: "# Git\n" }).dir), /quedó sin subir/, "sin la regla en el proyecto");
});

test("sin la regla o con historial por día no se agrupa, y por día la rama del día admite un sufijo", () => {
  const advice = (dir) => hook("prompt", { session_id: `agrupar-p-${process.pid}-${++projects}`, cwd: dir, prompt: "corrige la errata" }).hookSpecificOutput?.additionalContext || "";
  assert.doesNotMatch(advice(project({ guide: "# Git\n" }).dir), /chore\/dia-|Lo pequeño/);
  const daily = project({ preferences: "# Preferencias\n\n- Historial: por día.\n" });
  assert.doesNotMatch(advice(daily.dir), /Lo pequeño/);
  const out = hook("pre-tool", { session_id: `agrupar-d-${process.pid}`, cwd: daily.dir, tool_name: "Bash", tool_input: { command: `git switch -c ${DAY}-2` } });
  assert.notEqual(out.hookSpecificOutput?.permissionDecision, "deny");
});
