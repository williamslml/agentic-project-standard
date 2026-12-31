// El flujo de Git: qué bloquea el push, qué anuncia su diálogo, qué pregunta por irreversible y el push de una corrección
// de la CI. Uso: node --test tests/scripts

const { test: declare } = require("node:test");
const mine = require("./helpers/shard")(__filename, 3);
const test = (...args) => mine() && declare(...args);
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";
const RULES = path.join(ROOT, "assets", "templates", ".codex", "rules", "git.rules");

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function temp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temps.push(dir);
  return dir;
}
// Un gh de mentira: responde lo que diga APS_GH_ANSWER ("none", "green", "red" o "fail").
const GH = path.join(temp("aps-gh-"), "gh.js");
fs.writeFileSync(
  GH,
  `const answer = process.env.APS_GH_ANSWER || "fail";
if (answer === "fail") process.exit(1);
if (process.argv[3] === "list") {
  console.log(answer === "base" ? '[{"number":9}]' : "[]");
  process.exit(0);
}
if (answer === "none") { console.error("no pull requests found for branch"); process.exit(1); }
console.log(JSON.stringify({ number: 7, state: "OPEN", statusCheckRollup: [{ conclusion: answer === "green" ? "SUCCESS" : "FAILURE" }] }));
`,
);

const git = (dir, ...args) =>
  execFileSync("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, stdio: "pipe", encoding: "utf8" });
const write = (dir, file, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
};
function project({ branch = "feat/algo", test: command } = {}) {
  const dir = temp("aps-git-");
  write(dir, "AGENTS.md", `${MARK}${command ? `\n| Probar | \`${command}\` |\n` : ""}`);
  write(dir, "notas.txt", "uno\n");
  git(dir, "init", "-q", "-b", "main");
  git(dir, "add", "AGENTS.md", "notas.txt");
  git(dir, "commit", "-q", "-m", "chore: inicio");
  git(dir, "remote", "add", "origin", "https://example.invalid/repo.git");
  if (branch !== "main") git(dir, "switch", "-q", "-c", branch);
  return dir;
}
const pushed = (dir, branch = "feat/algo") => git(dir, "update-ref", `refs/remotes/origin/${branch}`, "HEAD");
const commit = (dir, file, text = "x\n") => {
  write(dir, file, text);
  git(dir, "add", file);
  git(dir, "commit", "-q", "-m", `docs: ${file}`);
};

let sessions = 0;
function chat(dir = project(), { gh = "fail", extra = {}, env = {} } = {}) {
  const session_id = `git-${process.pid}-${++sessions}`;
  const base = { session_id, cwd: dir, prompt_id: "p1", ...extra };
  let calls = 0;
  const answer = { gh };
  const run = (hook, data) => {
    const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${hook}.js`)], {
      input: JSON.stringify(data),
      encoding: "utf8",
      env: { ...process.env, APS_LANG: "es", APS_GH: GH, APS_GH_ANSWER: answer.gh, ...env },
    }).stdout;
    return out ? JSON.parse(out) : null;
  };
  const bash = (command, more = {}) => run("pre-tool", { ...base, tool_name: "Bash", tool_input: { command }, tool_use_id: `u${++calls}`, ...more })?.hookSpecificOutput;
  const decide = (command, more) => bash(command, more)?.permissionDecision;
  const reason = (command, more) => bash(command, more)?.permissionDecisionReason || "";
  const ran = (command) => run("post-tool", { ...base, tool_name: "Bash", tool_input: { command }, tool_response: {}, tool_use_id: `u${calls}` });
  const say = (prompt) => run("prompt", { ...base, prompt });
  // Un push con diálogo que la persona acepta y sube.
  const approve = (command = "git push -u origin feat/algo", branch) => {
    assert.equal(decide(command), "ask", command);
    pushed(dir, branch);
    git(dir, "config", `branch.${branch || "feat/algo"}.remote`, "origin");
    git(dir, "config", `branch.${branch || "feat/algo"}.merge`, `refs/heads/${branch || "feat/algo"}`);
    ran(command);
  };
  return { dir, answer, bash, decide, reason, ran, say, approve };
}

