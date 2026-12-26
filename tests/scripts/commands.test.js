// Qué decide el filtro PreToolUse con cada forma de escribir una orden de terminal: comillas, comentarios, heredocs, varias
// órdenes en una línea y otros programas que las ejecutan. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { saveState } = require("../../scripts/lib/hook");

const HOOK = path.resolve(__dirname, "..", "..", "scripts", "hooks", "pre-tool.js");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";
const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project(branch) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-commands-"));
  temps.push(dir);
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  execFileSync("git", ["init", "-q", "-b", branch], { cwd: dir });
  return dir;
}

const g = 'git commit -m "docs: aclarar el uso"';
const R = "revisa el estado";
const C = "haz el commit";
const D = "deny";
const A = "allow";
// [orden, lo que dijo la persona, decisión, { ps: PowerShell, rama, paso }]
const CASES = [
  // Un comentario no esconde la orden de la línea siguiente.
  ["# Publica con `git push`\ngit push", R, D],
  ["ls # nota `x`\ngit push -u origin fix/x", R, D],
  ["# carpeta C:\\repo\\\ngit push", R, D],
  // Las comillas de Bash y de PowerShell acaban en sitios distintos.
  ['Copy-Item "C:\\src\\" C:\\dst -Recurse; ' + g, R, D],
  ['Set-Location "C:\\my repo\\" -ErrorAction Stop; git push origin "main"', R, D],
  ['Write-Host "a `" b"; ' + g, R, D],
  ["echo $'it\\'s'; git push; echo 'x'", R, D],
  ["echo a;# don't\ngit push origin 'x y'", R, D],
  // Un texto entre comillas que otro programa ejecuta.
  ['echo "cd x && git push" | bash', R, D],
  ['ssh host "cd x && git push"', R, D],
  ['$SHELL -c "cd x && git push"', R, D],
  ['su -c "cd x; git push"', R, D],
  ['fish -c "git push"', R, D],
  ['trap "sleep 1; git push" EXIT', R, D],
  ['iex("cd x; git push")', R, D],
  ['iex "git push"', R, D],
  ['X="cd x; git push"; eval "$X"', R, D],
  ["python -c \"import os; os.system('cd x && git push')\"", R, D],
  ["git -c alias.p='!f() { git push; }; f' p", R, D],
  ['bash -c "git push"', R, D],
  ["bash -lc 'git push'", R, D],
  ["bash <<'EOF'\ngit push\nEOF", R, D],
  ["cat <<'EOF' | sh\ngit push\nEOF", R, D],
  // En qué rama estará cada orden de la línea.
  ["git checkout README.md && " + g, C, D, { rama: "main" }],
  ["git checkout . && " + g, C, D, { rama: "main" }],
  ["git checkout HEAD~1 README.md && " + g, C, D, { rama: "main" }],
  ["git switch no-existe; " + g, C, D, { rama: "main" }],
  ["git switch main && " + g, C, D],
  ["git switch main; " + g, C, D],
  ["git switch -q -c fix/login-roto && " + g, C, A, { rama: "main" }],
  ["git switch -c fix/login-roto; " + g, C, D, { rama: "main" }],
  ["git switch main && git pull && git switch -c fix/registro-duplicado", R, A],
  ["git switch -q main && git switch -c fix/registro-duplicado", R, A],
  ["git pull && git switch -c fix/registro-duplicado", R, D],
  ["git checkout main -- a.txt && git switch -c fix/registro-duplicado", R, D],
  // Nombrar una acción, o pedirla con cortesía, no se bloquea.
  [g, "sube y haz el commit cuando puedas", A],
  ["git push", "sube los cambios cuando puedas", A],
  ["git push", "push when you are ready", A],
  ['git commit -m "docs: usar bash aqui" -m "explica como funciona git push"', C, A],
  ['rg -t sh "git push" .', R, A],
  ['git log --grep="git push"', R, A],
  ['git commit -m "docs: explicar \\"git push\\"; y más"', C, A],
  ['git commit -m "docs: explicar git push y git add ."', C, A],
  ['git commit -m "docs: x\n\nusa git push o\ngit add ."', C, A],
  ["git commit -m 'docs: usar `git push`'", C, A],
  ["git push --help", R, A],
  ["git push --dry-run", R, A],
  ["git push -n origin main | tail -n 3", R, A],
  ["git status | head -n 2", R, A],
  ["cat docs/git.md; git log --oneline -n 5", R, A],
  // Cada acción de la línea se aprueba por separado, y solo un ensayo pasa sin aprobación.
  [g + " && git push", C, D],
  [g + "\ngit push", C, D],
  [g + "; (git push)", C, D],
  ['git commit -m "docs: x\\\\" ; git push; echo "y"', C, D],
  ['git commit -m "docs: uso C:\\app\\"; git push; echo "listo"', C, D],
  [g + " && bash -c 'git push'", C, D],
  ["git push 2>&1 | tail -n 3", R, D],
  ["gh pr merge 72 | head -n 2", R, D],
  ["git push; ls -n", R, D],
  ['git commit -n -m "docs: aclarar el uso"', C, D],
  ['git commit -nm "docs: aclarar el uso"', C, D],
  ['git commit -uno -m "docs: aclarar el uso"', C, A],
  [g + " | tail -n 3", C, A],
  // Otras formas de escribir la misma orden.
  ["git commit -m @'\ndocs: aclarar\n'@; git push", C, D, { ps: true }],
  ["cat <<< hola\ngit push", R, D],
  ["echo $((1<<n))\ngit push", R, D],
  ["if ($?) {git push}", R, D, { ps: true }],
  ["git.exe push", R, D],
  ["/usr/bin/git push", R, D],
  ['"C:\\Program Files\\Git\\bin\\git.exe" push', R, D],
  ['& "git" push', R, D, { ps: true }],
  ["git --no-pager push", R, D],
  ["gh -R a/b pr merge 3", R, D],
  ["gh pr new", R, D],
  ["gh api -X PUT repos/a/b/pulls/3/merge", R, D],
  ["git push origin +fix/x", "haz el push", D],
  ["git push origin fix/x", "haz el push", A],
  ["git commit -m cambios", C, D],
  ['git commit -m"cambios varios"', C, D],
  ["git commit -m $'cambios varios'", C, D],
  ['git commit -m"docs: aclarar el uso"', C, A],
  ['git commit --amend -m "docs: aclarar el uso"', C, A],
  // El mensaje, el push forzado y -n se miran en su orden, no en la de al lado.
  ["python -m pytest && " + g, C, A],
  ["git commit -F - <<'EOF'\ndocs: aclarar\nEOF\npython -m pytest", C, A],
  ["git commit --amend --no-edit && python -m pytest", C, A],
  ["grep -m1 version package.json && " + g, C, A],
  ["mkdir -m 755 a && " + g, C, A],
  ["chmod +x scripts/a.sh && git push", "haz el push", A],
  ["git push && rm -f x", "haz el push", A],
  ["git push -fu origin x", "haz el push", D],
  ["git log --grep commit -n 3; " + g, C, A],
  // Terminales con otras opciones, y texto que llega a una.
  ['powershell -NoProfile -Command "git push"', R, D],
  ['Invoke-Expression "git push"', R, D, { ps: true }],
  ['cmd /C "git push"', R, D],
  ["bash -euo pipefail -c 'git push'", R, D],
  ['ssh host "git push"', R, D],
  ['echo "git push" | bash', R, D],
  ["trap 'git push' EXIT", R, D],
  ['bash <<< "git push"', R, D],
  ['grep "x" <<< "git push"', R, A],
  ['git commit -m "docs: explicar `git push`"', C, D],
  ['git commit -m "docs: explicar \\`git push\\`"', C, A],
  ["gh api repos/a/b/pulls/3/merge", R, A],
  ["gh api -XPUT repos/a/b/pulls/3/merge", R, D],
  // Mientras se aplica el estándar no se ejecuta nada del proyecto.
  ...["pytest -q", "python -m pytest", "node --test", "npm --prefix app test", 'iex "npm test"', "iex('npm test')", "npm test 2>&1 | tail -5", "echo x; npm test", 'bash -c "npm test"'].map((c) => [
    c,
    R,
    D,
    { paso: "aplicar" },
  ]),
  ...["pytest --version", "cat pytest.ini", "node --version", "sed -i 's/{{TEST_COMMAND}}/npm test/' AGENTS.md", 'echo "usa npm test"'].map((c) => [c, R, A, { paso: "aplicar" }]),
];

