// Falsos negativos y falsos positivos de pre-tool.js. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { saveState } = require("../../scripts/lib/hook");
const { hasStandard } = require("../../scripts/lib/standard");
const receipt = require("../../scripts/lib/receipt");

const HOOK = path.resolve(__dirname, "..", "..", "scripts", "hooks", "pre-tool.js");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function temp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-fix-"));
  temps.push(dir);
  return dir;
}
const git = (dir, ...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8", stdio: "pipe" });
const put = (dir, file, text = "x\n") => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
};
function repo({ standard = true, branch = "feat/prueba-uno", agents = MARK } = {}) {
  const dir = temp();
  git(dir, "init", "-q", "-b", "main");
  git(dir, "config", "user.email", "a@example.com");
  git(dir, "config", "user.name", "a");
  if (standard) put(dir, "AGENTS.md", agents);
  put(dir, "src/a.txt");
  git(dir, "add", ".");
  git(dir, "commit", "-qm", "chore: base");
  if (branch !== "main") git(dir, "switch", "-qc", branch);
  return dir;
}
const slash = (dir) => dir.split(path.sep).join("/");

let sessions = 0;
const session = () => `fixes-${process.pid}-${++sessions}`;
function call(cwd, tool, input, id = session()) {
  const result = spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ session_id: id, cwd, tool_name: tool, tool_input: input }), encoding: "utf8" });
  return result.stdout ? JSON.parse(result.stdout).hookSpecificOutput : {};
}
const run = (cwd, command, tool = "Bash") => call(cwd, tool, { command }).permissionDecision || "allow";
const write = (cwd, file, content = "x", id) => call(cwd, "Write", { file_path: file, content }, id).permissionDecision || "allow";
const each = (cwd, expected, commands, tool) => {
  for (const command of commands) assert.equal(run(cwd, command, tool), expected, command);
};

test("desde una subcarpeta del proyecto, los filtros siguen actuando", () => {
  const dir = repo();
  const src = path.join(dir, "src");
  assert.equal(hasStandard(src), true);
  put(dir, "src/a.txt", "sin confirmar\n");
  each(src, "deny", ["git add -A", "git push --force", "gh pr merge 1 --squash"]);
  each(src, "ask", ["git reset --hard", "npm publish"]);
});

test("la búsqueda del proyecto no pasa de la raíz del repositorio", () => {
  const dir = repo();
  const inner = path.join(dir, "vendor", "otro");
  put(dir, "vendor/otro/a.txt");
  git(inner, "init", "-q");
  assert.equal(hasStandard(inner), false);
  assert.equal(run(inner, "git add -A"), "allow");
  const loose = temp();
  put(loose, "AGENTS.md", MARK);
  fs.mkdirSync(path.join(loose, "sub"));
  assert.equal(hasStandard(path.join(loose, "sub")), false, "sin repositorio solo cuenta la carpeta");
});

test("desde una subcarpeta, las rutas de las reglas salen de la raíz del proyecto", () => {
  const dir = repo();
  const src = path.join(dir, "src");
  put(dir, "docs/preferences.md", "- Ramas: troncal.\n");
  assert.equal(write(src, path.join(dir, "docs/preferences.md")), "ask");
  for (const file of ["notas.md", "src/notas.md", "../README.md"]) assert.equal(write(src, path.resolve(src, file.startsWith("..") ? file : path.join(dir, file))), "allow", `${file}: solo se avisa`);
  assert.equal(write(src, path.join(dir, "docs", "uso.md")), "allow");
  const id = session();
  saveState(id, { aps: "audit", step: "lectura" });
  assert.equal(write(src, path.join(dir, "docs", "uso.md"), "x", id), "deny", "un proyecto en la carpeta temporal no es la temporal");
});

test("desde una subcarpeta, un push sin probar se detiene y el recibo de la raíz vale", () => {
  const dir = repo({ agents: `${MARK}\n| Acción | Comando |\n|---|---|\n| Probar | \`node --test\` |\n` });
  const src = path.join(dir, "src");
  put(dir, "src/app.js");
  git(dir, "add", "src/app.js");
  git(dir, "commit", "-qm", "chore: codigo");
  assert.equal(run(src, "git push"), "deny");
  assert.equal(run(src, "git commit -am 'chore: y'"), "allow");
  receipt.save(dir, receipt.codeHash(dir), ["node --test"]);
  assert.equal(run(src, "git push"), "ask");
});