// El reloj del filtro, parado: con la máquina cargada, su corte por tiempo entre carpetas respondería antes que la regla que
// se prueba. El filtro no cambia.
const STILL = path.join(temp("aps-reloj-"), "still.js");
fs.writeFileSync(STILL, "const now = Date.now();\nDate.now = () => now;\n");
const still = () => ({ NODE_OPTIONS: `--require "${STILL.replaceAll("\\", "/")}"` });

test("push: con cambios seguidos sin confirmar se bloquea y los nombra; con la excepción, pregunta", () => {
  const c = chat();
  write(c.dir, "notas.txt", "dos\n");
  assert.equal(c.decide("git push"), "deny");
  assert.match(c.reason("git push"), /notas\.txt[\s\S]*aps:exception/);
  assert.equal(c.decide("git push # aps:exception"), "ask");
  write(c.dir, "borrador.md", "sin seguir\n");
  git(c.dir, "restore", "notas.txt");
  assert.equal(c.decide("git push"), "ask", "un archivo sin seguir no bloquea");
  write(c.dir, "notas.txt", "tres\n");
  assert.equal(c.decide('git add notas.txt && git commit -m "docs: notas" && git push'), "ask", "lo confirma la misma orden");
  assert.equal(c.decide("git push origin --delete fix/vieja"), "ask", "borrar una rama no sube código");
});

test("push: código sin recibo de pruebas para ese HEAD se bloquea; documentos o código probado, no", () => {
  const dir = project({ test: "make prueba" });
  const c = chat(dir);
  commit(dir, "guia.md");
  assert.equal(c.decide("git push"), "ask", "solo documentos");
  commit(dir, "suma.py", "def suma(): pass\n");
  assert.equal(c.decide("git push"), "deny");
  assert.match(c.reason("git push"), /make prueba/);
  assert.equal(c.decide("git push # aps:exception"), "ask");
  c.ran("make prueba");
  assert.equal(c.decide("git push"), "ask", "con recibo");
});

