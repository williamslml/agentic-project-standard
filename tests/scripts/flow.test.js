// El flujo sin interrupciones de más (ADR 0021): qué pregunta, qué solo avisa y qué deja pasar. Uso: node --test tests/scripts

const { test: declare } = require("node:test");
const mine = require("./helpers/shard")(__filename, 3);
const test = (...args) => mine() && declare(...args);
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { loadState } = require("../../scripts/lib/hook");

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
const git = (dir, ...args) => execFileSync("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, stdio: "pipe" });
function project(branch = "feat/prueba") {
  const dir = temp("aps-flujo-");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  git(dir, "init", "-q", "-b", branch);
  git(dir, "commit", "-q", "--allow-empty", "-m", "chore: inicio");
  return dir;
}
function run(hook, data) {
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${hook}.js`)], {
    input: JSON.stringify(data),
    encoding: "utf8",
    env: { ...process.env, APS_LANG: "es", TMPDIR: os.tmpdir() },
  }).stdout;
  return out ? JSON.parse(out) : null;
}
let sessions = 0;
function chat(dir = project(), extra = {}) {
  const session_id = `flujo-${process.pid}-${++sessions}`;
  const base = { session_id, cwd: dir, prompt_id: "p1", ...extra };
  let calls = 0;
  const say = (prompt, answered) => {
    let transcript_path = null;
    if (answered) {
      transcript_path = path.join(temp("aps-t-"), "t.jsonl");
      fs.writeFileSync(transcript_path, `${JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: answered }] } })}\n`);
    }
    return run("prompt", { ...base, prompt, transcript_path })?.hookSpecificOutput?.additionalContext || "";
  };
  const tool = (tool_name, tool_input, more = {}) => run("pre-tool", { ...base, tool_name, tool_input, tool_use_id: `u${++calls}`, ...more })?.hookSpecificOutput;
  const bash = (command, more) => tool("Bash", { command }, more);
  const decide = (command, more) => bash(command, more)?.permissionDecision;
  const note = (command) => bash(command)?.additionalContext || "";
  // Lo que ocurre si la persona acepta el diálogo: la orden corre y PostToolUse la ve.
  const ran = (command, more = {}) => run("post-tool", { ...base, tool_name: "Bash", tool_input: { command }, tool_response: {}, tool_use_id: `u${calls}`, ...more });
  const stop = (text, more = {}) => run("stop", { ...base, last_assistant_message: text, ...more });
  return { id: session_id, dir, say, tool, bash, decide, note, ran, stop };
}

const PUSH = "git push -u origin feat/prueba";
const PR = 'gh pr create --title "feat: algo" --body "cuerpo"';
const MERGE = 'gh pr merge 72 --squash --delete-branch --subject "feat: algo"';
const pushed = (dir, branch = "feat/prueba") => git(dir, "update-ref", `refs/remotes/origin/${branch}`, "HEAD");

test("commit: sin diálogo y sin respuesta del filtro, también con los permisos saltados", () => {
  const { bash } = chat();
  assert.equal(bash('git commit -m "docs: algo"'), undefined);
  assert.equal(bash('git commit -m "docs: algo"', { permission_mode: "bypassPermissions" }), undefined);
});

test("push: un diálogo que dice que incluye la solicitud; merge: uno que dice qué incluye", () => {
  const { bash } = chat();
  const push = bash(PUSH);
  assert.equal(push.permissionDecision, "ask");
  assert.match(push.permissionDecisionReason, /el push[\s\S]*feat\/prueba[\s\S]*Incluye abrir[\s\S]*sin volver a preguntar/);
  assert.match(bash(MERGE).permissionDecisionReason, /el merge[\s\S]*rama principal[\s\S]*borra/);
  const both = bash(`${PUSH} && ${PR}`);
  assert.equal(both.permissionDecision, "ask");
  assert.match(both.permissionDecisionReason, /el push[\s\S]*abrir la solicitud/);
});

test("solicitud: tras el push aprobado y terminado, en el mismo turno, el filtro no responde nada, y una sola vez", () => {
  for (const push of [PUSH, `${PUSH} 2>&1 | tail -3`, "git push", `git add . ; git status; ${PUSH}`.replace("git add . ; ", "")]) {
    const c = chat();
    assert.equal(c.decide(push), "ask", push);
    pushed(c.dir);
    c.ran(push);
    assert.equal(c.bash(PR), undefined, push);
    assert.equal(c.decide(PR), "ask", "la segunda vez pregunta");
  }
  const heredoc = chat();
  assert.equal(heredoc.decide(PUSH), "ask");
  pushed(heredoc.dir);
  heredoc.ran(PUSH);
  assert.equal(heredoc.bash('gh pr create --title "feat: algo" --body "$(cat <<\'EOF\'\n## Por qué\nx (y)\nEOF\n)" 2>&1'), undefined);
});

test("solicitud: ante la duda, pregunta", () => {
  const after = (push, { remote = true, post = true, between = () => {}, pr = PR, more, extra } = {}) => {
    const c = chat(project(), extra);
    c.bash(push);
    if (remote) pushed(c.dir);
    if (post) c.ran(push);
    between(c);
    return c.decide(pr, more);
  };
  assert.equal(after(PUSH), undefined, "el caso bueno");
  assert.equal(after(PUSH, { post: false }), "ask", "la persona rechazó el push");
  assert.equal(after(PUSH, { remote: false }), "ask", "la referencia remota no apunta al HEAD: la tubería o el ; escondieron el fallo");
  assert.equal(after(PUSH, { between: (c) => git(c.dir, "commit", "-q", "--allow-empty", "-m", "docs: otro") }), "ask", "otro HEAD");
  assert.equal(
    after(PUSH, {
      between: (c) => {
        git(c.dir, "switch", "-q", "-c", "fix/otra-rama");
        pushed(c.dir, "fix/otra-rama");
      },
    }),
    "ask",
    "otra rama",
  );
  assert.equal(after(PUSH, { between: (c) => c.say("abre la solicitud") }), "ask", "otro mensaje");
  assert.equal(after(PUSH, { more: { prompt_id: "p2" } }), "ask", "otro turno");
  assert.equal(after(PUSH, { more: { prompt_id: undefined } }), "ask", "sin turno");
  assert.equal(after(PUSH, { extra: { prompt_id: undefined } }), "ask", "sin turno desde el principio");
  assert.equal(after(PUSH, { more: { agent_id: "a1" } }), "ask", "otro agente");
  assert.equal(after(PUSH, { more: { permission_mode: "bypassPermissions" } }), "deny", "permisos saltados");
  for (const push of [
    "git -C ../otra push",
    "git push --tags",
    "git push origin otra",
    "git push origin --delete feat/prueba",
    "git push origin feat/prueba:main",
    "cd ../otra && git push",
    "git push && git switch main",
    'bash -c "git push"',
  ])
    assert.equal(after(push), "ask", push);
  for (const pr of [`${PR} --head otra`, `${PR} -H otra`, `${PR} -R a/b`, `cd ../otra && ${PR}`, `${PR}; echo x`, 'gh pr create --title "feat: algo" --body "$(git switch main)"'])
    assert.equal(after(PUSH, { pr }), "ask", pr);
});

test("Codex: el commit no pide regla ni diálogo; el push, la solicitud y el merge, igual que antes", () => {
  const dir = project();
  const codex = { turn_id: "t1", prompt_id: undefined };
  const c = chat(dir, codex);
  assert.equal(c.bash('git commit -m "docs: algo"'), undefined);
  assert.equal(c.decide(PUSH), "deny", "sin reglas");
  fs.mkdirSync(path.join(dir, ".codex", "rules"), { recursive: true });
  fs.copyFileSync(RULES, path.join(dir, ".codex", "rules", "git.rules"));
  assert.equal(c.bash(PUSH), undefined);
  pushed(dir);
  c.ran(PUSH);
  assert.equal(c.bash(PR), undefined, "lo pregunta la regla de Codex");
  assert.doesNotMatch(fs.readFileSync(RULES, "utf8"), /"git", "commit"/);
});

test("forma: rama, asunto, título y plantilla avisan y no bloquean", () => {
  const dir = project();
  fs.mkdirSync(path.join(dir, ".github"));
  fs.writeFileSync(path.join(dir, ".github", "pull_request_template.md"), "## Por qué\n");
  const c = chat(dir);
  for (const [command, about] of [
    ["git switch -c arreglos main", /arreglos/],
    ['git commit -m "arreglos varios"', /Conventional Commits/],
    [`git commit -m "docs: ${"a".repeat(70)}"`, /72/],
  ]) {
    const out = c.bash(command);
    assert.equal(out.permissionDecision, undefined, command);
    assert.match(out.additionalContext, about, command);
  }
  const pr = c.bash('gh pr create --title "arreglos" --body "x"');
  assert.equal(pr.permissionDecision, "ask", "solo el diálogo de la solicitud");
  assert.match(pr.additionalContext, /título[\s\S]*plantilla|plantilla[\s\S]*título/);
  assert.match(c.note("gh pr create --fill"), /--fill/);
  // La rama principal, la firma de IA y el asunto del squash siguen bloqueando.
  assert.equal(c.decide('git commit -m "docs: algo" -m "Co-Authored-By: Claude <noreply@anthropic.com>"'), "deny");
  assert.equal(c.decide('gh pr merge 3 --squash --delete-branch --subject "arreglos"'), "deny");
});

test("forma: una plantilla que no se puede leer no rompe el filtro", () => {
  const dir = project();
  fs.mkdirSync(path.join(dir, ".github", "pull_request_template.md"), { recursive: true });
  const out = chat(dir).bash(PR);
  assert.equal(out.permissionDecision, "ask");
  assert.doesNotMatch(out.permissionDecisionReason, /no pudo comprobar/);
});

test("documentos: un fallo de forma es una nota, no un bloqueo", () => {
  const c = chat();
  fs.writeFileSync(path.join(c.dir, "README.md"), "# App\n\nPor definir.\n");
  const out = run("post-tool", { session_id: "doc", cwd: c.dir, tool_name: "Write", tool_input: { file_path: path.join(c.dir, "README.md") } });
  assert.equal(out.decision, undefined);
  assert.match(out.hookSpecificOutput.additionalContext, /Por definir/);
});

test("respuesta: en el trabajo normal no se reescribe; la nota llega con el siguiente mensaje, una vez", () => {
  const c = chat();
  c.say("arregla el login");
  assert.equal(c.stop("Listo.\n\n**Cambios**\n- algo"), null);
  const first = c.say("gracias");
  assert.match(first, /estado en texto plano/);
  assert.match(first, /no la repitas/);
  assert.equal(c.say("y ahora"), "");
});

test("respuesta: el formato es guía: un título propio, un emoji, dos preguntas o un encabezado no dejan nota", () => {
  const free = "## Cómo quedó\n\n**1. Lo que hice hoy**\n- Listo \u{1F600}\n\n¿Sigo?\n¿Y el push?";
  for (const [prompt, text] of [
    ["arregla el login", `Completado: listo.\n\n${free}`],
    ["/aps:audit", `Cumple 6 de 8 puntos.\n\n${free}`],
    ["/aps:check", free],
  ]) {
    const c = chat();
    c.say(prompt);
    assert.equal(c.stop(text), null, prompt);
    assert.equal(loadState(c.id).notes, undefined, prompt);
  }
});

test("respuesta: un Completado falso avisa a la persona sin reescribir", () => {
  const c = chat();
  c.say("arregla el login");
  const out = c.stop("Completado: listo.\n\n**Pendiente**\n- algo");
  assert.equal(out.decision, undefined);
  assert.match(out.systemMessage, /no está completado[\s\S]*Pendiente[\s\S]*pide/i);
  assert.match(c.say("vale"), /Bloqueado/);
});

test("respuesta: en un comando /aps: tampoco se reescribe; los fallos llegan con el siguiente mensaje", () => {
  const c = chat();
  c.say("/aps:audit");
  assert.equal(c.stop("El informe.\n\n**README.md**\n- algo"), null);
  assert.match(c.say("gracias"), /puntuación/);
  c.say("/aps:init");
  assert.match(c.stop("Completado: listo.\n\n**Pendiente**\n- algo").systemMessage, /no está completado/);
});

test("plan: si la pregunta no queda al final se pide solo la pregunta, y el plan no se pierde", () => {
  const c = chat();
  c.say("/aps:init");
  const out = c.stop("Propuesta: organizo x.\n\n**Herramientas**\n- ESLint.\n\n¿Lo aplico?\n\nQuedo atento.");
  assert.equal(out.decision, "block");
  assert.match(out.reason, /solo la pregunta[\s\S]*no repitas el plan/);
  assert.equal(c.stop("¿Lo aplico?", { stop_hook_active: true }), null);
  c.say("sí", "¿Lo aplico?");
  const state = loadState(c.id);
  assert.equal(state.step, "aplicar");
  assert.match(state.prevAssistant, /ESLint[\s\S]*¿Lo aplico\?/);
  assert.equal(state.notes, undefined);
});

test("plan: lo demás que se vio en ese plan no se pierde al pedir la pregunta", () => {
  const c = chat();
  c.say("/aps:init");
  c.stop("**Propuesta:** organizo x.\n\n**Herramientas**\n- ESLint.\n\n¿Lo aplico?\n\nQuedo atento.");
  assert.match(loadState(c.id).notes.join(" "), /sin negrita/);
});

test("README: las reglas se entregan una vez por sesión", () => {
  const c = chat();
  const edit = () => {
    const out = c.tool("Edit", { file_path: path.join(c.dir, "README.md") });
    assert.equal(out?.permissionDecision, undefined);
    return out?.additionalContext;
  };
  c.say("agrega al README que los registros salen en color");
  assert.match(edit(), /Reglas del README/);
  c.say("sí", "Así quedaría. ¿Lo escribo?");
  assert.equal(edit(), undefined);
  c.say("y ahora documenta los filtros en el README");
  assert.equal(edit(), undefined);
});

test("dependencias y preferencias: el diálogo es la única aprobación", () => {
  const c = chat();
  const dependency = c.bash("npm install lodash");
  assert.equal(dependency.permissionDecision, "ask");
  assert.match(dependency.permissionDecisionReason, /única aprobación/);
  fs.mkdirSync(path.join(c.dir, "docs"));
  fs.writeFileSync(path.join(c.dir, "docs", "preferences.md"), "# Preferencias\n");
  const preference = c.tool("Write", { file_path: path.join(c.dir, "docs", "preferences.md"), content: "x\n" });
  assert.match(preference.permissionDecisionReason, /única aprobación/);
});

test("plan y lectura de /aps:: leer no se bloquea, ni escribir en la carpeta temporal", () => {
  const c = chat();
  c.say("/aps:init");
  const outside = temp("aps-descarga-").replace(/\\/g, "/");
  for (const command of [
    "git stash list",
    "git stash show -p",
    "git log --format='%h -> %s'",
    "grep -E 'rm |mv ' notas.txt",
    'rg "git push|rm " docs',
    "cp --help",
    "ls # luego rm -rf x",
    `mkdir -p ${outside}/a`,
    `git clone --depth 1 https://github.com/a/b "${outside}/b"`,
    `curl -s https://x.test > "${outside}/x.json"`,
    'echo x > "$TMPDIR/x.txt"',
    `cd ${outside} && echo x > NOTAS.md && rm NOTAS.md`,
  ])
    assert.equal(c.decide(command), undefined, command);
  assert.equal(c.tool("Write", { file_path: path.join(outside, "x.md"), content: "x" }), undefined);
  for (const command of [
    "git stash",
    "git stash pop",
    "rm -rf docs",
    "cp --help x y",
    "echo 'x' > notas.txt",
    "echo 'rm x' | sh",
    'bash -c "cat a; rm b"',
    "git -c alias.x='!f() { rm a; }; f' x",
    `rm -rf ${outside}/../x`,
    `mv notas.txt ${outside}/x`,
    `cp ${outside}/x notas.txt`,
    `cd ${outside} ; cd - ; echo x > NOTAS.md`,
    `cd ${outside}-no-existe; echo x > NOTAS.md`,
    `(cd ${outside}) && echo x > NOTAS.md`,
    'TMPDIR=.; echo x > "$TMPDIR/x"',
    "echo $'a\\'b'; rm x; echo 'y'",
  ])
    assert.equal(c.decide(command) || command, "deny");
  const state = path.join(os.tmpdir(), "aps-hooks", "x.json");
  assert.equal(c.tool("Write", { file_path: state, content: "{}" }).permissionDecision, "deny", "el estado de los filtros no");
});

