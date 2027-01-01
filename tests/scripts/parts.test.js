// El registro de partes (references/parts.md): lo leen el validador y todos los comandos, y cada comando tiene su fila en la
// tabla de los hooks. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { parts, findPart } = require("../../scripts/lib/parts");
const { COMMANDS } = require("../../scripts/lib/hook");

const ROOT = path.resolve(__dirname, "..", "..");
const HOOKS = path.join(ROOT, "scripts", "hooks");
const VALIDATE = path.join(ROOT, "scripts", "validate.js");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-parts-"));
  temps.push(dir);
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  return dir;
}
function put(dir, file, text) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
}
const validate = (dir, part) => spawnSync(process.execPath, [VALIDATE, part, dir], { encoding: "utf8", env: { ...process.env, APS_LANG: "es" } });

let sessions = 0;
function hook(name, data) {
  const result = spawnSync(process.execPath, [path.join(HOOKS, `${name}.js`)], { input: JSON.stringify(data), encoding: "utf8" });
  return result.stdout ? JSON.parse(result.stdout) : null;
}
function say(id, dir, prompt, assistantText = "") {
  const transcript = path.join(dir, "transcript.jsonl");
  fs.writeFileSync(transcript, `${JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: assistantText }] } })}\n`);
  hook("prompt", { session_id: id, prompt, transcript_path: transcript });
}
function write(id, dir, file) {
  const out = hook("pre-tool", { session_id: id, cwd: dir, tool_name: "Write", tool_input: { file_path: path.join(dir, file) } });
  return out?.hookSpecificOutput?.permissionDecision || "allow";
}

test("registro: cada parte tiene nombre, ruta y clase, y ningún nombre se repite", () => {
  const all = parts();
  assert.ok(all.length >= 30, `solo ${all.length} partes`);
  const seen = new Set();
  for (const part of all) {
    assert.ok(part.name && part.routes.length && part.kind, JSON.stringify(part));
    for (const name of [part.name, ...part.also]) {
      // Sin tildes ni mayúsculas, como los compara el validador: "raíz" y "raiz" serían el mismo.
      const key = name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      assert.ok(!seen.has(key), `nombre repetido: ${name}`);
      seen.add(key);
    }
  }
});

test("registro: una parte se encuentra por su nombre, por otro de sus nombres o por su archivo, aunque no sea exacto", () => {
  const found = (text) => findPart(text)?.part.name;
  assert.equal(found("readme"), "readme");
  assert.equal(found("README.md"), "readme");
  assert.equal(found("Glosario"), "glosario");
  assert.equal(found("glossary.md"), "glosario");
  assert.equal(found("guía de seguridad"), "seguridad");
  assert.equal(found("docs/guidelines/security.md"), "seguridad");
  assert.equal(found("deploy"), "deploy");
  assert.equal(found("runbooks"), "runbooks");
  assert.equal(found("docs/runbooks"), "runbooks");
  assert.equal(found("contributing"), "comunidad");
  assert.equal(found("raiz"), "raíz");
  assert.equal(found("no existe esta parte"), undefined);
  // El archivo pedido, cuando la parte tiene varios: solo ese.
  assert.deepEqual(findPart("contributing").routes, [".github/CONTRIBUTING.md"]);
  assert.ok(findPart("comunidad").routes.length > 1);
});

test("registro: una ruta manda sobre el nombre del archivo, y nada resuelve fuera del proyecto", () => {
  const found = (text) => {
    const hit = findPart(text);
    return hit ? `${hit.part.name}: ${hit.routes.join(", ")}` : null;
  };
  // Con carpeta, vale la ruta, no el nombre del archivo.
  assert.equal(found("docs/adr/README.md"), "adr: docs/adr/README.md");
  assert.equal(found("docs\\adr\\0001-x.md"), "adr: docs/adr/0001-x.md");
  assert.equal(found("./docs/adr/0001-x.md"), "adr: docs/adr/0001-x.md");
  assert.equal(found("carpeta docs/adr"), "adr: docs/adr/");
  assert.equal(found("docs/README.md"), null);
  assert.equal(found("docs/api"), null);
  assert.equal(found("src/security.md"), null);
  assert.equal(found("guidelines/security.md"), "seguridad: docs/guidelines/security.md");
  // Nombres parecidos de partes distintas.
  assert.equal(found("security.md"), "seguridad: docs/guidelines/security.md");
  assert.equal(found("SECURITY.md"), "comunidad: .github/SECURITY.md");
  assert.equal(found(".github/SECURITY.md"), "comunidad: .github/SECURITY.md");
  assert.equal(found("release"), "release: docs/runbooks/release.md");
  assert.equal(found("release-please"), findPart("versiones") && `release-please: ${findPart("versiones").routes.join(", ")}`);
  assert.equal(found("api"), "api: docs/guidelines/api.md");
  assert.equal(found("openapi.json"), "openapi: docs/api/openapi.json");
  assert.equal(found("AGENTS.md"), "agents: AGENTS.md");
  assert.equal(found("herramientas"), "herramientas: AGENTS.md");
  assert.equal(found("architecture.yml"), "arquitectura-ci: .github/workflows/architecture.yml");
  assert.equal(found("arquitectura"), "arquitectura: docs/architecture.md");
  // El archivo de secretos no es la parte de su ejemplo.
  assert.equal(found(".env"), null);
  assert.equal(found(".env.example"), "env: .env.example");
  // Fuera del proyecto, nada.
  for (const text of ["docs/adr/../../../secret.md", "docs\\adr\\..\\..\\secret.md", "docs/adr/../../../", "..", "../README.md", "/etc/passwd", "C:\\Windows\\win.ini", ""])
    assert.equal(found(text), null, text);
});

