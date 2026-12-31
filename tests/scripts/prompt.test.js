// Pruebas de /aps:prompt en los filtros: solo lee, sigue en lectura mientras pregunta, entrega un prompt en un bloque de
// código sin que su contenido cuente como preguntas ni formato, y no lee archivos con secretos.
// Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { loadState } = require("../../scripts/lib/hook");

const HOOKS = path.resolve(__dirname, "..", "..", "scripts", "hooks");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project({ standard = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-prompt-"));
  temps.push(dir);
  if (standard) fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  fs.mkdirSync(path.join(dir, "config"));
  for (const file of [".env", ".env.example", "config/secrets.yaml", "src.js"]) fs.writeFileSync(path.join(dir, file), "CLAVE=valor\n");
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  return dir;
}

function run(hook, data) {
  const result = spawnSync(process.execPath, [path.join(HOOKS, `${hook}.js`)], { input: JSON.stringify(data), encoding: "utf8" });
  return result.stdout ? JSON.parse(result.stdout) : null;
}

let sessions = 0;
const session = () => `prompt-${process.pid}-${++sessions}`;

// Una conversación: el mensaje de la persona, lo que respondió el asistente antes y el hook de cierre.
function start(command = "/aps:prompt quiero avisos por SMS", options) {
  const [id, dir] = [session(), project(options)];
  const file = path.join(dir, "transcript.jsonl");
  const say = (prompt, previous = "") => {
    fs.writeFileSync(file, `${JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: previous }] } })}\n`);
    run("prompt", { session_id: id, cwd: dir, prompt, transcript_path: file });
  };
  say(command);
  const decide = (hook, tool_name, tool_input) => run(hook, { session_id: id, cwd: dir, tool_name, tool_input })?.hookSpecificOutput?.permissionDecision || "allow";
  return {
    id,
    dir,
    say,
    stop: (text, extra = {}) => run("stop", { session_id: id, cwd: dir, last_assistant_message: text, ...extra }),
    bash: (line) => decide("pre-tool", "Bash", { command: line }),
    write: (name) => decide("pre-tool", "Write", { file_path: path.join(dir, name), content: "x" }),
    read: (name) => decide("read", "Read", { file_path: path.join(dir, name) }),
    grep: (input) => decide("read", "Grep", { pattern: "CLAVE", ...input }),
    reading: () => decide("pre-tool", "Bash", { command: "git commit -m x" }) === "deny" && decide("pre-tool", "Write", { file_path: path.join(dir, "src.js"), content: "x" }) === "deny",
  };
}

const PROMPT = [
  "Ya hay recordatorios por correo; esto los amplía.",
  "",
  "````markdown",
  "## Objetivo",
  "# Contexto",
  "**Alcance del cambio**",
  "```js",
  "// ¿por qué?",
  "```",
  "¿Qué queda fuera?",
  "",
  "¿Y los emojis \u{1F600}?",
  "**Pendiente**",
  "````",
].join("\n");

test("/aps:prompt con texto libre solo lee: ni edita, ni escribe por la terminal, ni confirma", () => {
  for (const options of [{}, { standard: false }]) {
    for (const command of ["/aps:prompt quiero avisos por SMS", "$aps:prompt\narregla el login"]) {
      const t = start(command, options);
      assert.equal(t.write("src.js"), "deny");
      assert.equal(t.bash("echo x > nota.txt"), "deny");
      assert.equal(t.bash("git commit -m x"), "deny");
      assert.equal(t.bash("git status"), "allow");
    }
  }
});

test("con una pregunta pendiente, la respuesta sigue en lectura, también si empieza por una ruta", () => {
  for (const answer of ["el primero", "/api/pagos y el listado", "/src/notify/sms.js"]) {
    const t = start();
    t.say(answer, "¿Qué parte quieres cambiar?");
    assert.equal(t.reading(), true, answer);
  }
});

test("una pregunta con sus opciones debajo sigue pendiente", () => {
  const t = start();
  t.say("la b", "¿Cuál de estas?\n\n- a: solo el aviso\n- b: aviso y registro");
  assert.equal(t.reading(), true);
});

test("sin pregunta pendiente, el mensaje siguiente cierra el comando; otra orden también", () => {
  const t = start();
  t.say("ahora impleméntalo", "Listo.\n\n```text\nObjetivo: x\n```");
  assert.equal(t.reading(), false);
  for (const other of ["/clear", "/plugin:comando algo"]) {
    const u = start();
    u.say(other, "¿Qué parte?");
    assert.equal(u.reading(), false, other);
  }
});

test("un '?' dentro del bloque entregado no deja el comando abierto, con transcripción o sin ella", () => {
  for (const delivery of [PROMPT, "```text\n¿Seguro?\n```", "~~~\nx\n\n¿Seguro?\n~~~", `\`\`\`\`\n${"a ".repeat(3000)}\n\`\`\`\n¿Seguro?\n\`\`\`\`\``]) {
    const t = start();
    t.say("implementa", delivery);
    assert.equal(t.reading(), false, delivery.slice(0, 20));
    // Codex: sin transcripción, lo que recordó el hook de cierre.
    const c = start();
    c.stop(delivery);
    run("prompt", { session_id: c.id, cwd: c.dir, prompt: "implementa" });
    assert.equal(c.reading(), false, delivery.slice(0, 20));
  }
});

test("la entrega con títulos, # y bloques anidados dentro de una valla larga o ~~~ pasa sin reescritura ni estado", () => {
  for (const delivery of [PROMPT, PROMPT.replaceAll("````", "~~~~"), "~~~text\n```\n# Título\n¿a?\n¿b?\n```\n~~~", "  ```\n# Título\n  ```"]) {
    assert.equal(start().stop(delivery), null, delivery.slice(0, 40));
  }
});

test("fuera del bloque entregado, el formato es guía y no deja nota", () => {
  for (const delivery of ["\u{1F600} Aquí va.\n\n```\nx\n```", "# Prompt\n\n```\nx\n```", "```\nx\n```\n\n¿Vale?\n¿Sigo?"]) {
    const t = start();
    t.stop(delivery);
    assert.equal(loadState(t.id).notes, undefined, delivery);
  }
});

test("durante /aps:prompt no se leen archivos con secretos, por Read, Grep ni terminal", () => {
  for (const options of [{}, { standard: false }]) {
    const t = start(undefined, options);
    assert.equal(t.read(".env"), "deny");
    assert.equal(t.read("config/secrets.yaml"), "deny");
    assert.equal(t.read(".env.example"), "allow");
    assert.equal(t.read("src.js"), "allow");
    assert.equal(t.grep({ path: path.join(t.dir, ".env") }), "deny");
    for (const glob of [".env*", "**/*.pem", "{src.js,.env.local}"]) assert.equal(t.grep({ glob }), "deny", glob);
    for (const glob of ["*.js", ".env.example", "*.{json,yaml}"]) assert.equal(t.grep({ glob }), "allow", glob);
    for (const line of [
      "cat .env",
      "head -n 2 ./.env",
      "Get-Content .\\.env",
      "cd config && cat secrets.yaml",
      "grep CLAVE config/secrets.yaml",
      "git show HEAD:.env",
      "x=$(<.env)",
      "python -c \"print(open('.env').read())\"",
      "cat .env*",
      'cat "$DIR/.env"',
    ])
      assert.equal(t.bash(line), "deny", line);
    for (const line of ["cat .env.example", "cat src.js", 'grep -rn "item.key" src.js']) assert.equal(t.bash(line), "allow", line);
  }
});

test("fuera del comando, y en los demás comandos de lectura, leer un .env no cambia", () => {
  for (const command of ["arregla el login", "/aps:audit", "/aps:check"]) {
    const t = start(command);
    assert.equal(t.read(".env"), "allow", command);
    assert.equal(t.grep({ glob: ".env*" }), "allow", command);
    assert.equal(t.bash("cat .env"), "allow", command);
  }
});

test("el motivo de /aps:audit y el de los demás comandos de lectura no se mezclan", () => {
  const reason = (t) => run("pre-tool", { session_id: t.id, cwd: t.dir, tool_name: "Write", tool_input: { file_path: path.join(t.dir, "src.js") } }).hookSpecificOutput.permissionDecisionReason;
  assert.match(reason(start("/aps:audit")), /issues/);
  assert.doesNotMatch(reason(start()), /audit/);
});

test("otro comando de lectura sigue igual: cierra sin pregunta y mira solo el último párrafo", () => {
  const t = start("/aps:check");
  t.say("sigue", "¿Cuál?\n\nHecho.");
  assert.equal(t.reading(), false);
});

// Un proyecto con archivos secretos en varios sitios; `ignored`, con ellos en .gitignore.
function secrets({ ignored = false } = {}) {
  const t = start();
  for (const file of [".env.local", "my dir/.env", "src/a.js"]) {
    fs.mkdirSync(path.dirname(path.join(t.dir, file)), { recursive: true });
    fs.writeFileSync(path.join(t.dir, file), "CLAVE=valor\n");
  }
  if (ignored) fs.writeFileSync(path.join(t.dir, ".gitignore"), ".env\n.env.local\nsecrets.yaml\n");
  return t;
}
const each = (decide, expected, cases) => {
  for (const one of cases) assert.equal(decide(one), expected, JSON.stringify(one));
};

test("comillas, comodines y llaves se leen como los lee la terminal", () => {
  const t = secrets({ ignored: true });
  each(t.bash, "deny", ["cat .env.*", "cat .en*", 'cat .e""nv', "cat .env{,.local}", 'cat "my dir/.env"', "cat my\\ dir/.env", "cat */.env", "cat * .*", "cat config/*", "bash -c 'cat .en?'"]);
  each(t.bash, "allow", ["cat *.js", "cat src/*", "cat .env.ex*", "cat *"]);
});

test("una búsqueda recursiva que alcanza un archivo secreto se niega y dice cómo acotarla", () => {
  const t = secrets();
  each(t.bash, "deny", ["grep -r CLAVE .", "grep -R CLAVE", "grep -r foo . --exclude=.env", "rg CLAVE", "find . -type f -exec cat {} +", "find . -type f | xargs cat", 'sh -c "grep -r x ."']);
  each(t.bash, "allow", [
    "grep -r CLAVE src",
    "rg CLAVE src",
    "grep -rl CLAVE .",
    "grep -r CLAVE . --include=*.js",
    'grep -r CLAVE . --exclude=".env*" --exclude=secrets.yaml',
    "find . -name '*.js' | xargs cat",
    "git log --oneline | grep .env",
  ]);
  const i = secrets({ ignored: true });
  each(i.bash, "deny", ["grep -r CLAVE .", "rg --hidden --no-ignore CLAVE", "rg -g '.env*' CLAVE"]);
  each(i.bash, "allow", ["rg CLAVE", "rg --hidden CLAVE", "git grep -n CLAVE", 'git grep -n CLAVE -- . ":!.env"']);
});

test("volcar el entorno se niega; usarlo o preguntar por una orden, no", () => {
  const t = secrets();
  each(t.bash, "deny", ["printenv", "env", "env | grep KEY", "set", "export -p", "Get-ChildItem env:", "gci env:\\*"]);
  each(t.bash, "allow", ["set -e; git status", "env LANG=C git status", "printenv HOME"]);
});

test("nombrar un .env sin leer su contenido pasa", () => {
  const t = secrets();
  each(t.bash, "allow", [
    'grep -rn ".env" src',
    "grep -n -e .env src/a.js",
    "git check-ignore .env",
    "git check-ignore -v .env",
    "git ls-files .env",
    "ls -a .env",
    "test -f .env",
    "Test-Path .env",
    'echo "copia .env.example a .env"',
    "grep -r CLAVE src --exclude=.env",
  ]);
  each(t.bash, "deny", ["echo .env | xargs cat", 'echo "$(cat .env)"', "grep -f .env src/a.js", "ls -a | xargs cat", "ls --all | xargs cat", "Get-ChildItem | Get-Content"]);
});

test("Grep: se niega si puede devolver el contenido de un secreto", () => {
  const t = secrets();
  const content = { output_mode: "content" };
  each(t.grep, "deny", [
    content,
    { ...content, path: t.dir },
    { ...content, path: path.join(t.dir, "my dir") },
    { ...content, glob: ".env.*" },
    { ...content, glob: ".en*" },
    { ...content, type: "yaml" },
  ]);
  each(t.grep, "allow", [{ glob: ".en*" }, {}, { ...content, path: path.join(t.dir, "src") }, { ...content, glob: "*.js" }, { ...content, type: "js" }]);
  const i = secrets({ ignored: true });
  each(i.grep, "allow", [content, { ...content, path: i.dir }]);
  each(i.grep, "deny", [
    { ...content, glob: ".env.*" },
    { ...content, path: path.join(i.dir, "my dir/.env") },
  ]);
});

test("una valla sin cierre válido no oculta nada", () => {
  const { outsideFences } = require("../../scripts/lib/hook");
  for (const text of ["```js\na\n```js\n**Pendiente**", "1. x\n   ```\n   a\n    ```\n**Pendiente**", "~~~\n**Pendiente**"]) assert.ok(outsideFences(text).includes("**Pendiente**"), text);
  assert.deepEqual(outsideFences("````\n```\n**Pendiente**"), ["````", "```", "**Pendiente**"]);
  assert.deepEqual(outsideFences("```\nx\n```\ny\n```\nz"), ["y", "```", "z"]);
});
