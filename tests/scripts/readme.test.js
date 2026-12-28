"use strict";
// El README: catálogo de secciones, lo que rechaza el validador y lo que solo avisa. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { checkReadme, readmeWarnings, SECTIONS } = require("../../scripts/lib/standard");

const ROOT = path.resolve(__dirname, "..", "..");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function project(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aps-readme-"));
  temps.push(dir);
  for (const [file, text] of Object.entries({ "AGENTS.md": MARK, ...files })) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text);
  }
  return dir;
}

function transcript(dir, text) {
  const file = path.join(dir, "transcript.jsonl");
  fs.writeFileSync(file, `${JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text }] } })}\n`);
  return file;
}

// Un README con la cabecera correcta y las secciones pedidas: [título, contenido].
function readme(sections, { header = "" } = {}) {
  const menu = sections.map(([title]) => `[${title}](#${title.toLowerCase().replace(/ /g, "-")})`).join(" · ");
  const body = sections.map(([title, content = "Texto corto."]) => `## ${title}\n\n${content}\n`).join("\n");
  return `<div align="center">\n\n# App\n\n**Una app que mide tu sitio.**\n${header}\n${menu}\n\n</div>\n\n---\n\n${body}`;
}
const errors = (sections, options) => checkReadme(readme(sections, options), null).join("\n");
const warnings = (sections, dir = null) => readmeWarnings(readme(sections), dir).join("\n");

test("el catálogo en orden pasa, en español y en inglés, sin secciones obligatorias ni tabla de carpetas", () => {
  for (const titles of [["Resumen"], ["Instalación", "Uso"], ["Características", "Instalación", "Comandos", "Seguridad", "Desarrollo"], ["Summary", "Installation", "Examples", "Development"]]) {
    const sections = titles.map((t) => [t]);
    assert.equal(errors(sections), "", titles.join());
    assert.equal(warnings(sections), "", titles.join());
  }
});

test("rechaza el orden distinto, las incompatibles, los títulos repetidos o de varias palabras", () => {
  assert.match(errors([["Desarrollo"], ["Uso"]]), /orden/);
  assert.match(errors([["Resumen"], ["Características"]]), /solo una de Resumen/);
  assert.match(errors([["Uso"], ["Comandos"]]), /solo una de Uso/);
  assert.match(errors([["Uso"], ["Uso"]]), /repetid/);
  assert.match(errors([["Primeros pasos"]]), /una sola palabra/);
});

test("rechaza las viñetas largas, también si siguen en otra línea", () => {
  const long = Array.from({ length: 26 }, () => "dato").join(" ");
  assert.match(errors([["Uso", `- ${long}.`]]), /viñeta/);
  assert.match(errors([["Uso", `1. ${long.slice(0, 60)}\n   ${long.slice(60)}.`]]), /viñeta/);
  assert.equal(errors([["Uso", "- Un dato corto.\n- Otro dato corto."]]), "");
  assert.equal(errors([["Uso", `\`\`\`text\n- ${long}\n\`\`\``]]), "");
});

test("el historial y las promesas avisan y no rechazan; un uso normal no avisa", () => {
  for (const title of ["Novedades", "Cambios", "Historial", "Changelog", "Roadmap"]) {
    assert.doesNotMatch(errors([[title]]), /CHANGELOG/, title);
    assert.match(warnings([[title]]), /CHANGELOG/, title);
  }
  for (const text of [
    "### Novedades\n\nTexto.",
    "Próximamente tendrá exportación.",
    "En la próxima versión se puede exportar.",
    "Nuevo en la versión 2: exporta.",
    "Coming soon: export.",
    "New in v2: export.",
  ]) {
    assert.equal(errors([["Uso", text]]), "", text);
    assert.match(warnings([["Uso", text]]), /historial|promesa/i, text);
  }
  for (const text of [
    "Necesitas Python a partir de la versión 3.11.",
    "Ves tu próximo evento.",
    "Por ahora la lista está vacía.",
    "Los cambios están en el [CHANGELOG](CHANGELOG.md).",
    "### Historial de pedidos\n\nVes cada pedido.",
    "### History command\n\nLists what you ran.",
    "### News feed\n\nShows the posts.",
  ]) {
    assert.equal(errors([["Uso", text]]), "", text);
    assert.equal(warnings([["Uso", text]]), "", text);
  }
  for (const text of [
    "Cuando se ha añadido un producto, ves el total.",
    "Revisa lo que hemos añadido al carrito.",
    "We've added items to your cart?",
    "El producto está muy pronto de agotarse.",
    "Pronto tendrá exportación.",
    "Estará disponible pronto.",
    "En breve, más idiomas.",
    "Soon: export.",
  ]) {
    assert.equal(errors([["Uso", text]]), "", text);
    assert.match(warnings([["Uso", text]]), /promesa/, text);
  }
});

