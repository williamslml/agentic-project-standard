// Limpiar las ramas de los agentes: el borrado tras integrar su trabajo y el branch -D que no pregunta.
// Uso: node --test tests/scripts

const { test, after } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";
const BASE = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "aps-clean-")));
after(() => fs.rmSync(BASE, { recursive: true, force: true, maxRetries: 3 }));
const TMP = path.join(BASE, "tmp");
fs.mkdirSync(TMP);

const git = (dir, ...args) =>
  execFileSync("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false", ...args], {
    cwd: dir,
    stdio: "pipe",
    encoding: "utf8",
  });
const commit = (dir, file, text = "x\n") => {
  fs.writeFileSync(path.join(dir, file), text);
  git(dir, "add", file);
  git(dir, "commit", "-q", "-m", `docs: ${file}`);
};

let count = 0;
// Un repositorio en feat/algo con un agente en su worktree, con un commit propio.
function project({ standard = true, agent = "worktree-agent-a1", integrate = "cherry-pick" } = {}) {
  const dir = path.join(BASE, `p${++count}`);
  const tree = path.join(BASE, `p${count}-agente`);
  fs.mkdirSync(dir);
  git(dir, "init", "-q", "-b", "main");
  commit(dir, ".gitignore", "node_modules/\n__pycache__/\n.env\nconfig/\n");
  commit(dir, "AGENTS.md", standard ? MARK : "# Proyecto\n");
  git(dir, "switch", "-q", "-c", "feat/algo");
  git(dir, "worktree", "add", "-q", "-b", agent, tree);
  commit(tree, "parte.txt");
  if (integrate === "cherry-pick") {
    commit(dir, "propio.txt");
    git(dir, "cherry-pick", agent);
  } else if (integrate === "merge") git(dir, "merge", "-q", "--no-ff", "--no-edit", agent);
  else if (integrate === "ff") git(dir, "merge", "-q", agent);
  return { dir, tree, agent };
}
const put = (dir, file, text = "x\n") => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
};

