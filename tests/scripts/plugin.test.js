// El perfil Plugin / Skill (structure.md): cómo se reconoce y qué exige el validador. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { isPlugin } = require("../../scripts/lib/standard");

const ROOT = path.resolve(__dirname, "..", "..");
const VALIDATE = path.join(ROOT, "scripts", "validate.js");
const EXAMPLE = "skill-plugin";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-plugin-"));
  temps.push(dir);
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), typeof text === "string" ? text : JSON.stringify(text));
  }
  return dir;
}
// La carpeta temporal aparte: "todo" lee de ella los errores de los hooks de esta máquina.
const tmp = project();
const env = { ...process.env, APS_LANG: "es", TMP: tmp, TEMP: tmp, TMPDIR: tmp };
const validate = (dir) => spawnSync(process.execPath, [VALIDATE, "todo", dir], { encoding: "utf8", env }).stdout;

test("plugin: basta un manifiesto o una skill propia, también sin código", () => {
  for (const file of [".claude-plugin/plugin.json", ".codex-plugin/plugin.json", "skills/actas/SKILL.md"]) assert.equal(isPlugin(project({ [file]: "{}" })), true, file);
});

test("plugin: las skills copiadas en el proyecto y una carpeta skills/ sin SKILL.md no cuentan", () => {
  const dir = project({ ".claude/skills/ponytail/SKILL.md": "x", ".agents/skills/ponytail/SKILL.md": "x", "skills/notas/README.md": "x", "src/index.js": "" });
  assert.equal(isPlugin(dir), false);
});

test("plugin: en un monorepo se reconoce por paquete", () => {
  const dir = project({ "packages/actas/skills/actas/SKILL.md": "x", "packages/api/package.json": {} });
  assert.deepEqual(
    ["", "packages/actas", "packages/api"].map((p) => isPlugin(path.join(dir, p))),
    [false, true, false],
  );
});

test("plugin: de los ejemplos, solo el suyo, y el validador no le pide nada más", () => {
  const names = fs.readdirSync(path.join(ROOT, "examples"));
  assert.deepEqual(
    names.filter((name) => isPlugin(path.join(ROOT, "examples", name))),
    [EXAMPLE],
  );
  assert.match(validate(path.join(ROOT, "examples", EXAMPLE)), /^Todo correcto\./);
});

const config = (extra, at = ".") => ({ packages: { [at]: { "release-type": "simple", "extra-files": extra } } });
const manifests = (base = "") => ({
  [`${base}.claude-plugin/plugin.json`]: { name: "a", version: "0.1.0" },
  [`${base}.claude-plugin/marketplace.json`]: { plugins: [{ name: "a", version: "0.1.0", source: "./" }] },
  [`${base}.codex-plugin/plugin.json`]: { name: "a", version: "0.1.0" },
  // Sin versión, o de otro repositorio: no hay nada que publicar.
  [`${base}.agents/plugins/marketplace.json`]: { plugins: [{ name: "b", version: "2.0.0", source: { source: "github", repo: "x/b" } }] },
});
const listed = [".claude-plugin/plugin.json", ".claude-plugin/marketplace.json", ".codex-plugin/plugin.json"];

test("plugin: cada manifiesto con versión va en extra-files de release-please", () => {
  const out = validate(project({ ...manifests(), "release-please-config.json": config([{ type: "json", path: listed[0] }]) }));
  assert.match(out, /release-please-config\.json:/);
  assert.match(out, /\.claude-plugin\/marketplace\.json/);
  assert.match(out, /\.codex-plugin\/plugin\.json/);
  assert.doesNotMatch(out, /\.claude-plugin\/plugin\.json|\.agents/);
  const complete = validate(project({ ...manifests(), "release-please-config.json": config(listed.map((file) => ({ type: "json", path: file }))) }));
  assert.doesNotMatch(complete, /release-please-config\.json:/);
});

test("plugin: en un monorepo, las rutas de extra-files son las de cada paquete", () => {
  const files = manifests("packages/a/");
  const ok = project({ ...files, "release-please-config.json": config(listed, "packages/a") });
  assert.doesNotMatch(validate(ok), /release-please-config\.json:/);
  const fromRoot = listed.map((file) => `/packages/a/${file}`);
  assert.doesNotMatch(validate(project({ ...files, "release-please-config.json": config(fromRoot, "packages/a") })), /release-please-config\.json:/);
  assert.match(validate(project({ ...files, "release-please-config.json": config([], "packages/a") })), /release-please-config\.json:/);
});

test("plugin: sin release-please o sin ser plugin no se pide nada", () => {
  assert.doesNotMatch(validate(project(manifests())), /release-please/);
  assert.doesNotMatch(validate(project({ "package.json": { version: "1.0.0" }, "release-please-config.json": config([]) })), /release-please-config\.json:/);
});

const codex = (source) => ({ ".agents/plugins/marketplace.json": { plugins: [{ name: "a", version: "0.1.0", source }] } });

test("plugin: un archivo llamado skills no rompe la detección ni el validador", () => {
  const dir = project({ skills: "notas", "release-please-config.json": config([]) });
  assert.equal(isPlugin(dir), false);
  assert.match(validate(dir), /^Todo correcto\./);
});

test('plugin: un marketplace con "plugins" que no es una lista no rompe el validador', () => {
  const dir = project({ ".claude-plugin/marketplace.json": { plugins: { a: { version: "0.1.0" } } }, "release-please-config.json": config([]) });
  assert.match(validate(dir), /^Todo correcto\./);
});

test("plugin: el marketplace de Codex con un plugin propio basta; con uno de otro repositorio, no", () => {
  const own = project({ ...codex({ source: "local", path: "./" }), "release-please-config.json": config([]) });
  assert.equal(isPlugin(own), true);
  assert.match(validate(own), /\.agents\/plugins\/marketplace\.json/);
  assert.equal(isPlugin(project(codex({ source: "github", repo: "x/b" }))), false);
});
