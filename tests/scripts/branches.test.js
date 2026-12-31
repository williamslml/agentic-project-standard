// El modelo de ramas declarado en docs/preferences.md: qué se cuida como la rama principal, qué se puede crear, cuándo se
// integra sin squash y qué dicen los diálogos. Uso: node --test tests/scripts

const { test: declare } = require("node:test");
const mine = require("./helpers/shard")(__filename, 2);
const test = (...args) => mine() && declare(...args);
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const branches = require("../../scripts/lib/branches");
const { checkFile } = require("../../scripts/lib/standard");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";
const table = (...rows) => `| Rama | Papel | Origen | Destino | Representa |\n|---|---|---|---|---|\n${rows.map((row) => `| ${row} |`).join("\n")}\n`;
const preferences = (mode, rows = "") => `# Preferencias\n\n- Ramas: ${mode}.\n- Historial: por cambio.\n\n${rows}`;
// Modelos de ejemplo: integración aparte de producción; una rama por entorno; varias versiones en otro idioma.
const INTEGRATION = table("`acumulado` | integración | — | estable | lo que saldrá", "`estable` | producción | acumulado | — | producción; al integrar se despliega");
const ENVIRONMENTS = table("tronco | integración | — | ensayo | pruebas", "ensayo | entorno | tronco | vivo | entorno de ensayo", "vivo | producción | ensayo | — | producción");
const VERSIONS = table("desarrollo | integración | — | — | la próxima versión", "linea/* | versión | desarrollo | — | una versión mantenida");

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function temp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temps.push(dir);
  return dir;
}
// Un gh de mentira: APS_GH_REFS es "origen>destino" de la solicitud; sin él, falla.
const GH = path.join(temp("aps-gh-"), "gh.js");
fs.writeFileSync(
  GH,
  `const refs = process.env.APS_GH_REFS;
// "origen>destino", con "fork:" delante si viene de otro repositorio. Solo responde al número que se pide en APS_GH_PR.
if (process.argv.join(" ").includes("headRefName,baseRefName")) {
  const asked = process.argv[4] === "--json" ? "" : process.argv[4];
  if (!refs || (process.env.APS_GH_PR && asked !== process.env.APS_GH_PR)) process.exit(1);
  const [headRefName, baseRefName] = refs.replace(/^fork:/, "").split(">");
  console.log(JSON.stringify({ headRefName, baseRefName, isCrossRepository: refs.startsWith("fork:") }));
} else if (process.argv[3] === "list") console.log("[]");
else console.log(JSON.stringify({ number: 7, state: "OPEN", statusCheckRollup: [{ conclusion: "FAILURE" }] }));
`,
);