test("commit: la rama es la del sitio donde corre, con -C o con cd", () => {
  const main = project("main");
  const work = project("feat/prueba");
  const to = work.replace(/\\/g, "/");
  const back = main.replace(/\\/g, "/");
  const commit = 'commit -m "docs: algo"';
  const onMain = chat(main);
  for (const command of [`git -C ${to} ${commit}`, `cd ${to} && git ${commit}`, `cd "${to}"; git ${commit}`, `cd ${to}\ngit ${commit}`]) assert.equal(onMain.decide(command), undefined, command);
  for (const command of [`git ${commit}`, `cd ${to}-no-existe; git ${commit}`, `(cd ${to}) && git ${commit}`, `echo "cd ${to}"; git ${commit}`]) assert.equal(onMain.decide(command), "deny", command);
  const onWork = chat(work);
  for (const command of [`git -C ${back} ${commit}`, `cd ${back} && git ${commit}`]) assert.equal(onWork.decide(command), "deny", command);
});

test("archivos: una ruta relativa tras cd se resuelve allí", () => {
  const c = chat();
  const outside = temp("aps-fuera-").replace(/\\/g, "/");
  fs.mkdirSync(path.join(c.dir, "docs"));
  fs.writeFileSync(path.join(c.dir, "docs", "preferences.md"), "# Preferencias\n");
  assert.equal(c.decide(`cd ${outside} && echo x > docs/preferences.md`), undefined);
  assert.equal(c.decide("echo x > docs/preferences.md"), "deny");
});