test("rechaza las insignias solo en el origen de una imagen", () => {
  const url = "https://img.shields.io/badge/licencia-MIT-green";
  const badge = `<p>\n  <img src="${url}" alt="MIT">\n</p>`;
  assert.match(errors([["Uso"]], { header: badge }), /insignia/i);
  assert.match(errors([["Uso", "![CI](https://github.com/a/b/actions/workflows/ci.yml/badge.svg)"]]), /insignia/i);
  assert.match(errors([["Uso", `[![MIT](${url})](LICENSE)`]]), /insignia/i);
  for (const text of [`Las insignias salen de [shields](${url}).`, `Escribe \`![x](${url})\`.`, `\`\`\`html\n<img src="${url}">\n\`\`\``]) assert.equal(errors([["Uso", text]]), "", text);
});

test("la cabecera no admite texto de venta ni imágenes que no sean el logotipo, y lleva su línea", () => {
  for (const header of ["<p>\nTexto de venta.\n</p>", "<p>Texto de venta.</p>", "![Pantalla](docs/images/demo.png)", '<img src="docs/images/demo.png" alt="Pantalla">'])
    assert.match(errors([["Uso"]], { header }), /sobra|no es el logotipo/, header);
  assert.equal(errors([["Uso"]], { header: '<img src="docs/images/logo.svg" alt="App">' }), "");
  const open = checkReadme(readme([["Uso"]]).replace("\n---\n", "\n"), null);
  assert.equal(open.length, 1);
  assert.match(open[0], /---/);
});

test("con licencia, Desarrollo termina con ella", () => {
  const dir = project({ LICENSE: "MIT" });
  const problems = (content) => checkReadme(readme([["Desarrollo", content]]), dir).join();
  assert.match(problems("Texto."), /Licencia/);
  assert.equal(problems("**Licencia:** [MIT](LICENSE)."), "");
  assert.equal(checkReadme(readme([["Uso"]]), dir).join(), "");
});

test("una viñeta que sigue sin sangría cuenta entera, y las incompatibles se nombran en inglés", () => {
  const half = Array.from({ length: 13 }, () => "dato").join(" ");
  assert.match(errors([["Uso", `- ${half}\n${half}.`]]), /viñeta de 26/);
  assert.equal(errors([["Uso", `- ${half}\n\n${half}.`]]), "");
  const { useLanguage } = require("../../scripts/lib/language");
  useLanguage({ prompt: "please fix the readme, thanks" });
  try {
    assert.match(errors([["Usage"], ["Commands"]]), /Usage and Commands/);
  } finally {
    useLanguage({ prompt: "arregla el readme, por favor" });
  }
});

test("más de 6 secciones, un título fuera del catálogo y una interfaz sin captura solo avisan", () => {
  const seven = [["Resumen"], ["Instalación"], ["Uso"], ["Funcionamiento"], ["Configuración"], ["Seguridad"], ["Desarrollo"]];
  assert.equal(errors(seven), "");
  assert.match(warnings(seven), /7 secciones/);
  assert.equal(errors([["Instalación"], ["Catálogo"]]), "");
  assert.match(warnings([["Instalación"], ["Catálogo"]]), /Catálogo.*catálogo/);
  const dir = project({ "docs/guidelines/frontend.md": "# Frontend\n", "docs/images/demo.gif": "gif" });
  assert.match(warnings([["Uso"]], dir), /captura/);
  assert.equal(warnings([["Uso", "![Un pedido pagado](docs/images/demo.gif)"]], dir), "");
});

test("los avisos no hacen fallar al validador y llegan al asistente sin bloquearlo", () => {
  const dir = project({ "README.md": readme([["Catálogo"]]) });
  const result = spawnSync(process.execPath, [path.join(ROOT, "scripts", "validate.js"), "readme", dir], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Avisos[\s\S]*Catálogo/);
  const hook = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", "post-tool.js")], {
    input: JSON.stringify({ session_id: `readme-${process.pid}`, cwd: dir, tool_name: "Edit", tool_input: { file_path: path.join(dir, "README.md") } }),
    encoding: "utf8",
  });
  const out = JSON.parse(hook.stdout);
  assert.equal(out.decision, undefined);
  assert.equal(out.hookSpecificOutput.hookEventName, "PostToolUse");
  assert.match(out.hookSpecificOutput.additionalContext, /Catálogo/);
});

