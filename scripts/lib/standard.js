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

// El modo de ramas del proyecto, de docs/preferences.md: "troncal" (también si no está) o "con versiones".
function branchMode(dir) {
  const match = (read(path.join(dir, "docs", "preferences.md")) || "").match(/^- Ramas: (troncal|con versiones)\./m);
  return match ? match[1] : "troncal";
}

// El modo de historial del proyecto, de docs/preferences.md: "por cambio" (también si no está) o "por día".
function historyMode(dir) {
  const match = (read(path.join(dir, "docs", "preferences.md")) || "").match(/^- Historial: (por cambio|por día)\./m);
  return match ? match[1] : "por cambio";
}

function hasStandard(dir) {
  const agents = read(path.join(dir, "AGENTS.md"));
  return Boolean(agents && agents.includes(START));
}

// Quita los bloques de código y el código en línea, para no confundirlos con texto.
function prose(text) {
  return text
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^```[\s\S]*?^```/gm, "")
    .replace(/`[^`\n]*`/g, "");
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

const LOGO_FOLDERS = ["docs/images", "docs/img", "assets", "assets/images", "public", "static", ".github", "images", "img", "."];
const GENERIC_LOGO =
  /(^|[-_.])(vite|react|next|vercel|vue|nuxt|angular|svelte|astro|remix|tauri|electron|expo|flutter|logo192|logo512|favicon|apple-touch|placeholder|default|sample|example)([-_.]|$)/i;
const DARK = /(dark|oscuro|negativo|night|white|blanco)/i;

// Un PNG de menos de 128 px de ancho es un icono, no un logotipo para mostrar. El ancho está en los bytes 16 a 19.
function wideEnough(file) {
  if (!/\.png$/i.test(file)) return true;
  try {
    const header = Buffer.alloc(24);
    const fd = fs.openSync(file, "r");
    fs.readSync(fd, header, 0, 24, 0);
    fs.closeSync(fd);
    return header.readUInt32BE(16) >= 128;
  } catch {
    return false;
  }
}

// Los logotipos propios del proyecto: archivos de imagen con "logo" en el nombre que no son los genéricos del framework.
function logos(dir) {
  const found = [];
  const project = path.basename(path.resolve(dir)).toLowerCase();
  for (const folder of LOGO_FOLDERS) {
    let entries;
    try {
      entries = fs.readdirSync(path.join(dir, folder));
    } catch {
      continue;
    }
    for (const name of entries) {
      const base = name.toLowerCase().replace(/\.[^.]+$/, "");
      const named = /logo|brand|marca|isotipo|emblem/.test(base) || (project.length > 2 && base.startsWith(project));
      const rel = path.posix.join(folder, name).replace(/^\.\//, "");
      if (named && /\.(svg|png|webp)$/i.test(name) && !GENERIC_LOGO.test(name) && !ignored(dir, rel) && wideEnough(path.join(dir, rel))) found.push(rel);
    }
  }
  return found;
}

function checkLogo(head, dir) {
  if (!dir) return [];
  const problems = [];
  const own = logos(dir);
  const used = [...head.matchAll(/(?:src|srcset)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:)?\/\//.test(u));
  if (used.some((u) => GENERIC_LOGO.test(path.basename(u)))) problems.push("Logotipo: la cabecera usa un logotipo genérico del framework; usa el del proyecto o solo el nombre");
  if (!own.length) return problems;
  if (!used.some((u) => own.some((o) => u.endsWith(o) || o.endsWith(u.replace(/^\.\//, ""))))) {
    problems.push(`Logotipo: el proyecto tiene ${own[0]}; ponlo en la cabecera en lugar del título (documents.md, README)`);
  }
  if (own.some((o) => DARK.test(path.basename(o))) && !/prefers-color-scheme:\s*dark/.test(head)) {
    problems.push('Logotipo: hay versión para fondo oscuro; usa <picture> con <source media="(prefers-color-scheme: dark)">');
  }
  return problems;
}

// Material visual del README (documents.md, README): un GIF, un carrusel o hasta tres capturas, en una sección del proyecto.
function checkMedia(list, dir) {
  const problems = [];
  let stills = 0;
  let animated = 0;
  list.forEach((section, index) => {
    const content = prose(section.lines.join("\n"));
    const images = [
      ...[...content.matchAll(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)].map((m) => ({ alt: m[1], src: m[2] })),
      ...[...content.matchAll(/<img\b[^>]*>/g)].map((m) => ({ alt: (m[0].match(/\balt=(["'])(.*?)\1/) || [])[2] || "", src: (m[0].match(/\bsrc=(["'])(.*?)\1/) || [])[2] || "" })),
    ].filter((i) => !/shields\.io|badge/i.test(i.src));
    for (const { alt, src } of images) {
      if (index === 0 || index === list.length - 1) problems.push(`Imágenes: ${src} va en la sección de uso o de funcionamiento, no en ${section.title}`);
      if (!alt.trim()) problems.push(`Imágenes: ${src} no tiene texto alternativo que diga qué se ve`);
      const remote = /^https?:/i.test(src);
      const file = path.join(dir, remote ? "" : decodeURI(src));
      // Un WebP solo es animado si lleva el bloque ANIM.
      const moving = /\.gif$/i.test(src) || (/\.webp$/i.test(src) && !remote && fs.existsSync(file) && fs.readFileSync(file).includes("ANIM"));
      if (moving) animated += 1;
      else stills += 1;
      if (remote) continue;
      if (!src.replace(/^\.\//, "").startsWith("docs/images/")) problems.push(`Imágenes: ${src} va en docs/images/`);
      if (!fs.existsSync(file)) problems.push(`Imágenes: ${src} no existe`);
      else if (fs.statSync(file).size > 5 * 1024 * 1024) problems.push(`Imágenes: ${src} pesa más de 5 MB`);
    }
  });
  if (animated > 1 || stills > 3 || (animated && stills)) problems.push("Imágenes: un GIF o carrusel, o hasta tres capturas; no las dos cosas");
  return problems;
}

function checkReadme(text, dir) {
  const problems = [];
  const body = prose(text);
  const head = text.split(/^---\s*$/m)[0];

  if (!/<div align="center">/.test(head)) problems.push('Cabecera: falta el bloque centrado (<div align="center">)');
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
    const allowed = !l || inBadges || /^<\/?(div|picture|source|img|a)\b/.test(l) || /^# /.test(l) || /^\*\*.+\*\*$/.test(l) || /^\[[^\]]+\]\(#/.test(l) || /^!\[/.test(l);
    if (!allowed) problems.push(`Cabecera: sobra "${l.slice(0, 50)}…"; la cabecera solo lleva el nombre, la frase en negrita, las insignias y el menú`);
    if (/<\/p>/.test(l)) inBadges = false;
  }

  const list = sections(text);
  const titles = list.map((s) => s.title);
  problems.push(...checkMedia(list, dir));
  if (list.length < 3 || list.length > 4) {
    problems.push(
      `Secciones: hay ${list.length} (${titles.join(", ")}); deben ser 3 o 4: Instalación, una o dos sobre el proyecto y Desarrollo. Cómo actualizar va al final de Instalación, la privacidad en Seguridad, y los límites, las preguntas frecuentes y los detalles en su documento de docs/, enlazado`,
    );
  }
  for (const title of titles) {
    if (title.split(/\s+/).length > 1) problems.push(`Secciones: "${title}" debe tener una sola palabra`);
  }
  if (titles.length && !/^(Instalación|Installation)$/.test(titles[0])) problems.push("Secciones: la primera debe ser Instalación");
  if (titles.length && !/^(Desarrollo|Development)$/.test(titles[titles.length - 1])) problems.push("Secciones: la última debe ser Desarrollo");
  problems.push(...checkLogo(head, dir));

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
    const closing = prose(lines.slice(lastTable + 1).join("\n"))
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .trim();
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

const VOSEO = /(?<!\p{L})(tenés|podés|querés|sabés|hacés|decís|venís|sos|mirá|fijate|tené|hacé|poné|andá|vení|decí)(?!\p{L})/iu;
const FORMATS = {
  adr: { table: /^\|\s*Status\s*\|\s*Date\s*\|/m, sections: 4, name: /^\d{4}-[a-z0-9-]+\.md$/, example: "0001-titulo.md" },
  lessons: { table: /^\|\s*Status\s*\|\s*Date\s*\|\s*Occurrences\s*\|/m, sections: 4, name: /^[a-z0-9-]+\.md$/, example: "titulo-en-kebab-case.md" },
  runbooks: { table: /^\|\s*Status\s*\|\s*Verified\s*\|/m, sections: 2, name: /^[a-z0-9-]+\.md$/, example: "deploy.md" },
  postmortems: { table: null, sections: 3, name: /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md$/, example: "AAAA-MM-DD-titulo.md" },
};

// El formato de un documento de las carpetas que se van sumando: nombre, cabecera de estado y apartados.
function checkFormat(relative, text) {
  const match = relative.match(/^docs\/(adr|lessons|runbooks|postmortems)\/([^/]+)$/);
  if (!match || match[2] === "README.md") return [];
  const format = FORMATS[match[1]];
  const problems = [];
  if (!format.name.test(match[2])) problems.push(`el nombre debe ser como ${format.example}`);
  if (format.table && !format.table.test(text))
    problems.push(
      `falta la tabla de estado del principio (${format.table.source
        .replace(/\\s\*|\\\||\^/g, " ")
        .replace(/\s+/g, " ")
        .trim()})`,
    );
  const headings = (prose(text).match(/^## /gm) || []).length;
  if (headings < format.sections) problems.push(`tiene ${headings} apartados; su formato pide al menos ${format.sections} (ver el README.md de la carpeta)`);
  return problems;
}

const REPORT_HEADING =
  /^#{1,6}\s*(Introducción|Conclusi[oó]n(es)?|Resumen ejecutivo|Antecedentes|Objetivo del documento|Alcance del documento|Introduction|Conclusions?|Executive summary|Background)\s*$/im;
const FILLER =
  /(es importante (destacar|señalar|mencionar|notar|tener en cuenta)|cabe (señalar|mencionar|destacar)|en este documento (se|vamos)|el presente documento|a continuación se (detalla|describe|presenta|explica)|vale la pena (mencionar|destacar)|en conclusión|como se mencionó anteriormente|it is important to note|in this document we)/i;
const MAX_PARAGRAPH_WORDS = 80;
const MAX_SENTENCE_WORDS = 45;

// Formato legible: un documento dice qué se hace, no es un informe. Títulos sin saltos, párrafos y frases cortos,
// sin títulos ni frases de informe y sin emojis.
function checkReadable(text) {
  const problems = [];
  const body = prose(text);
  const headings = (body.match(/^#{1,6} .+$/gm) || []).map((h) => h.match(/^#+/)[0].length);
  if (headings.filter((l) => l === 1).length > 1) problems.push("tiene más de un título principal (#)");
  for (let i = 1; i < headings.length; i++) {
    if (headings[i] > headings[i - 1] + 1) {
      problems.push(`salta del nivel ${headings[i - 1]} al ${headings[i]} de título`);
      break;
    }
  }
  const report = body.match(REPORT_HEADING);
  if (report) problems.push(`"${report[0].replace(/^#+\s*/, "")}" es un título de informe: un documento del proyecto dice qué se hace aquí, sin introducción ni conclusión`);
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((p) =>
      p
        .split("\n")
        .filter((l) => !/^\s*(#|\||[-*+] |\d+\. |>|<)/.test(l))
        .join(" ")
        .trim(),
    )
    .filter(Boolean);
  for (const paragraph of paragraphs) {
    const filler = paragraph.match(FILLER);
    if (filler) problems.push(`"${filler[0]}" es relleno de informe: quítalo y di la idea directamente`);
    const count = words(paragraph);
    if (count > MAX_PARAGRAPH_WORDS) problems.push(`un párrafo de ${count} palabras ("${paragraph.slice(0, 40)}…"); pártelo o pásalo a una lista (máximo ${MAX_PARAGRAPH_WORDS})`);
    for (const sentence of paragraph.split(/(?<=[.!?])\s+/)) {
      const n = words(sentence);
      if (n > MAX_SENTENCE_WORDS) problems.push(`una frase de ${n} palabras ("${sentence.slice(0, 40)}…"); pártela (máximo ${MAX_SENTENCE_WORDS})`);
    }
  }
  if (EMOJI.test(body)) problems.push("quita los emojis");
  return problems;
}

function checkVoice(text) {
  const match = prose(text).match(VOSEO);
  return match ? [`"${match[0]}" es voseo: escribe en español neutro (tienes, puedes)`] : [];
}

// El ancla que GitHub genera para un encabezado.
function slug(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[`*_[\]()]/g, "")
    .replace(/[^\p{L}\p{N} -]/gu, "")
    .replace(/ /g, "-");
}

