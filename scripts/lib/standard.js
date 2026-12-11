// Reglas del estándar que se pueden comprobar sin el asistente: las usan validate.js y los hooks.
// Sin dependencias: Node.js 18 o superior.

const fs = require("node:fs");
const path = require("node:path");

const START = "<!-- agentic-project-standard:start -->";
const END = "<!-- agentic-project-standard:end -->";
const ROOT_DOCS = new Set(["README.md", "AGENTS.md", "CLAUDE.md", "CHANGELOG.md", "LICENSE.md"]);
const PLACEHOLDER = /\{\{[A-Z][A-Z0-9_]*(?::[^}\n]*)?\}\}/;
const EMOJI = /\p{Extended_Pictographic}/u;

function read(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

// true si Git ignora esa ruta del proyecto: un documento ahí no se subiría.
function ignored(dir, relative) {
  try {
    require("node:child_process").execFileSync("git", ["check-ignore", "-q", "--no-index", relative], { cwd: dir, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function hasStandard(dir) {
  const agents = read(path.join(dir, "AGENTS.md"));
  return Boolean(agents && agents.includes(START));
}

// Quita los bloques de código y el código en línea, para no confundirlos con texto.
function prose(text) {
  return text.replace(/^```[\s\S]*?^```/gm, "").replace(/`[^`\n]*`/g, "");
}

function words(text) {
  const clean = text
    .replace(/`[^`]*`/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[*_|]/g, " ");
  return clean.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

function sections(text) {
  const result = [];
  let current = null;
  let fenced = false;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("```")) fenced = !fenced;
    const heading = !fenced && line.match(/^## (.+)$/);
    if (heading) {
      current = { title: heading[1].trim(), lines: [] };
      result.push(current);
    } else if (current) {
      current.lines.push(line);
    }
  }
  return result;
}

function checkPlaceholders(text) {
  const match = prose(text).match(PLACEHOLDER);
  return match ? [`queda la marca ${match[0]} sin sustituir`] : [];
}

function checkReadme(text, dir) {
  const problems = [];
  const body = prose(text);
  const head = text.split(/^---\s*$/m)[0];

  if (!/<div align="center">/.test(head)) problems.push("Cabecera: falta el bloque centrado (<div align=\"center\">)");
  const summary = head.match(/^\*\*(.+)\*\*\s*$/m);
  if (!summary) problems.push("Cabecera: falta la frase en negrita que dice qué es y qué hace");
  else if (words(summary[1]) > 20) problems.push(`Cabecera: la frase en negrita tiene ${words(summary[1])} palabras; deben ser 20 o menos`);
  if (/agentic--project--standard/.test(text)) problems.push("Cabecera: quita la insignia de agentic-project-standard");
  const title = head.match(/^# (.+)$/m);
  if (title && /\s[·|–—-]\s/.test(title[1])) problems.push(`Cabecera: el título "${title[1]}" lleva un solo nombre`);
  let inBadges = false;
  for (const line of head.split(/\r?\n/)) {
    const l = line.trim();
    if (/^<p\b/.test(l)) inBadges = true;
    const allowed =
      !l || inBadges || /^<\/?(div|picture|source|img|a)\b/.test(l) || /^# /.test(l) || /^\*\*.+\*\*$/.test(l) || /^\[[^\]]+\]\(#/.test(l) || /^!\[/.test(l);
    if (!allowed) problems.push(`Cabecera: sobra "${l.slice(0, 50)}…"; la cabecera solo lleva el nombre, la frase en negrita, las insignias y el menú`);
    if (/<\/p>/.test(l)) inBadges = false;
  }

  const list = sections(text);
  const titles = list.map((s) => s.title);
  if (list.length < 3 || list.length > 4) {
    problems.push(`Secciones: hay ${list.length} (${titles.join(", ")}); deben ser 3 o 4: Instalación, una o dos sobre el proyecto y Desarrollo. Cómo actualizar va al final de Instalación, la privacidad en Seguridad, y los límites, las preguntas frecuentes y los detalles en su documento de docs/, enlazado`);
  }
  for (const title of titles) {
    if (title.split(/\s+/).length > 1) problems.push(`Secciones: "${title}" debe tener una sola palabra`);
  }
  if (titles.length && !/^(Instalación|Installation)$/.test(titles[0])) problems.push("Secciones: la primera debe ser Instalación");
  if (titles.length && !/^(Desarrollo|Development)$/.test(titles[titles.length - 1])) problems.push("Secciones: la última debe ser Desarrollo");

  const menu = head.match(/^\[[^\]]+\]\(#[^)]*\)(\s*·\s*\[[^\]]+\]\([^)]*\))*\s*$/m);
  if (!menu) problems.push("Cabecera: falta el menú con un enlace por sección");
  else {
    const links = (menu[0].match(/\]\(#/g) || []).length;
    if (links !== list.length) problems.push(`Cabecera: el menú tiene ${links} enlaces a secciones y hay ${list.length} secciones`);
  }

  const install = list.find((s) => /^(Instalación|Installation)$/.test(s.title));
  if (install) {
    const content = install.lines.join("\n");
    const first = install.lines.find((l) => l.trim());
    if (!first || !/^(Necesitas|You need)/.test(first.trim())) problems.push('Instalación: empieza con "Necesitas…" y todos los requisitos en una frase');
    const blocks = (content.match(/^```/gm) || []).length / 2;
    if (blocks < 1) problems.push("Instalación: falta el bloque con los comandos");
    if (blocks > 3) problems.push(`Instalación: tiene ${blocks} bloques de comandos; usa uno, o uno por asistente o sistema`);
  }

  let fenced = false;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("```")) fenced = !fenced;
    if (fenced || !/^\|/.test(line) || /^\|[\s|:-]+\|?\s*$/.test(line)) continue;
    for (const cell of line.split("|").slice(1, -1)) {
      const count = words(cell);
      if (count >= 30) problems.push(`Tablas: la celda "${cell.trim().slice(0, 40)}…" tiene ${count} palabras; deben ser menos de 30`);
    }
  }

  for (const section of list.slice(1, -1)) {
    if (/^(Seguridad|Security)$/.test(section.title)) continue;
    const lines = section.lines;
    const lastTable = lines.map((l) => /^\|/.test(l)).lastIndexOf(true);
    if (lastTable < 0) continue;
    const closing = prose(lines.slice(lastTable + 1).join("\n")).replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim();
    const sentences = (closing.match(/[.!?](\s|$)/g) || []).length;
    if (closing.split(/\n\s*\n/).length > 1 || sentences > 1) {
      problems.push(`${section.title}: después de la tabla va, como mucho, una frase de cierre; hay ${sentences}`);
    } else if (words(closing) >= 30) {
      problems.push(`${section.title}: la frase de cierre tiene ${words(closing)} palabras; deben ser menos de 30`);
    }
  }

  if (/por definir/i.test(body)) problems.push('Contenido: quita "Por definir"; lo que falta se dice en el resumen');
  if (EMOJI.test(body)) problems.push("Voz: quita los emojis");

  const development = list.find((s) => /^(Desarrollo|Development)$/.test(s.title));
  if (development) {
    const content = development.lines.join("\n");
    if (!/^\|\s*(Carpeta|Folder)\s*\|/m.test(content)) problems.push("Desarrollo: falta la tabla de carpetas (| Carpeta | Contenido |)");
    const last = development.lines.filter((l) => l.trim()).pop() || "";
    const license = dir && fs.existsSync(path.join(dir, "LICENSE"));
    if (license && !/^\*\*(Licencia|License):\*\*/.test(last)) problems.push("Desarrollo: termina con **Licencia:** y su enlace");
  }

  return problems.concat(checkPlaceholders(text));
}

function checkAgents(text) {
  const problems = [];
  if (!text.includes(START) || !text.includes(END)) problems.push("faltan las marcas agentic-project-standard:start y :end");
  else if (!/Estándar: agentic-project-standard/.test(text.slice(text.indexOf(START), text.indexOf(END)))) {
    problems.push('el bloque no dice "Estándar: agentic-project-standard <versión>"');
  }
  return problems.concat(checkPlaceholders(text));
}

function checkRoot(dir) {
  return fs
    .readdirSync(dir)
    .filter((name) => name.toLowerCase().endsWith(".md") && !ROOT_DOCS.has(name))
    .map((name) => `${name}: en la raíz solo van README.md, AGENTS.md, CLAUDE.md y CHANGELOG.md; muévelo a su sitio del mapa`);
}

// Qué comprobar en un archivo, según su ruta relativa al proyecto.
function checkFile(dir, relative) {
  const rel = relative.split(path.sep).join("/");
  const text = read(path.join(dir, rel));
  if (text === null) return [];
  if (rel === "README.md") return checkReadme(text, dir);
  if (rel === "AGENTS.md") return checkAgents(text);
  if (/\.(md|ya?ml|json)$/.test(rel) && (rel.startsWith("docs/") || rel.startsWith(".github/") || !rel.includes("/"))) {
    return checkPlaceholders(text);
  }
  return [];
}

function files(dir, folder) {
  const base = path.join(dir, folder);
  if (!fs.existsSync(base)) return [];
  return fs
    .readdirSync(base, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.relative(dir, path.join(e.parentPath || e.path, e.name)).split(path.sep).join("/"));
}

function checkAll(dir) {
  const result = {};
  const add = (rel, problems) => {
    if (problems.length) result[rel] = (result[rel] || []).concat(problems);
  };
  add("(raíz)", checkRoot(dir));
  for (const rel of ["README.md", "AGENTS.md", "CLAUDE.md", ...files(dir, "docs"), ...files(dir, ".github")]) {
    add(rel, checkFile(dir, rel));
  }
  return result;
}

module.exports = { ignored, hasStandard, checkReadme, checkAgents, checkPlaceholders, checkRoot, checkFile, checkAll, read, words, START };