test("un commit en otro repositorio sin el estándar no usa las reglas de este", () => {
  const dir = repo({ branch: "main" });
  const other = slash(repo({ standard: false, branch: "main" }));
  each(dir, "allow", [
    `cd ${other} && git commit -m "chore: y"`,
    `git -C ${other} commit -m "chore: y"`,
    `git -C "${other}" add a.txt && git -C "${other}" commit -m "chore: y"`,
    `cd ${other} && git checkout main && git commit -m "chore: y"`,
  ]);
  const empty = slash(temp());
  each(dir, "allow", [`cd ${empty} && git init -q && git commit --allow-empty -m "chore: y"`, `mkdir -p ${empty}/n && cd ${empty}/n && git init -q && git commit --allow-empty -m "chore: y"`]);
});

test("el commit en este repositorio o en otro con el estándar se sigue deteniendo en main", () => {
  const dir = repo({ branch: "main" });
  const other = slash(repo({ standard: false }));
  const std = slash(repo({ branch: "main" }));
  const tree = `${slash(temp())}/copia`;
  each(dir, "deny", [
    'git commit -m "chore: y"',
    `git -C ${std} commit -m "chore: y"`,
    `cd ${other}; cd ${slash(dir)} && git commit -m "chore: y"`,
    `cd ${other} && git commit -m "chore: y" && git -C ${slash(dir)} commit -m "chore: z"`,
    `git -C "$REPO" commit -m "chore: y"`,
    `cd src && git commit -m "chore: y"`,
    `git worktree add -f ${tree} main && cd ${tree} && git commit -m "chore: y"`,
  ]);
});

test("escribir en una carpeta nueva fuera de todo repositorio no cuenta como escribir en la principal", () => {
  const dir = repo({ branch: "main" });
  const out = `${slash(temp())}/n`;
  each(dir, "allow", [
    `mkdir -p ${out} && cd ${out} && cat > f.txt <<'EOF'\nhola\nEOF\necho b > g.txt`,
    `mkdir -p "${out}" && cd "${out}" && echo a > f.txt 2> err.txt\necho b >> g.txt`,
    `mkdir -p ${out}\ncd ${out}\necho b > g.txt`,
  ]);
  each(dir, "deny", [
    `cd ${out} && echo a > f.txt\necho b > g.txt`,
    `mkdir -p src/n && cd src/n && echo a > f.txt\necho b > g.txt`,
    `mkdir -p ${out} && cd ${out}/otra && echo a > f.txt\necho b > g.txt`,
  ]);
});

test("un commit local con variables, date, un comentario o una ruta de cd no pide permiso", () => {
  const dir = repo();
  each(dir, "allow", [
    'git commit -m "chore: $VAR"',
    'git commit -m "chore: ${VAR}"',
    'MSG=x git commit -qm "$MSG"',
    'git commit -m "chore: y $(date)"',
    'git add src/a.txt && git commit -m "chore: $(date +%F)"',
    'git commit -m "chore: y" # nota',
    'cd C:\\work\\repo && git commit -m "chore: y"',
  ]);
  each(dir, "allow", ['git commit -m "chore: $env:USERNAME"', 'cd C:\\work\\repo; git commit -m "chore: y" # nota'], "PowerShell");
});

test("lo que puede esconder otra orden junto a un commit sigue preguntando", () => {
  const dir = repo();
  each(dir, "ask", [
    'git commit -m "chore: $(./subir.sh)"',
    'git commit -m "chore: $(date; ./subir.sh)"',
    'git commit -m "chore: `./subir.sh`"',
    'git commit -m "chore: ${V:-$(./subir.sh)}"',
    'git commit -m "chore: y"; $CMD',
    'git commit -m "chore: y"; "$CMD"',
    "git commit -m chore:$VAR",
    'git commit -m "chore: y" && g\\it pu\\sh',
    'git commit -m "chore: y" # nota \\\n./subir.sh $X',
  ]);
});

test("una rama nueva desde la principal admite --no-track en cualquier sitio", () => {
  const dir = repo();
  each(dir, "allow", ["git switch -c fix/algo-roto origin/main --no-track", "git checkout -b fix/algo-roto origin/main --no-track", "git branch fix/algo-roto main --no-track"]);
  // Desde otra rama de trabajo solo se avisa.
  each(dir, "allow", ["git switch -c fix/algo-roto feat/prueba-uno --no-track", "git switch -c fix/algo-roto --no-track"]);
  const main = repo({ branch: "main" });
  assert.equal(run(main, 'git switch -c fix/algo-roto origin/main --no-track && git commit -m "chore: y"'), "allow");
});