function anchors(text) {
  return new Set((prose(text).match(/^#{1,6} .+$/gm) || []).map((h) => slug(h.replace(/^#+ /, ""))));
}

// Enlaces relativos que apuntan a un archivo o a una sección que no existe.
function checkLinks(dir, relative, text) {
  const problems = [];
  const base = path.dirname(path.join(dir, relative));
  for (const m of prose(text).matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1];
    if (/^(https?:|mailto:|tel:)/.test(target)) continue;
    const [file, anchor] = target.split("#");
    const destination = file ? path.resolve(base, decodeURI(file)) : path.join(dir, relative);
    if (file && !fs.existsSync(destination)) {
      problems.push(`el enlace ${target} apunta a algo que no existe`);
      continue;
    }
    if (anchor && destination.endsWith(".md") && fs.statSync(destination).isFile()) {
      if (!anchors(read(destination) || "").has(decodeURI(anchor).toLowerCase())) problems.push(`el enlace ${target} apunta a una sección que no existe`);
    }
  }
  return problems;
}

// Cada carpeta que se va sumando tiene su README.md con todos sus documentos; los ADR, en orden.
function checkIndexes(dir) {
  const result = {};
  for (const folder of ["adr", "lessons", "runbooks", "postmortems", "specs", "guidelines"]) {
    const base = path.join(dir, "docs", folder);
    if (!fs.existsSync(base)) continue;
    const entries = fs.readdirSync(base, { withFileTypes: true }).filter((e) => e.name !== "README.md" && !e.name.startsWith("."));
    if (!entries.length) continue;
    const index = read(path.join(base, "README.md"));
    const rel = `docs/${folder}/README.md`;
    if (index === null) {
      result[rel] = ["falta el índice de la carpeta"];
      continue;
    }
    const problems = entries.filter((e) => !index.includes(`](${e.name}`) && !index.includes(`](${e.name}/`) && !index.includes(`](./${e.name}`)).map((e) => `falta ${e.name} en el índice`);
    if (folder === "adr") {
      const numbers = [...index.matchAll(/\]\((\d{4})-/g)].map((m) => m[1]);
      if (numbers.join() !== [...numbers].sort().join()) problems.push("los ADR del índice no van en orden de número");
    }
    if (problems.length) result[rel] = problems;
  }
  return result;
}

function checkChangelog(dir) {
  const text = read(path.join(dir, "CHANGELOG.md"));
  if (text === null || fs.existsSync(path.join(dir, "release-please-config.json"))) return [];
  return /^## \[Unreleased\]/m.test(text) ? [] : ["sin release-please, empieza con ## [Unreleased] y sigue Keep a Changelog (documents.md, CHANGELOG)"];
}

function checkAgents(text) {
  const problems = [];
  if (!text.includes(START) || !text.includes(END)) problems.push("faltan las marcas agentic-project-standard:start y :end");
  else if (!/Estándar: agentic-project-standard/.test(text.slice(text.indexOf(START), text.indexOf(END)))) {
    problems.push('el bloque no dice "Estándar: agentic-project-standard <versión>"');
  } else if (!text.slice(text.indexOf(START), text.indexOf(END)).includes("docs/preferences.md")) {
    problems.push("falta la regla que manda leer docs/preferences.md");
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
// La guía de uso (documents.md, Guía de uso): para quien usa la web o la aplicación, no para quien la programa.
const GUIDES = [
  { sections: ["Antes de empezar", "Tareas", "Problemas frecuentes", "Ayuda"], end: /^Al terminar\b/m, table: "| Aviso | Causa | Solución |" },
  { sections: ["Before you start", "Tasks", "Troubleshooting", "Help"], end: /^When you finish\b/m, table: "| Message | Cause | Fix |" },
];
// Archivos, rutas de código y comandos, con o sin acentos graves. Un botón como "Activar/Desactivar" no es código.
const CODE_IN_GUIDE =
  /```|~~~|\b[\w-]+(\/[\w.-]+)*\.(js|jsx|ts|tsx|mjs|py|go|rb|java|json|ya?ml|sh|ps1)\b|\b(npm|pnpm|yarn|npx|pip|python|node|git|docker)\s+(run|start|install|test|build|add|exec|clone|commit|push|compose)\b/;

function checkUserGuide(text, hasInterface) {
  const problems = [];
  const titles = [...text.matchAll(/^## (.+?)\s*$/gm)].map((m) => m[1]);
  const guide = GUIDES.find((g) => g.sections.includes(titles[0])) || GUIDES[0];
  const [before, tasksTitle, troubles, help] = guide.sections;
  if (titles.join("|") !== guide.sections.join("|")) problems.push(`sus apartados son, en este orden: ${guide.sections.join(", ")}`);
  const section = (name) => (text.split(new RegExp(`^## ${name}\\s*$`, "m"))[1] || "").split(/^## /m)[0];
  const intro = text
    .split(/^## /m)[0]
    .replace(/^# .*$/m, "")
    .trim();
  if (!intro) problems.push("falta la entrada: para quién es y qué permite hacer");
  const tasks = section(tasksTitle).split(/^### /m).slice(1);
  if (!tasks.length) problems.push(`"${tasksTitle}" lleva un "### " por cada tarea que hace la persona`);
  for (const task of tasks) {
    const name = task.split("\n")[0].trim();
    if (task.includes("Por definir")) continue;
    if (!/^1\. /m.test(task) || !/^2\. /m.test(task)) problems.push(`"${name}" no tiene pasos numerados (al menos dos)`);
    if (!guide.end.test(task)) problems.push(`"${name}" no dice qué se ve al terminar`);
  }
  const table = section(troubles);
  if (!table.includes(guide.table) && !table.includes("Por definir")) problems.push(`"${troubles}" es una tabla: ${guide.table}`);
  for (const name of [before, help]) if (!section(name).trim()) problems.push(`"${name}" está vacío`);
  // En una API, una skill o una librería los comandos y el código son la tarea; en una interfaz, sobran.
  const prose_ = text.replace(/\]\([^)]*\)/g, "]").replace(/README\.md/g, "");
  if (hasInterface && CODE_IN_GUIDE.test(prose_)) problems.push("la guía es para quien usa la aplicación: sin comandos, archivos ni rutas de código");
  return problems;
}

// Lo que el asistente lee al empezar tiene tope (process.md, Lectura): salen de las guías actuales, con la mediana en 1 KB.
const MAX_AGENTS_BYTES = 8 * 1024;
const MAX_GUIDE_BYTES = 6 * 1024;
function checkSize(rel, text) {
  const size = Buffer.byteLength(text);
  const kb = (size / 1024).toFixed(1);
  if (rel === "AGENTS.md" && size > MAX_AGENTS_BYTES) return [`pesa ${kb} KB y el tope es 8 KB: es lo primero que lee el asistente; enlaza lo largo a su documento (process.md, Lectura)`];
  if (/^docs\/guidelines\/(?!README\.md)[^/]+\.md$/.test(rel) && size > MAX_GUIDE_BYTES)
    return [`pesa ${kb} KB y el tope es 6 KB: divídela por tema o enlaza lo largo a su documento (process.md, Lectura)`];
  return [];
}

// El mapa de lectura de AGENTS.md: existe, nombra solo archivos que existen y no deja ninguna guía fuera.
function checkReadingMap(dir, text) {
  if (!text.includes(START)) return [];
  const match = text.match(/^### Qué leer según la tarea\r?\n([\s\S]*?)(?=^### |<!-- agentic-project-standard:end -->)/m);
  if (!match) return ['falta el apartado "Qué leer según la tarea": /aps:update lo añade con las guías que el proyecto tiene'];
  const problems = [];
  const named = [
    ...match[1]
      .split(/\r?\n/)
      .filter((l) => l.startsWith("|"))
      .join("\n")
      .matchAll(/`([^`]+)`/g),
  ]
    .map((m) => m[1])
    .filter((t) => /\.(md|json)$|\/$/.test(t) && !/[<{*]/.test(t));
  for (const file of new Set(named)) if (!fs.existsSync(path.join(dir, file))) problems.push(`el mapa de lectura nombra ${file}, que no existe`);
  const guides = path.join(dir, "docs", "guidelines");
  if (fs.existsSync(guides)) {
    for (const name of fs.readdirSync(guides)) {
      if (name.endsWith(".md") && name !== "README.md" && !match[1].includes(`docs/guidelines/${name}`)) problems.push(`docs/guidelines/${name} no está en el mapa de lectura`);
    }
  }
  return problems;
}

// Las preferencias de respuesta son un conjunto cerrado, para que un filtro pueda comprobarlas (process.md, Preferencias).
const RESPONSE_PREFERENCES = { Detalle: ["breve", "normal", "detallado"], Idioma: ["español", "inglés"] };
function checkPreferences(text) {
  const problems = [];
  for (const [name, values] of Object.entries(RESPONSE_PREFERENCES)) {
    const lines = [...text.matchAll(new RegExp(`^- ${name}: (.*?)\\.?\\s*$`, "gm"))];
    if (lines.length > 1) problems.push(`la preferencia ${name} está dos veces; deja una sola`);
    if (lines[0] && !values.includes(lines[0][1])) problems.push(`${name}: "${lines[0][1]}" no es un valor válido; usa ${values.slice(0, -1).join(", ")} o ${values.at(-1)}`);
  }
  return problems;
}

// Los errores propios de los hooks de las últimas 24 horas (hook.js los anota en aps-hooks/errores.log): un filtro roto
// deja seguir en silencio, así que /aps:check los muestra.
function checkHookErrors() {
  const file = path.join(require("node:os").tmpdir(), "aps-hooks", "errores.log");
  const text = read(file);
  if (!text) return [];
  const since = Date.now() - 24 * 60 * 60 * 1000;
  const recent = text.split(/\r?\n/).filter((line) => /^\d{4}-\d\d-\d\dT/.test(line) && Date.parse(line.slice(0, 24)) >= since);
  if (!recent.length) return [];
  return [...recent.slice(-5).map((line) => `un hook falló por un error propio: ${line.slice(25)}`), `${recent.length} error(es) en las últimas 24 horas; el detalle está en ${file}`];
}

// Cada lección enlaza la prueba o el eval que impide que el error vuelva, o dice por qué no se puede probar.
function checkLessonProof(dir, rel, text) {
  if (!/^docs\/lessons\/(?!README\.md)[^/]+\.md$/.test(rel) || /^\|\s*Obsolete\s*\|/m.test(text)) return [];
  const section = text.split(/\r?\n## /).find((part) => /^(Prueba|Test)\s*(\r?\n|$)/.test(part));
  if (section === undefined) return ['falta el apartado "## Prueba": la prueba o el eval que impide que el error vuelva, o "No se puede probar:" y el motivo'];
  if (/^(No se puede probar|Cannot be tested):[ \t]*\S/m.test(section)) return [];
  const files = [...section.matchAll(/`([^`]+\/[^`]+)`/g)].map((m) => m[1]);
  if (!files.length) return ['en "## Prueba", enlaza la prueba con su ruta entre acentos graves o escribe "No se puede probar:" y el motivo'];
  return files.filter((file) => !fs.existsSync(path.join(dir, file))).map((file) => `la prueba nombra ${file}, que no existe`);
}

function checkFile(dir, relative) {
  const rel = relative.split(path.sep).join("/");
  const text = read(path.join(dir, rel));
  if (text === null) return [];
  if (rel === "README.md") return checkReadme(text, dir).concat(checkVoice(text), checkReadable(text));
  if (rel === "AGENTS.md") return checkAgents(text).concat(checkSize(rel, text), checkReadingMap(dir, text), checkVoice(text), checkReadable(text));
  if (rel === "docs/preferences.md") {
    const problems = checkPreferences(text);
    if (!/^- Ramas: (troncal|con versiones)\./m.test(text)) problems.push('falta la preferencia de ramas ("- Ramas: troncal." o "- Ramas: con versiones.")');
    if (!/^- Historial: (por cambio|por día)\./m.test(text)) problems.push('falta la preferencia de historial ("- Historial: por cambio." o "- Historial: por día.")');
    return problems.concat(checkPlaceholders(text), checkVoice(text), checkReadable(text));
  }
  if (rel === "docs/user-guide.md")
    return checkUserGuide(text, fs.existsSync(path.join(dir, "docs", "guidelines", "frontend.md"))).concat(checkPlaceholders(text), checkVoice(text), checkReadable(text));
  if (/\.(md|ya?ml|json)$/.test(rel) && (rel.startsWith("docs/") || rel.startsWith(".github/") || !rel.includes("/"))) {
    const problems = checkPlaceholders(text);
    if (rel.endsWith(".md")) problems.push(...checkFormat(rel, text), ...checkLessonProof(dir, rel, text), ...checkSize(rel, text), ...checkVoice(text), ...checkReadable(text));
    return problems;
  }
  return [];
}

function files(dir, folder) {
  const base = path.join(dir, folder);
  if (!fs.existsSync(base)) return [];
  return fs
    .readdirSync(base, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) =>
      path
        .relative(dir, path.join(e.parentPath || e.path, e.name))
        .split(path.sep)
        .join("/"),
    );
}

function checkAll(dir) {
  const result = {};
  const add = (rel, problems) => {
    if (problems.length) result[rel] = (result[rel] || []).concat(problems);
  };
  add("(raíz)", checkRoot(dir));
  if (read(path.join(dir, "AGENTS.md"))?.includes(START) && !fs.existsSync(path.join(dir, "docs", "preferences.md"))) {
    add("docs/preferences.md", ["falta: es donde el proyecto guarda sus preferencias, como el modo de historial (process.md, Preferencias)"]);
  }
  if (fs.existsSync(path.join(dir, "docs", "user-guide.md")) && !read(path.join(dir, "README.md"))?.includes("docs/user-guide.md")) {
    add("README.md", ["no enlaza la guía de uso (docs/user-guide.md)"]);
  }
  for (const rel of ["README.md", "AGENTS.md", "CLAUDE.md", ...files(dir, "docs"), ...files(dir, ".github")]) {
    add(rel, checkFile(dir, rel));
    const text = rel.endsWith(".md") && read(path.join(dir, rel));
    if (text) add(rel, checkLinks(dir, rel, text));
  }
  for (const [rel, problems] of Object.entries(checkIndexes(dir))) add(rel, problems);
  add("CHANGELOG.md", checkChangelog(dir));
  return result;
}

// El .gitignore: ignora secretos y archivos personales de los asistentes, no oculta ninguna ruta que rige el estándar y
// no deja subido nada que ahora se ignora. Solo avisa: nunca borra ni toca el historial.
const SECRET_SAMPLES = [".env", ".env.production", ".dev.vars", "clave.pem", "clave.key", "id_rsa", "credentials.json", "secrets.json"];
const PERSONAL_SAMPLES = [".claude/settings.local.json", "CLAUDE.local.md"];
const MAP_SAMPLES = [
  "README.md",
  "AGENTS.md",
  "CLAUDE.md",
  "CHANGELOG.md",
  ".env.example",
  ".mcp.json",
  "docs/glossary.md",
  "docs/adr/0001-titulo.md",
  "docs/api/openapi.json",
  "docs/images/logo.png",
  "docs/runbooks/deploy.md",
  "docs/specs/funcion/spec.md",
  ".github/workflows/ci.yml",
  ".github/pull_request_template.md",
  ".github/CODEOWNERS",
  ".claude/skills/ponytail/SKILL.md",
  ".agents/skills/ponytail/SKILL.md",
  ".claude/settings.json",
  ".codex/config.toml",
];
const SECRET_TRACKED = /(^|\/)(\.env(\.(?!example$|sample$|template$)[\w.-]+)?|\.dev\.vars|[^/]*\.(pem|key|p12|pfx)|id_(rsa|ed25519|ecdsa)|credentials\.json|secrets?\.(json|ya?ml|toml))$/i;

function checkGitignore(dir) {
  const git = (args) => require("node:child_process").execFileSync("git", ["-c", "core.quotepath=false", ...args], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  try {
    git(["rev-parse", "--git-dir"]);
  } catch {
    return [];
  }
  const problems = [];
  if (!fs.existsSync(path.join(dir, ".gitignore")))
    problems.push("falta el .gitignore: ignora dependencias, compilados, cachés, secretos y archivos personales de los asistentes (files.md, .gitignore)");
  for (const file of SECRET_SAMPLES) if (!ignored(dir, file)) problems.push(`${file} no está ignorado: un secreto puede subirse; añade su línea al .gitignore (security.md)`);
  for (const file of PERSONAL_SAMPLES) if (!ignored(dir, file)) problems.push(`${file} no está ignorado: es personal de cada persona; añade su línea al .gitignore`);
  if (ignored(dir, ".env.example")) problems.push(".env.example está ignorado: es el ejemplo sin valores y se sube; añade !.env.example después de .env.*");
  for (const file of MAP_SAMPLES)
    if (file !== ".env.example" && ignored(dir, file)) problems.push(`${file} queda oculto: una línea del .gitignore ignora una ruta que rige el estándar; búscala con git check-ignore -v ${file}`);
  let tracked = [];
  let tracked_ignored = [];
  try {
    tracked = git(["ls-files"]).split("\n").filter(Boolean);
    tracked_ignored = git(["ls-files", "-ci", "--exclude-standard"]).split("\n").filter(Boolean);
  } catch {
    // Sin lista de archivos no se comprueba.
  }
  for (const file of tracked.filter((f) => SECRET_TRACKED.test(f)))
    problems.push(`${file} está subido y puede llevar secretos: sácalo del índice (git rm --cached ${file}), rota sus claves y añade su línea al .gitignore`);
  for (const file of tracked_ignored.filter((f) => !SECRET_TRACKED.test(f)))
    problems.push(`${file} está subido y el .gitignore ya lo ignora: git rm --cached ${file} lo saca del índice sin borrar el archivo ni el historial`);
  return problems;
}

// ODD: la lista cerrada de lo que es de alto riesgo (la misma que la guía de pruebas, "Alto riesgo"). Todo lo demás son
// documentos y textos: nivel orgánico. Una ruta devuelve su categoría o null.
const CODE = /\.(js|mjs|cjs|ts|tsx|jsx|py|go|rs|java|kt|kts|rb|php|cs|c|cc|cpp|h|hpp|swift|sh|bash|ps1|vue|svelte)$/;
const RISK = [
  [
    "dependencias",
    /(^|\/)(package(-lock)?\.json|pnpm-lock\.yaml|yarn\.lock|pyproject\.toml|uv\.lock|poetry\.lock|requirements[\w.-]*\.txt|go\.(mod|sum)|Cargo\.(toml|lock)|pom\.xml|build\.gradle(\.kts)?|composer\.(json|lock)|Gemfile(\.lock)?)$/,
  ],
  ["secretos", /(^|\/)(\.env(\.(?!example$|sample$|template$)[\w.-]+)?|\.dev\.vars|[^/]*\.(pem|key|p12|pfx)|id_(rsa|ed25519|ecdsa)|credentials\.json|secrets?\.(json|ya?ml|toml))$/i],
  ["automatización", /^\.github\/(workflows\/|dependabot\.yml$)|(^|\/)(release-please-config\.json|\.release-please-manifest\.json)$/],
  ["asistentes", /^(hooks\/|\.codex\/|\.claude\/(settings\.json|hooks\/)|\.mcp\.json$)/],
  ["despliegue", /(^|\/)(Dockerfile|compose\.ya?ml|docker-compose\.ya?ml|Makefile|Taskfile\.ya?ml)$|^(infra|k8s|helm)\/|\.tf$/],
  ["base de datos", /(^|\/)migrations\/|\.sql$|(^|\/)schema\.prisma$/],
  ["contrato", /^docs\/api\/openapi\.json$/],
  ["reglas", /^(AGENTS|CLAUDE)\.md$|^docs\/guidelines\/|^\.github\/(CODEOWNERS|SECURITY\.md)$/],
];
const THIRD_PARTY = /^\.(claude|agents)\/skills\//;
const TEST_FILE = /(^|\/)(tests?|spec|__tests__|e2e)\/|[._-](test|spec)\.\w+$|_test\.go$|Tests?\.(java|cs|kt)$|(^|\/)test_[^/]+\.py$/i;

function isTest(relative) {
  return TEST_FILE.test(relative);
}

function classify(relative) {
  const file = relative.replace(/\\/g, "/");
  if (THIRD_PARTY.test(file)) return null;
  const found = RISK.find(([, pattern]) => pattern.test(file));
  if (found) return found[0];
  return CODE.test(file) ? "código" : null;
}

// El nivel de un cambio: orgánico si todos sus archivos son documentos o textos; completo si no. Con `code`, el
// código que no es una prueba, y con `tests`, las pruebas.
function riskOf(files) {
  const list = files.map((f) => f.replace(/\\/g, "/"));
  return {
    level: list.some((f) => classify(f)) ? "completo" : "orgánico",
    code: list.filter((f) => classify(f) === "código" && !isTest(f)),
    tests: list.filter((f) => isTest(f)),
  };
}

module.exports = {
  checkHookErrors,
  checkPreferences,
  classify,
  riskOf,
  isTest,
  checkGitignore,
  branchMode,
  historyMode,
  checkReadable,
  checkVoice,
  ignored,
  hasStandard,
  checkReadme,
  checkAgents,
  checkPlaceholders,
  checkRoot,
  checkFile,
  checkAll,
  read,
  words,
  START,
};
