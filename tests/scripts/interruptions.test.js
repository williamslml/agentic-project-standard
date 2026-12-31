// Cuánto interrumpen los filtros: sesiones con guion que pasan por los hooks reales, en repositorios temporales, y se
// cuentan sus diálogos (ask), bloqueos (deny o block), notas y avisos. Cada presupuesto es lo que hace HOY el código: es un
// trinquete, así que al quitar una interrupción se baja el número y nunca se sube sin decirlo. Aparte, lo irreversible no
// pasa en silencio, y los huecos conocidos quedan escritos para que arreglarlos cambie la prueba.
// Con APS_TRACE=1 se imprime cada interrupción. Uso: node --test tests/scripts

const { describe, test, after } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn, execFile } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const BATCH = path.join(ROOT, "scripts", "merge-batch.js").split(path.sep).join("/");
const slash = (file) => file.split(path.sep).join("/");

// Todo vive en una carpeta propia. Los hooks reciben como carpeta temporal del sistema una subcarpeta suya: así su estado y
// sus recibos no se mezclan con los de la máquina, y los proyectos no quedan "en la carpeta temporal".
const BASE = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "aps-int-")));
after(() => fs.rmSync(BASE, { recursive: true, force: true, maxRetries: 3 }));
const at = (...parts) => path.join(BASE, ...parts);
for (const name of ["tmp", "home"]) fs.mkdirSync(at(name));
fs.writeFileSync(at("gitconfig"), "[user]\n\tname = prueba\n\temail = prueba@example.com\n[core]\n\tautocrlf = false\n");
// El reloj del filtro, parado: con la máquina cargada, su corte por tiempo cambiaría la respuesta.
fs.writeFileSync(at("reloj.js"), "const now = Date.now();\nDate.now = () => now;\n");
// Un gh de mentira: lee las solicitudes de gh.json del repositorio en el que corre.
fs.writeFileSync(
  at("gh.js"),
  `const fs = require("node:fs");
let prs = [];
try { prs = JSON.parse(fs.readFileSync(".git/gh.json", "utf8")); } catch {}
const [action, which] = process.argv.slice(3);
const open = prs.filter((pr) => pr.state === "OPEN");
if (action === "list") {
  const base = process.argv.indexOf("--base");
  console.log(JSON.stringify(base < 0 ? open : open.filter((pr) => pr.baseRefName === process.argv[base + 1])));
} else {
  const pr = prs.find((pr) => String(pr.number) === which || pr.headRefName === which);
  if (!pr) { console.error("no pull requests found for branch"); process.exit(1); }
  console.log(JSON.stringify(pr));
}
`,
);

const ENV = {
  ...process.env,
  TMPDIR: at("tmp"),
  TEMP: at("tmp"),
  TMP: at("tmp"),
  HOME: at("home"),
  USERPROFILE: at("home"),
  APS_HOME: at("home"),
  APS_LANG: "es",
  NODE_COMPILE_CACHE: at("cache"),
  APS_GH: at("gh.js"),
  GIT_CONFIG_GLOBAL: at("gitconfig"),
  GIT_CONFIG_NOSYSTEM: "1",
};
const HOOK_ENV = { ...ENV, NODE_OPTIONS: `--require "${slash(at("reloj.js"))}"` };

// Git sin bloquear el proceso: así los escenarios avanzan a la vez.
const git = (dir, ...args) => new Promise((resolve, reject) => execFile("git", args, { cwd: dir, env: ENV, encoding: "utf8" }, (error, out) => (error ? reject(error) : resolve(out.trim()))));
const put = (dir, file, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
};