test("validador: no lee fuera del proyecto", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "aps-parts-fuera-"));
  temps.push(base);
  fs.writeFileSync(path.join(base, "secret.md"), "# Secreto\n\n{{TOKEN}}\n");
  const dir = path.join(base, "proyecto");
  fs.mkdirSync(path.join(dir, "docs", "adr"), { recursive: true });
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  for (const part of ["docs/adr/../../../secret.md", "docs/adr/../../../", "docs\\adr\\..\\..\\..\\secret.md"]) {
    const result = validate(dir, part);
    assert.equal(result.status, 2, part);
    assert.doesNotMatch(result.stdout + result.stderr, /TOKEN/, part);
  }
});

test("validador: no sigue un enlace de carpeta que sale del proyecto ni uno que vuelve a él", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "aps-parts-enlace-"));
  temps.push(base);
  fs.mkdirSync(path.join(base, "fuera"));
  fs.writeFileSync(path.join(base, "fuera", "ajeno.yml"), "clave: {{TOKEN}}\n");
  const dir = path.join(base, "proyecto");
  put(dir, "AGENTS.md", MARK);
  put(dir, "docs/adr/0001-usar-x.md", "# 0001. Usar x\n\n{{CONTEXT}}\n");
  // En Windows, una unión de carpeta no pide permisos de administrador.
  fs.symlinkSync(path.join(base, "fuera"), path.join(dir, "docs", "adr", "fuera"), "junction");
  fs.symlinkSync(dir, path.join(dir, "docs", "adr", "vuelta"), "junction");
  for (const part of ["adr", "todo"]) {
    const { stdout } = validate(dir, part);
    assert.match(stdout, /CONTEXT/, part);
    assert.doesNotMatch(stdout, /TOKEN|vuelta\/\w/, part);
  }
});

test("validador: de un enlace dice que no se comprueba, en vez de darlo por bueno", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "aps-parts-enlace-"));
  temps.push(base);
  put(base, "fuera/deploy.md", "# Desplegar\n\n{{TOKEN}}\n");
  const dir = path.join(base, "proyecto");
  put(dir, "AGENTS.md", MARK);
  fs.mkdirSync(path.join(dir, "docs"));
  fs.symlinkSync(path.join(base, "fuera"), path.join(dir, "docs", "runbooks"), "junction");
  for (const part of ["runbooks", "deploy", "todo"]) {
    const { stdout, status } = validate(dir, part);
    assert.equal(status, 1, `${part}: ${stdout}`);
    assert.match(stdout, /docs\/runbooks\/:\n.*es un enlace/, part);
    assert.doesNotMatch(stdout, /TOKEN/, part);
  }
  assert.doesNotMatch(validate(dir, "adr").stdout, /enlace/);
  // También si el enlace es la carpeta entera de documentos.
  const whole = path.join(base, "otro");
  put(whole, "AGENTS.md", MARK);
  fs.symlinkSync(path.join(base, "fuera"), path.join(whole, "docs"), "junction");
  const { stdout } = validate(whole, "todo");
  assert.match(stdout, /docs\/:\n.*es un enlace/);
  assert.doesNotMatch(stdout, /TOKEN/);
});

test("validador: no falla si docs es un archivo", () => {
  const dir = project();
  put(dir, "docs", "no soy una carpeta\n");
  for (const part of ["todo", "readme"]) assert.doesNotMatch(validate(dir, part).stderr, /ENOTDIR/, part);
});

