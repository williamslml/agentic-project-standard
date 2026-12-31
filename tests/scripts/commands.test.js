// Qué decide el filtro PreToolUse con cada forma de escribir una orden de terminal: comillas, comentarios, heredocs, varias
// órdenes en una línea y otros programas que las ejecutan. Uso: node --test tests/scripts

const { test: declare } = require("node:test");
const mine = require("./helpers/shard")(__filename, 5);
const test = (...args) => mine() && declare(...args);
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
// `existing`: una rama que ya existe en el proyecto, además de la actual.
function project(branch, existing) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-commands-"));
  temps.push(dir);
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  execFileSync("git", ["init", "-q", "-b", branch], { cwd: dir });
  if (existing) {
    execFileSync("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", "-c", "commit.gpgsign=false", "commit", "-q", "--allow-empty", "-m", "chore: inicio"], { cwd: dir });
    execFileSync("git", ["branch", existing], { cwd: dir });
  }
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
  ["# Publica con `git push`\ngit push", R, "ask"],
  ["ls # nota `x`\ngit push -u origin fix/x", R, "ask"],
  ["# carpeta C:\\repo\\\ngit push", R, "ask"],
  // Las comillas de Bash y de PowerShell acaban en sitios distintos.
  ['Copy-Item "C:\\src\\" C:\\dst -Recurse; ' + g, R, "ask"], // comillas dudosas: decide la persona
  ['Set-Location "C:\\my repo\\" -ErrorAction Stop; git push origin "main"', R, "ask"],
  ['Write-Host "a `" b"; ' + g, R, "ask"],
  ["echo $'it\\'s'; git push; echo 'x'", R, "ask"],
  ["echo a;# don't\ngit push origin 'x y'", R, "ask"],
  // Un texto entre comillas que otro programa ejecuta.
  ['echo "cd x && git push" | bash', R, "ask"],
  ['ssh host "cd x && git push"', R, "ask"],
  ['$SHELL -c "cd x && git push"', R, "ask"],
  ['su -c "cd x; git push"', R, "ask"],
  ['fish -c "git push"', R, "ask"],
  ['trap "sleep 1; git push" EXIT', R, "ask"],
  ['iex("cd x; git push")', R, "ask"],
  ['iex "git push"', R, "ask"],
  ['X="cd x; git push"; eval "$X"', R, "ask"],
  ["python -c \"import os; os.system('cd x && git push')\"", R, "ask"],
  ["git -c alias.p='!f() { git push; }; f' p", R, "ask"],
  ['bash -c "git push"', R, "ask"],
  ["bash -lc 'git push'", R, "ask"],
  ["bash <<'EOF'\ngit push\nEOF", R, "ask"],
  ["cat <<'EOF' | sh\ngit push\nEOF", R, "ask"],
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
  ["git pull && git switch -c fix/registro-duplicado", R, A],
  ["git checkout main -- a.txt && git switch -c fix/registro-duplicado", R, A],
  // Nombrar una acción, o pedirla con cortesía, no se bloquea.
  [g, "sube y haz el commit cuando puedas", A],
  ["git push", "sube los cambios cuando puedas", "ask"],
  ["git push", "push when you are ready", "ask"],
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
  [g + " && git push", C, "ask"],
  [g + "\ngit push", C, "ask"],
  [g + "; (git push)", C, "ask"],
  ['git commit -m "docs: x\\\\" ; git push; echo "y"', C, "ask"],
  ['git commit -m "docs: uso C:\\app\\"; git push; echo "listo"', C, "ask"],
  [g + " && bash -c 'git push'", C, "ask"],
  ["git push 2>&1 | tail -n 3", R, "ask"],
  ["gh pr merge 72 | head -n 2", R, D],
  ["git push; ls -n", R, "ask"],
  ['git commit -n -m "docs: aclarar el uso"', C, D],
  ['git commit -nm "docs: aclarar el uso"', C, D],
  ['git commit -uno -m "docs: aclarar el uso"', C, A],
  [g + " | tail -n 3", C, A],
  // Otras formas de escribir la misma orden.
  ["git commit -m @'\ndocs: aclarar\n'@; git push", C, "ask", { ps: true }],
  ["cat <<< hola\ngit push", R, "ask"],
  ["echo $((1<<n))\ngit push", R, "ask"],
  ["if ($?) {git push}", R, "ask", { ps: true }],
  ["git.exe push", R, "ask"],
  ["/usr/bin/git push", R, "ask"],
  ['"C:\\Program Files\\Git\\bin\\git.exe" push', R, "ask"],
  ['& "git" push', R, "ask", { ps: true }],
  ["git --no-pager push", R, "ask"],
  ["gh -R a/b pr merge 3", R, D],
  ["gh pr new", R, "ask"],
  ["gh api -X PUT repos/a/b/pulls/3/merge", R, D],
  ["git push origin +fix/x", "haz el push", D],
  ["git push origin fix/x", "haz el push", "ask"],
  ["git commit -m cambios", C, A],
  ['git commit -m"cambios varios"', C, A],
  ["git commit -m $'cambios varios'", C, "ask"],
  ['git commit -m"docs: aclarar el uso"', C, A],
  ['git commit --amend -m "docs: aclarar el uso"', C, A],
  // El mensaje, el push forzado y -n se miran en su orden, no en la de al lado.
  ["python -m pytest && " + g, C, A],
  ["git commit -F - <<'EOF'\ndocs: aclarar\nEOF\npython -m pytest", C, A],
  ["git commit --amend --no-edit && python -m pytest", C, A],
  ["grep -m1 version package.json && " + g, C, A],
  ["mkdir -m 755 a && " + g, C, A],
  ["chmod +x scripts/a.sh && git push", "haz el push", "ask"],
  ["git push && rm -f x", "haz el push", "ask"],
  ["git push -fu origin x", "haz el push", D],
  ["git log --grep commit -n 3; " + g, C, A],
  // Terminales con otras opciones, y texto que llega a una.
  ['powershell -NoProfile -Command "git push"', R, D],
  ['Invoke-Expression "git push"', R, "ask", { ps: true }],
  ['cmd /C "git push"', R, "ask"],
  ["bash -euo pipefail -c 'git push'", R, "ask"],
  ['ssh host "git push"', R, "ask"],
  ['echo "git push" | bash', R, "ask"],
  ["trap 'git push' EXIT", R, "ask"],
  ['bash <<< "git push"', R, "ask"],
  ['grep "x" <<< "git push"', R, A],
  ['git commit -m "docs: explicar `git push`"', C, "ask"],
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
  // Otra forma de nombrar el programa o el subcomando sigue siendo la misma orden (issue 96).
  ['git "push"', R, "ask"],
  ["git 'push' origin main", R, "ask"],
  ["GIT push", R, "ask"],
  ["Git.exe push", R, "ask"],
  // "Git" en un texto es el nombre del programa, no una orden.
  ['rg -n "Use Git push" docs', R, A],
  ['gh issue close 96 --comment "Resuelto: Git push ya pide aprobación"', R, A],
  ["GH pr merge 3", R, D],
  ['gh "pr" merge 3', R, D],
  ["git 'commit' -m 'docs: aclarar el uso'", R, A],
  ["git 'commit' -m 'docs: aclarar el uso'", C, A],
  // Un ensayo lo es por su propia opción: no por un comentario, ni por un texto o una opción de la orden que la envuelve.
  ["git push # -n", R, "ask"],
  ["git push origin main # --dry-run", R, "ask"],
  ["gh pr merge 3 # --help", R, D],
  ['bash -c "git push" -n', R, "ask"],
  ["bash -c 'git push' --dry-run", R, "ask"],
  ['ssh host "git push" -n', R, "ask"],
  ['git push origin fix/x -m " --dry-run "', R, "ask"],
  ['bash -c "git push --dry-run"', R, A],
  ['git push origin "fix/x" -n', R, A],
  ['git commit -m "docs: aclarar el uso" --dry-run', R, A],
  ["git push -n # ensayo", R, A],
  ['bash -c "git push origin main" && echo "listo, sin --dry-run esta vez"', R, "ask"],
  ["bash -c 'git push origin main' && echo 'sin --dry-run '", R, "ask"],
  ['ssh host "cd repo && git push" && echo "subido sin --dry-run "', R, "ask"],
  ['sh -c "gh pr merge 3 --squash" && echo "ver --help "', R, D],
  ['eval "git push" && echo "fin -n "', R, "ask"],
  // Pedir la ayuda o la versión de git no ejecuta el subcomando.
  ["git --help push", R, A],
  ["git --no-pager --help push", R, A],
  ["git --version push", R, A],
  ["git --no-pager push", R, "ask"],
  // Un archivo que se llama como una terminal no es una terminal.
  ["cat > bash <<'EOF'\nusa git push\nEOF", R, A],
  ["cat > completions/bash <<'EOF'\ngit push\nEOF", R, A],
  ["cat <<'EOF' > bash\ngit push\nEOF", R, A],
  ["/bin/bash <<'EOF'\ngit push\nEOF", R, "ask"],
  ["cat <<'EOF' | /bin/bash\ngit push\nEOF", R, "ask"],
  ['echo "git push" | /bin/bash', R, "ask"],
  ['echo "git push" |& bash', R, "ask"],
  // Una rama que sale de otra, o mal nombrada, solo se avisa.
  ["git switch -c fix/a-uno && git switch -c fix/b-dos", R, A, { rama: "main" }],
  ["git switch -c fix/a-uno\ngit switch -c fix/b-dos", R, A, { rama: "main" }],
  ["git switch -c fix/a-uno && git switch -c cosas", R, A, { rama: "main" }],
  ["git switch -c fix/a-uno main && git switch -c fix/b-dos main", R, A],
  ["git switch -c fix/a-uno && git switch main && git switch -c fix/b-dos", R, A, { rama: "main" }],
  ["git switch -c fix/a-uno && git switch -c fix/b-dos main 2>&1", R, A, { rama: "main" }],
  // Crear la rama en su línea y hacer el commit en la siguiente es lo mismo que unirlas con &&, si la rama no existe.
  ["git switch -c fix/login-roto\n" + g, C, A, { rama: "main" }],
  ["git switch -c fix/login-roto\ngit add a.txt\n" + g, C, A, { rama: "main" }],
  ["git checkout -b fix/login-roto\n" + g, C, A, { rama: "main" }],
  ["git switch -c fix/login-roto 2>&1 && " + g, C, A, { rama: "main" }],
  ["git switch -c fix/login-roto >/dev/null 2>&1 && " + g, C, A, { rama: "main" }],
  ["git switch -c fix/login-roto && git add a.txt 2>&1 && " + g, C, A, { rama: "main" }],
  ["git switch -c fix/ya-existe\n" + g, C, D, { rama: "main" }],
  ["test -f a.txt && git switch -c fix/login-roto\n" + g, C, D, { rama: "main" }],
  ["git switch -c fix/login-roto || true\n" + g, C, D, { rama: "main" }],
  ["git switch -c fix/login-roto\ngit switch main\n" + g, C, D, { rama: "main" }],
  ["git switch -c fix/login-roto & " + g, C, D, { rama: "main" }],
  ["git switch -c fix/login-roto\ngit add a.txt; " + g, C, A, { rama: "main" }],
  ["git switch -c fix/login-roto\ngit status | head -5\n" + g, C, A, { rama: "main" }],
  // Si la rama puede no crearse, o la orden puede volver a main, el commit sigue pidiendo su rama.
  ["git switch -c fix/login-roto origin/main\n" + g, C, D, { rama: "main" }],
  ["git switch -c -fix/login-roto\n" + g, C, D, { rama: "main" }],
  ["if false; then\ngit switch -c fix/login-roto\nfi\n" + g, C, D, { rama: "main" }],
  ["test -f a.txt &&\ngit switch -c fix/login-roto\n" + g, C, D, { rama: "main" }],
  ['echo "\ngit switch -c fix/login-roto\n"\n' + g, C, D, { rama: "main" }],
  ["git switch -c fix/login-roto\ngit switch main --quiet\n" + g, C, D, { rama: "main" }],
  ["git switch -c fix/login-roto\ngit -C . checkout main --\n" + g, C, D, { rama: "main" }],
  // Otras formas de ejecutar git, de abrir o fusionar una solicitud y de acabar en main.
  ["out=`git push 2>&1`; echo $out", R, "ask"],
  ["echo `git push`", R, "ask"],
  ["git --git-dir .git push", R, "ask"],
  ["git --git-dir .git --work-tree . push", R, "ask"],
  ['git --git-dir=".git" push', R, "ask"],
  ["git --no-pager log push", R, A],
  ["gh pr -R a/b create", R, "ask"],
  ["gh pr --repo a/b merge 3", R, D],
  ["gh api repos/a/b/pulls -f title=x -f head=y -f base=main", R, "ask"],
  ["gh api -X POST repos/a/b/pulls -f title=x", R, "ask"],
  ["gh api --method POST /repos/a/b/pulls --input body.json", R, "ask"],
  ["gh api repos/a/b/merges -f base=main -f head=x", R, D],
  ["gh api -X put repos/a/b/pulls/3/merge", R, D],
  ["gh api repos/a/b/pulls", R, A],
  ["gh api repos/a/b/pulls/3", R, A],
  ["gh api repos/a/b/pulls/3/comments -f body=listo", R, A],
  ["gh api repos/a/b/pulls?state=open", R, A],
  ["git switch -c fix/login-roto\ncd ../otro\n" + g, C, D, { rama: "main" }],
  ["cd ../otro\ngit switch -c fix/login-roto\ncd -\n" + g, C, D, { rama: "main" }],
  ["git switch -c fix/login-roto && " + g + " && git switch main && " + g, C, D, { rama: "main" }],
  ["git switch -c fix/login-roto\n" + g + " && git switch main && " + g, C, D, { rama: "main" }],
  // El mensaje de otra orden de la línea no es el del commit, y el título corto de la solicitud vale.
  ['git stash push -m "wip" && ' + g, C, A],
  ['python -m "pytest" && ' + g, C, A],
  ['git stash push -m "docs: guardar" && git commit -m "cambios"', C, A],
  ['gh pr create -t "docs: aclarar el uso" -b "x"', "abre la solicitud", "ask"],
  ['gh pr create -t "cambios" -b "x"', "abre la solicitud", "ask"],
  ['gh pr merge 3 --squash -d -t "docs: aclarar el uso"', "haz el merge", "ask"],
  ['gh pr merge 3 --squash -d -t "cambios"', "haz el merge", D],
  // Lo que encontró la segunda revisión.
  ['gh api -X PUT "repos/a/b/pulls/3/merge?merge_method=squash"', R, D],
  ["if false; then\n  echo a\n  git switch -c fix/login-roto\nfi\n" + g, C, D, { rama: "main" }],
  ["echo 'git commit -m \"docs: aclarar el uso\"' | bash", C, D, { rama: "main" }],
  [`git switch main && echo ${"a".repeat(4200)} && ${g}`, C, D],
  [`git ${"--namespace ".repeat(40)}status; git push`, R, "ask"],
  ['echo \'it"s\' && bash -c "git push" "--dry-run"', R, "ask"],
  [`gh issue comment 96 --body "${"a".repeat(66)} -m 'docs: bien' " && git commit -m "cambios"`, C, A],
  ["rg -n '`git push`' docs", R, A],
  ["gh issue close 96 --comment 'Resuelto: `git push` ya pide aprobación'", R, A],
  ['rg -n "\\`git push\\`" docs', R, A],
  ["echo 'a' `git push`", R, "ask"],
  ["gh api -X GET repos/a/b/pulls -f state=open", R, A],
  ['echo "git push" | ./cmd/x', R, A],
  ['git commit -t ".gitmessage" -m "docs: aclarar el uso"', C, A],
  ['gh api repos/a/b/issues/96/comments -f body="ver https://github.com/a/b/pulls"', R, A],
  ["gh api repos/a/b/pulls -f title=x -f head=y -f base=main", "abre la solicitud", "ask"],
  ...["pytest --version", "cat pytest.ini", "node --version", "sed -i 's/{{TEST_COMMAND}}/npm test/' AGENTS.md", 'echo "usa npm test"'].map((c) => [c, R, A, { paso: "aplicar" }]),
];