test("push: nombrarlo en un comentario o en un texto que se escribe no abre el diálogo", () => {
  const c = chat();
  for (const command of ["# luego git push\nls", "ls # después: gh pr merge 3", 'echo "luego haz git push"', "Write-Host 'git push queda pendiente'"])
    assert.equal(c.bash(command), undefined, command);
  for (const command of ['echo "git push" | bash', 'echo "$(git push)"', "# nota\ngit push", 'echo "cd x && git push" | xargs -I{} sh -c {}']) assert.equal(c.decide(command) || command, "ask");
});

test("bloqueos: dicen cómo salir con una orden para copiar, y sin diálogo no hablan de él", () => {
  const c = chat();
  assert.match(c.bash("git add .").permissionDecisionReason, /git add <ruta>/);
  assert.match(c.bash("git push --force").permissionDecisionReason, /git pull --rebase/);
  assert.match(c.bash('git commit --no-verify -m "docs: algo"').permissionDecisionReason, /sin --no-verify/);
  assert.match(c.bash("git push --force # aps:exception").permissionDecisionReason, /el push[\s\S]*Apruebas saltarte una regla/);
  const codex = chat(project(), { turn_id: "t1", prompt_id: undefined }).bash("npm install lodash");
  assert.doesNotMatch(codex.permissionDecisionReason, /diálogo es la única/);
  assert.match(codex.permissionDecisionReason, /npm install lodash[\s\S]*dependencies\.md/);
  assert.equal(c.say("/aps:init"), "");
  assert.equal(c.decide("cp -rt . /tmp/aps-x"), "deny");
});