test("validador: una parte dice lo mismo que dice de ella la comprobación de todo el proyecto", () => {
  const dir = project();
  put(dir, "CHANGELOG.md", "# Changelog\n\n## 1.0.0\n\n- Algo.\n");
  put(dir, "README.md", "# App\n\nMira [esto](no-existe.md).\n");
  put(dir, "docs/user-guide.md", "# Guía de uso\n\nPor definir.\n");
  put(dir, "docs/adr/0001-usar-x.md", "# 0001. Usar x\n\n{{CONTEXT}}\n");
  const lines = (out) => out.split("\n").filter((line) => line.startsWith("  - "));
  const whole = validate(dir, "todo").stdout;
  const section = (out, file) => {
    const all = out.split("\n");
    const from = all.indexOf(`${file}:`);
    if (from < 0) return [];
    const rest = all.slice(from + 1);
    const to = rest.findIndex((line) => !line.startsWith("  - "));
    return rest.slice(0, to < 0 ? undefined : to);
  };
  for (const [part, file] of [
    ["changelog", "CHANGELOG.md"],
    ["readme", "README.md"],
    ["preferencias", "docs/preferences.md"],
    ["adr", "docs/adr/0001-usar-x.md"],
    ["adr", "docs/adr/README.md"],
    ["uso", "docs/user-guide.md"],
  ]) {
    const one = validate(dir, part).stdout;
    assert.deepEqual(section(one, file), section(whole, file), `${part}: ${file}`);
  }
  assert.ok(lines(whole).length > 3, whole);
  // Y solo de ella: la parte adr no habla del README.
  assert.doesNotMatch(validate(dir, "adr").stdout, /^README\.md:/m);
});

test("validador: un archivo pedido con otra forma de escribir su ruta se mide igual", () => {
  const dir = project();
  put(dir, "docs/adr/0001-usar-x.md", "# 0001. Usar x\n\n{{CONTEXT}}\n");
  put(dir, "docs/adr/README.md", "# Decisiones\n\n{{INDEX}}\n");
  const exact = validate(dir, "docs/adr/0001-usar-x.md");
  assert.equal(exact.status, 1, exact.stdout);
  for (const text of ["docs/adr/./0001-usar-x.md", "docs/adr//0001-usar-x.md", "docs\\adr\\0001-usar-x.md", "DOCS/ADR/0001-USAR-X.md", "el archivo docs/adr/0001-usar-x.md"]) {
    const other = validate(dir, text);
    assert.equal(other.status, 1, `${text}: ${other.stdout}`);
    assert.match(other.stdout, /CONTEXT/, text);
    assert.doesNotMatch(other.stdout, /INDEX/, text);
  }
});

test("validador: de una parte que no mide lo dice, en vez de darla por buena", () => {
  const dir = project();
  put(dir, ".editorconfig", "root = {{X}}\n");
  put(dir, "LICENSE", "{{X}}\n");
  for (const part of ["editorconfig", "licencia"]) {
    const result = validate(dir, part);
    assert.equal(result.status, 0, part);
    assert.doesNotMatch(result.stdout, /Todo correcto/, part);
    assert.match(result.stdout, /no se mide/, part);
  }
  // Un archivo que falta dentro de una carpeta que existe: falta el archivo, no la parte.
  put(dir, "docs/guidelines/coding.md", "# Código\n\nReglas.\n");
  const missing = validate(dir, "docs/guidelines/nueva.md");
  assert.equal(missing.status, 0);
  assert.match(missing.stdout, /no tiene docs\/guidelines\/nueva\.md/);
});

test("registro: el nombre vale con su artículo o con la palabra que lo acompaña, en español y en inglés", () => {
  const found = (text) => findPart(text)?.part.name;
  assert.equal(found("el README.md"), "readme");
  assert.equal(found("archivo README.md"), "readme");
  assert.equal(found("the README.md file"), "readme");
  assert.equal(found("la guía security.md"), "seguridad");
  assert.equal(found("the security guide"), "seguridad");
  assert.equal(found("  runbooks  "), "runbooks");
});

test("registro: un texto enorme o lleno de espacios se decide al momento", () => {
  for (const text of [`a${" ".repeat(30000)}b`, "x".repeat(100000), `guía de ${"de ".repeat(20000)}seguridad`]) {
    const start = process.hrtime.bigint();
    findPart(text);
    assert.ok(Number(process.hrtime.bigint() - start) / 1e6 < 500, `${text.length} caracteres`);
  }
});

test("validador: acepta cada parte del registro y cada uno de sus otros nombres", () => {
  const dir = project();
  const unknown = [];
  for (const part of parts()) {
    for (const name of [part.name, ...part.also]) {
      if (validate(dir, name).status === 2) unknown.push(name);
    }
  }
  assert.deepEqual(unknown, []);
});