// En cuatro partes: cada caso arranca el hook una vez, y así se ve cuál falla sin esperar a todos.
for (let part = 0; part < 4; part++) {
  test(`órdenes de terminal: el filtro decide bien cada forma de escribirlas (${part + 1} de 4)`, () => {
    const dirs = { "docs/prueba-uno": project("docs/prueba-uno"), main: project("main") };
    const wrong = [];
    CASES.forEach(([command, prompt, expected, { ps, rama = "docs/prueba-uno", paso } = {}], i) => {
      if (i % 4 !== part) return;
      const session_id = `commands-${process.pid}-${i}`;
      saveState(session_id, paso ? { aps: "init", step: paso, prompt } : { prompt });
      const data = { session_id, cwd: dirs[rama], tool_name: ps ? "PowerShell" : "Bash", tool_input: { command } };
      const { stdout } = spawnSync(process.execPath, [HOOK], { input: JSON.stringify(data), encoding: "utf8" });
      const got = stdout ? JSON.parse(stdout).hookSpecificOutput.permissionDecision : A;
      if (got !== expected) wrong.push(`${expected} esperado y ${got} obtenido: ${JSON.stringify(command)} tras "${prompt}"`);
    });
    assert.deepEqual(wrong, []);
  });
}

test("órdenes de terminal: una orden enorme o rebuscada no agota el tiempo del filtro", () => {
  const cwd = project("docs/prueba-uno");
  const huge = {
    comillas: `git commit -m "docs: x\n${'\\"'.repeat(100000)}"`,
    commits: Array(300).fill(g).join("\n"),
    globales: `git ${"-c ".repeat(45)}x`,
    opciones: `npm ${"-a ".repeat(60)}ls; npm test`,
    abiertas: `git commit ${' -m "'.repeat(40000)}`,
  };
  for (const [name, command] of Object.entries(huge)) {
    const session_id = `commands-${process.pid}-${name}`;
    saveState(session_id, name === "opciones" ? { aps: "init", step: "aplicar", prompt: R } : { prompt: C });
    const result = spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ session_id, cwd, tool_name: "Bash", tool_input: { command } }), encoding: "utf8", timeout: 5000 });
    assert.equal(result.status, 0, name);
  }
});