test("auditoría: un # que no es comentario no esconde la orden", () => {
  const c = chat();
  for (const command of [
    "echo ${x:- #}; git push origin main",
    "echo ${x:- #}; git push --force origin main",
    "echo ${x:- #}; gh pr merge 3 --merge",
    "echo ${x:- #}; git add -A",
    "echo ${x:- #}; git commit --no-verify -m 'docs: x'",
  ])
    assert.ok(["ask", "deny"].includes(c.decide(command)), command);
  assert.ok(["ask", "deny"].includes(c.tool("PowerShell", { command: "<# n #> git push --force" })?.permissionDecision));
  assert.equal(chat(project("main")).decide("echo ${x:- #}; git commit -m 'docs: x'"), "deny");
  const plan = chat();
  plan.say("/aps:init");
  for (const command of ["echo ${x:- #}; rm AGENTS.md", "grep x a # it's\nrm AGENTS.md 'b'", "<# n #> rm AGENTS.md"]) assert.equal(plan.decide(command), "deny", command);
});

test("auditoría: la solicitud solo pasa sin diálogo con opciones conocidas", () => {
  const after = (pr) => {
    const c = chat();
    c.bash(PUSH);
    pushed(c.dir);
    c.ran(PUSH);
    return c.decide(pr);
  };
  for (const option of [
    '"--repo" evil/repo',
    '"--head" otra',
    "'--head=otra'",
    "-dH otra",
    "-dRevil/repo",
    "-fR evil/repo",
    "--head otra",
    "--base otra",
    "-B otra",
    '--body -t "--repo" evil/repo',
    "otra",
  ])
    assert.equal(after(`${PR} ${option}`), "ask", option);
  for (const command of [
    'gh pr create --base main --head feat/prueba --title "feat: algo" --body "x"',
    `${PR} -B master -H feat/prueba --draft`,
    `${PR} --base=main "--head=feat/prueba"`,
    "gh pr create -t 'feat: algo' -F cuerpo.md --label docs",
  ])
    assert.equal(after(command), undefined, command);
});

