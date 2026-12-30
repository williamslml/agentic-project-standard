// /aps:squash: se activa con su comando o con las palabras de la persona, el plan no mueve la rama, tras el sí puede aplicar
// y nada sube sin el diálogo. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { COMMANDS } = require("../../scripts/lib/hook");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";
const PLAN = "Propuesta: voy a unir 2 commits en 1.\n\n¿Lo aplico? Responde sí, no o qué quieres cambiar.";
const BACKUP = "git branch copia/feat/exportar-pedidos-20261230-101500";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function temp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temps.push(dir);
  return dir;
}

// Un proyecto con el estándar y dos commits sin subir en su rama.
function project(preferences) {
  const dir = temp("aps-squash-");
  const git = (...args) => execFileSync("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, encoding: "utf8" }).trim();
  const commit = (file, text) => {
    fs.writeFileSync(path.join(dir, file), text);
    git("add", file);
    git("commit", "-q", "-m", `docs: ${file}`);
    return git("rev-parse", "HEAD");
  };
  git("init", "-q", "-b", "main");
  if (preferences) {
    fs.mkdirSync(path.join(dir, "docs"));
    fs.writeFileSync(path.join(dir, "docs", "preferences.md"), preferences);
    git("add", "docs/preferences.md");
  }
  const base = commit("AGENTS.md", MARK);
  git("switch", "-q", "-c", "feat/exportar-pedidos");
  const first = commit("a.md", "uno\n");
  const second = commit("b.md", "dos\n");
  return { dir, git, base, first, second };
}

let sessions = 0;
const session = () => `squash-${process.pid}-${++sessions}`;
function hook(name, data) {
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${name}.js`)], { input: JSON.stringify(data), encoding: "utf8" }).stdout;
  return out ? JSON.parse(out) : null;
}
function say(id, dir, prompt, assistant = "") {
  const transcript = path.join(temp("aps-squash-t-"), "t.jsonl");
  fs.writeFileSync(transcript, `${JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: assistant }] } })}\n`);
  hook("prompt", { session_id: id, cwd: dir, prompt, transcript_path: transcript });
}
const decide = (id, dir, command, extra) => hook("pre-tool", { session_id: id, cwd: dir, tool_name: "Bash", tool_input: { command }, ...extra })?.hookSpecificOutput || {};
const decision = (...args) => decide(...args).permissionDecision || "allow";

// Lo que la skill ejecuta tras el sí, en orden.
function steps({ base, first, second }) {
  const tree = path.join(temp("aps-squash-wt-"), "wt").replace(/\\/g, "/");
  return [
    BACKUP,
    `git worktree add --detach "${tree}" ${base}`,
    `git -C "${tree}" cherry-pick ${first}`,
    `git -C "${tree}" cherry-pick -n ${second} && git -C "${tree}" commit --amend --no-edit`,
    `cd "${tree}" && npm test`,
    `git rev-parse copia/feat/exportar-pedidos-20261230-101500^{tree}`,
    `git reset --keep ${second}`,
    `git worktree remove "${tree}"`,
  ];
}

test("comando: squash pide el plan antes, se cierra con el sí y también se activa con las palabras de la persona", () => {
  assert.deepEqual(COMMANDS.squash, { enters: "plan", frees: true });
  const skill = fs.readFileSync(path.join(ROOT, "skills", "squash", "SKILL.md"), "utf8");
  const [, header] = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.match(header, /^name: squash$/m);
  for (const word of ["unificar", "juntar", "agrupar", "squash", "limpiar commits"]) assert.ok(header.includes(word), word);
  assert.doesNotMatch(header, /disable-model-invocation/);
  // Sin esta pregunta el filtro no puede atar el sí al plan.
  assert.ok(skill.includes("¿Lo aplico?"));
  // Con una variable o dentro de un script el filtro no reconoce la copia y bloquea el paso.
  assert.match(skill, /Cada orden de Git va sola/);
});

test("filtro: antes del sí la rama no se mueve ni se sube; después, cada paso de aplicar pasa", () => {
  const repo = project();
  const id = session();
  say(id, repo.dir, "/aps:squash");
  for (const command of ["git fetch", "git status --porcelain", `git log --format=%H ${repo.base}..HEAD`]) assert.equal(decision(id, repo.dir, command), "allow", command);
  for (const command of [`git reset --keep ${repo.first}`, "git commit --amend --no-edit", "git push"]) assert.equal(decision(id, repo.dir, command), "deny", command);
  say(id, repo.dir, "sí", PLAN);
  for (const command of steps(repo)) assert.equal(decision(id, repo.dir, command), "allow", command);
});

test("filtro: pedido con sus palabras, sin el comando, cada paso de aplicar también pasa", () => {
  const repo = project();
  const id = session();
  say(id, repo.dir, "junta los commits de esta rama");
  for (const command of steps(repo)) assert.equal(decision(id, repo.dir, command), "allow", command);
});

test("filtro: nada sube solo, y reescribir lo publicado sigue pidiendo su excepción en el diálogo", () => {
  const repo = project();
  const id = session();
  say(id, repo.dir, "/aps:squash");
  say(id, repo.dir, "sí", PLAN);
  assert.equal(decision(id, repo.dir, "git push"), "ask");
  assert.equal(decision(id, repo.dir, "git push --force-with-lease"), "deny");
  assert.equal(decision(id, repo.dir, "git push --force-with-lease # aps:exception"), "ask");
  assert.equal(decision(id, repo.dir, "git push", { permission_mode: "bypassPermissions" }), "deny");
});

test("filtro: la copia local queda fuera de las reglas de nombres, también con historial por día", () => {
  for (const preferences of ["", "- Historial: por día.\n"]) {
    const repo = project(preferences);
    const id = session();
    const out = decide(id, repo.dir, BACKUP);
    assert.equal(out.permissionDecision || "allow", "allow", preferences);
    assert.doesNotMatch(out.additionalContext || "", /git\.md/, preferences);
  }
  // Solo la copia: trabajar en una rama con ese nombre, o sin su fecha y hora, sigue las reglas de siempre.
  const repo = project();
  for (const command of ["git switch -c copia/feat/x-20261230-101500", "git branch copia/pruebas"]) {
    const out = decide(session(), repo.dir, command);
    assert.ok(out.permissionDecision === "deny" || /git\.md/.test(out.additionalContext || ""), command);
  }
});
