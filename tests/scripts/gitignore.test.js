// Pruebas del .gitignore que genera el estándar. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { checkGitignore, ignored } = require("../../scripts/lib/standard");
const { checkTools } = require("../../scripts/lib/tools");

const ROOT = path.resolve(__dirname, "..", "..");
const TEMPLATE = fs.readFileSync(path.join(ROOT, "assets", "templates", ".gitignore"), "utf8");
const MAP = [
  "README.md",
  "AGENTS.md",
  "CLAUDE.md",
  "CHANGELOG.md",
  "LICENSE",
  ".editorconfig",
  ".env.example",
  ".mcp.json",
  "docs/glossary.md",
  "docs/adr/0001-titulo.md",
  "docs/api/openapi.json",
  "docs/images/logo.png",
  "docs/runbooks/deploy.md",
  "docs/specs/x/spec.md",
  ".github/workflows/ci.yml",
  ".github/pull_request_template.md",
  ".github/ISSUE_TEMPLATE/bug_report.yml",
  ".github/CODEOWNERS",
  ".claude/skills/ponytail/SKILL.md",
  ".agents/skills/ponytail/SKILL.md",
  ".claude/settings.json",
  ".claude/commands/revisar.md",
  ".codex/config.toml",
  "config/production.json",
  "src/index.js",
  "tests/login.test.js",
  "scripts/build.js",
];
const SECRETS = [
  ".env",
  ".env.production",
  ".env.local",
  ".dev.vars",
  "server.pem",
  "clave.key",
  "cert.p12",
  "cert.pfx",
  "id_rsa",
  "id_ed25519",
  "id_ecdsa",
  "credentials.json",
  "secrets.json",
  "secrets.yml",
  "secret.yaml",
  "config/secrets.toml",
];
const PERSONAL = [".claude/settings.local.json", ".claude/cache.local.json", "CLAUDE.local.md", ".DS_Store"];

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project(lines = TEMPLATE) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-ignore-"));
  temps.push(dir);
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: dir });
  if (lines !== null) fs.writeFileSync(path.join(dir, ".gitignore"), lines);
  return dir;
}