test("auditoría: un cd que puede no ejecutarse también cuenta la carpeta de la sesión", () => {
  const main = project("main").replace(/\\/g, "/");
  const work = project("feat/prueba").replace(/\\/g, "/");
  const commit = 'git commit -m "docs: algo"';
  for (const command of [`false && cd ${work}; ${commit}`, `test -d nope && cd ${work}\n${commit}`, `if false; then\ncd ${work}\nfi\n${commit}`, `true # don't\ncd ${work} # '\n${commit} && false`])
    assert.equal(chat(main).decide(command), "deny", command);
  for (const command of [`false && cd ${main}; ${commit}`, `cd ${main} || exit 1; ${commit}`, `git -C ${work} --git-dir=${main}/.git commit -m "docs: algo"`, `GIT_DIR=${main}/.git ${commit}`])
    assert.equal(chat(work).decide(command), "deny", command);
  const outside = temp("aps-fuera-").replace(/\\/g, "/");
  const plan = chat();
  plan.say("/aps:init");
  for (const command of [
    `false && cd ${outside}; rm AGENTS.md`,
    `cd ${outside}\necho # '\ncd ${plan.dir.replace(/\\/g, "/")} # '\nrm AGENTS.md`,
    `<#\ncd ${outside}\n#>\nrm AGENTS.md`,
    `rm ${outside}/.\\./.\\./a`,
    `rm ${outside}/.""./.""./a`,
    `rm ${outside}/.[.]/a`,
  ])
    assert.equal(plan.decide(command), "deny", command);
  const c = chat();
  fs.mkdirSync(path.join(c.dir, "docs"));
  fs.writeFileSync(path.join(c.dir, "docs", "preferences.md"), "# Preferencias\n");
  assert.equal(c.tool("Bash", { command: "false && cd docs; echo x > docs/preferences.md" })?.permissionDecision, "deny", "las preferencias, aunque el cd no corra");
});

