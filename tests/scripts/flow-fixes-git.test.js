// Lo que se pierde al deshacer: borrar una rama ya integrada con squash y un reset tras cambiar de rama en la misma orden.
// Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const flow = require("../../scripts/lib/flow");

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
const git = (dir, ...args) => execFileSync("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, stdio: "pipe" });
function commit(dir, file, text = `${file}\n`) {
  fs.writeFileSync(path.join(dir, file), text);
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", `docs: ${file}`);
}
// Un repositorio en main con la rama feat/a de dos commits.
function project() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-arreglos-"));
  temps.push(dir);
  git(dir, "init", "-q", "-b", "main");
  commit(dir, "base.md");
  git(dir, "switch", "-q", "-c", "feat/a");
  commit(dir, "uno.md");
  commit(dir, "dos.md");
  git(dir, "switch", "-q", "main");
  return dir;
}
const squash = (dir, branch) => {
  git(dir, "merge", "-q", "--squash", branch);
  git(dir, "commit", "-q", "-m", "feat: algo (#1)");
};
// flow recuerda las principales por carpeta: cada proyecto de las pruebas es nuevo.
const asks = (dir, command) => flow.irreversible(command, dir, (text) => text).length > 0;

test("branch -D: integrada con squash no pregunta, aunque la principal haya avanzado", () => {
  const dir = project();
  assert.equal(asks(dir, "git branch -D feat/a"), true, "sin integrar");
  squash(dir, "feat/a");
  assert.equal(asks(dir, "git branch -D feat/a"), false);
  commit(dir, "otro.md");
  assert.equal(asks(dir, "git branch -D feat/a"), false, "la principal avanzó");
});

test("branch -D: integrada con squash solo en la principal del remoto", () => {
  const dir = project();
  git(dir, "switch", "-q", "-c", "temp");
  squash(dir, "feat/a");
  git(dir, "update-ref", "refs/remotes/origin/main", "HEAD");
  git(dir, "switch", "-q", "main");
  git(dir, "branch", "-q", "-D", "temp");
  assert.equal(asks(dir, "git branch -D feat/a"), false);
});

test("branch -D: con algo que la principal no tiene, pregunta", () => {
  const after = project();
  squash(after, "feat/a");
  git(after, "switch", "-q", "feat/a");
  commit(after, "tres.md");
  git(after, "switch", "-q", "main");
  assert.equal(asks(after, "git branch -D feat/a"), true, "un commit posterior al squash");

  const reverted = project();
  squash(reverted, "feat/a");
  git(reverted, "revert", "--no-edit", "HEAD");
  assert.equal(asks(reverted, "git branch -D feat/a"), true, "la principal lo revirtió");

  const empty = project();
  git(empty, "switch", "-q", "feat/a");
  git(empty, "rm", "-q", "uno.md", "dos.md");
  git(empty, "commit", "-q", "-m", "docs: fuera");
  git(empty, "switch", "-q", "main");
  assert.equal(asks(empty, "git branch -D feat/a"), true, "sin cambio neto no hay nada que probar");

  const elsewhere = project();
  git(elsewhere, "switch", "-q", "-c", "feat/b");
  squash(elsewhere, "feat/a");
  assert.equal(asks(elsewhere, "git branch -D feat/a"), true, "integrada solo en otra rama de trabajo");

  const itself = project();
  assert.equal(asks(itself, "git switch feat/a && git branch -D main feat/a"), true, "la principal no se prueba contra sí misma");

  const driver = project();
  squash(driver, "feat/a");
  git(driver, "config", "merge.ours.driver", "true");
  assert.equal(asks(driver, "git branch -D feat/a"), true, "con un merge driver propio el ensayo no prueba nada");
});

test("reset --hard tras cambiar de rama en la misma orden: cuenta la rama de destino", () => {
  const dir = project();
  git(dir, "branch", "vacia", "main");
  git(dir, "switch", "-q", "vacia");
  for (const command of [
    "git switch feat/a && git reset --hard main",
    "git checkout feat/a; git reset --hard main",
    "git switch feat/a && git reset --hard HEAD~1",
    "git switch -q main && git switch feat/a && git reset --hard main",
    "git switch - && git reset --hard main",
    'git switch "$RAMA" && git reset --hard main',
  ]) {
    if (command.includes("switch - ")) {
      git(dir, "switch", "-q", "feat/a");
      git(dir, "switch", "-q", "vacia");
    }
    assert.equal(asks(dir, command), true, command);
    git(dir, "switch", "-q", "vacia");
  }
  for (const command of ["git switch feat/a && git reset --hard", "git switch main && git reset --hard vacia", "git switch -c feat/nueva && git reset --hard main", "git switch feat/a && git log"])
    assert.equal(asks(dir, command), false, command);
});

test("git.md dice que tras un squash el fetch va en una orden aparte, antes de borrar la rama", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  for (const file of ["references/git.md", "references/en/git.md"]) {
    const text = fs.readFileSync(path.resolve(__dirname, "..", "..", file), "utf8");
    assert.match(text, /`git fetch -q`[^\n]*`git branch -D <[^\n]*>`/, file);
  }
});
