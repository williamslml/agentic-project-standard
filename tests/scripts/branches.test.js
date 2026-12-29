// El modelo de ramas declarado en docs/preferences.md: qué se cuida como la rama principal, qué se puede crear, cuándo se
// integra sin squash y qué dicen los diálogos. Uso: node --test tests/scripts

const { test } = require("node:test");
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
if (process.argv.includes("headRefName,baseRefName")) {
  if (!refs) process.exit(1);
  const [headRefName, baseRefName] = refs.split(">");
  console.log(JSON.stringify({ headRefName, baseRefName }));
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
function chat(dir, { refs = "" } = {}) {
  const session_id = `ramas-${process.pid}-${++sessions}`;
  const base = { session_id, cwd: dir, prompt_id: "p1" };
  let calls = 0;
  const run = (hook, data) => {
    const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${hook}.js`)], {
      input: JSON.stringify(data),
      encoding: "utf8",
      env: { ...process.env, APS_LANG: "es", APS_GH: GH, APS_GH_REFS: refs },
    }).stdout;
    return out ? JSON.parse(out) : null;
  };
  const bash = (command) => run("pre-tool", { ...base, tool_name: "Bash", tool_input: { command }, tool_use_id: `u${++calls}` })?.hookSpecificOutput;
  const decide = (command) => bash(command)?.permissionDecision || "pasa";
  const reason = (command) => bash(command)?.permissionDecisionReason || "";
  const ran = (command) => run("post-tool", { ...base, tool_name: "Bash", tool_input: { command }, tool_response: {}, tool_use_id: `u${calls}` });
  const note = (command) => bash(command)?.additionalContext || "";
  return { bash, decide, reason, ran, note };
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
  assert.equal(work.decide("git switch -c fix/total-en-cero"), "deny");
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