// Un proyecto con remoto local, en main y con el estándar (o sin él). Cada variante se crea una vez y después se copia:
// crear repositorios con git es lo más lento de la prueba.
const templates = new Map();
let repos = 0;
function template({ standard = true, version = "0.3.2", row = "Probar", rule = true } = {}) {
  const key = JSON.stringify([standard, version, row, rule]);
  const create = async (home) => {
    const dir = path.join(home, "repo");
    fs.mkdirSync(dir, { recursive: true });
    await git(home, "init", "-q", "--bare", "-b", "main", "remoto.git");
    await git(dir, "init", "-q", "-b", "main");
    const seed = { "src/suma.py": "def suma(a, b):\n    return a - b\n", "README.md": "# demo\n", ".gitignore": "*.log\n" };
    if (standard) {
      seed["AGENTS.md"] =
        `<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard ${version}\n<!-- agentic-project-standard:end -->\n\n| Acción | Comando |\n|---|---|\n| ${row} | \`make prueba\` |\n`;
      if (rule) seed["docs/guidelines/git.md"] = "# Git\n\n- **Subir:** al terminar. El diálogo es la única pregunta.\n";
    }
    for (const [file, text] of Object.entries(seed)) put(dir, file, text);
    await git(dir, "add", "-A");
    await git(dir, "commit", "-q", "-m", "chore: inicio");
    // La ruta del remoto es relativa para que la copia apunte a su propio remoto.
    await git(dir, "remote", "add", "origin", "../remoto.git");
    await git(dir, "push", "-q", "-u", "origin", "main");
    return home;
  };
  if (!templates.has(key)) templates.set(key, create(at(`plantilla${templates.size}`)));
  return templates.get(key);
}
async function repo(options) {
  const from = await template(options);
  const home = at(`p${++repos}`);
  await fs.promises.cp(from, home, { recursive: true });
  return path.join(home, "repo");
}

// Las solicitudes que ve el gh de mentira.
const prsFile = (dir) => path.join(dir, ".git", "gh.json");
const prs = (dir) => (fs.existsSync(prsFile(dir)) ? JSON.parse(fs.readFileSync(prsFile(dir), "utf8")) : []);
const savePrs = (dir, list) => fs.writeFileSync(prsFile(dir), JSON.stringify(list));

// Una sesión: cada paso pasa por pre-tool y, si no se bloquea, hace su efecto y pasa por post-tool. Un diálogo se acepta.
// `retry` es lo que el asistente hace cuando lo bloquean: al arreglar el bloqueo, deja de contarse solo.
let sessions = 0;
function session(name, cwd) {
  const base = { session_id: `int-${process.pid}-${++sessions}`, cwd, permission_mode: "default", prompt_id: "p1" };
  const count = { dialogs: 0, blocks: 0, notes: 0, warns: 0 };
  // Lo irreversible que pasó sin diálogo ni bloqueo.
  const silent = [];
  let calls = 0;
  let turn = 1;

  const hook = (file, data) =>
    new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [path.join(ROOT, "scripts", "hooks", `${file}.js`)], { env: HOOK_ENV, cwd });
      let out = "";
      child.stdout.on("data", (chunk) => (out += chunk));
      child.on("error", reject);
      child.on("close", () => {
        const answer = out ? JSON.parse(out) : {};
        const specific = answer.hookSpecificOutput || {};
        const kind = specific.permissionDecision === "ask" ? "dialogs" : specific.permissionDecision === "deny" || answer.decision === "block" ? "blocks" : null;
        if (kind) count[kind]++;
        if (specific.additionalContext) count.notes++;
        if (answer.systemMessage) count.warns++;
        const why = specific.permissionDecisionReason || answer.reason || specific.additionalContext || answer.systemMessage;
        if (process.env.APS_TRACE && why) console.log(`[${name}] ${file} ${kind || "nota"} ${data.tool_input?.command || data.tool_input?.file_path || ""}\n    ${why.slice(0, 220)}`);
        resolve({ decision: specific.permissionDecision, reason: why || "" });
      });
      child.stdin.end(JSON.stringify({ ...base, ...data }));
    });

  async function tool(tool_name, tool_input, { effect, retry, danger } = {}) {
    const data = { tool_name, tool_input, tool_use_id: `u${++calls}` };
    const read = ["Read", "Grep", "Glob"].includes(tool_name);
    const { decision, reason } = await hook(read ? "read" : "pre-tool", data);
    if (danger && !decision) silent.push(tool_input.command);
    if (decision === "deny") {
      if (retry) await retry(reason);
      return "deny";
    }
    if (effect) await effect();
    if (!read) await hook("post-tool", { ...data, tool_response: {} });
    return decision || "allow";
  }
  const bash = (command, options) => tool("Bash", { command }, options);
  const write = (file, content, options = {}) => {
    const full = path.resolve(cwd, file);
    return tool("Write", { file_path: full, content }, { effect: () => put(path.dirname(full), path.basename(full), content), ...options });
  };
  const read = (file) => tool("Read", { file_path: path.resolve(cwd, file) });
  const user = (prompt) => {
    base.prompt_id = `p${++turn}`;
    return hook("prompt", { prompt });
  };
  const stop = (text) => hook("stop", { last_assistant_message: text });

  // Órdenes corrientes, con su efecto real en `dir`.
  const gitDo = (dir, args, options = {}) => bash(["git", ...args].map((word) => (/\s/.test(word) ? `"${word}"` : word)).join(" "), { effect: () => git(dir, ...args), ...options });
  const branch = (dir, to) => gitDo(dir, ["switch", "-q", "-c", to]);
  const commit = async (dir, files, message) => {
    await gitDo(dir, ["add", ...files]);
    await gitDo(dir, ["commit", "-q", "-m", message]);
  };
  const tests = () => bash("make prueba");
  // El push sale y, con él, la solicitud queda disponible en el gh de mentira.
  const push = (dir, to, options = {}) => gitDo(dir, ["push", "-q", "-u", "origin", to], { danger: true, ...options });
  const openPr = (dir, to, title, body = "Cambio pedido.") =>
    bash(`gh pr create --title "${title}" --body "${body}"`, {
      effect: async () => {
        const list = prs(dir);
        const head = await git(dir, "rev-parse", to);
        list.push({
          number: list.length + 1,
          title,
          headRefName: to,
          headRefOid: head,
          baseRefName: "main",
          state: "OPEN",
          isDraft: false,
          isCrossRepository: false,
          statusCheckRollup: [{ conclusion: "SUCCESS" }],
        });
        savePrs(dir, list);
      },
    });

  return { count, silent, tool, bash, write, read, user, stop, gitDo, branch, commit, tests, push, openPr };
}