test("diálogo de push: anuncia la solicitud solo si no hay una abierta", () => {
  assert.match(chat(project(), { gh: "none" }).reason("git push"), /Incluye abrir/);
  const open = chat(project(), { gh: "green" }).reason("git push");
  assert.doesNotMatch(open, /Incluye abrir/);
  assert.match(open, /solicitud #7/);
});

test("diálogo de push: una etiqueta se llama etiqueta", () => {
  const dir = project();
  git(dir, "tag", "v1.0.0");
  const c = chat(dir, { gh: "none" });
  for (const command of ["git push origin v1.0.0", "git push origin refs/tags/v1.0.0"]) {
    assert.match(c.reason(command), /la etiqueta v1\.0\.0/, command);
    assert.doesNotMatch(c.reason(command), /rama|Incluye abrir/, command);
  }
  assert.match(c.reason("git push --tags"), /etiquetas/);
  assert.match(c.reason("git push origin --delete v1.0.0"), /borrar[\s\S]*etiqueta v1\.0\.0/);
});

test("irreversible: pregunta solo si se perdería trabajo", () => {
  const dir = project();
  const c = chat(dir);
  for (const command of ["git reset --hard", "git clean -fd", "git checkout -- notas.txt", "git restore notas.txt", "git checkout ."]) assert.equal(c.bash(command), undefined, `limpio: ${command}`);
  write(dir, "notas.txt", "cambiado\n");
  for (const command of ["git reset --hard", "git checkout -- notas.txt", "git restore notas.txt", "git checkout .", "git restore --source=HEAD notas.txt", `bash -c "git reset --hard"`])
    assert.equal(c.decide(command), "ask", command);
  assert.equal(c.bash("git restore --staged notas.txt"), undefined, "solo quita de lo preparado");
  assert.equal(c.bash("git clean -fd"), undefined, "no hay nada sin seguir");
  assert.equal(c.bash('echo "git reset --hard"'), undefined, "solo lo muestra");
  write(dir, "suelto.txt", "x\n");
  assert.equal(c.decide("git clean -f"), "ask");
  assert.equal(c.bash("git clean -nf"), undefined, "un ensayo");
  assert.equal(c.decide("git reset --hard", { permission_mode: "bypassPermissions" }), "deny");
});

test("irreversible: reset y branch -D sobre commits que no están en otra parte", () => {
  const dir = project();
  const c = chat(dir);
  commit(dir, "a.md");
  assert.equal(c.decide("git reset --hard HEAD~1"), "ask", "el commit no está en otra parte");
  git(dir, "branch", "feat/copia");
  assert.equal(c.bash("git reset --hard HEAD~1"), undefined, "sigue en otra rama");
  assert.equal(c.bash("git branch -D feat/copia"), undefined, "sus commits siguen en la actual");
  git(dir, "switch", "-q", "main");
  git(dir, "branch", "-D", "feat/copia");
  assert.equal(c.decide("git branch -D feat/algo"), "ask");
  pushed(dir, "feat/algo");
  git(dir, "update-ref", "refs/remotes/origin/feat/algo", "feat/algo");
  assert.equal(c.bash("git branch -D feat/algo"), undefined, "está en el remoto");
});

test("irreversible: publicar y desplegar preguntan siempre; un ensayo o algo parecido, no", () => {
  const c = chat();
  for (const command of [
    "npm publish",
    "pnpm publish --access public",
    "gh release create v2",
    "terraform apply -auto-approve",
    "kubectl -n web apply -f k8s/",
    "vercel --prod",
    "npx vercel deploy --prod",
  ])
    assert.equal(c.decide(command), "ask", command);
  assert.match(c.reason("terraform apply"), /terraform apply/);
  for (const command of ["npm publish --dry-run", "npm run publica", "terraform plan", "kubectl get pods", "kubectl apply --dry-run=client -f x.yml", "vercel", "gh release view v2"])
    assert.equal(c.bash(command), undefined, command);
  assert.equal(c.decide("npm publish", { permission_mode: "bypassPermissions" }), "deny");
});

test("irreversible en Codex: sin regla que pregunte, se deniega; con la plantilla, lo pregunta Codex", () => {
  const dir = project();
  const codex = { extra: { turn_id: "t1", prompt_id: undefined } };
  const c = chat(dir, codex);
  assert.equal(c.decide("npm publish"), "deny");
  write(dir, ".codex/rules/git.rules", fs.readFileSync(RULES, "utf8"));
  for (const command of ["npm publish", "gh release create v2", "terraform apply", "kubectl apply -f x.yml", "vercel --prod"]) assert.equal(c.bash(command), undefined, command);
  write(dir, "notas.txt", "cambiado\n");
  assert.equal(c.decide("git reset --hard"), "deny");
});

// Deja la rama con un push aprobado y una corrección confirmada encima.
function fixing(gh = "red", branch = "feat/algo") {
  const dir = project({ branch });
  const c = chat(dir, { gh: "none" });
  c.approve(`git push -u origin ${branch}`, branch);
  c.say("<task-notification>x</task-notification>");
  commit(dir, "arreglo.md");
  c.answer.gh = gh;
  return { dir, c };
}

test("CI: corregir y volver a subir no pregunta, una sola vez", () => {
  const { dir, c } = fixing();
  assert.equal(c.bash("git push"), undefined);
  pushed(dir);
  commit(dir, "otro.md");
  assert.equal(c.decide("git push"), "ask", "la segunda pregunta");
});

test("CI: ante cualquier duda, pregunta", () => {
  for (const gh of ["green", "none", "fail"]) assert.equal(fixing(gh).c.decide("git push"), "ask", gh);
  for (const command of ["git push --force", "git push --tags", "git push origin otra", "git push otro feat/algo", "git push && gh pr create --fill", "git -C ../otra push", "git push; echo x"])
    assert.notEqual(fixing().c.bash(command), undefined, command);
  const skipped = fixing().c;
  assert.equal(skipped.decide("git push # aps:exception"), "ask");
  const bypass = fixing().c;
  assert.equal(bypass.decide("git push", { permission_mode: "bypassPermissions" }), "deny");
  const workflow = fixing();
  commit(workflow.dir, ".github/workflows/ci.yml", "on: push\n");
  assert.equal(workflow.c.decide("git push"), "ask", "cambia la CI");
  const follow = fixing();
  git(follow.dir, "config", "push.followTags", "true");
  assert.equal(follow.c.decide("git push"), "ask", "subiría etiquetas");
  const dirty = fixing();
  write(dirty.dir, "notas.txt", "sin confirmar\n");
  assert.equal(dirty.c.decide("git push"), "deny", "los mismos bloqueos");
  const rejected = chat(project(), { gh: "red" });
  assert.equal(rejected.decide("git push"), "ask");
  assert.equal(rejected.decide("git push"), "ask", "un push rechazado no abre la excepción");
  const elsewhere = fixing();
  assert.equal(chat(elsewhere.dir, { gh: "red" }).decide("git push"), "ask", "otra sesión");
});

test("raíz: un # entre comillas no es un comentario y el cd de fuera del proyecto se sigue", () => {
  const c = chat();
  const outside = temp("aps-fuera-").replace(/\\/g, "/");
  fs.mkdirSync(path.join(c.dir, "docs"));
  fs.writeFileSync(path.join(c.dir, "docs", "preferences.md"), "# Preferencias\n");
  const write = 'echo "- x" >> docs/preferences.md';
  for (const command of [`cd ${outside} && sed -i 's#a#b#' M.md && ${write}`, `cd ${outside} && grep -c "# uno" M.md && ${write}`]) assert.equal(c.bash(command), undefined, command);
  // Dentro del proyecto, o sin saber si el cd corre, sigue bloqueando.
  for (const command of [write, `sed -i 's#a#b#' M.md && ${write}`, `echo ok # "; cd ${outside}\n${write}`, `ls # cd ${outside} && echo "a"\n${write}`, `true # '\ncd ${outside} || true; ${write}`])
    assert.equal(c.decide(command), "deny", command);
});

test("rama principal: la del repositorio bloquea igual que main y master", () => {
  const remote = project({ branch: "main" });
  git(remote, "branch", "-m", "trunk");
  git(remote, "update-ref", "refs/remotes/origin/trunk", "HEAD");
  git(remote, "symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/trunk");
  const local = project({ branch: "main" });
  git(local, "branch", "-m", "linea");
  git(local, "config", "init.defaultBranch", "linea");
  for (const [dir, name] of [
    [remote, "trunk"],
    [local, "linea"],
  ]) {
    const c = chat(dir);
    assert.equal(c.decide('git commit -m "docs: algo"'), "deny", name);
    assert.equal(c.bash(`git switch -c fix/arreglar-algo ${name} && git commit -m "docs: algo"`), undefined, name);
    assert.doesNotMatch(c.reason(`git push origin ${name}`), /Incluye abrir/);
  }
  const feature = chat();
  assert.equal(feature.bash('git commit -m "docs: algo"'), undefined);
});

test("secretos: solo los ejemplos sin más sufijos se pueden añadir", () => {
  const c = chat();
  for (const file of [".env.example.local", ".env.sample.prod", ".env.template.bak", ".env.local"]) assert.equal(c.decide(`git add ${file}`), "deny", file);
  for (const file of [".env.example", ".env.sample", "app/.env.template"]) assert.equal(c.bash(`git add ${file}`), undefined, file);
});

test("búsquedas: un patrón que nombra cómo saltar los hooks no es una orden", () => {
  const c = chat();
  for (const command of ['rg -n "usa git commit --no-verify" docs', "grep -rn 'git push --no-verify' . | head -5", 'git grep "git commit -n --no-verify"'])
    assert.equal(c.bash(command), undefined, command);
  for (const command of [
    'git commit --no-verify -m "docs: algo"',
    'grep x f; git commit --no-verify -m "docs: algo"',
    'grep -o "git push --no-verify" f | bash',
    'rg --pre "x git push --no-verify" x',
    'rg "$(git push --no-verify)" .',
    'bash -c "git push --no-verify"',
  ])
    assert.equal(c.decide(command), "deny", command);
});

test("CI: en una rama que puede ser permanente, pregunta", () => {
  for (const branch of ["develop", "release/1.2", "staging", "produccion", "entorno/pruebas"]) assert.equal(fixing("red", branch).c.decide("git push"), "ask", branch);
  assert.equal(fixing("base").c.decide("git push"), "ask", "otra solicitud apunta a esta rama");
  assert.equal(fixing("red", "fix/total-negativo").c.bash("git push"), undefined);
});

test("CI: si lo que subiría cambió desde el sí (destino, dirección, etiquetas, la propia CI o a dónde escribe), pregunta", () => {
  const changes = {
    "sube a la principal": (dir) => {
      git(dir, "config", "push.default", "upstream");
      git(dir, "config", "branch.feat/algo.merge", "refs/heads/main");
    },
    "otra dirección de push": (dir) => git(dir, "remote", "set-url", "--push", "origin", "https://example.invalid/otro.git"),
    "otra dirección": (dir) => git(dir, "remote", "set-url", "origin", "https://example.invalid/otro.git"),
    "followTags como 1": (dir) => git(dir, "config", "push.followTags", "1"),
    "mueve la CI": (dir) => {
      commit(dir, ".github/workflows/prueba.yml", "on: push\n");
      pushed(dir);
      git(dir, "mv", ".github/workflows/prueba.yml", "viejo.yml");
      git(dir, "commit", "-q", "-m", "fix: ci");
    },
  };
  for (const [name, change] of Object.entries(changes)) {
    const { dir, c } = fixing();
    change(dir);
    assert.equal(c.decide("git push"), "ask", name);
  }
  for (const command of ["git push > notas.txt", "git push 2> notas.txt", "git push >> notas.txt"]) assert.equal(fixing().c.decide(command), "ask", command);
  for (const command of ["git push 2>&1", "git push 2>&1 | tail -3"]) assert.equal(fixing().c.bash(command), undefined, command);
});

test("irreversible: restaurar desde un commit o lo preparado también mira lo preparado", () => {
  const dir = project();
  const c = chat(dir);
  write(dir, "notas.txt", "preparado\n");
  git(dir, "add", "notas.txt");
  for (const command of ["git checkout HEAD notas.txt", "git checkout HEAD .", "git restore -SW notas.txt", "git restore --staged --worktree .", "git checkout HEAD -- notas.txt", "git reset --har"])
    assert.equal(c.decide(command), "ask", command);
  assert.equal(c.bash("git checkout -- ."), undefined, "desde lo preparado no se pierde nada");
  assert.equal(c.bash("git restore --staged notas.txt"), undefined);
});

test("irreversible: publicar y desplegar escritos de otras formas también preguntan", () => {
  const c = chat();
  for (const command of [
    "npm -w core publish",
    "npm --tag beta publish",
    "pnpm --filter core publish",
    "yarn npm publish",
    "gh release new v2",
    "vercel deploy --target production",
    "npx vercel@latest --prod",
    "npm@10 publish",
  ])
    assert.equal(c.decide(command), "ask", command);
  for (const command of ["npm -w core run publish", "npm view paquete", "vercel deploy --target preview", "gh release list"]) assert.equal(c.bash(command), undefined, command);
});

test("antes de subir: también dentro de otra terminal, con etiquetas o si la palabra commit solo aparece en un texto", () => {
  const dir = project();
  const c = chat(dir);
  write(dir, "notas.txt", "cambiado\n");
  for (const command of ['bash -c "git push"', "git push origin feat/algo --tags", "git push; git log --grep x"]) assert.equal(c.decide(command), "deny", command);
  const tested = project({ test: "make prueba", branch: "feat/fix-commit-msg" });
  const d = chat(tested);
  commit(tested, "a.py");
  for (const command of ['bash -c "git push"', "git log --grep commit; git push", "git push origin feat/fix-commit-msg"]) assert.equal(d.decide(command), "deny", command);
  for (const command of ['git commit --allow-empty -m "docs: y" && git push', 'git push && git commit --allow-empty -m "docs: y"'])
    assert.equal(d.decide(command), "deny", "un commit sin código no sustituye al recibo: " + command);
});

test("saltar los hooks: también con la opción abreviada", () => {
  const c = chat();
  for (const command of ['git commit --no-verif -m "docs: algo"', "git push --no-veri"]) assert.equal(c.decide(command), "deny", command);
});

test("antes de subir: se revisan todos los push y solo cuentan los commits anteriores", () => {
  const clean = project();
  const dir = project();
  const c = chat(dir, { env: still() });
  write(dir, "notas.txt", "cambiado\n");
  assert.equal(c.decide(`git -C "${clean.replaceAll("\\", "/")}" push && git push`), "deny");
  assert.equal(c.decide('git push && git commit -am "docs: y"'), "deny");
  assert.equal(c.decide('git commit -am "docs: y" && git push'), "ask");
});

test("irreversible: publicar abreviado o con el ensayo apagado también pregunta", () => {
  const c = chat();
  for (const command of ["npm pub", "npm publish --dry-run false", "kubectl apply -f a.yml --dry-run none"]) assert.equal(c.decide(command), "ask", command);
  for (const command of ["npm publish --dry-run", "npm publish --dry-run true"]) assert.equal(c.bash(command), undefined, command);
});

test("irreversible: descartar por patrón, guardados, borrados forzados y carpetas de trabajo con cambios", () => {
  const dir = project();
  const c = chat(dir);
  const other = path.join(temp("aps-wt-"), "w").replaceAll("\\", "/");
  git(dir, "worktree", "add", "-q", "-b", "feat/otra", other);
  const commands = ["git checkout '*.txt'", "git checkout :/", "git rm -f notas.txt", "git checkout-index -f -a", `git worktree remove --force "${other}"`, "git stash clear", "git stash drop"];
  for (const command of commands) assert.equal(c.bash(command), undefined, "sin nada que perder: " + command);
  write(dir, "notas.txt", "guardado\n");
  git(dir, "stash");
  write(dir, "notas.txt", "cambiado\n");
  write(other, "nuevo.txt", "x\n");
  for (const command of commands) assert.equal(c.decide(command), "ask", command);
  for (const command of ["git rm --cached -f notas.txt", "git stash list", "git stash", "git worktree list"]) assert.equal(c.bash(command), undefined, command);
});

test("irreversible en Codex: cada orden necesita su propia regla", () => {
  const dir = project();
  write(dir, ".codex/rules/git.rules", fs.readFileSync(RULES, "utf8"));
  const c = chat(dir, { extra: { turn_id: "t1", prompt_id: undefined } });
  assert.equal(c.bash("npm publish"), undefined, "lo pregunta la regla de Codex");
  for (const command of ["npm publish; yarn publish", "npm publish && bash -c 'npm publish'"]) assert.equal(c.decide(command), "deny", command);
});

test("CI: detrás del push solo se admiten tuberías", () => {
  for (const command of ["git push | tail -1; cat notas.txt", "git push | tail -1 && cat notas.txt", "git push | head -2 & cat notas.txt"]) assert.equal(fixing().c.decide(command), "ask", command);
  assert.equal(fixing().c.bash("git push | tail -3 | head -1"), undefined);
});

test("el recordatorio del cierre dice que responder una pregunta va sin estado", () => {
  const c = chat(project());
  assert.match(c.say("arregla el envío").hookSpecificOutput.additionalContext, /Responder una pregunta no es un cierre[^.]*sin estado/);
});

test("al pedir trabajo, recuerda una vez la regla de subir al terminar, solo donde habrá un diálogo", () => {
  const RULE = "- **Subir:** terminado, el asistente ejecuta `git push` tal cual y abre la solicitud en el mismo turno. El diálogo es la única pregunta.\n";
  const ruled = () => {
    const dir = project();
    write(dir, "docs/guidelines/git.md", RULE);
    return dir;
  };
  const said = (dir, prompt, extra) => chat(dir, { extra }).say(prompt)?.hookSpecificOutput.additionalContext || "";

  const c = chat(ruled());
  const first = c.say("añade una función que reste")?.hookSpecificOutput.additionalContext || "";
  assert.match(first, /git push[\s\S]*diálogo[\s\S]*a medias/);
  assert.equal(c.say("y otra que multiplique"), null, "una vez por sesión");

  assert.equal(said(ruled(), "¿qué hace el proyecto?"), "", "una pregunta no es un pedido de trabajo");
  assert.equal(said(ruled(), "/aps:audit"), "");
  assert.doesNotMatch(said(ruled(), "añade restar", { permission_mode: "bypassPermissions" }), /git push/);
  assert.doesNotMatch(said(ruled(), "añade restar", { permission_mode: "plan" }), /git push/);
  assert.doesNotMatch(said(ruled(), "añade restar", { turn_id: "t1", prompt_id: undefined }), /git push/, "Codex ya tiene su regla");
  assert.doesNotMatch(said(project(), "añade restar"), /git push/, "sin la regla escrita en el proyecto no se la atribuye");
});

test("antes de subir: sin tiempo para revisar otra carpeta, la orden no pasa sin revisar", () => {
  const two = (dir) => `git -C "${dir.replaceAll("\\", "/")}" push && git push`;
  const [other, dir] = [project(), project()];
  assert.equal(chat(dir).decide(two(other)), "ask", "con tiempo, se revisan las dos");
  // Su registro de errores va aparte: este corte es a propósito.
  const logs = fs.mkdtempSync(path.join(os.tmpdir(), "aps-registro-"));
  const quiet = { APS_PUSH_MS: "0", TEMP: logs, TMP: logs, TMPDIR: logs };
  const slow = chat(dir, { env: quiet });
  assert.match(slow.reason(two(other)), /no pudo comprobar/);
  assert.equal(slow.decide(two(other)), "ask");
  assert.equal(chat(dir, { env: quiet, extra: { turn_id: "t1", prompt_id: undefined } }).decide(two(other)), "deny");
  assert.doesNotMatch(slow.reason("git push"), /no pudo comprobar/, "una sola carpeta no gasta el presupuesto");
});

test("al pedir trabajo, recuerda una vez que el cierre empieza por su estado, también donde no hay diálogo", () => {
  const { LANGUAGES } = require("../../scripts/lib/language");
  const states = LANGUAGES.es.states.split("|").join(", ");
  const said = (prompt, extra, dir = project()) => chat(dir, { extra }).say(prompt)?.hookSpecificOutput.additionalContext || "";
  const check = new RegExp(`${states}[\\s\\S]*sin probar[\\s\\S]*Comprobar[\\s\\S]*Bloqueado[\\s\\S]*última línea`);
  const ask = "Cambiaste el envío y no se probó. Escribe tu respuesta de cierre.";
  for (const extra of [{}, { permission_mode: "bypassPermissions" }, { permission_mode: "plan" }, { turn_id: "t1", prompt_id: undefined }]) {
    assert.match(said(ask, extra), check, JSON.stringify(extra));
    assert.doesNotMatch(said(ask, extra), /git push/);
  }
  const c = chat();
  assert.match(c.say("arregla el envío")?.hookSpecificOutput.additionalContext || "", check);
  assert.equal(c.say("y el otro"), null, "una vez por sesión");
  assert.equal(said("¿qué hace el proyecto?", {}), "");
  assert.equal(said("/aps:audit", {}), "");
  assert.equal(said("arregla el envío", {}, temp("aps-sin-estandar-")), "");
});