test("el catálogo de cada readme-style.md es el del validador, y writing.md queda con margen", () => {
  const examples = fs.readdirSync(path.join(ROOT, "examples")).map((e) => path.join("examples", e, "docs"));
  for (const base of [path.join("assets", "templates", "docs"), "docs", ...examples]) {
    const text = fs.readFileSync(path.join(ROOT, base, "guidelines", "readme-style.md"), "utf8").replace(/\r\n/g, "\n");
    const table = text.split("| Sección | Lleva | Excluye | Condición |")[1]?.split("\n\n")[0] || "";
    const names = table
      .trim()
      .split("\n")
      .slice(1)
      .map((row) => row.split("|")[1].trim());
    assert.deepEqual(
      names,
      SECTIONS.map((s) => s[0]),
      base,
    );
    for (const part of ["div align", "negrita", "menú", "`---`"]) assert.ok(text.includes(part), `${base}: ${part}`);
    const writing = fs.readFileSync(path.join(ROOT, base, "guidelines", "writing.md"));
    assert.ok(writing.length < 5 * 1024 && !writing.includes("## README"), base);
  }
});

// El filtro del README de la raíz (ADR 0020): el primer intento de cada mensaje entrega las reglas; el siguiente pasa.
let sessions = 0;
function hook(name, data) {
  const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${name}.js`)], { input: JSON.stringify(data), encoding: "utf8", env: { ...process.env, APS_LANG: "es" } }).stdout;
  return out ? JSON.parse(out).hookSpecificOutput : undefined;
}
function chat(files, extra = {}) {
  const session_id = `readme-filtro-${process.pid}-${++sessions}`;
  const dir = project(files);
  const say = (prompt, answered) => hook("prompt", { session_id, cwd: dir, prompt, transcript_path: answered ? transcript(dir, answered) : null });
  const output = (tool_name, tool_input) => hook("pre-tool", { session_id, cwd: dir, tool_name, tool_input, ...extra });
  const tool = (tool_name, tool_input) => output(tool_name, tool_input)?.permissionDecision || "allow";
  const edit = (file = "README.md") => tool("Edit", { file_path: path.join(dir, file) });
  return { dir, say, output, tool, edit };
}

test("filtro del README: el primer intento de cada mensaje entrega las reglas y el siguiente no responde nada", () => {
  const { dir, say, output, tool, edit } = chat();
  say("agrega al README que los registros salen en color");
  const first = output("Edit", { file_path: path.join(dir, "README.md") });
  assert.equal(first.permissionDecision, "deny");
  assert.match(first.permissionDecisionReason, /valor[\s\S]*espera[\s\S]*docs\/guidelines\/readme-style\.md/);
  assert.equal(output("Edit", { file_path: path.join(dir, "README.md") }), undefined);
  // Con el sí a lo que se mostró, las reglas ya entregadas valen (ADR 0021).
  say("sí");
  assert.equal(tool("Bash", { command: "echo hola >> README.md" }), "allow");
  say("y otra cosa");
  assert.equal(tool("Bash", { command: "echo hola >> README.md" }), "deny");
  assert.equal(tool("Bash", { command: "echo hola >> README.md" }), "allow");
  say("y una más");
  assert.equal(edit("docs/README.md"), "allow");
  assert.equal(edit("src/a.js"), "allow");
  assert.equal(edit(), "deny");
});

test("filtro del README: igual en Codex y con los permisos saltados", () => {
  for (const extra of [{ turn_id: "t1" }, { permission_mode: "bypassPermissions" }]) {
    const { say, tool } = chat({}, extra);
    say("agrega al README que hay colores");
    const patch = () => tool("apply_patch", { command: "*** Begin Patch\n*** Update File: README.md\n+hola\n*** End Patch" });
    assert.equal(patch(), "deny");
    assert.equal(patch(), "allow");
  }
});

test("filtro del README: no actúa sin el estándar ni mientras /aps: aplica su plan", () => {
  const plain = chat({ "AGENTS.md": "# Otro\n" });
  plain.say("cambia el README");
  assert.equal(plain.edit(), "allow");
  const { say, edit } = chat();
  say("/aps:update");
  assert.equal(edit(), "deny");
  say("sí", "Propuesta: x.\n\n¿Lo aplico?");
  assert.equal(edit(), "allow");
});

test("filtro del README: una orden que rompe otra regla no gasta el primer intento, ni la marca lo salta", () => {
  const { say, tool } = chat();
  say("cambia el README y súbelo todo");
  assert.equal(tool("Bash", { command: "echo a >> README.md && git add ." }), "deny");
  assert.equal(tool("Bash", { command: "echo a >> README.md # aps:exception" }), "deny");
  assert.equal(tool("Bash", { command: "echo a >> README.md # aps:exception" }), "allow");
});
