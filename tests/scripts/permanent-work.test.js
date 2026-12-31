// Nada de trabajo se hace en una rama permanente, ni en una ya integrada: editar pide crear la rama, y meter trabajo en una
// permanente lo decide la persona. Uso: node --test tests/scripts

const { test: declare } = require("node:test");
const mine = require("./helpers/shard")(__filename, 2);
const test = (...args) => mine() && declare(...args);
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";
const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));

const git = (dir, ...args) =>
  execFileSync("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, stdio: "pipe", encoding: "utf8" });
const write = (dir, file, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
};
const save = (dir, file, text) => {
  write(dir, file, text);
  git(dir, "add", file);
  git(dir, "commit", "-q", "-m", `chore: ${file}`);
};

function project({ standard = true, commits = true, preferences = "" } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-trabajo-"));
  temps.push(dir);
  git(dir, "init", "-q", "-b", "main");
  write(dir, "AGENTS.md", standard ? MARK : "# Notas\n");
  write(dir, ".gitignore", "local/\n");
  write(dir, "precio.txt", "uno\ndos\ntres\n");
  if (preferences) write(dir, "docs/preferences.md", preferences);
  if (commits) {
    git(dir, "add", "-A");
    git(dir, "commit", "-q", "-m", "chore: inicio");
  }
  return dir;
}

let sessions = 0;
function hook(name, data) {
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${name}.js`)], { input: JSON.stringify(data), encoding: "utf8", env: { ...process.env, APS_LANG: "es" } }).stdout;
  return out ? JSON.parse(out).hookSpecificOutput : undefined;
}
const call = (dir, tool_name, tool_input, more = {}) => hook("pre-tool", { session_id: `trabajo-${process.pid}-${++sessions}`, cwd: dir, tool_name, tool_input, ...more });
const decide = (...args) => call(...args)?.permissionDecision || "pasa";
const edit = (dir, file = "precio.txt", more) => decide(dir, "Write", { file_path: path.resolve(dir, file), content: "cuatro\n" }, more);
const bash = (dir, command, more) => decide(dir, "Bash", { command }, more);

test("editar en la principal: se deniega y el mensaje da la orden para crear la rama", () => {
  const dir = project();
  const out = call(dir, "Edit", { file_path: path.join(dir, "precio.txt"), new_string: "cuatro" });
  assert.equal(out.permissionDecision, "deny");
  assert.match(out.permissionDecisionReason, /git switch -c <tipo>\//);
  for (const command of ["echo cuatro > precio.txt", "printf x >> notas/nuevo.txt", "git log | tee resumen.txt"]) assert.equal(bash(dir, command), "deny", command);
  assert.equal(decide(dir, "apply_patch", { command: "*** Begin Patch\n*** Add File: nuevo.txt\n+x\n*** End Patch" }, { turn_id: "t1" }), "deny", "Codex");
  assert.equal(bash(dir, "git switch -c fix/precio-nuevo && echo cuatro > precio.txt"), "pasa");
  git(dir, "switch", "-q", "-c", "fix/precio-nuevo");
  assert.equal(edit(dir), "pasa");
  assert.equal(bash(dir, "echo cuatro > precio.txt"), "pasa");
});

test("editar: no estorba fuera del repositorio, en lo ignorado, sin commits, sin el estándar ni resolviendo un merge", () => {
  const dir = project();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "aps-fuera-"));
  temps.push(outside);
  assert.equal(edit(dir, path.join(outside, "nota.txt")), "pasa");
  assert.equal(edit(dir, "local/nota.txt"), "pasa");
  for (const command of ["git log > /dev/null", "ls > nul", 'echo x > "$SALIDA"', "git status 2>&1"]) assert.equal(bash(dir, command), "pasa", command);
  assert.equal(edit(project({ commits: false })), "pasa");
  assert.equal(edit(project({ standard: false })), "pasa");
  write(dir, ".git/MERGE_HEAD", `${git(dir, "rev-parse", "HEAD").trim()}\n`);
  assert.equal(edit(dir), "pasa", "un merge que la persona aprobó");
});

test("editar: cuenta la rama del repositorio del archivo, no la de la sesión", () => {
  const main = project();
  const work = project();
  git(work, "switch", "-q", "-c", "fix/precio-nuevo");
  assert.equal(edit(main, path.join(work, "precio.txt")), "pasa");
  assert.equal(edit(work, path.join(main, "precio.txt")), "deny");
});

test("editar: toda rama permanente del modelo cuenta", () => {
  const preferences = "- Ramas: según modelo.\n\n| Rama | Papel | Origen | Destino | Representa |\n|---|---|---|---|---|\n| acumulado | integración | — | main | lo siguiente |\n";
  const dir = project({ preferences });
  git(dir, "switch", "-q", "-c", "acumulado");
  assert.equal(edit(dir), "deny");
  git(dir, "switch", "-q", "-c", "fix/precio-nuevo");
  assert.equal(edit(dir), "pasa", "recién creada desde una permanente");
});

test("editar en una rama ya integrada: se deniega, tras un merge o un squash; con trabajo por integrar, no", () => {
  for (const how of ["merge", "squash"]) {
    const dir = project();
    git(dir, "switch", "-q", "-c", "feat/precio-en-euros");
    save(dir, "euros.txt", "eur\n");
    assert.equal(edit(dir), "pasa", "con trabajo por integrar");
    git(dir, "switch", "-q", "main");
    if (how === "merge") git(dir, "merge", "-q", "--no-ff", "-m", "merge", "feat/precio-en-euros");
    else {
      git(dir, "merge", "-q", "--squash", "feat/precio-en-euros");
      git(dir, "commit", "-q", "-m", "feat: euros");
    }
    save(dir, "otra.txt", "x\n");
    git(dir, "switch", "-q", "feat/precio-en-euros");
    const out = call(dir, "Write", { file_path: path.join(dir, "precio.txt"), content: "x" });
    assert.equal(out?.permissionDecision, "deny", how);
    assert.match(out.permissionDecisionReason, /ya se integró en main/);
    git(dir, "switch", "-q", "-c", "fix/otra-cosa", "main");
    assert.equal(edit(dir), "pasa", "la rama nueva");
  }
});

test("meter trabajo en la principal lo decide la persona; con permisos saltados, no pasa", () => {
  const dir = project();
  git(dir, "switch", "-q", "-c", "fix/precio-nuevo");
  save(dir, "nuevo.txt", "x\n");
  git(dir, "switch", "-q", "main");
  for (const command of [
    "git merge fix/precio-nuevo",
    "git merge --squash fix/precio-nuevo",
    "git merge --ff-only fix/precio-nuevo",
    "git cherry-pick fix/precio-nuevo",
    "git rebase fix/precio-nuevo",
    "git pull origin fix/precio-nuevo",
    "git push origin fix/precio-nuevo:main",
    "git revert HEAD",
    "git switch fix/precio-nuevo && git branch -f main HEAD",
    "git switch fix/precio-nuevo && git push origin HEAD:main",
  ]) {
    assert.equal(bash(dir, command), "ask", command);
    assert.equal(bash(dir, command, { permission_mode: "bypassPermissions" }), "deny", command);
  }
  assert.equal(bash(dir, "git switch main && git merge fix/precio-nuevo"), "ask");
});

test("poner la principal al día con su remoto, o traerla a la rama de trabajo, pasa sin más", () => {
  const dir = project();
  git(dir, "remote", "add", "origin", "https://example.invalid/r.git");
  git(dir, "update-ref", "refs/remotes/origin/main", "HEAD");
  for (const command of [
    "git pull",
    "git pull --ff-only origin main",
    "git merge origin/main",
    "git merge --ff-only origin/main",
    "git rebase origin/main",
    "git merge --abort",
    "git switch -c fix/precio-nuevo && git merge main",
  ])
    assert.equal(bash(dir, command), "pasa", command);
});

test("con versiones, el arreglo llega a release/ con cherry-pick como hasta ahora", () => {
  const dir = project({ preferences: "- Ramas: con versiones.\n" });
  git(dir, "switch", "-q", "-c", "release/1.0");
  assert.equal(bash(dir, "git cherry-pick main"), "pasa");
});

test("al recibir un pedido en una permanente o en una rama integrada, se recuerda empezar en su rama", () => {
  const dir = project();
  const ask = (prompt) => hook("prompt", { session_id: `aviso-${process.pid}-${++sessions}`, cwd: dir, prompt })?.additionalContext || "";
  assert.match(ask("pon el precio en euros"), /git switch -c/);
  git(dir, "switch", "-q", "-c", "fix/precio-nuevo");
  assert.doesNotMatch(ask("pon el precio en euros"), /git switch -c/);
});

test("salida pedida por la persona: la confirma un diálogo y vale solo para ese pedido", () => {
  const dir = project();
  const session_id = `permiso-${process.pid}`;
  const base = { session_id, cwd: dir };
  const allow = `node "${path.join(ROOT, "scripts", "allow-permanent.js")}"`;
  const run = (name, tool_name, tool_input, more = {}) => hook(name, { ...base, tool_name, tool_input, ...more });
  const writes = () => run("pre-tool", "Write", { file_path: path.join(dir, "precio.txt"), content: "x" })?.permissionDecision || "pasa";
  assert.match(run("pre-tool", "Write", { file_path: path.join(dir, "precio.txt"), content: "x" }).permissionDecisionReason, /allow-permanent\.js/);
  const out = run("pre-tool", "Bash", { command: allow }, { tool_use_id: "u1" });
  assert.equal(out.permissionDecision, "ask");
  assert.match(out.permissionDecisionReason, /main/);
  assert.equal(writes(), "deny", "aún sin aprobar");
  run("post-tool", "Bash", { command: allow }, { tool_use_id: "u1", tool_response: {} });
  assert.equal(writes(), "pasa");
  hook("prompt", { ...base, prompt: "ahora otra cosa" });
  assert.equal(writes(), "deny", "otro pedido");
  for (const more of [{ permission_mode: "bypassPermissions" }, { turn_id: "t1" }]) assert.equal(run("pre-tool", "Bash", { command: allow }, more).permissionDecision, "deny");
  // Sin diálogo del filtro no hay permiso, aunque la orden corra.
  run("post-tool", "Bash", { command: allow }, { tool_use_id: "u9", tool_response: {} });
  assert.equal(writes(), "deny");
  assert.equal(spawnSync(process.execPath, [path.join(ROOT, "scripts", "allow-permanent.js")]).status, 0);
  // Una ruta que llega al mismo archivo pasando por una orden no es la orden del filtro: se revisa como cualquier otra.
  git(dir, "switch", "-q", "-c", "fix/otra");
  const hidden = `node $(git push --force origin HEAD:main)/../${path
    .relative(dir, path.join(ROOT, "scripts", "allow-permanent.js"))
    .split(path.sep)
    .join("/")}`;
  assert.equal(run("pre-tool", "Bash", { command: hidden }).permissionDecision, "deny");
});

test("traer con un refspec el trabajo de otra rama a la principal lo decide la persona", () => {
  const dir = project();
  git(dir, "remote", "add", "origin", "git@example.invalid:equipo/repo.git");
  for (const command of ["git fetch . fix/precio:main", "git fetch origin fix/precio:main", "git pull . fix/precio:main"]) assert.equal(bash(dir, command), "ask", command);
  for (const command of ["git fetch origin", "git fetch origin main:main", "git fetch . origin/main:main", "git fetch git@example.invalid:equipo/repo.git"])
    assert.equal(bash(dir, command), "pasa", command);
});

test("escribir en la principal con git o editando en el sitio se deniega; en lo ignorado o fuera, no", () => {
  const dir = project();
  save(dir, "datos/a.txt", "a\n");
  for (const command of [
    "git rm precio.txt",
    "git mv precio.txt costo.txt",
    "git apply cambio.patch",
    "git stash pop",
    "git checkout HEAD~1 -- precio.txt",
    "git restore --source HEAD~1 precio.txt",
    "rm precio.txt",
    "mv precio.txt costo.txt",
    "sed -i 's/uno/1/' precio.txt",
    "perl -pi -e 's/uno/1/' precio.txt",
    "cd datos && rm a.txt",
    "Remove-Item precio.txt",
  ])
    assert.equal(bash(dir, command), "deny", command);
  for (const command of [
    "rm -rf local/cache",
    "git apply --check cambio.patch",
    "git restore --staged precio.txt",
    "git stash list",
    "sed -n 1p precio.txt",
    "echo 'rm precio.txt'",
    "git log -- precio.txt",
  ])
    assert.equal(bash(dir, command), "pasa", command);
});

test("crear la rama en la misma orden solo vale para lo que viene después, unido con &&", () => {
  const dir = project();
  assert.equal(bash(dir, "git fetch && git switch -c fix/precio-nuevo && echo x > precio.txt"), "pasa");
  for (const command of [
    "echo x > precio.txt && git switch -c fix/precio-nuevo",
    "git switch -c fix/precio-nuevo; echo x > precio.txt",
    "git switch -c fix/precio-nuevo && git switch main && echo x > precio.txt",
    'echo "git switch -c fix/precio-nuevo && listo" > precio.txt',
  ])
    assert.equal(bash(dir, command), "deny", command);
});

test("commit en una rama ya integrada: se bloquea como la escritura", () => {
  const dir = project();
  git(dir, "switch", "-q", "-c", "feat/precio-en-euros");
  save(dir, "euros.txt", "eur\n");
  git(dir, "switch", "-q", "main");
  git(dir, "merge", "-q", "--no-ff", "-m", "merge", "feat/precio-en-euros");
  git(dir, "switch", "-q", "feat/precio-en-euros");
  const out = call(dir, "Bash", { command: 'git commit -m "docs: otra cosa"' });
  assert.equal(out?.permissionDecision, "deny");
  assert.match(out.permissionDecisionReason, /ya se integró en main/);
});

test("un cd fuera del repositorio vale para lo que escribe la orden, aunque después haya || o paréntesis", () => {
  // En la permanente, lo que se escribe dentro del proyecto se deniega: así se ve dónde corre cada escritura.
  const dir = project();
  const out = path.dirname(dir).split(path.sep).join("/");
  const doc = `cd "${out}" && cat >> encargo.md <<EOF\ntexto\nEOF`;
  for (const command of [
    doc,
    `${doc}\ntest -f a || echo no`,
    `${doc}\n(ls)`,
    `${doc}\necho "$(date)"`,
    `cd "${out}" && echo x > encargo.md || true`,
    `cd "${out}" && echo x > encargo.md; for f in a b; do echo $f; done`,
  ])
    assert.equal(bash(dir, command), "pasa", command);
  for (const command of [
    "echo x > nota.md || true",
    `cd "${out}" || echo no; echo x > nota.md`,
    `cd "${out}" && true || echo x > nota.md`,
    `true || cd "${out}" && echo x > nota.md`,
    `(cd "${out}" && true); echo x > nota.md`,
    `cd "${out}" && (cd "${dir}" && echo x > nota.md )`,
  ])
    assert.equal(bash(dir, command), "deny", command);
});

test("un > entre comillas no es una redirección; con comillas en el destino o en otra terminal, sí", () => {
  const dir = project();
  for (const command of ["node -e 'const f = () => 1'", 'python -c "print(2 > 1)"', "jq '.[] | select(.n > 3)' f.json", 'gh api repos/o/r --jq ".size > 1"'])
    assert.equal(bash(dir, command), "pasa", command);
  for (const command of [
    'echo x > "precio.txt"',
    "node -e '1 > 0' > 'precio.txt'",
    "bash -c 'echo x > precio.txt'",
    'powershell -Command "echo x > precio.txt"',
    'cmd /c "echo x > precio.txt"',
    'echo "$(echo x > precio.txt)"',
    "awk 'BEGIN { print 1 > \"precio.txt\" }'",
    "python -c \"import os; os.system('echo x > precio.txt')\"",
    "echo 'a' | bash -c 'cat > precio.txt'",
    "ls # don't\necho x > precio.txt # can't",
  ])
    assert.equal(bash(dir, command), "deny", command);
});

test("sin modelo, un reset a otro commit mueve la principal: se deniega; rutas, HEAD, su remoto y las ramas de trabajo, no", () => {
  const dir = project();
  git(dir, "remote", "add", "origin", "https://example.invalid/r.git");
  git(dir, "update-ref", "refs/remotes/origin/main", "HEAD");
  git(dir, "branch", "fix/otra");
  const moving = [
    "git reset fix/otra",
    "git reset --mixed fix/otra",
    "git reset --soft fix/otra",
    "git reset --keep fix/otra",
    "git reset --hard fix/otra",
    "git reset -q fix/otra",
    "git reset HEAD~1",
  ];
  for (const command of moving) assert.equal(bash(dir, command), "deny", command);
  for (const command of ["git reset", "git reset HEAD", "git reset precio.txt", "git reset HEAD precio.txt", "git reset -- fix/otra", "git reset origin/main", "git reset --mixed @{u}"])
    assert.equal(bash(dir, command), "pasa", command);
  assert.equal(bash(dir, "git reset fix/otra # aps:exception"), "ask", "la persona puede aprobarlo");
  assert.equal(bash(dir, "git reset HEAD~1 precio.txt"), "pasa", "una ruta desde un commit anterior");
  fs.rmSync(path.join(dir, "precio.txt"));
  git(dir, "add", "-u");
  assert.equal(bash(dir, "git reset precio.txt"), "pasa", "quitar de lo preparado un borrado");
  git(dir, "checkout", "-q", "HEAD", "--", "precio.txt");
  git(dir, "switch", "-q", "fix/otra");
  for (const command of [...moving.filter((c) => !c.includes("--hard")), "git switch - && git reset HEAD~1", 'git -C "$OTRA" reset HEAD~1']) assert.equal(bash(dir, command), "pasa", command);
});

test("mirar la rama cuesta pocas llamadas a git: un filtro sin tiempo deja pasar", () => {
  const dir = project();
  git(dir, "update-ref", "refs/remotes/origin/main", "HEAD");
  git(dir, "symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/main");
  git(dir, "switch", "-q", "-c", "feat/precio-en-euros");
  save(dir, "euros.txt", "eur\n");
  const count = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "aps-cuenta-")), "count.js");
  temps.push(path.dirname(count));
  fs.writeFileSync(
    count,
    'const cp = require("node:child_process");\nconst run = cp.execFileSync;\nlet calls = 0;\ncp.execFileSync = (...args) => (calls++, run(...args));\nprocess.on("exit", () => process.stderr.write(`git:${calls}`));\n',
  );
  const input = JSON.stringify({ session_id: `cuenta-${process.pid}`, cwd: dir, prompt: "pon el precio en euros" });
  const { stderr } = spawnSync(process.execPath, ["--require", count, path.join(ROOT, "scripts", "hooks", "prompt.js")], { input, encoding: "utf8" });
  const calls = Number(stderr.match(/git:(\d+)/)?.[1]);
  assert.ok(calls <= 8, `${calls} llamadas a git`);
});