test("validador: revisa solo la parte pedida, dice si el proyecto no la tiene y lista las partes si no la conoce", () => {
  const dir = project();
  put(dir, "docs/runbooks/deploy.md", "# Desplegar\n\nPasos de {{PROJECT_NAME}}.\n");
  put(dir, "docs/glossary.md", "# Glosario\n\nTérminos de {{PROJECT_NAME}}.\n");

  const runbooks = validate(dir, "runbooks");
  assert.equal(runbooks.status, 1, runbooks.stdout);
  assert.match(runbooks.stdout, /docs\/runbooks\/deploy\.md/);
  assert.doesNotMatch(runbooks.stdout, /glossary/);

  const deploy = validate(dir, "deploy");
  assert.equal(deploy.status, 1, deploy.stdout);
  assert.match(deploy.stdout, /docs\/runbooks\/deploy\.md/);

  const missing = validate(dir, "roadmap");
  assert.equal(missing.status, 0, missing.stdout);
  assert.match(missing.stdout, /no tiene/);

  const unknown = validate(dir, "inventada");
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /runbooks/);
  assert.match(unknown.stderr, /glosario/);
});

test("validador: las partes de siempre siguen valiendo", () => {
  const dir = project();
  for (const part of ["todo", "readme", "agents", "raiz", "gitignore", "hooks", "herramientas"]) assert.notEqual(validate(dir, part).status, 2, part);
});

test("hooks: cada comando de skills/ tiene su fila en la tabla, y los hooks no nombran comandos por su cuenta", () => {
  const skills = fs.readdirSync(path.join(ROOT, "skills")).sort();
  assert.deepEqual(Object.keys(COMMANDS).sort(), skills);
  for (const [name, command] of Object.entries(COMMANDS)) assert.ok(["plan", "lectura"].includes(command.enters), name);
  for (const file of ["prompt.js", "stop.js"]) {
    const source = fs.readFileSync(path.join(HOOKS, file), "utf8").replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(source, new RegExp(`["'](?:${skills.join("|")})["']`), file);
  }
});

test("hooks: un comando con una parte sigue su contrato: update pregunta antes de escribir y check nunca escribe", () => {
  const dir = project();
  let id = `parts-${process.pid}-${++sessions}`;
  say(id, dir, "/aps:update deploy");
  assert.equal(write(id, dir, "docs/runbooks/deploy.md"), "deny");
  say(id, dir, "sí", "Voy a poner al día x así:\n\n**Documentos**\n- Crear docs/runbooks/deploy.md.\n\n¿Lo aplico?");
  assert.equal(write(id, dir, "docs/runbooks/deploy.md"), "allow");

  id = `parts-${process.pid}-${++sessions}`;
  say(id, dir, "/aps:remove ci");
  assert.equal(write(id, dir, "docs/x.md"), "deny");

  id = `parts-${process.pid}-${++sessions}`;
  say(id, dir, "/aps:check readme");
  assert.equal(write(id, dir, "docs/x.md"), "deny");
  say(id, dir, "sí", "Hay 2 cosas que corregir en 1 archivo.\n\n**Siguiente**\n\n¿Ejecuto /aps:update?");
  assert.equal(write(id, dir, "docs/x.md"), "deny");
  const issue = hook("pre-tool", { session_id: id, cwd: dir, tool_name: "Bash", tool_input: { command: 'gh issue create --title "x" --body "y"' } });
  assert.equal(issue?.hookSpecificOutput?.permissionDecision, "deny", "check no abre issues: eso es de audit");

  // Un comando que el plugin no conoce se trata como el más prudente: primero el plan.
  id = `parts-${process.pid}-${++sessions}`;
  say(id, dir, "/aps:nuevo");
  assert.equal(write(id, dir, "docs/x.md"), "deny");
});

test("hooks: tras el informe de audit, pedir que se corrija cierra el comando; el sí solo abre los issues", () => {
  const dir = project();
  const REPORT = "Cumple 25 de 31 puntos: 81 %\n\n**Siguiente**\n\n¿Registro como issues los que dependen de ti?";
  const after = (reply, answered) => {
    const id = `parts-${process.pid}-${++sessions}`;
    say(id, dir, "/aps:audit");
    assert.equal(write(id, dir, "docs/x.md"), "deny");
    say(id, dir, reply, answered);
    return write(id, dir, "docs/x.md");
  };
  assert.equal(after("corrige lo que no cumple", REPORT), "allow");
  assert.equal(after("no, corrige lo que no cumple", REPORT), "allow");
  assert.equal(after("sí", REPORT), "deny");
  // Sin informe, sigue leyendo: aún falta saber qué revisar.
  assert.equal(after("readme", "No conozco esa parte.\n\n¿Cuál reviso?"), "deny");
});