test("auditoría: $TMPDIR solo vale si tiene valor y la orden no lo cambia", () => {
  const plan = chat();
  plan.say("/aps:init");
  for (const command of [
    'unset TMPDIR; rm -rf "$TMPDIR/docs"',
    'read TMPDIR; echo x > "$TMPDIR/x"',
    'for TMPDIR in .; do echo x > "$TMPDIR/x"; done',
    'export TMPDIR; rm "$TMPDIR/x"',
    'echo x > "$APS_NO/x"',
  ])
    assert.equal(plan.decide(command), "deny", command);
});

test("auditoría: el diálogo nombra lo que de verdad se sube o se borra", () => {
  const c = chat();
  const reason = (command) => c.bash(command).permissionDecisionReason;
  for (const command of ["git push origin main", "git push origin HEAD:main"]) {
    assert.match(reason(command), /a la rama main del remoto/, command);
    assert.doesNotMatch(reason(command), /Incluye abrir/, command);
  }
  assert.match(reason("git push origin --delete main"), /borrar del remoto la rama main/);
  assert.match(reason("git push origin :main"), /borrar del remoto la rama main/);
  assert.match(reason("git push origin HEAD"), /la rama feat\/prueba[\s\S]*Incluye abrir/);
  assert.doesNotMatch(reason("git push --tags"), /rama feat/);
});

test("auditoría: el ejemplo de rama es un marcador y git add -A se bloquea como antes", () => {
  const c = chat();
  assert.match(c.note("git switch -c arreglos main"), /fix\/<efecto-corto>/);
  assert.equal(c.decide('git commit -m "docs: explica git add -A y --no-verify"'), "deny");
  for (const command of ['git commit -m "$(git add -A ; echo x)"', 'git commit -m "docs: x"; git add -A', 'bash -c "ls && git add -A ; ls"']) assert.equal(c.decide(command), "deny", command);
});