// Las líneas de cada lenguaje o perfil de files.md, apartado .gitignore: una fila por lenguaje, con sus líneas entre acentos graves.
function languages() {
  const section = fs
    .readFileSync(path.join(ROOT, "references", "files.md"), "utf8")
    .split("## .gitignore")[1]
    .split(/^## /m)[0];
  return section
    .split(/\r?\n/)
    .filter((l) => l.startsWith("|") && !/^\|[\s|:-]+\|$/.test(l) && !/^\|\s*Lenguaje/.test(l))
    .map((l) => ({ name: l.split("|")[1].trim(), lines: [...l.split("|")[2].matchAll(/`([^`]+)`/g)].map((m) => m[1]) }));
}

test(".gitignore: la plantilla ignora todo lo que la lista de secretos del hook bloquea, y ningún documento del mapa", () => {
  const dir = project();
  fs.writeFileSync(path.join(dir, "AGENTS.md"), "<!-- agentic-project-standard:start -->\n<!-- agentic-project-standard:end -->\n");
  const hook = (command) =>
    spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", "pre-tool.js")], {
      input: JSON.stringify({ session_id: "ignore-prueba", cwd: dir, tool_name: "Bash", tool_input: { command } }),
      encoding: "utf8",
    }).stdout;
  for (const file of SECRETS) {
    assert.ok(ignored(dir, file), `${file} es un secreto y la plantilla no lo ignora`);
    assert.match(hook(`git add ${file}`), /deny/, `el hook no bloquea git add ${file}`);
  }
  assert.doesNotMatch(hook("git add .env.example"), /deny/, ".env.example se versiona");
  for (const file of PERSONAL) assert.ok(ignored(dir, file), `${file} es personal y la plantilla no lo ignora`);
  for (const file of MAP) assert.ok(!ignored(dir, file), `la plantilla oculta ${file}, que rige el estándar`);
});

// Qué rutas ignora Git, en una sola llamada.
function ignoredPaths(dir, paths) {
  const out = spawnSync("git", ["check-ignore", "--no-index", "--stdin"], { cwd: dir, input: paths.join("\n"), encoding: "utf8" }).stdout;
  return new Set(out.split(/\r?\n/).filter(Boolean));
}

test(".gitignore: cada lenguaje o perfil ignora sus dependencias y compilados, y no oculta el mapa", () => {
  const rows = languages();
  assert.ok(rows.length >= 8, "la tabla de files.md lista los lenguajes y perfiles");
  for (const { name, lines } of rows) {
    assert.ok(lines.length, `${name} sin líneas`);
    const dir = project(`${TEMPLATE}\n${lines.join("\n")}\n`);
    const folders = lines.filter((l) => l.endsWith("/") && !l.includes("*")).map((l) => `${l}x`);
    const hidden = ignoredPaths(dir, [...folders, ...MAP]);
    for (const folder of folders) assert.ok(hidden.has(folder), `${name}: ${folder.slice(0, -1)} no ignora su carpeta`);
    for (const file of MAP) assert.ok(!hidden.has(file), `${name}: oculta ${file}`);
  }
});

test("checkGitignore: un proyecto bien configurado no tiene problemas, también sin .gitignore se avisa", () => {
  const dir = project();
  fs.writeFileSync(path.join(dir, ".env.example"), "TOKEN=\n");
  assert.deepEqual(checkGitignore(dir), []);
  assert.match(checkGitignore(project(null)).join("\n"), /falta el \.gitignore/);
  assert.match(checkGitignore(project("node_modules/\n")).join("\n"), /\.env no está ignorado/);
});

test("checkGitignore: avisa de secretos subidos, de lo subido que ahora se ignora y de rutas del mapa ocultas", () => {
  const dir = project("node_modules/\n.env\n");
  fs.writeFileSync(path.join(dir, ".env.production"), "TOKEN=x\n");
  fs.writeFileSync(path.join(dir, "build.log"), "x\n");
  execFileSync("git", ["add", "-f", ".env.production", "build.log"], { cwd: dir });
  fs.writeFileSync(path.join(dir, ".gitignore"), "node_modules/\n.env\n.env.*\n*.log\ndocs/\n.claude/\n");
  const text = checkGitignore(dir).join("\n");
  assert.match(text, /\.env\.production.*secreto/, "un secreto ya subido se avisa");
  assert.match(text, /build\.log.*git rm --cached/, "lo subido que ahora se ignora se avisa, sin borrarlo del historial");
  assert.match(text, /docs\/glossary\.md queda oculto/, "una ruta del mapa ignorada se avisa");
  assert.match(text, /\.claude\/skills/, "las skills del proyecto se versionan");
  assert.ok(fs.existsSync(path.join(dir, "build.log")), "el validador no borra nada");
});

test("validate.js gitignore: lo ejecuta el validador del plugin en el proyecto", () => {
  const dir = project("node_modules/\n");
  const result = spawnSync(process.execPath, [path.join(ROOT, "scripts", "validate.js"), "gitignore", dir], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /\.env no está ignorado/);
  const ok = spawnSync(process.execPath, [path.join(ROOT, "scripts", "validate.js"), "gitignore", project()], { encoding: "utf8" });
  assert.equal(ok.status, 0);
});

test("skills versionadas: solo texto y pequeñas; una con código o muy pesada no cumple el criterio", () => {
  const dir = project();
  fs.writeFileSync(path.join(dir, "AGENTS.md"), "<!-- agentic-project-standard:start -->\n### Herramientas del proyecto\n\n- Ponytail v5.3.3: copiada.\n<!-- agentic-project-standard:end -->\n");
  for (const base of [".claude/skills/ponytail", ".agents/skills/ponytail"]) {
    fs.mkdirSync(path.join(dir, base), { recursive: true });
    fs.writeFileSync(path.join(dir, base, "SKILL.md"), "---\nname: ponytail\n---\n");
    fs.writeFileSync(path.join(dir, base, "LICENSE"), "MIT\n");
  }
  assert.deepEqual(checkTools(dir), []);
  fs.mkdirSync(path.join(dir, ".claude/skills/ponytail/scripts"));
  fs.writeFileSync(path.join(dir, ".claude/skills/ponytail/scripts/run.js"), "process.exit(0);\n");
  assert.match(checkTools(dir).join("\n"), /\.claude\/skills\/ponytail.*ejecuta código/);
  fs.rmSync(path.join(dir, ".claude/skills/ponytail/scripts"), { recursive: true });
  fs.writeFileSync(path.join(dir, ".agents/skills/ponytail/datos.md"), "x".repeat(120 * 1024));
  assert.match(checkTools(dir).join("\n"), /\.agents\/skills\/ponytail.*pesa/);
});

test("los ejemplos cumplen la regla del .gitignore: secretos y archivos personales ignorados, ningún documento oculto", () => {
  for (const name of fs.readdirSync(path.join(ROOT, "examples"))) {
    const dir = project(fs.readFileSync(path.join(ROOT, "examples", name, ".gitignore"), "utf8"));
    assert.deepEqual(checkGitignore(dir), [], `examples/${name}/.gitignore`);
  }
});