test("hooks: /aps:fix pregunta antes de escribir y, tras el sí, trabaja con las reglas del proyecto", () => {
  const dir = project();
  const PLAN = "Voy a corregir x así:\n\n**Secretos**\n- Saco la clave de src/config.js.\n\n¿Lo aplico?";
  const id = `parts-${process.pid}-${++sessions}`;
  const bash = (command) => hook("pre-tool", { session_id: id, cwd: dir, tool_name: "Bash", tool_input: { command } })?.hookSpecificOutput?.permissionDecision || "allow";
  say(id, dir, "/aps:fix seguridad");
  assert.equal(write(id, dir, "src/config.js"), "deny");
  say(id, dir, "sí, pero deja el README como está", PLAN);
  assert.equal(write(id, dir, "src/config.js"), "deny", "un sí con cambios pide otro plan");
  say(id, dir, "sí", PLAN);
  assert.equal(write(id, dir, "src/config.js"), "allow");
  assert.equal(bash("npm test"), "allow");
  // Lo que sube pregunta a la persona, y lo que las reglas del proyecto protegen sigue bloqueado.
  assert.equal(bash('git commit -m "fix(config): leer la clave del entorno"'), "allow");
  assert.equal(bash("git push"), "ask");
  assert.equal(bash("npm install lodash"), "ask");
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "preferences.md"), "# Preferencias\n");
  assert.equal(write(id, dir, "docs/preferences.md"), "ask");
});

test("hooks: un sí a otra pregunta de /aps:fix no lo libera: hace falta el sí a su plan", () => {
  const dir = project();
  for (const asked of ["No conozco esa parte.\n\n¿Qué parte corrijo?", "El proyecto no tiene el estándar.\n\n¿Ejecuto /aps:init?", "¿Reviso todo el proyecto antes de aplicar nada?"]) {
    const id = `parts-${process.pid}-${++sessions}`;
    say(id, dir, "/aps:fix");
    say(id, dir, "sí", asked);
    assert.equal(write(id, dir, "src/a.js"), "deny", asked);
  }
});

test("hooks: un informe largo de audit se reconoce aunque no se pueda leer la transcripción", () => {
  const dir = project();
  const report = `Cumple 25 de 31 puntos: 81 %\n\n${"| Punto | Cumple | Nada |\n".repeat(300)}\n¿Registro como issues los que dependen de ti?`;
  const id = `parts-${process.pid}-${++sessions}`;
  const answer = (prompt) => hook("prompt", { session_id: id, prompt, transcript_path: path.join(dir, "no-existe.jsonl") });
  answer("/aps:audit");
  hook("stop", { session_id: id, cwd: dir, last_assistant_message: report });
  answer("corrige lo que no cumple");
  assert.equal(write(id, dir, "docs/x.md"), "allow");
  // Tras abrir los issues, pedir otra cosa también cierra el comando.
  answer("/aps:audit");
  hook("stop", { session_id: id, cwd: dir, last_assistant_message: report });
  answer("sí");
  assert.equal(write(id, dir, "docs/x.md"), "deny");
  hook("stop", { session_id: id, cwd: dir, last_assistant_message: "Abrí 2 issues.\n\n¿Algo más?" });
  answer("corrige el resto");
  assert.equal(write(id, dir, "docs/x.md"), "allow");
});

test("validador: el orden de los ADR se mira dentro de cada tabla y solo entre los numerados", () => {
  const dir = project();
  const files = ["0001-a.md", "0002-b.md", "0003-c.md", "2026-12-31-d.md"];
  for (const file of files) put(dir, `docs/adr/${file}`, "# X\n");
  const table = (...names) => `| ADR | Decisión |\n|---|---|\n${names.map((n) => `| [x](${n}) | x |`).join("\n")}\n`;
  const order = /no van en orden/;
  put(dir, "docs/adr/README.md", `## Vigentes\n\n${table("0001-a.md", "0003-c.md", "2026-12-31-d.md")}\n## Reemplazadas\n\n${table("0002-b.md")}`);
  assert.doesNotMatch(validate(dir, "adr").stdout, order);
  put(dir, "docs/adr/README.md", `${table("0001-a.md")}\n${table("0003-c.md", "0002-b.md", "2026-12-31-d.md")}`);
  assert.match(validate(dir, "adr").stdout, order);
});