let sessions = 0;
function hook(name, cwd, command, session = `limpieza-${process.pid}-${++sessions}`) {
  const input = {
    session_id: session,
    cwd,
    tool_name: "Bash",
    tool_input: { command },
    hook_event_name: name === "pre-tool" ? "PreToolUse" : "PostToolUse",
    permission_mode: "default",
  };
  const run = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${name}.js`)], {
    input: JSON.stringify(input),
    encoding: "utf8",
    env: { ...process.env, TMPDIR: TMP, TEMP: TMP, TMP, CLAUDE_PROJECT_DIR: "" },
  });
  return run.stdout ? JSON.parse(run.stdout).hookSpecificOutput || {} : {};
}
const integrate_ = (p, command = "git cherry-pick abc", cwd = p.dir, session) => hook("post-tool", cwd, command, session).additionalContext || "";
const decision = (p, command) => hook("pre-tool", p.dir, command).permissionDecision;
const exists = (p) => fs.existsSync(p.tree) && git(p.dir, "branch", "--list", p.agent).trim() !== "";

// Con la máquina cargada el filtro no llega en su plazo: conserva y lo intenta en la siguiente orden, como aquí.
const cleaned = (p) => {
  let text = "";
  for (let i = 0; i < 4 && fs.existsSync(p.tree); i++) text = integrate_(p);
  return text;
};

test("borra el worktree y la rama integrados y dice cómo recuperarlos", () => {
  for (const integrate of ["cherry-pick", "merge", "ff"]) {
    const p = project({ integrate });
    put(p.tree, "node_modules/x/index.js");
    put(p.tree, "sub/__pycache__/a.pyc");
    put(p.tree, "sub/otro.txt");
    fs.rmSync(path.join(p.tree, "sub", "otro.txt"));
    const sha = git(p.dir, "rev-parse", "--short", p.agent).trim();
    const text = cleaned(p);
    assert.match(text, new RegExp(`worktree-agent-a1 \\(${sha}\\)`), integrate);
    assert.strictEqual(text.trim().split("\n").length, 1);
    assert.ok(!fs.existsSync(p.tree), integrate);
    assert.strictEqual(git(p.dir, "branch", "--list", p.agent).trim(), "", integrate);
  }
});

test("conserva lo integrado que tiene algo propio y lo nombra con el motivo, una vez por sesión", () => {
  const cases = [
    [/cambios sin confirmar \(parte\.txt\)/, (p) => put(p.tree, "parte.txt", "otra\n")],
    [/sin seguimiento \(nuevo\.txt\)/, (p) => put(p.tree, "nuevo.txt")],
    [/ignorado que no es caché \(\.env\)/, (p) => put(p.tree, ".env")],
    [/ignorado que no es caché \(config\/\)/, (p) => put(p.tree, "config/local.json")],
    [
      /cambios ocultos a git status/,
      (p) => {
        git(p.tree, "update-index", "--assume-unchanged", "parte.txt");
        put(p.tree, "parte.txt", "otra\n");
      },
    ],
  ];
  for (const [reason, change] of cases) {
    const p = project();
    change(p);
    const session = `conservado-${process.pid}-${++sessions}`;
    const text = integrate_(p, undefined, p.dir, session);
    assert.match(text, /worktree-agent-a1/, `${reason}`);
    assert.match(text, reason);
    assert.strictEqual(text.trim().split("\n").length, 1);
    assert.strictEqual(integrate_(p, undefined, p.dir, session), "", `${reason}: ya se dijo`);
    assert.ok(exists(p), `${reason}`);
  }
});

test("conserva sin nombrarlo lo que sigue vivo o sin integrar", () => {
  const cases = {};
  const add = (name, change, options) => {
    const p = project(options);
    change?.(p);
    cases[name] = p;
  };
  add("sin integrar con cambios", (p) => put(p.tree, "nuevo.txt"), { integrate: "no" });
  add("con lock y cambios", (p) => {
    put(p.tree, "nuevo.txt");
    git(p.dir, "worktree", "lock", p.tree);
  });
  add("con lock", (p) => git(p.dir, "worktree", "lock", p.tree));
  add("sin integrar", null, { integrate: "no" });
  add(
    "recién creado",
    (p) => {
      git(p.tree, "reset", "-q", "--hard", "feat/algo");
      git(p.tree, "reflog", "expire", "--expire=all", "--all");
    },
    { integrate: "no" },
  );
  add(
    "solo se puso al día",
    (p) => {
      git(p.tree, "reset", "-q", "--hard", "HEAD~1");
      git(p.tree, "reflog", "expire", "--expire=all", "--all");
      commit(p.dir, "despues.txt");
      git(p.tree, "merge", "-q", "feat/algo");
    },
    { integrate: "no" },
  );
  add("coordinador sin rama", (p) => git(p.dir, "switch", "-q", "--detach"));
  add("otra rama", null, { agent: "feat/parte" });
  add("sin estándar", null, { standard: false });
  for (const [name, p] of Object.entries(cases)) {
    assert.strictEqual(integrate_(p), "", name);
    assert.ok(exists(p), name);
  }
});

test("no borra la carpeta de la sesión ni sin haber integrado nada", () => {
  const own = project();
  assert.strictEqual(integrate_(own, `git -C "${own.dir.split(path.sep).join("/")}" commit -m x`, own.tree), "");
  assert.ok(exists(own));
  const idle = project();
  assert.strictEqual(integrate_(idle, "git status"), "");
  assert.ok(exists(idle));
});

test("un enlace dentro de una caché conserva el worktree y lo enlazado", () => {
  const p = project();
  const outside = path.join(BASE, "fuera");
  put(outside, "valioso.txt");
  put(p.tree, "node_modules/@s/otro.js");
  fs.symlinkSync(outside, path.join(p.tree, "node_modules", "@s", "link"), "junction");
  assert.match(integrate_(p), /worktree-agent-a1[^\n]*enlaces \(node_modules\)/);
  assert.ok(exists(p));
  assert.ok(fs.existsSync(path.join(outside, "valioso.txt")));
});

test("no borra desde la rama de otro agente ni con una integración a medias", () => {
  const other = project();
  const second = path.join(BASE, "segundo");
  git(other.dir, "worktree", "add", "-q", "-b", "worktree-agent-b2", second, other.agent);
  commit(second, "b2.txt");
  assert.strictEqual(integrate_(other, `git -C "${second.split(path.sep).join("/")}" commit -m x`, second), "");
  assert.ok(exists(other));
  const half = project();
  fs.writeFileSync(path.join(half.dir, ".git", "CHERRY_PICK_HEAD"), git(half.dir, "rev-parse", "HEAD"));
  assert.strictEqual(integrate_(half), "");
  assert.ok(exists(half));
});

test("una caché en una carpeta con espacios no impide borrar", () => {
  const p = project();
  put(p.tree, "a b/node_modules/x.js");
  assert.match(cleaned(p), /worktree-agent-a1/);
  assert.ok(!fs.existsSync(p.tree));
});

test("branch -D de una rama de agente ya integrada en HEAD no pregunta", () => {
  const p = project();
  assert.strictEqual(decision(p, `git worktree remove "${p.tree.split(path.sep).join("/")}" && git branch -D worktree-agent-a1`), undefined);
  assert.strictEqual(decision(p, "git branch -D worktree-agent-a1"), undefined);
});

test("branch -D sigue preguntando en lo demás", () => {
  assert.strictEqual(decision(project({ integrate: "no" }), "git branch -D worktree-agent-a1"), "ask");
  assert.strictEqual(decision(project({ agent: "feat/parte" }), "git branch -D feat/parte"), "ask");
  const p = project();
  for (const command of [
    "git switch main && git branch -D worktree-agent-a1",
    "git reset --hard HEAD~1 && git branch -D worktree-agent-a1",
    "git revert --no-edit HEAD; git branch -D worktree-agent-a1",
    "gh pr checkout 3 && git branch -D worktree-agent-a1",
    "git branch -D worktree-agent-a1 feat/algo",
  ])
    assert.strictEqual(decision(p, command), "ask", command);
});