test("auditoría 2: comentarios, heredocs y comillas no esconden lo que antes se detenía", () => {
  const main = project("main").replace(/\\/g, "/");
  const other = project("feat/prueba").replace(/\\/g, "/");
  const commit = 'git commit -m "docs: x"';
  const hidden = [
    (order) => `# git commit -m "\n${order}\n# "`,
    (order) => `<# git commit -m " #>\n${order}\n<# " #>`,
    (order) => `echo '\ngit commit -m "'\n${order}\necho "x"`,
    (order) => `echo "a\ngit commit -m "\n${order}\necho "x"`,
    (order) => `git commit -m x # <<EOF\n${order}\nEOF`,
    (order) => `git commit -m "a@"\n${order}`,
    (order) => `git commit -m "docs: <<EOF"\n${order}\nEOF`,
  ];
  const work = chat();
  for (const wrap of hidden) for (const order of ["git push --force", "git push origin main", "git add -A", "git switch -c develop"]) assert.ok(work.decide(wrap(order)), wrap(order));
  const onMain = chat(project("main"));
  for (const command of [
    `# ; cd ${other}\n${commit}`,
    `true # x && cd ${other}\n${commit}`,
    `false &&\ncd ${other}\n${commit}`,
    `false && # nota\ncd ${other}; ${commit}`,
    `bash <<'A'\ncd ${other}\nA\nbash <<'B'\n${commit}\nB`,
  ])
    assert.equal(onMain.decide(command), "deny", command);
  const plan = chat();
  plan.say("/aps:init");
  const tmp = temp("aps-fuera-").replace(/\\/g, "/");
  for (const command of [`# ; cd ${tmp}\nrm "AGENTS.md"`, `false &&\ncd ${tmp}\nrm AGENTS.md`]) assert.equal(plan.decide(command), "deny", command);
  // El commit escrito como siempre sigue sin diálogo.
  const clean = chat();
  for (const command of [
    commit,
    `git add a.txt && ${commit} 2>&1 | tail -3`,
    "git commit -m \"$(cat <<'EOF'\ndocs: x\n\nit's `git push` # 1\nEOF\n)\"",
    "git commit -F - <<'EOF'\ndocs: x\nEOF",
    `cd ${main}-no && ${commit}`,
  ])
    assert.equal(clean.bash(command), undefined, command);
  assert.equal(clean.tool("PowerShell", { command: "git commit -m @'\ndocs: it's\n'@" }), undefined);
});

test("auditoría 2: un << dentro de un comentario no abre un heredoc, y un mensaje dudoso no tapa --force", () => {
  const work = chat();
  const plan = chat();
  plan.say("/aps:init");
  for (const open of ["# git commit -m \"$(cat <<'EOF'\n", "# <<EOF\n", "ls # <<EOF\n"]) {
    assert.equal(work.decide(`${open}git add -A`), "deny", open);
    assert.equal(work.decide(`${open}git push --force`), "deny", open);
    assert.equal(plan.decide(`${open}rm AGENTS.md`), "deny", open);
  }
  for (const order of ["git push --force", "git commit --no-verify"]) assert.equal(work.decide(`# git commit -m "\n${order}\n# "`), "deny", order);
});

test("auditoría 2: un texto que acaba en @ o nombra << no abre un bloque de texto", () => {
  const work = chat();
  fs.mkdirSync(path.join(work.dir, "docs"));
  fs.writeFileSync(path.join(work.dir, "docs", "preferences.md"), "# Preferencias\n");
  for (const open of ['git commit -m "a@"\n', 'git commit -m "docs: <<EOF"\n'])
    for (const order of ["git push --force", "git add -A", "git switch -c develop", "echo x > docs/preferences.md"]) assert.equal(work.decide(open + order), "deny", open + order);
  assert.equal(work.decide('# git commit -m "\ngit switch -c develop\n# "'), "deny");
  assert.equal(work.bash("git commit -m \"$(cat <<'EOF'\ndocs: x\n\ngit push --force\nEOF\n)\""), undefined);
});
