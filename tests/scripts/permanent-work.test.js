// Nada de trabajo se hace en una rama permanente, ni en una ya integrada: editar pide crear la rama, y meter trabajo en una
// permanente lo decide la persona. Uso: node --test tests/scripts

const { test } = require("node:test");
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
    "git reset --hard fix/precio-nuevo",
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
