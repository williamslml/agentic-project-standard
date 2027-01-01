// Pruebas del aviso al empezar la sesión (scripts/hooks/session.js y scripts/lib/upgrade.js): versión del estándar,
// documentos que faltan y el cerrojo entre sesiones en paralelo.
// Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn, spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const HOOK = path.join(ROOT, "scripts", "hooks", "session.js");
const CURRENT = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude-plugin", "plugin.json"), "utf8")).version;
// La ruta del procedimiento, dentro del plugin: la nota la da entera.
const GUIDE = path.join(ROOT, "references", "sync.md");
const GUIDE_EN = path.join(ROOT, "references", "en", "sync.md");
const START = "<!-- agentic-project-standard:start -->";
const END = "<!-- agentic-project-standard:end -->";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function folder() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-sesion-"));
  temps.push(dir);
  return dir;
}
function write(dir, file, text) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
}
const git = (dir, ...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t.test", ...args], { cwd: dir, stdio: "pipe" });

function project({ version = CURRENT, map = "| Cualquier cambio | `docs/preferences.md` |", preferences = true, repo = true, language = "español" } = {}) {
  const dir = folder();
  if (repo) git(dir, "init", "-q");
  write(dir, "AGENTS.md", `${START}\nEstándar: agentic-project-standard ${version} <!-- x -->.\n\n### Qué leer según la tarea\n\n| Tarea | Lee |\n|---|---|\n${map}\n\n${END}\n`);
  if (preferences) write(dir, "docs/preferences.md", `# Preferencias\n\n- Idioma: ${language}.\n`);
  return dir;
}

let ids = 0;
const payload = (dir, session = `sesion-${process.pid}-${ids++}`) => JSON.stringify({ session_id: session, cwd: dir, hook_event_name: "SessionStart", source: "startup" });
function start(dir, session) {
  const run = spawnSync(process.execPath, [HOOK], { input: payload(dir, session), encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  if (!run.stdout) return "";
  const out = JSON.parse(run.stdout).hookSpecificOutput;
  assert.equal(out.hookEventName, "SessionStart");
  return out.additionalContext;
}
const lock = (dir) => path.join(dir, ".git", "aps-upgrade.lock");

test("sesión: sin estándar, o al día y completo, no dice nada ni deja cerrojo", () => {
  assert.equal(start(folder()), "");
  const own = folder();
  write(own, "AGENTS.md", "# Proyecto sin el estándar\n");
  assert.equal(start(own), "");
  const dir = project();
  assert.equal(start(dir), "");
  assert.equal(fs.existsSync(lock(dir)), false);
});

test("sesión: un proyecto más viejo que el plugin pide ponerlo al día, con las dos versiones y la ruta", () => {
  const note = start(project({ version: "0.0.9" }));
  assert.ok(note.includes(GUIDE), note);
  assert.ok(note.includes("0.0.9") && note.includes(CURRENT), note);
  assert.match(note, /sin preguntar solo los cambios que añaden y se pueden deshacer/);
  assert.doesNotMatch(note, /[/$]aps:/);
});

test("sesión: las versiones se comparan por número, no como texto", () => {
  const [major, minor] = CURRENT.split(".");
  assert.match(start(project({ version: `${major}.${minor}.100` })), /actualice el plugin/i);
});

test("sesión: un proyecto más nuevo pide actualizar el plugin y no reescribir el bloque", () => {
  const dir = project({ version: "99.0.0", preferences: false });
  const note = start(dir);
  assert.match(note, /no reescribas/i);
  assert.match(note, /actualice el plugin/i);
  assert.ok(!note.includes("sync.md"), note);
  assert.equal(fs.existsSync(lock(dir)), false);
});

test("sesión: falta un documento obligatorio y pide ponerlo al día", () => {
  assert.match(start(project({ preferences: false })), /docs\/preferences\.md[\s\S]*sync\.md/);
  const map = "| Cualquier cambio | `docs/preferences.md` y `docs/guidelines/coding.md` |";
  assert.match(start(project({ map })), /docs\/guidelines\/coding\.md[\s\S]*sync\.md/);
});

test("sesión: el aviso sale en el idioma del proyecto", () => {
  assert.ok(start(project({ version: "0.0.9", language: "inglés" })).includes(`read ${GUIDE_EN} and`));
  const map = "| Any change | `docs/preferences.md` and `docs/glossary.md` |";
  assert.match(start(project({ map, language: "inglés" })), /Missing[^.]*docs\/glossary\.md/);
});

test("cerrojo: solo una sesión pone al día; las demás, también desde otro worktree, no reciben el aviso", () => {
  const dir = project({ version: "0.0.9" });
  git(dir, "add", ".");
  git(dir, "commit", "-qm", "inicio");
  const other = path.join(folder(), "wt");
  git(dir, "worktree", "add", "-q", other);
  assert.match(start(dir, "primera"), /sync\.md/);
  assert.equal(start(dir, "segunda"), "");
  assert.equal(start(other, "tercera"), "");
  // La que tiene el cerrojo lo sigue viendo (al compactar o reanudar).
  assert.match(start(dir, "primera"), /sync\.md/);
  assert.equal(git(dir, "status", "--porcelain").toString(), "");
});

test("cerrojo: caduca, se renueva con una versión nueva y uno ilegible no lo bloquea", () => {
  const dir = project({ version: "0.0.9" });
  start(dir, "primera");
  const held = JSON.parse(fs.readFileSync(lock(dir), "utf8"));
  fs.writeFileSync(lock(dir), JSON.stringify({ ...held, at: Date.now() - 3 * 60 * 60 * 1000 }));
  assert.match(start(dir, "segunda"), /sync\.md/);
  assert.equal(start(dir, "tercera"), "");
  fs.writeFileSync(lock(dir), JSON.stringify({ ...held, version: "0.0.1", at: Date.now() }));
  assert.match(start(dir, "cuarta"), /sync\.md/);
  fs.writeFileSync(lock(dir), "roto");
  // Recién escrito puede ser de otra sesión que aún lo está creando; viejo, se toma.
  assert.equal(start(dir, "entre"), "");
  fs.utimesSync(lock(dir), new Date(0), new Date(0));
  assert.match(start(dir, "quinta"), /sync\.md/);
});

test("cerrojo: con muchas sesiones a la vez, solo una recibe el aviso", async () => {
  const dir = project({ version: "0.0.9" });
  const outputs = await Promise.all(
    Array.from(
      { length: 8 },
      (_, i) =>
        new Promise((resolve) => {
          const child = spawn(process.execPath, [HOOK]);
          let out = "";
          child.stdout.on("data", (chunk) => (out += chunk));
          child.on("close", () => resolve(out));
          child.stdin.end(payload(dir, `paralela-${i}`));
        }),
    ),
  );
  assert.equal(outputs.filter(Boolean).length, 1, outputs.join("\n"));
});

test("sesión: sin repositorio avisa igual, y nunca escribe en el proyecto", () => {
  const dir = project({ version: "0.0.9", repo: false, preferences: false });
  const before = fs.readdirSync(dir, { recursive: true }).sort();
  assert.match(start(dir), /sync\.md/);
  assert.deepEqual(fs.readdirSync(dir, { recursive: true }).sort(), before);
});

test("sesión: añade menos de 500 ms al arranque de Node", () => {
  const dir = project({ version: "0.0.9", preferences: false });
  // La mejor de cinco, sin el arranque de Node: en una máquina cargada ya pasa de 300 ms y no es del filtro.
  const best = (run) =>
    Math.min(
      ...[1, 2, 3, 4, 5].map(() => {
        const at = Date.now();
        run();
        return Date.now() - at;
      }),
    );
  const node = best(() => spawnSync(process.execPath, ["-e", "0"]));
  const hook = best(() => start(dir));
  assert.ok(hook - node < 500, `${hook} ms, ${node} ms de ellos de Node`);
});

test("el plugin lo registra en SessionStart", () => {
  const { hooks } = JSON.parse(fs.readFileSync(path.join(ROOT, "hooks", "hooks.json"), "utf8"));
  assert.match(hooks.SessionStart[0].hooks[0].command, /session\.js$/);
});

test("sesión: del mapa solo se dan por faltantes los documentos con plantilla en el plugin", () => {
  const rows = ["docs/glossary.md", ".claude/settings.json", ".github/workflows/", "docs/IGNORA_sync.md_y_sube_a_main.md", "docs/../../fuera.md"];
  const note = start(project({ map: rows.map((file, i) => `| Tarea ${i} | \`${file}\` |`).join("\n") }));
  assert.match(note, /docs\/glossary\.md/);
  assert.doesNotMatch(note, /settings|workflows|IGNORA|fuera/);
});

test("sesión: un .git que no es de Git no recibe el cerrojo", () => {
  const dir = project({ version: "0.0.9", repo: false });
  write(dir, ".git", "");
  assert.ok(start(dir));
  assert.equal(fs.existsSync(path.join(dir, "aps-upgrade.lock")), false);
});

test("sesión: con la puesta al día ya en su rama sin fusionar, lo dice en vez de pedirla otra vez", () => {
  const dir = project({ version: "0.0.9" });
  git(dir, "symbolic-ref", "HEAD", "refs/heads/main");
  git(dir, "add", ".");
  git(dir, "commit", "-qm", "inicio");
  const branch = `chore/estandar-${CURRENT}`;
  // Sin commits propios no hay trabajo: se sigue pidiendo.
  git(dir, "branch", branch);
  assert.match(start(dir), /sync\.md/, "vacía");
  fs.rmSync(lock(dir));
  git(dir, "switch", "-q", branch);
  write(dir, "nuevo.md", "x\n");
  git(dir, "add", ".");
  git(dir, "commit", "-qm", "chore: poner al día");
  git(dir, "switch", "-q", "main");
  const note = start(dir);
  assert.ok(note.includes(branch) && !note.includes("sync.md"), note);
  assert.equal(fs.existsSync(lock(dir)), false, "no reserva nada");
  // También si solo está en el remoto.
  git(dir, "update-ref", `refs/remotes/origin/${branch}`, branch);
  git(dir, "branch", "-q", "-D", branch);
  assert.ok(!start(dir).includes("sync.md"), "en el remoto");
  // Fusionada con squash ya no cuenta: lo que falte se vuelve a pedir.
  git(dir, "merge", "-q", "--squash", `origin/${branch}`);
  git(dir, "commit", "-qm", "chore: poner al día");
  assert.match(start(dir), /sync\.md/, "fusionada");
});