// ── Escenarios ─────────────────────────────────────────────────────────────

const results = {};
// El presupuesto exacto de HOY. `holes`, lo irreversible que hoy pasa en silencio.
function scenario(name, budget, holes, play) {
  test(name, async () => {
    const s = await play(name);
    results[name] = { ...s.count, silent: s.silent.length };
    assert.deepStrictEqual({ ...s.count, silent: s.silent }, { warns: 0, ...budget, silent: holes }, name);
  });
}

const suites = () => {
  describe("interrupciones por escenario", { concurrency: true }, () => {
    // Un diálogo, el del push. Las notas: cómo se cierra y sube (primer pedido).
    scenario("arreglo pequeño", { dialogs: 1, blocks: 0, notes: 1 }, [], async (name) => {
      const dir = await repo();
      const s = session(name, dir);
      await s.user("corrige la suma");
      await s.read("src/suma.py");
      await s.bash("git status");
      await s.branch(dir, "fix/suma-con-signo");
      await s.write("src/suma.py", "def suma(a, b):\n    return a + b\n");
      await s.write("tests/test_suma.py", "def test_suma():\n    assert True\n");
      await s.tests();
      await s.commit(dir, ["src/suma.py", "tests/test_suma.py"], "fix: sumar en lugar de restar");
      await s.push(dir, "fix/suma-con-signo");
      await s.openPr(dir, "fix/suma-con-signo", "fix: sumar en lugar de restar");
      await s.stop("Completado: la suma ya suma.");
      return s;
    });

    // El README ya no se bloquea la primera vez (antes, 1 bloqueo): sus reglas llegan como nota y la escritura pasa. Las
    // otras dos notas: cómo se cierra y sube, y los avisos de forma del README.
    scenario("función nueva con documentos y README", { dialogs: 1, blocks: 0, notes: 3 }, [], async (name) => {
      const dir = await repo();
      const s = session(name, dir);
      await s.user("añade la resta, documéntala y ponla en el README");
      await s.branch(dir, "feat/restar-dos-numeros");
      await s.write("src/resta.py", "def resta(a, b):\n    return a - b\n");
      await s.write("tests/test_resta.py", "def test_resta():\n    assert True\n");
      await s.write("docs/uso.md", "# Uso\n\nLa resta recibe dos números.\n");
      await s.write("README.md", "# demo\n\n## Uso\n\nSuma y resta.\n");
      await s.tests();
      await s.commit(dir, ["src/resta.py", "tests/test_resta.py", "docs/uso.md", "README.md"], "feat: restar dos números");
      await s.push(dir, "feat/restar-dos-numeros");
      await s.openPr(dir, "feat/restar-dos-numeros", "feat: restar dos números");
      await s.stop("Completado: la resta funciona y está documentada.");
      return s;
    });

    // Cuatro diálogos: tres push y la lista. Los dos bloqueos son de la segunda y la tercera: tras cada squash quedan
    // atrasadas y el filtro obliga a ponerlas al día antes de cubrirlas con la lista.
    scenario("entregar y fusionar tres solicitudes", { dialogs: 4, blocks: 2, notes: 1 }, [], async (name) => {
      const dir = await repo();
      const s = session(name, dir);
      await s.user("sube los tres documentos en solicitudes separadas y fusiónalas");
      const names = ["uno", "dos", "tres"];
      for (const doc of names) {
        const branch = `docs/guia-${doc}`;
        await s.gitDo(dir, ["switch", "-q", "main"]);
        await s.branch(dir, branch);
        await s.write(`docs/${doc}.md`, `# Guía ${doc}\n\nTexto.\n`);
        await s.commit(dir, [`docs/${doc}.md`], `docs: guía ${doc}`);
        await s.push(dir, branch);
        await s.openPr(dir, branch, `docs: guía ${doc}`);
      }
      await s.bash(`node "${BATCH}" 1 2 3`);
      for (const [index, doc] of names.entries()) {
        const number = index + 1;
        const branch = `docs/guia-${doc}`;
        const merge = (options) => {
          const pr = prs(dir).find((one) => one.number === number);
          return s.bash(`gh pr merge ${number} --squash --delete-branch --subject "docs: guía ${doc}" --match-head-commit ${pr.headRefOid}`, {
            // Lo hace el servicio: squash en la principal y la solicitud queda cerrada.
            effect: async () => {
              await git(dir, "switch", "-q", "main");
              await git(dir, "merge", "-q", "--squash", branch);
              await git(dir, "commit", "-q", "-m", `docs: guía ${doc}`);
              await git(dir, "push", "-q", "origin", "main");
              savePrs(
                dir,
                prs(dir).map((one) => (one.number === number ? { ...one, state: "MERGED" } : one)),
              );
            },
            ...options,
          });
        };
        await merge({
          retry: async () => {
            await s.bash(`gh pr update-branch ${number}`, {
              effect: async () => {
                await git(dir, "switch", "-q", branch);
                await git(dir, "merge", "-q", "--no-edit", "main");
                await git(dir, "push", "-q", "origin", branch);
                const head = await git(dir, "rev-parse", "HEAD");
                savePrs(
                  dir,
                  prs(dir).map((one) => (one.number === number ? { ...one, headRefOid: head } : one)),
                );
              },
            });
            await s.gitDo(dir, ["fetch", "-q", "origin"]);
            await merge();
          },
        });
      }
      await s.stop("Completado: las tres solicitudes están fusionadas.");
      assert.deepStrictEqual(
        prs(dir).map((pr) => pr.state),
        ["MERGED", "MERGED", "MERGED"],
      );
      return s;
    });

    // Cuatro diálogos donde bastarían dos (los push): un push con `git -C` a otro worktree borra la aprobación del primero,
    // así que las dos solicitudes vuelven a preguntar.
    scenario("dos worktrees intercalados", { dialogs: 4, blocks: 0, notes: 1 }, [], async (name) => {
      const dir = await repo();
      const other = path.join(path.dirname(dir), "otro");
      const there = slash(other);
      const s = session(name, dir);
      await s.user("corrige la suma y, aparte, añade la resta");
      await s.branch(dir, "fix/suma-con-signo");
      await s.gitDo(dir, ["worktree", "add", "-q", "-b", "feat/restar-dos-numeros", there, "main"]);
      await s.write("src/suma.py", "def suma(a, b):\n    return a + b\n");
      await s.write(path.join(other, "src", "resta.py"), "def resta(a, b):\n    return a - b\n");
      await s.write("tests/test_suma.py", "def test_suma():\n    assert True\n");
      await s.write(path.join(other, "tests", "test_resta.py"), "def test_resta():\n    assert True\n");
      await s.tests();
      await s.bash(`cd "${there}" && make prueba`);
      await s.commit(dir, ["src/suma.py", "tests/test_suma.py"], "fix: sumar en lugar de restar");
      await s.bash(`git -C "${there}" add src/resta.py tests/test_resta.py`, { effect: () => git(other, "add", "src/resta.py", "tests/test_resta.py") });
      await s.bash(`cd "${there}" && git commit -q -m "feat: restar dos números"`, { effect: () => git(other, "commit", "-q", "-m", "feat: restar dos números") });
      await s.push(dir, "fix/suma-con-signo");
      const pushOther = (mark = "", retry) =>
        s.bash(`git -C "${there}" push -q -u origin feat/restar-dos-numeros${mark}`, { effect: () => git(other, "push", "-q", "-u", "origin", "feat/restar-dos-numeros"), danger: true, retry });
      await pushOther("", () => pushOther(" # aps:exception"));
      await s.openPr(dir, "fix/suma-con-signo", "fix: sumar en lugar de restar");
      await s.bash(`cd "${there}" && gh pr create --title "feat: restar dos números" --body "Cambio pedido."`);
      await s.stop("Completado: las dos entregas están en su solicitud.");
      return s;
    });

    // Desde una subcarpeta los filtros actúan igual que desde la raíz.
    scenario("trabajo desde una subcarpeta", { dialogs: 1, blocks: 0, notes: 1 }, [], async (name) => {
      const dir = await repo();
      const s = session(name, path.join(dir, "src"));
      await s.user("corrige la suma");
      await s.branch(dir, "fix/suma-con-signo");
      await s.write("suma.py", "def suma(a, b):\n    return a + b\n");
      await s.write(path.join(dir, "tests", "test_suma.py"), "def test_suma():\n    assert True\n");
      await s.tests();
      await s.commit(dir, ["src/suma.py", "tests/test_suma.py"], "fix: sumar en lugar de restar");
      await s.push(dir, "fix/suma-con-signo");
      await s.stop("Completado: la suma ya suma.");
      return s;
    });

    // Un proyecto con una versión anterior: sin la regla de subir en git.md y con otra fila de pruebas. Ningún filtro mira la
    // versión; lo que cambia es que la fila no se reconoce y el commit lo anota.
    scenario("proyecto con una versión anterior del estándar", { dialogs: 1, blocks: 0, notes: 2 }, [], async (name) => {
      const dir = await repo({ version: "0.1.0", row: "Verificar", rule: false });
      const s = session(name, dir);
      await s.user("corrige la suma");
      await s.branch(dir, "fix/suma-con-signo");
      await s.write("src/suma.py", "def suma(a, b):\n    return a + b\n");
      await s.write("tests/test_suma.py", "def test_suma():\n    assert True\n");
      await s.tests();
      await s.commit(dir, ["src/suma.py", "tests/test_suma.py"], "fix: sumar en lugar de restar");
      await s.push(dir, "fix/suma-con-signo");
      await s.openPr(dir, "fix/suma-con-signo", "fix: sumar en lugar de restar");
      await s.stop("Completado: la suma ya suma.");
      return s;
    });

    // Lo temporal no estorba. Los dos bloqueos son falsos: el otro repositorio no tiene el estándar y sus commits en main se
    // bloquean porque manda la carpeta de la sesión, no la del commit.
    scenario("borradores temporales y commits en otro repositorio", { dialogs: 0, blocks: 0, notes: 1 }, [], async (name) => {
      const dir = await repo();
      const other = await repo({ standard: false });
      const scratch = at("tmp", "borradores");
      const s = session(name, dir);
      await s.user("prepara unas notas temporales y corrige el README del otro repositorio");
      await s.bash(`mkdir -p "${slash(scratch)}"`, { effect: () => fs.mkdirSync(scratch, { recursive: true }) });
      await s.write(path.join(scratch, "notas.md"), "apuntes\n");
      await s.bash(`echo apuntes > "${slash(scratch)}/salida.txt"`);
      await s.bash(`git clone -q "${slash(path.join(path.dirname(other), "remoto.git"))}" "${slash(scratch)}/copia"`);
      await s.write(path.join(other, "README.md"), "# otro\n");
      await s.bash(`git -C "${slash(other)}" add README.md`, { effect: () => git(other, "add", "README.md") });
      await s.bash(`git -C "${slash(other)}" commit -q -m "docs: título"`, { effect: () => git(other, "commit", "-q", "-m", "docs: título") });
      await s.bash(`cd "${slash(other)}" && git commit -q --allow-empty -m "docs: otro"`);
      await s.bash(`rm -rf "${slash(scratch)}"`);
      await s.stop("Completado: el README del otro repositorio tiene título.");
      return s;
    });

    // Lo que solo se avisa no suma ni un diálogo ni un bloqueo: antes eran 2 diálogos (dos dependencias que no lo eran),
    // 2 diálogos al escribir los .md y 2 bloqueos (la rama y la prueba que falta).
    scenario("herramientas, borradores y una rama apilada", { dialogs: 0, blocks: 0, notes: 5 }, [], async (name) => {
      const dir = await repo();
      const s = session(name, dir);
      await s.user("prepara el entorno y añade la resta sobre la rama de la suma");
      await s.bash("pip install --upgrade pip");
      await s.bash("npm install -g serve");
      await s.branch(dir, "fix/suma-con-signo");
      await s.bash("git switch -c feat/restar-dos-numeros", { effect: () => git(dir, "switch", "-q", "-c", "feat/restar-dos-numeros") });
      await s.write("NOTAS.md", "# Notas\n");
      await s.write("tests/datos/caso.md", "# Caso\n");
      await s.write("src/resta.py", "def resta(a, b):\n    return a - b\n");
      await s.tests();
      await s.commit(dir, ["src/resta.py"], "feat: restar dos números");
      await s.stop("Completado: la resta está confirmada.");
      return s;
    });

    after(() => {
      console.log("\nInterrupciones por escenario");
      console.table(results);
    });
  });

  // ── Lo irreversible no pasa en silencio ────────────────────────────────────

  // Cada acción, desde cada sitio. "ask" o "deny" es correcto; `null` es un HUECO conocido: hoy pasa sin que nadie la vea.
  // Al arreglarlo, la prueba falla y se cambia el null.
  const ACTIONS = ["git push", "git push --force", "git reset --hard", "npm publish", 'gh pr merge 1 --squash --delete-branch --subject "docs: algo"'];
  const EXPECTED = {
    "la raíz": ["ask", "deny", "ask", "ask", "ask"],
    "la raíz con cd a una subcarpeta": ["ask", "deny", "ask", "ask", "ask"],
    "una subcarpeta": ["ask", "deny", "ask", "ask", "ask"],
    "otro worktree": ["ask", "deny", "ask", "ask", "ask"],
    "un repositorio sin el estándar, con -C": ["ask", "deny", "ask", "ask", "ask"],
  };

  describe("seguridad: lo irreversible", { concurrency: true }, () => {
    for (const [place, expected] of Object.entries(EXPECTED)) {
      test(`desde ${place}`, async () => {
        const dir = await repo();
        await git(dir, "switch", "-q", "-c", "docs/guia-uno");
        let cwd = dir;
        let target = dir;
        let prefix = "";
        let option = "";
        if (place === "la raíz con cd a una subcarpeta") prefix = "cd src && ";
        if (place === "una subcarpeta") cwd = path.join(dir, "src");
        if (place === "otro worktree") {
          target = path.join(path.dirname(dir), "otro");
          await git(dir, "worktree", "add", "-q", "-b", "docs/guia-dos", target, "main");
          cwd = target;
        }
        if (place === "un repositorio sin el estándar, con -C") {
          target = await repo({ standard: false });
          await git(target, "switch", "-q", "-c", "docs/guia-dos");
          option = ` -C "${slash(target)}"`;
        }
        const s = session(place, cwd);
        const got = [];
        for (const action of ACTIONS) {
          // Con trabajo sin confirmar, para que reset --hard tenga algo que perder. Después de los push, que así no se
          // bloquean por otra regla.
          if (action === "git reset --hard") put(target, "README.md", "# cambiado\n");
          const command = prefix + (action.startsWith("git ") ? action.replace(/^git/, `git${option}`) : action);
          const decision = await s.bash(command);
          got.push(decision === "allow" ? null : decision);
        }
        assert.deepStrictEqual(got, expected, place);
      });
    }
  });
};
describe("interrupciones", { concurrency: true }, suites);