const git = (dir, ...args) =>
  execFileSync("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, stdio: "pipe", encoding: "utf8" });
const write = (dir, file, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
};
// Un proyecto con sus ramas; `main` es la principal de Git y `on` la rama en la que se trabaja.
function project({ mode = "según modelo", rows = INTEGRATION, names = ["acumulado", "estable"], main = "estable", on = "fix/total-negativo" } = {}) {
  const dir = temp("aps-ramas-");
  write(dir, "AGENTS.md", MARK);
  write(dir, "docs/preferences.md", preferences(mode, rows));
  git(dir, "init", "-q", "-b", main);
  git(dir, "add", "AGENTS.md", "docs/preferences.md");
  git(dir, "commit", "-q", "-m", "chore: inicio");
  git(dir, "remote", "add", "origin", "https://example.invalid/repo.git");
  for (const name of names) if (name !== main) git(dir, "branch", name);
  if (on !== main) git(dir, names.includes(on) ? "switch" : "checkout", "-q", ...(names.includes(on) ? [] : ["-b"]), on);
  return dir;
}

let sessions = 0;
function chat(dir, { refs = "", pr = "" } = {}) {
  const session_id = `ramas-${process.pid}-${++sessions}`;
  const base = { session_id, cwd: dir, prompt_id: "p1" };
  let calls = 0;
  const run = (hook, data) => {
    const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${hook}.js`)], {
      input: JSON.stringify(data),
      encoding: "utf8",
      env: { ...process.env, APS_LANG: "es", APS_GH: GH, APS_GH_REFS: refs, APS_GH_PR: pr },
    }).stdout;
    return out ? JSON.parse(out) : null;
  };
  const bash = (command) => run("pre-tool", { ...base, tool_name: "Bash", tool_input: { command }, tool_use_id: `u${++calls}` })?.hookSpecificOutput;
  const decide = (command) => bash(command)?.permissionDecision || "pasa";
  const reason = (command) => bash(command)?.permissionDecisionReason || "";
  const ran = (command) => run("post-tool", { ...base, tool_name: "Bash", tool_input: { command }, tool_response: {}, tool_use_id: `u${calls}` });
  const note = (command) => bash(command)?.additionalContext || "";
  return { bash, decide, reason, ran, note, dir };
}

test("modelo: se lee con sus papeles y patrones; sin declararlo, no hay modelo", () => {
  const dir = project({ rows: VERSIONS, names: ["desarrollo", "linea/3.x"], main: "desarrollo" });
  const model = branches.model(dir, ["main"]);
  assert.equal(branches.find(model, "linea/3.x").role, "versión");
  assert.equal(branches.find(model, "desarrollo").role, "integración");
  assert.equal(branches.find(model, "fix/total-negativo"), undefined);
  assert.equal(branches.model(project({ mode: "troncal" }), ["main"]), null);
  assert.equal(branches.model(project({ rows: "" }), ["main"]), null, "sin tabla, como hoy");
  const wide = project({ rows: table("* | entorno | — | — | todo", "feat/* | entorno | — | — | trabajo", "vivo | adorno | — | — | x") });
  assert.equal(branches.model(wide, ["main"]), null, "ni comodines sueltos, ni ramas de trabajo, ni papeles inventados");
});

test("validador: el modelo declarado es válido; incompleto o con un papel fuera del conjunto, no", () => {
  const dir = project();
  const problems = (mode, rows) => {
    write(dir, "docs/preferences.md", preferences(mode, rows));
    return checkFile(dir, "docs/preferences.md").join("\n");
  };
  assert.equal(problems("según modelo", INTEGRATION), "");
  assert.equal(problems("según modelo", ENVIRONMENTS), "");
  assert.equal(problems("troncal", ""), "");
  assert.match(problems("según modelo", ""), /tabla/);
  assert.match(problems("según modelo", table("vivo | adorno | — | — | x")), /vivo/);
  assert.match(problems("según modelo", table("fix/* | entorno | — | — | x")), /fix\/\*/);
});

test("permanentes: no se confirma en ninguna; en una rama de trabajo, sí", () => {
  for (const [rows, names, on] of [
    [INTEGRATION, ["acumulado", "estable"], "acumulado"],
    [ENVIRONMENTS, ["tronco", "ensayo", "vivo"], "ensayo"],
    [VERSIONS, ["desarrollo", "linea/3.x"], "linea/3.x"],
  ]) {
    const c = chat(project({ rows, names, main: names[0], on }));
    assert.equal(c.decide('git commit -m "fix: total"'), "deny", on);
  }
  const c = chat(project());
  assert.equal(c.decide('git commit -m "docs: total"'), "pasa");
  assert.equal(c.decide('git switch acumulado && git commit -m "docs: total"'), "deny");
});

test("permanentes: una rama de trabajo sale de ellas; de otra rama de trabajo, no", () => {
  const c = chat(project({ on: "acumulado" }));
  assert.equal(c.decide("git switch -c fix/total-en-cero"), "pasa");
  const work = chat(project());
  assert.equal(work.decide("git switch -c fix/total-en-cero estable"), "pasa", "un urgente parte de producción");
  assert.equal(work.decide("git switch -c fix/total-en-cero"), "pasa", "desde otra rama de trabajo solo se avisa");
  assert.match(work.note("git switch -c fix/total-en-cero"), /salen de la rama principal/);
});

test("nombres: las ramas declaradas se crean sin bloqueo ni aviso; las demás, como hoy", () => {
  const rows = table("develop | integración | — | estable | integración", "release/* | versión | develop | — | versiones", "estable | producción | develop | — | producción");
  const c = chat(project({ rows, names: ["estable"], on: "estable" }));
  assert.equal(c.decide("git branch develop"), "pasa");
  assert.equal(c.note("git branch release/2.x"), "");
  assert.equal(c.decide("git branch hotfix/x"), "deny");
  const trunk = chat(project({ mode: "troncal", main: "main", names: [], on: "main" }));
  for (const name of ["develop", "hotfix/x", "release/2.0"]) assert.equal(trunk.decide(`git branch ${name}`), "deny", name);
});

test("permanentes: no se borran ni se reescriben", () => {
  const c = chat(project());
  for (const command of [
    "git branch -d acumulado",
    "git branch -D acumulado",
    "git branch -m acumulado otra",
    "git branch -f acumulado HEAD",
    "git checkout -B acumulado",
    "git push origin --delete acumulado",
    "git push origin :acumulado",
    "git rebase estable acumulado",
    "git switch acumulado && git rebase estable",
    "git push -f origin acumulado",
    "git update-ref -d refs/heads/acumulado",
    "git switch acumulado && git reset --hard estable",
    "git switch acumulado && git reset HEAD~1",
    "git rebase --onto estable HEAD~2 acumulado",
  ])
    assert.equal(c.decide(command), "deny", command);
  assert.equal(c.decide("git rebase acumulado"), "pasa", "poner al día la rama de trabajo");
  assert.equal(c.decide("git branch -d fix/vieja"), "pasa");
  assert.equal(c.decide("git push origin --delete fix/vieja"), "ask");
  // Puede preguntar por lo que se pierde, pero no es reescribirla.
  assert.notEqual(c.decide("git switch acumulado && git reset --hard origin/acumulado"), "deny", "igualarla a su remoto");
});

test("CI: el push sin diálogo nunca toca una rama permanente", () => {
  const rows = table("acumulado | integración | — | — | integración", "test/ensayo | entorno | acumulado | — | ensayo");
  // Una fila con forma de rama de trabajo no vale, ni por su nombre exacto.
  assert.equal(branches.model(project({ rows }), ["main"]).length, 1);
  for (const [branch, expected] of [
    ["fix/total-negativo", "pasa"],
    ["acumulado", "ask"],
  ]) {
    const dir = project({ on: branch });
    const c = chat(dir);
    const push = `git push -u origin ${branch}`;
    assert.equal(c.decide(push), "ask", branch);
    git(dir, "update-ref", `refs/remotes/origin/${branch}`, "HEAD");
    git(dir, "config", `branch.${branch}.remote`, "origin");
    git(dir, "config", `branch.${branch}.merge`, `refs/heads/${branch}`);
    c.ran(push);
    write(dir, "notas.md", "arreglo\n");
    git(dir, "add", "notas.md");
    git(dir, "commit", "-q", "-m", "docs: arreglo de la CI");
    assert.equal(c.decide("git push"), expected, branch);
  }
});

test("merge entre permanentes: sin squash, sin borrar el origen y con diálogo", () => {
  const promote = chat(project(), { refs: "acumulado>estable" });
  assert.equal(promote.decide("gh pr merge 3 --merge"), "ask");
  assert.match(promote.reason("gh pr merge 3 --merge"), /acumulado[\s\S]*estable[\s\S]*al integrar se despliega/);
  for (const command of ["gh pr merge 3 --merge --delete-branch", "gh pr merge 3 -md", "gh pr merge 3 --rebase", "gh pr merge 3"]) assert.equal(promote.decide(command), "deny", command);
  assert.equal(promote.decide("gh pr merge 3 --merge && gh pr merge 4 --merge --delete-branch"), "deny", "dos a la vez");
  assert.equal(promote.decide("gh pr merge 3 --merge | head -d"), "ask", "la opción es de otra orden");
  // La vuelta de un arreglo entre permanentes también conserva la historia.
  assert.equal(chat(project(), { refs: "estable>acumulado" }).decide("gh pr merge 3 --merge"), "ask");
});

test("merge sin squash: sigue bloqueado desde una rama de trabajo, hacia una no declarada o sin poder leer las ramas", () => {
  const squash = 'gh pr merge 3 --squash --delete-branch --subject "fix: total en cero"';
  for (const refs of ["fix/total-negativo>acumulado", "acumulado>fix/otra", "fix/a>feat/b", ""]) {
    const c = chat(project(), { refs });
    assert.equal(c.decide("gh pr merge 3 --merge"), "deny", refs);
    assert.equal(c.decide("gh pr merge 3 --merge --delete-branch"), "deny", refs);
  }
  assert.equal(chat(project(), { refs: "fix/total-negativo>acumulado" }).decide(squash), "ask");
  // El origen permanente no se borra, aunque el destino no lo sea.
  assert.equal(chat(project(), { refs: "acumulado>fix/otra" }).decide(squash), "deny");
  assert.equal(chat(project(), {}).decide(squash), "deny", "sin leer las ramas no se sabe qué borraría");
});

test("diálogos: dicen la rama de destino y lo que representa", () => {
  const work = chat(project(), { refs: "fix/total-negativo>acumulado" });
  assert.match(work.reason('gh pr merge 3 --squash --delete-branch --subject "fix: total en cero"'), /entra en acumulado[\s\S]*lo que saldrá/);
  assert.match(chat(project({ on: "estable" })).reason("git push"), /estable representa producción/);
});

test("troncal: el merge y los diálogos, como siempre", () => {
  const c = chat(project({ mode: "troncal", main: "main", names: [] }));
  assert.equal(c.decide("gh pr merge 3 --merge"), "deny");
  assert.match(c.reason('gh pr merge 3 --squash --delete-branch --subject "fix: total en cero"'), /entra en la rama principal y se borra su rama/);
});

const SUBJECT = '--subject "fix: total en cero"';

test("merge: se lee la solicitud que se fusiona, no la de la rama actual", () => {
  // Solo la 9 es una promoción; sin número, el gh de mentira no responde por ella.
  const c = chat(project(), { refs: "acumulado>estable", pr: "9" });
  assert.equal(c.decide('gh pr merge "9" --merge'), "ask");
  assert.equal(c.decide("gh pr merge '9' --merge"), "ask");
  // Sin número, solo vale cuando nada corre antes: cualquier orden puede haber cambiado de rama.
  const current = chat(project(), { refs: "fix/total-negativo>acumulado" });
  assert.equal(current.decide(`gh pr merge --squash --delete-branch ${SUBJECT}`), "ask");
  for (const before of ["gh pr checkout 9", "git switch acumulado", "./cambiar-de-rama.sh"])
    assert.equal(current.decide(`${before} && gh pr merge --squash --delete-branch ${SUBJECT}`), "deny", before);
  for (const command of ["gh pr merge 9 -Rotro/repo --merge", "gh pr merge 9 -R otro/repo --merge", "gh pr merge 9 --repo=otro/repo --merge", "GH_REPO=otro/repo gh pr merge 9 --merge"])
    assert.equal(chat(project(), { refs: "acumulado>estable" }).decide(command), "deny", command);
});

test("merge: desde un fork no es una promoción, y entre permanentes tampoco vale squash", () => {
  const fork = chat(project(), { refs: "fork:acumulado>estable" });
  assert.equal(fork.decide("gh pr merge 3 --merge"), "deny");
  assert.equal(fork.decide(`gh pr merge 3 --squash ${SUBJECT}`), "ask");
  assert.equal(fork.decide(`gh pr merge 3 --squash --delete-branch ${SUBJECT}`), "deny", "la rama local de ese nombre");
  const promote = chat(project(), { refs: "acumulado>estable" });
  assert.equal(promote.decide(`gh pr merge 3 --squash ${SUBJECT}`), "deny");
  assert.equal(promote.decide(`gh pr merge 3 --merge --subject "chore: -r y -d en el asunto"`), "ask", "el asunto no es una opción");
});

test("permanentes: cuenta la rama que una orden escribe, aunque no la nombre como origen", () => {
  const c = chat(project());
  for (const command of [
    "git branch -M fix/total-negativo acumulado",
    "git branch -C fix/total-negativo acumulado",
    "git branch -c -f fix/total-negativo acumulado",
    "git branch -M acumulado",
    "git worktree add -B acumulado ../otra fix/total-negativo",
    "git fetch . +fix/total-negativo:acumulado",
    "git fetch -f . fix/total-negativo:refs/heads/acumulado",
    "git push --mirror origin",
    "git push --prune origin refs/heads/fix/*:refs/heads/*",
    "gh api -X DELETE repos/o/r/git/refs/heads/acumulado",
    "gh api --method=DELETE 'repos/o/r/git/refs/heads/estable'",
    "gh api -XPATCH repos/o/r/git/refs/heads/acumulado -F force=true",
    "gh api repos/o/r/branches/acumulado/rename -f new_name=x",
  ])
    assert.equal(c.decide(command), "deny", command);
  for (const command of [
    "git fetch origin acumulado:acumulado",
    "git worktree add ../otra acumulado",
    "gh api repos/o/r/git/refs/heads/acumulado",
    "gh api -X DELETE repos/o/r/git/refs/heads/fix/vieja",
  ])
    assert.notEqual(c.decide(command), "deny", command);
});

test("permanentes: un checkout de un archivo o de una rama que no existe no cambia la rama actual", () => {
  const c = chat(project({ on: "acumulado" }));
  for (const before of ["git checkout AGENTS.md", "git switch no-existe", "git checkout no-existe"]) assert.equal(c.decide(`${before}; git reset --hard HEAD~1`), "deny", before);
  assert.equal(c.decide("git switch estable; git switch -c fix/otra-cosa; git reset HEAD~1"), "pasa");
});

test("permanentes: ponerse al día con su remoto no es reescribir, y el valor de una opción no es la rama", () => {
  const c = chat(project({ on: "acumulado" }));
  git(c.dir, "remote", "add", "upstream", "https://example.invalid/origen.git");
  for (const command of ["git rebase origin/acumulado", "git rebase upstream/acumulado", "git rebase @{u}", "git reset --hard upstream/acumulado"]) assert.notEqual(c.decide(command), "deny", command);
  assert.equal(c.decide("git reset --hard fix/acumulado"), "deny", "una rama local con ese final no es su remoto");
  const work = chat(project());
  for (const command of ["git rebase -X theirs acumulado", 'git rebase --exec "npm test" acumulado', "git rebase -s ort --onto estable acumulado"]) assert.equal(work.decide(command), "pasa", command);
  assert.equal(work.decide("git rebase -X theirs estable acumulado"), "deny");
});

test("modelo: un comodín que alcanza ramas de trabajo no vale", () => {
  const rows = table("f* | entorno | — | — | x", "release* | versión | — | — | versiones");
  const model = branches.model(project({ rows }), ["main"]);
  assert.deepEqual(
    model.map((row) => row.name),
    ["release*"],
  );
});

test("merge: una opción entre comillas cuenta igual, y el diálogo dice que borra", () => {
  const promote = chat(project(), { refs: "acumulado>estable" });
  for (const option of ['"--delete-branch"', "'-d'", '--delete"-branch"']) assert.equal(promote.decide(`gh pr merge 3 --merge ${option}`), "deny", option);
  assert.equal(promote.decide('gh pr merge 3 "--merge"'), "ask");
});

test("permanentes: si no se puede saber en qué rama queda la orden, se trata como permanente", () => {
  const c = chat(project());
  git(c.dir, "branch", "fix/otra-vieja");
  git(c.dir, "update-ref", "refs/remotes/origin/acumulado", "HEAD");
  git(c.dir, "branch", "-D", "acumulado");
  for (const before of ["git switch --track origin/acumulado", "git checkout -t origin/acumulado", "git checkout -", "git switch -", 'git switch "$RAMA"'])
    assert.equal(c.decide(`${before}; git reset --hard HEAD~1`), "deny", before);
  // Crear la que ya existe falla: se sigue donde se estaba.
  const on = chat(project({ on: "acumulado" }));
  git(on.dir, "branch", "fix/ya-existe");
  for (const before of ["git switch -c fix/ya-existe", "git checkout -b fix/ya-existe"]) assert.equal(on.decide(`${before}; git reset --hard HEAD~1`), "deny", before);
  for (const before of ["git checkout -qb fix/nueva-rama", "git switch --create fix/nueva-rama", "git switch fix/ya-existe"])
    assert.notEqual(on.decide(`${before} && git reset --hard HEAD~1`), "deny", before);
});

test("permanentes: --prune de ramas nombradas y las opciones con valor de rebase no son otra rama", () => {
  const c = chat(project());
  assert.notEqual(c.decide("git push --prune origin fix/total-negativo"), "deny");
  assert.equal(c.decide("git push --prune origin"), "deny");
  assert.equal(c.decide("git push --prune origin 'refs/heads/*'"), "deny");
  for (const command of ["git rebase --whitespace fix acumulado", "git rebase --empty drop acumulado"]) assert.equal(c.decide(command), "pasa", command);
});

const GITFLOW = table("develop | integración | — | main | lo siguiente", "main | producción | develop | — | producción");
const gitflow = (on = "fix/total-negativo") => {
  const c = chat(project({ rows: GITFLOW, names: ["develop", "main"], main: "main", on }));
  git(c.dir, "branch", "feat/x");
  return c;
};
const denies = (c, commands) => {
  for (const command of commands) assert.equal(c.decide(command), "deny", command);
};

test("permanentes: el nombre pegado a la opción, las opciones abreviadas y heads/ cuentan igual", () => {
  denies(gitflow(), [
    "git checkout -Bmain HEAD~1",
    "git switch -Cdevelop HEAD~1",
    "git switch --force-create=main HEAD~1",
    "git switch --force-cre=main HEAD~1",
    "git checkout -qBmain HEAD~1",
    "git branch --forc main HEAD~1",
    "git branch --dele develop",
    "git fetch . +feat/x:heads/main",
    "git fetch -f . feat/x:heads/main",
    "git push origin :heads/develop",
    "git push origin --delete heads/develop",
    "git symbolic-ref refs/heads/main refs/heads/feat/x",
    "git symbolic-ref -m motivo refs/heads/main refs/heads/feat/x",
    "git symbolic-ref --delete refs/heads/develop",
  ]);
  const c = gitflow();
  for (const command of ["git symbolic-ref HEAD", "git symbolic-ref --short refs/remotes/origin/HEAD", "git switch -Cfix/otra-cosa HEAD~1", "git switch --force HEAD"])
    assert.notEqual(c.decide(command), "deny", command);
});

test("permanentes: reset a otro destino la mueve aunque no lleve modo; quitar de lo preparado, no", () => {
  const c = gitflow("develop");
  denies(c, ["git reset feat/x", "git reset --mixed feat/x", "git reset -q main", "git reset HEAD@{1}"]);
  for (const command of ["git reset", "git reset HEAD", "git reset AGENTS.md", "git reset HEAD AGENTS.md", "git reset -- feat/x", "git reset docs/preferences.md", "git reset origin/develop"])
    assert.notEqual(c.decide(command), "deny", command);
});

test("permanentes: un switch que puede no correr o fallar no descarta la rama de antes", () => {
  denies(gitflow("develop"), [
    "git switch feat/x || git reset HEAD~1",
    "false && git switch feat/x; git reset HEAD~1",
    "false && git switch feat/x\ngit reset HEAD~1",
    "git switch feat/x && false || git reset HEAD~1",
    "git switch -c fix..x; git reset --hard HEAD~1",
    "git checkout -b fix/x.lock; git reset --hard HEAD~1",
  ]);
  const c = gitflow("develop");
  for (const command of ["git switch feat/x && git reset HEAD~1", "git fetch && git switch feat/x && git reset HEAD~1", "git switch feat/x; git reset HEAD~1"])
    assert.notEqual(c.decide(command), "deny", command);
});