// En cuatro partes: cada caso arranca el hook una vez, y así se ve cuál falla sin esperar a todos.
for (let part = 0; part < 4; part++) {
  test(`órdenes de terminal: el filtro decide bien cada forma de escribirlas (${part + 1} de 4)`, () => {
    const dirs = { "docs/prueba-uno": project("docs/prueba-uno"), main: project("main", "fix/ya-existe") };
    const wrong = [];
    CASES.forEach(([command, prompt, expected, { ps, rama = "docs/prueba-uno", paso } = {}], i) => {
      if (i % 4 !== part) return;
      const session_id = `commands-${process.pid}-${i}`;
      saveState(session_id, paso ? { aps: "init", step: paso, prompt } : { prompt });
      const data = { session_id, cwd: dirs[rama], tool_name: ps ? "PowerShell" : "Bash", tool_input: { command } };
      const { stdout } = spawnSync(process.execPath, [HOOK], { input: JSON.stringify(data), encoding: "utf8" });
      const got = (stdout && JSON.parse(stdout).hookSpecificOutput.permissionDecision) || A;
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
    ramas: `${Array.from({ length: 300 }, (_, i) => `git switch -c fix/rama-n${i} main`).join("\n")}\ngit push`,
    seguidas: `${"git switch -c fix/a-b main && ".repeat(10000)}git push`,
    archivos: `cat ${"/sh".repeat(45000)} <<'EOF'\nx\nEOF\ngit push`,
    ensayos: `${"git push --dry-run 'a' ; ".repeat(30000)}git push`,
    opciones_seguidas: "git push -n ".repeat(20000),
    valores: `git ${"--git-dir ".repeat(30)}`,
  };
  for (const [name, command] of Object.entries(huge)) {
    const session_id = `commands-${process.pid}-${name}`;
    saveState(session_id, name === "opciones" ? { aps: "init", step: "aplicar", prompt: R } : { prompt: C });
    const result = spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ session_id, cwd, tool_name: "Bash", tool_input: { command } }), encoding: "utf8", timeout: 9000 });
    assert.equal(result.status, 0, name);
  }
});
