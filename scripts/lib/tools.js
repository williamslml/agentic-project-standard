// Comprueba que las herramientas del catálogo quedaron instaladas donde dice tools.md, con la versión que anota AGENTS.md.
// Sin dependencias: Node.js 18 o superior.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { say } = require("./language");

const COPIED = { Ponytail: "ponytail", "frontend-design": "frontend-design" };
const PERSONAL_SKILLS = { Archify: "archify" };
const PLUGINS = {
  "agent-skills": { id: "agent-skills@", install: "claude plugin install agent-skills@addy-agent-skills" },
  "Modern Web Guidance": { id: "modern-web-guidance@", install: "claude plugin install modern-web-guidance@googlechrome" },
};
// Una herramienta anotada como pendiente no se exige todavía. Tampoco la que remite a /aps:update sin versión: se instala
// más tarde. Con versión anotada sí se exige, aunque la línea diga con qué comando se instala, como la de Archify.
const PENDING = /pendiente|no incluid|por definir|ninguna instalada/i;
const LATER = /[/$]aps:update/i;

function exists(file) {
  return fs.existsSync(file);
}

// Criterio de skills versionadas (catalog.md): solo texto y menos de 100 KB; una con código o pesada va por persona.
const MAX_SKILL_BYTES = 100 * 1024;
const TEXT_FILE = /\.(md|txt|json|ya?ml)$|(^|\/)(LICEN[CS]E|COPYING|NOTICE)[\w.-]*$/i;
function skillProblems(folder) {
  let total = 0;
  const code = [];
  try {
    for (const entry of fs.readdirSync(folder, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const file = path.join(entry.parentPath || entry.path, entry.name);
      total += fs.statSync(file).size;
      if (!TEXT_FILE.test(entry.name)) code.push(path.relative(folder, file).split(path.sep).join("/"));
    }
  } catch {
    return [];
  }
  const problems = [];
  if (code.length) problems.push(say(`ejecuta código (${code.slice(0, 2).join(", ")})`, `runs code (${code.slice(0, 2).join(", ")})`));
  if (total > MAX_SKILL_BYTES) problems.push(say(`pesa ${Math.round(total / 1024)} KB, más de 100 KB`, `is ${Math.round(total / 1024)} KB, more than 100 KB`));
  return problems;
}

function hasLicense(folder) {
  try {
    return fs.readdirSync(folder).some((name) => /^(LICEN[CS]E|COPYING)/i.test(name));
  } catch {
    return false;
  }
}

// Las líneas de "Herramientas del proyecto" de AGENTS.md: nombre, versión anotada y si quedó pendiente.
function declared(dir) {
  let text;
  try {
    text = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8");
  } catch {
    return {};
  }
  const start = text.indexOf("### Herramientas del proyecto");
  if (start < 0) return {};
  const section = text.slice(start).split(/\n#{2,3} |<!-- agentic-project-standard:end -->/)[0];
  const result = {};
  for (const name of [...Object.keys(COPIED), ...Object.keys(PERSONAL_SKILLS), ...Object.keys(PLUGINS)]) {
    const line = section.split("\n").find((l) => l.startsWith("- ") && l.toLowerCase().includes(name.toLowerCase()));
    if (!line) continue;
    const version = line.match(/\bv?(\d+\.\d+\.\d+)\b/);
    result[name] = { version: version ? version[1] : null, pending: PENDING.test(line) || (!version && LATER.test(line)) };
  }
  return result;
}

function installedPlugins() {
  if (process.env.APS_PLUGINS_JSON) return JSON.parse(fs.readFileSync(process.env.APS_PLUGINS_JSON, "utf8"));
  try {
    const out = execFileSync("claude", ["plugin", "list", "--json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 20000, shell: process.platform === "win32" });
    return JSON.parse(out);
  } catch {
    return null;
  }
}

function checkTools(dir) {
  const home = process.env.APS_HOME || os.homedir();
  const tools = declared(dir);
  const problems = [];

  for (const [name, folder] of Object.entries(COPIED)) {
    const places = [".claude/skills", ".agents/skills"].map((base) => path.join(dir, base, folder));
    const present = places.some(exists);
    if (!tools[name] && !present) continue;
    if (tools[name]?.pending) continue;
    for (const place of places) {
      const rel = path.relative(dir, place).split(path.sep).join("/");
      if (!exists(path.join(place, "SKILL.md")))
        problems.push(say(`${name}: falta ${rel}/SKILL.md; cópiala de su última publicación (tools.md)`, `${name}: ${rel}/SKILL.md is missing; copy it from its latest release (tools.md)`));
      else if (!hasLicense(place)) problems.push(say(`${name}: falta la licencia en ${rel}/`, `${name}: the license is missing in ${rel}/`));
      for (const why of skillProblems(place))
        problems.push(
          say(
            `${name}: ${rel}/ ${why}; no cumple el criterio de skills versionadas, va por persona (catalog.md)`,
            `${name}: ${rel}/ ${why}; it does not meet the criterion for versioned skills, it is installed per person (catalog.md)`,
          ),
        );
    }
    if (tools[name] && !tools[name].version && name !== "frontend-design")
      problems.push(say(`${name}: anota su versión en "Herramientas del proyecto" de AGENTS.md`, `${name}: record its version in "Herramientas del proyecto" in AGENTS.md`));
  }

  for (const [name, folder] of Object.entries(PERSONAL_SKILLS)) {
    for (const base of [".claude/skills", ".agents/skills"]) {
      if (exists(path.join(dir, base, folder)))
        problems.push(
          say(
            `${name}: no va dentro del proyecto; borra ${base}/${folder}/ e instálala por persona (tools.md)`,
            `${name}: it does not belong inside the project; delete ${base}/${folder}/ and install it per person (tools.md)`,
          ),
        );
    }
    if (!tools[name] || tools[name].pending) continue;
    for (const base of [".claude/skills", ".agents/skills"]) {
      const place = path.join(home, base, folder);
      if (!exists(path.join(place, "SKILL.md"))) {
        problems.push(
          say(
            `${name}: falta en ~/${base}/${folder}/; cópiala de su publicación ${tools[name].version ? `v${tools[name].version}` : "más reciente"} (tools.md)`,
            `${name}: it is missing in ~/${base}/${folder}/; copy it from its ${tools[name].version ? `v${tools[name].version}` : "latest"} release (tools.md)`,
          ),
        );
        continue;
      }
      if (!hasLicense(place)) problems.push(say(`${name}: falta la licencia en ~/${base}/${folder}/`, `${name}: the license is missing in ~/${base}/${folder}/`));
      let release = null;
      try {
        release = JSON.parse(fs.readFileSync(path.join(place, "skill-release.json"), "utf8")).version;
      } catch {
        // Sin skill-release.json no se compara la versión.
      }
      if (release && tools[name].version && release !== tools[name].version) {
        problems.push(
          say(
            `${name}: en ~/${base}/${folder}/ está la ${release} y AGENTS.md anota la ${tools[name].version}`,
            `${name}: ~/${base}/${folder}/ has ${release} and AGENTS.md records ${tools[name].version}`,
          ),
        );
      }
    }
  }

  const wanted = Object.entries(PLUGINS).filter(([name]) => tools[name] && !tools[name].pending);
  if (wanted.length) {
    const plugins = installedPlugins();
    if (plugins) {
      for (const [name, plugin] of wanted) {
        const found = plugins.find((p) => String(p.id || "").startsWith(plugin.id));
        if (!found) problems.push(say(`${name}: no está instalada en Claude Code; ${plugin.install}`, `${name}: it is not installed in Claude Code; ${plugin.install}`));
        else if (tools[name].version && found.version && found.version !== tools[name].version) {
          problems.push(
            say(
              `${name}: está la ${found.version} y AGENTS.md anota la ${tools[name].version}; actualiza una de las dos`,
              `${name}: ${found.version} is installed and AGENTS.md records ${tools[name].version}; update one of the two`,
            ),
          );
        }
      }
    }
  }

  return problems;
}

module.exports = { checkTools, declared };
