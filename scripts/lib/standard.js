// Reglas del estándar que se pueden comprobar sin el asistente: las usan validate.js y los hooks.
// Sin dependencias: Node.js 18 o superior.

const fs = require("node:fs");
const path = require("node:path");
const { say } = require("./language");
const { SOURCE } = require("./code");
const branches = require("./branches");

// Un archivo que tiene o puede tener secretos; sus ejemplos, sin más sufijos, no.
const SECRET_FILE = /(^|\/)(\.env(\.(?!example$|sample$|template$)[\w.-]+)?|\.dev\.vars|[^/]*\.(pem|key|p12|pfx)|id_(rsa|ed25519|ecdsa)|credentials\.json|secrets?\.(json|ya?ml|toml))$/i;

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

// El modo de ramas del proyecto, de docs/preferences.md: "troncal" (también si no está), "con versiones" o "según modelo".
function branchMode(dir) {
  const match = (read(path.join(dir, "docs", "preferences.md")) || "").match(/^- Ramas: (troncal|con versiones|según modelo)\./m);
  return match ? match[1] : "troncal";
}

// El modo de historial del proyecto, de docs/preferences.md: "por cambio" (también si no está) o "por día".
function historyMode(dir) {
  const match = (read(path.join(dir, "docs", "preferences.md")) || "").match(/^- Historial: (por cambio|por día)\./m);
  return match ? match[1] : "por cambio";
}

// La raíz del proyecto con el estándar al que pertenece una carpeta, o null: ella o, dentro de un repositorio, una de las
// de encima hasta la raíz de este. Sin repositorio solo cuenta la propia carpeta: así nada se hereda de fuera.
function projectRoot(dir) {
  const marked = (at) => Boolean(read(path.join(at, "AGENTS.md"))?.includes(START));
  const above = (from) => {
    let found = null;
    for (let at = from; ; at = path.dirname(at)) {
      if (!found && marked(at)) found = at;
      if (fs.existsSync(path.join(at, ".git"))) return found;
      if (at === path.dirname(at)) return marked(from) ? from : null;
    }
  };
  const from = path.resolve(dir);
  const found = above(from);
  if (found) return found;
  // Un enlace a una subcarpeta del proyecto: las carpetas de encima son las de su destino.
  try {
    const real = fs.realpathSync.native(from);
    return real === from ? null : above(real);
  } catch {
    return null;
  }
}

function hasStandard(dir) {
  return projectRoot(dir) !== null;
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
  return match ? [say(`queda la marca ${match[0]} sin sustituir`, `the placeholder ${match[0]} is still not replaced`)] : [];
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
  if (used.some((u) => GENERIC_LOGO.test(path.basename(u))))
    problems.push(
      say(
        "Logotipo: la cabecera usa un logotipo genérico del framework; usa el del proyecto o solo el nombre",
        "Logo: the header uses a generic framework logo; use the project's own or just the name",
      ),
    );
  if (!own.length) return problems;
  if (!used.some((u) => own.some((o) => u.endsWith(o) || o.endsWith(u.replace(/^\.\//, ""))))) {
    problems.push(
      say(
        `Logotipo: el proyecto tiene ${own[0]}; ponlo en la cabecera en lugar del título (documents.md, README)`,
        `Logo: the project has ${own[0]}; put it in the header instead of the title (documents.md, README)`,
      ),
    );
  }
  if (own.some((o) => DARK.test(path.basename(o))) && !/prefers-color-scheme:\s*dark/.test(head)) {
    problems.push(
      say(
        'Logotipo: hay versión para fondo oscuro; usa <picture> con <source media="(prefers-color-scheme: dark)">',
        'Logo: there is a version for dark backgrounds; use <picture> with <source media="(prefers-color-scheme: dark)">',
      ),
    );
  }
  return problems;
}

// Catálogo de secciones del README, en su orden (readme-style.md). El primer nombre de cada fila es el de la guía.
const SECTIONS = [
  ["Resumen", "Summary", "Overview"],
  ["Características", "Features"],
  ["Instalación", "Installation"],
  ["Uso", "Usage"],
  ["Comandos", "Commands"],
  ["Ejemplos", "Examples"],
  ["Funcionamiento", "Operation"],
  ["Configuración", "Configuration", "Settings"],
  ["Seguridad", "Security"],
  ["Documentación", "Documentation"],
  ["Desarrollo", "Development"],
];
const catalogIndex = (title) => SECTIONS.findIndex((names) => names.includes(title));
const EXCLUSIVE = [
  ["Resumen", "Características"],
  ["Uso", "Comandos", "Ejemplos"],
];
const NO_PROSE = /^(Instalación|Installation|Desarrollo|Development)$/;
const MAX_SECTIONS = 6;
const MAX_BULLET_WORDS = 25;
const BADGE = /img\.shields\.io|badgen\.net|\/badge(\.svg|\/)/i;
const HISTORY_TITLE = /^#{2,4} +(change ?log|changes|cambios|novedades|historial|history|news|roadmap|what'?s new)[ \t]*$/im;
// El historial y las promesas solo avisan: con palabras no se distingue todo, y lo decide writing.md.
const PROMISE =
  /(?<!\p{L})(próximamente|en (la próxima|una futura) versión|en futuras versiones|nuevo en (la )?(versión |v)\d|coming soon|in a future (release|version)|in the next (release|version)|new in (version |v)\d)(?!\p{L})/iu;
const MAYBE_PROMISE = /(?<!\p{L})((muy )?pronto|en breve|soon|novedades de la versión|(hemos|se ha) (añadido|agregado)|we(?: have|'ve)? added)(?!\p{L})/iu;
const spoken = (text) => prose(text).replace(/\]\([^)]*\)/g, "]");
// El origen de cada imagen, fuera de código: ![..](origen) y <img src>.
const imageSources = (text) => [...prose(text).matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)|<(?:img|source)\b[^>]*?\bsrc(?:set)?\s*=\s*["']([^"']+)/g)].map((m) => m[1] || m[2]);
const LOGO_NAME = /logo|brand|marca|isotipo|emblem/i;

// Material visual del README (documents.md, README): un GIF, un carrusel o hasta tres capturas, en una sección del proyecto.
function checkMedia(list, dir) {
  const problems = [];
  let stills = 0;
  let animated = 0;
  list.forEach((section) => {
    const content = prose(section.lines.join("\n"));
    const images = [
      ...[...content.matchAll(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)].map((m) => ({ alt: m[1], src: m[2] })),
      ...[...content.matchAll(/<img\b[^>]*>/g)].map((m) => ({ alt: (m[0].match(/\balt=(["'])(.*?)\1/) || [])[2] || "", src: (m[0].match(/\bsrc=(["'])(.*?)\1/) || [])[2] || "" })),
    ].filter((i) => !/shields\.io|badge/i.test(i.src));
    for (const { alt, src } of images) {
      if (NO_PROSE.test(section.title))
        problems.push(say(`Imágenes: ${src} va en la sección de uso o de funcionamiento, no en ${section.title}`, `Images: ${src} goes in the usage or how-it-works section, not in ${section.title}`));
      if (!alt.trim()) problems.push(say(`Imágenes: ${src} no tiene texto alternativo que diga qué se ve`, `Images: ${src} has no alt text saying what it shows`));
      const remote = /^https?:/i.test(src);
      const file = path.join(dir, remote ? "" : decodeURI(src));
      // Un WebP solo es animado si lleva el bloque ANIM.
      const moving = /\.gif$/i.test(src) || (/\.webp$/i.test(src) && !remote && fs.existsSync(file) && fs.readFileSync(file).includes("ANIM"));
      if (moving) animated += 1;
      else stills += 1;
      if (remote) continue;
      if (!src.replace(/^\.\//, "").startsWith("docs/images/")) problems.push(say(`Imágenes: ${src} va en docs/images/`, `Images: ${src} goes in docs/images/`));
      if (!fs.existsSync(file)) problems.push(say(`Imágenes: ${src} no existe`, `Images: ${src} does not exist`));
      else if (fs.statSync(file).size > 5 * 1024 * 1024) problems.push(say(`Imágenes: ${src} pesa más de 5 MB`, `Images: ${src} is larger than 5 MB`));
    }
  });
  if (animated > 1 || stills > 3 || (animated && stills))
    problems.push(say("Imágenes: un GIF o carrusel, o hasta tres capturas; no las dos cosas", "Images: one GIF or carousel, or up to three screenshots; not both"));
  return problems;
}

function checkSections(titles) {
  const problems = [];
  for (const title of new Set(titles)) {
    if (title.split(/\s+/).length > 1) problems.push(say(`Secciones: "${title}" debe tener una sola palabra`, `Sections: "${title}" must be a single word`));
    if (titles.indexOf(title) !== titles.lastIndexOf(title)) problems.push(say(`Secciones: "${title}" está repetida`, `Sections: "${title}" is repeated`));
  }
  const known = titles.map(catalogIndex).filter((i) => i >= 0);
  if (known.some((index, i) => i && index < known[i - 1])) {
    const order = [...known].sort((a, b) => a - b).map((i) => titles.find((t) => catalogIndex(t) === i));
    problems.push(say(`Secciones: van en el orden del catálogo (${[...new Set(order)].join(", ")})`, `Sections: they follow the catalog order (${[...new Set(order)].join(", ")})`));
  }
  for (const group of EXCLUSIVE) {
    const used = group.filter((name) => titles.some((t) => catalogIndex(t) === catalogIndex(name)));
    const present = titles.filter((t) => group.some((name) => catalogIndex(t) === catalogIndex(name)));
    if (used.length > 1)
      problems.push(
        say(
          `Secciones: solo una de ${group.join(", ")}; hay ${used.join(" y ")}`,
          `Sections: only one of ${group.map((n) => SECTIONS[catalogIndex(n)][1]).join(", ")}; there are ${present.join(" and ")}`,
        ),
      );
  }
  return problems;
}

// Cada viñeta, con las líneas que la continúan.
function checkBullets(text) {
  const items = [];
  let open = false;
  for (const line of prose(text).split(/\r?\n/)) {
    const start = line.match(/^\s*([-*+]|\d+\.)\s+(.*)$/);
    if (start) items.push(start[2]);
    const continues = !start && open && line.trim() !== "" && !/^\s*(#|\||>|<|```)/.test(line);
    if (continues) items[items.length - 1] += ` ${line.trim()}`;
    open = Boolean(start) || continues;
  }
  return items
    .filter((item) => words(item) > MAX_BULLET_WORDS)
    .map((item) =>
      say(
        `Formato: una viñeta de ${words(item)} palabras ("${item.slice(0, 40)}…"); como mucho ${MAX_BULLET_WORDS}: una idea por viñeta`,
        `Format: a bullet of ${words(item)} words ("${item.slice(0, 40)}…"); ${MAX_BULLET_WORDS} at most: one idea per bullet`,
      ),
    );
}

// Lo que no bloquea: depende del caso y lo decide la persona.
function readmeWarnings(text, dir) {
  const warnings = [];
  const list = sections(text);
  if (list.length > MAX_SECTIONS)
    warnings.push(
      say(
        `Secciones: hay ${list.length} secciones; lo normal son de 3 a 6, y cada una más tiene que aportar de verdad`,
        `Sections: there are ${list.length} sections; 3 to 6 is usual, and each extra one must really add value`,
      ),
    );
  for (const { title } of list)
    if (catalogIndex(title) < 0)
      warnings.push(say(`Secciones: "${title}" no está en el catálogo; confírmalo con la persona`, `Sections: "${title}" is not in the catalog; confirm it with the person`));
  const history = prose(text).match(HISTORY_TITLE) || spoken(text).match(PROMISE) || spoken(text).match(MAYBE_PROMISE);
  if (history)
    warnings.push(
      say(
        `Contenido: "${history[1]}" puede ser historial o una promesa: el README dice solo lo que existe hoy; los cambios van en el CHANGELOG`,
        `Content: "${history[1]}" may be history or a promise: the README only says what exists today; changes go in the CHANGELOG`,
      ),
    );
  const shown = imageSources(text.slice(Math.max(0, text.search(/^## /m)))).filter((src) => !BADGE.test(src));
  if (dir && fs.existsSync(path.join(dir, "docs", "guidelines", "frontend.md")) && !shown.length)
    warnings.push(
      say(
        "Imágenes: el proyecto tiene interfaz y el README no tiene captura ni GIF; pídeselo a la persona, no lo inventes",
        "Images: the project has an interface and the README has no screenshot or GIF; ask the person for one, do not make it up",
      ),
    );
  return warnings;
}

function checkReadme(text, dir) {
  const problems = [];
  const body = prose(text);
  const firstSection = text.search(/^## /m);
  const rule = text.match(/^---[ \t]*\r?$/m);
  const separated = firstSection < 0 || Boolean(rule && rule.index < firstSection);
  const head = rule && separated ? text.slice(0, rule.index) : text.slice(0, firstSection < 0 ? undefined : firstSection);
  if (!separated) problems.push(say("Cabecera: falta la línea separadora `---` después del menú y de </div>", "Header: the separator line `---` is missing after the menu and </div>"));

  if (!/<div align="center">/.test(head)) problems.push(say('Cabecera: falta el bloque centrado (<div align="center">)', 'Header: the centered block is missing (<div align="center">)'));
  const summary = head.match(/^\*\*(.+)\*\*\s*$/m);
  if (!summary) problems.push(say("Cabecera: falta la frase en negrita que dice qué es y qué hace", "Header: the bold sentence saying what it is and what it does is missing"));
  else if (words(summary[1]) > 20)
    problems.push(say(`Cabecera: la frase en negrita tiene ${words(summary[1])} palabras; deben ser 20 o menos`, `Header: the bold sentence has ${words(summary[1])} words; it must have 20 or fewer`));
  const title = head.match(/^# (.+)$/m);
  if (title && /\s[·|–—-]\s/.test(title[1])) problems.push(say(`Cabecera: el título "${title[1]}" lleva un solo nombre`, `Header: the title "${title[1]}" must be a single name`));
  if (imageSources(text).some((src) => BADGE.test(src))) problems.push(say("Cabecera: quita las insignias; el README no lleva ninguna", "Header: remove the badges; the README has none"));
  const project = dir ? path.basename(path.resolve(dir)).toLowerCase() : "";
  for (const src of imageSources(head)) {
    const name = path.basename(src).toLowerCase();
    if (!BADGE.test(src) && !LOGO_NAME.test(name) && !(project.length > 2 && name.startsWith(project)))
      problems.push(
        say(`Cabecera: ${src} no es el logotipo; las capturas van en la sección de uso o de funcionamiento`, `Header: ${src} is not the logo; screenshots go in the usage or how-it-works section`),
      );
  }
  for (const line of head.split(/\r?\n/)) {
    const l = line.trim();
    const tags = /^<\/?(div|p|br|picture|source|img|a)\b/.test(l) && !l.replace(/<[^>]*>/g, "").trim();
    const allowed = !l || tags || /^<(div|p|img|source|a)\b[^>]*$/.test(l) || /^# /.test(l) || /^\*\*.+\*\*$/.test(l) || /^\[[^\]]+\]\(#/.test(l) || /^!\[/.test(l);
    if (!allowed)
      problems.push(
        say(
          `Cabecera: sobra "${l.slice(0, 50)}…"; la cabecera solo lleva el nombre o logo, la frase en negrita y el menú`,
          `Header: "${l.slice(0, 50)}…" does not belong; the header only has the name or logo, the bold sentence and the menu`,
        ),
      );
  }

  const list = sections(text);
  const titles = list.map((s) => s.title);
  problems.push(...checkMedia(list, dir));
  problems.push(...checkSections(titles), ...checkBullets(text));
  problems.push(...checkLogo(head, dir));

  const menu = head.match(/^\[[^\]]+\]\(#[^)]*\)(\s*·\s*\[[^\]]+\]\([^)]*\))*\s*$/m);
  if (!menu) problems.push(say("Cabecera: falta el menú con un enlace por sección", "Header: the menu with one link per section is missing"));
  else {
    const links = (menu[0].match(/\]\(#/g) || []).length;
    if (links !== list.length)
      problems.push(
        say(`Cabecera: el menú tiene ${links} enlaces a secciones y hay ${list.length} secciones`, `Header: the menu has ${links} links to sections and there are ${list.length} sections`),
      );
  }

  let fenced = false;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("```")) fenced = !fenced;
    if (fenced || !/^\|/.test(line) || /^\|[\s|:-]+\|?\s*$/.test(line)) continue;
    for (const cell of line.split("|").slice(1, -1)) {
      const count = words(cell);
      if (count >= 30)
        problems.push(
          say(
            `Tablas: la celda "${cell.trim().slice(0, 40)}…" tiene ${count} palabras; deben ser menos de 30`,
            `Tables: the cell "${cell.trim().slice(0, 40)}…" has ${count} words; it must have fewer than 30`,
          ),
        );
    }
  }

  for (const section of list) {
    if (NO_PROSE.test(section.title) || /^(Seguridad|Security)$/.test(section.title)) continue;
    const lines = section.lines;
    const lastTable = lines.map((l) => /^\|/.test(l)).lastIndexOf(true);
    if (lastTable < 0) continue;
    const closing = prose(lines.slice(lastTable + 1).join("\n"))
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .trim();
    const sentences = (closing.match(/[.!?](\s|$)/g) || []).length;
    if (closing.split(/\n\s*\n/).length > 1 || sentences > 1) {
      problems.push(
        say(
          `${section.title}: después de la tabla va, como mucho, una frase de cierre; hay ${sentences}`,
          `${section.title}: after the table there is, at most, one closing sentence; there are ${sentences}`,
        ),
      );
    } else if (words(closing) >= 30) {
      problems.push(
        say(
          `${section.title}: la frase de cierre tiene ${words(closing)} palabras; deben ser menos de 30`,
          `${section.title}: the closing sentence has ${words(closing)} words; it must have fewer than 30`,
        ),
      );
    }
  }

  const development = list.find((s) => /^(Desarrollo|Development)$/.test(s.title));
  if (development && dir && fs.existsSync(path.join(dir, "LICENSE"))) {
    const last = development.lines.filter((l) => l.trim()).pop() || "";
    if (!/^\*\*(Licencia|License):\*\*/.test(last)) problems.push(say("Desarrollo: termina con **Licencia:** y su enlace", "Development: end with **License:** and its link"));
  }

  if (/por definir/i.test(body)) problems.push(say('Contenido: quita "Por definir"; lo que falta se dice en el resumen', 'Content: remove "Por definir"; what is missing is said in the summary'));
  if (EMOJI.test(body)) problems.push(say("Voz: quita los emojis", "Voice: remove the emojis"));

  return problems.concat(checkPlaceholders(text));
}

const VOSEO = /(?<!\p{L})(tenés|podés|querés|sabés|hacés|decís|venís|sos|mirá|fijate|tené|hacé|poné|andá|vení|decí)(?!\p{L})/iu;
// `example` es un par [español, inglés]: se elige con say() al emitir el mensaje.
const FORMATS = {
  adr: { table: /^\|\s*Status\s*\|\s*Date\s*\|/m, sections: 4, name: /^\d{4}-[a-z0-9-]+\.md$/, example: ["0001-titulo.md", "0001-title.md"] },
  lessons: { table: /^\|\s*Status\s*\|\s*Date\s*\|\s*Occurrences\s*\|/m, sections: 4, name: /^[a-z0-9-]+\.md$/, example: ["titulo-en-kebab-case.md", "title-in-kebab-case.md"] },
  runbooks: { table: /^\|\s*Status\s*\|\s*Verified\s*\|/m, sections: 2, name: /^[a-z0-9-]+\.md$/, example: ["deploy.md", "deploy.md"] },
  postmortems: { table: null, sections: 3, name: /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md$/, example: ["AAAA-MM-DD-titulo.md", "YYYY-MM-DD-title.md"] },
};

// El formato de un documento de las carpetas que se van sumando: nombre, cabecera de estado y apartados.
function checkFormat(relative, text) {
  const match = relative.match(/^docs\/(adr|lessons|runbooks|postmortems)\/([^/]+)$/);
  if (!match || match[2] === "README.md") return [];
  const format = FORMATS[match[1]];
  const problems = [];
  if (!format.name.test(match[2])) problems.push(say(`el nombre debe ser como ${format.example[0]}`, `the name must be like ${format.example[1]}`));
  if (format.table && !format.table.test(text)) {
    const columns = format.table.source
      .replace(/\\s\*|\\\||\^/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    problems.push(say(`falta la tabla de estado del principio (${columns})`, `the status table at the top is missing (${columns})`));
  }
  const headings = (prose(text).match(/^## /gm) || []).length;
  if (headings < format.sections)
    problems.push(
      say(
        `tiene ${headings} apartados; su formato pide al menos ${format.sections} (ver el README.md de la carpeta)`,
        `it has ${headings} sections; its format requires at least ${format.sections} (see the folder's README.md)`,
      ),
    );
  return problems;
}

const REPORT_HEADING =
  /^#{1,6}\s*(Introducción|Conclusi[oó]n(es)?|Resumen ejecutivo|Antecedentes|Objetivo del documento|Alcance del documento|Introduction|Conclusions?|Executive summary|Background)\s*$/im;
const FILLER =
  /(es importante (destacar|señalar|mencionar|notar|tener en cuenta)|cabe (señalar|mencionar|destacar)|en este documento (se|vamos)|el presente documento|a continuación se (detalla|describe|presenta|explica)|vale la pena (mencionar|destacar)|en conclusión|como se mencionó anteriormente|it is important to note|in this document we)/i;
const MAX_PARAGRAPH_WORDS = 80;
const MAX_SENTENCE_WORDS = 45;

function paragraphsOf(body) {
  return body
    .split(/\n\s*\n/)
    .map((p) =>
      p
        .split("\n")
        .filter((l) => !/^\s*(#|\||[-*+] |\d+\. |>|<)/.test(l))
        .join(" ")
        .trim(),
    )
    .filter(Boolean);
}

// Formato legible: un documento dice qué se hace, no es un informe. Títulos sin saltos, párrafos y frases cortos,
// sin títulos ni frases de informe y sin emojis.
function checkReadable(text) {
  const problems = [];
  const body = prose(text);
  const headings = (body.match(/^#{1,6} .+$/gm) || []).map((h) => h.match(/^#+/)[0].length);
  if (headings.filter((l) => l === 1).length > 1) problems.push(say("tiene más de un título principal (#)", "it has more than one main heading (#)"));
  for (let i = 1; i < headings.length; i++) {
    if (headings[i] > headings[i - 1] + 1) {
      problems.push(say(`salta del nivel ${headings[i - 1]} al ${headings[i]} de título`, `it jumps from heading level ${headings[i - 1]} to ${headings[i]}`));
      break;
    }
  }
  const paragraphs = paragraphsOf(body);
  for (const paragraph of paragraphs) {
    const count = words(paragraph);
    if (count > MAX_PARAGRAPH_WORDS)
      problems.push(
        say(
          `un párrafo de ${count} palabras ("${paragraph.slice(0, 40)}…"); pártelo o pásalo a una lista (máximo ${MAX_PARAGRAPH_WORDS})`,
          `a paragraph of ${count} words ("${paragraph.slice(0, 40)}…"); split it or turn it into a list (maximum ${MAX_PARAGRAPH_WORDS})`,
        ),
      );
    for (const sentence of paragraph.split(/(?<=[.!?])\s+/)) {
      const n = words(sentence);
      if (n > MAX_SENTENCE_WORDS)
        problems.push(
          say(
            `una frase de ${n} palabras ("${sentence.slice(0, 40)}…"); pártela (máximo ${MAX_SENTENCE_WORDS})`,
            `a sentence of ${n} words ("${sentence.slice(0, 40)}…"); split it (maximum ${MAX_SENTENCE_WORDS})`,
          ),
        );
    }
  }
  if (EMOJI.test(body)) problems.push(say("quita los emojis", "remove the emojis"));
  return problems;
}

// Fórmulas que dependen del idioma y del caso: avisan y nunca son faltas. Lo que de verdad se lee mal lo juzga
// /aps:audit con writing.md.
function wordingWarnings(text) {
  const body = prose(text);
  const warnings = [];
  const voseo = body.match(VOSEO);
  if (voseo) warnings.push(say(`"${voseo[0]}" es voseo: escribe en español neutro (tienes, puedes)`, `"${voseo[0]}" is voseo: write in neutral Spanish (tienes, puedes)`));
  const report = body.match(REPORT_HEADING);
  if (report)
    warnings.push(
      say(
        `"${report[0].replace(/^#+\s*/, "")}" es un título de informe: un documento del proyecto dice qué se hace aquí, sin introducción ni conclusión`,
        `"${report[0].replace(/^#+\s*/, "")}" is a report heading: a project document says what is done here, with no introduction or conclusion`,
      ),
    );
  for (const paragraph of paragraphsOf(body)) {
    const filler = paragraph.match(FILLER);
    if (filler) warnings.push(say(`"${filler[0]}" es relleno de informe: quítalo y di la idea directamente`, `"${filler[0]}" is report filler: remove it and state the idea directly`));
  }
  return warnings;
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
      problems.push(say(`el enlace ${target} apunta a algo que no existe`, `the link ${target} points to something that does not exist`));
      continue;
    }
    if (anchor && destination.endsWith(".md") && fs.statSync(destination).isFile()) {
      if (!anchors(read(destination) || "").has(decodeURI(anchor).toLowerCase()))
        problems.push(say(`el enlace ${target} apunta a una sección que no existe`, `the link ${target} points to a section that does not exist`));
    }
  }
  return problems;
}

// Cada carpeta que se va sumando tiene su README.md con todos sus documentos; los ADR, en orden.
function checkIndexes(dir) {
  const result = {};
  for (const folder of ["adr", "lessons", "runbooks", "postmortems", "specs", "guidelines"]) {
    const base = path.join(dir, "docs", folder);
    if (kindOf(dir, `docs/${folder}`) !== "folder") continue;
    const entries = fs.readdirSync(base, { withFileTypes: true }).filter((e) => e.name !== "README.md" && !e.name.startsWith("."));
    if (!entries.length) continue;
    const index = read(path.join(base, "README.md"));
    const rel = `docs/${folder}/README.md`;
    if (index === null) {
      result[rel] = [say("falta el índice de la carpeta", "the folder index is missing")];
      continue;
    }
    const problems = entries
      .filter((e) => !index.includes(`](${e.name}`) && !index.includes(`](${e.name}/`) && !index.includes(`](./${e.name}`))
      .map((e) => say(`falta ${e.name} en el índice`, `${e.name} is missing from the index`));
    if (folder === "adr") {
      // Cada tabla (empieza en un título o en su fila de guiones) lleva su orden; los ADR con fecha no llevan número.
      const unsorted = index.split(/^(?:#.*|\s*\|[\s:|-]+\|\s*)$/m).some((table) => {
        const numbers = [...table.matchAll(/\]\((\d{4})-(?!\d\d-\d\d)/g)].map((m) => m[1]);
        return numbers.join() !== [...numbers].sort().join();
      });
      if (unsorted) problems.push(say("los ADR del índice no van en orden de número", "the ADRs in the index are not in number order"));
    }
    if (problems.length) result[rel] = problems;
  }
  return result;
}

function checkChangelog(dir) {
  const text = read(path.join(dir, "CHANGELOG.md"));
  if (text === null || fs.existsSync(path.join(dir, "release-please-config.json"))) return [];
  return /^## \[Unreleased\]/m.test(text)
    ? []
    : [
        say(
          "sin release-please, empieza con ## [Unreleased] y sigue Keep a Changelog (documents.md, CHANGELOG)",
          "without release-please, start with ## [Unreleased] and follow Keep a Changelog (documents.md, CHANGELOG)",
        ),
      ];
}

function checkAgents(text) {
  const problems = [];
  if (!text.includes(START) || !text.includes(END)) problems.push(say("faltan las marcas agentic-project-standard:start y :end", "the agentic-project-standard:start and :end marks are missing"));
  else if (!/Estándar: agentic-project-standard/.test(text.slice(text.indexOf(START), text.indexOf(END)))) {
    problems.push(say('el bloque no dice "Estándar: agentic-project-standard <versión>"', 'the block does not say "Estándar: agentic-project-standard <version>"'));
  } else if (!text.slice(text.indexOf(START), text.indexOf(END)).includes("docs/preferences.md")) {
    problems.push(say("falta la regla que manda leer docs/preferences.md", "the rule that says to read docs/preferences.md is missing"));
  }
  return problems.concat(checkPlaceholders(text));
}

function checkRoot(dir) {
  return fs
    .readdirSync(dir)
    .filter((name) => name.toLowerCase().endsWith(".md") && !ROOT_DOCS.has(name))
    .map((name) =>
      say(
        `${name}: en la raíz solo van README.md, AGENTS.md, CLAUDE.md y CHANGELOG.md; muévelo a su sitio del mapa`,
        `${name}: only README.md, AGENTS.md, CLAUDE.md and CHANGELOG.md go in the root; move it to its place in the map`,
      ),
    );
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
  if (titles.join("|") !== guide.sections.join("|"))
    problems.push(say(`sus apartados son, en este orden: ${guide.sections.join(", ")}`, `its sections are, in this order: ${guide.sections.join(", ")}`));
  const section = (name) => (text.split(new RegExp(`^## ${name}\\s*$`, "m"))[1] || "").split(/^## /m)[0];
  const intro = text
    .split(/^## /m)[0]
    .replace(/^# .*$/m, "")
    .trim();
  if (!intro) problems.push(say("falta la entrada: para quién es y qué permite hacer", "the intro is missing: who it is for and what it lets them do"));
  const tasks = section(tasksTitle).split(/^### /m).slice(1);
  if (!tasks.length) problems.push(say(`"${tasksTitle}" lleva un "### " por cada tarea que hace la persona`, `"${tasksTitle}" has one "### " for each task the person does`));
  for (const task of tasks) {
    const name = task.split("\n")[0].trim();
    if (task.includes("Por definir")) continue;
    if (!/^1\. /m.test(task) || !/^2\. /m.test(task)) problems.push(say(`"${name}" no tiene pasos numerados (al menos dos)`, `"${name}" has no numbered steps (at least two)`));
    if (!guide.end.test(task)) problems.push(say(`"${name}" no dice qué se ve al terminar`, `"${name}" does not say what is shown when finished`));
  }
  const table = section(troubles);
  if (!table.includes(guide.table) && !table.includes("Por definir")) problems.push(say(`"${troubles}" es una tabla: ${guide.table}`, `"${troubles}" is a table: ${guide.table}`));
  for (const name of [before, help]) if (!section(name).trim()) problems.push(say(`"${name}" está vacío`, `"${name}" is empty`));
  // En una API, una skill o una librería los comandos y el código son la tarea; en una interfaz, sobran.
  const prose_ = text.replace(/\]\([^)]*\)/g, "]").replace(/README\.md/g, "");
  if (hasInterface && CODE_IN_GUIDE.test(prose_))
    problems.push(say("la guía es para quien usa la aplicación: sin comandos, archivos ni rutas de código", "the guide is for whoever uses the application: no commands, files or code paths"));
  return problems;
}

// Lo que el asistente lee al empezar tiene tope (process.md, Lectura): salen de las guías actuales, con la mediana en 1 KB.
const MAX_AGENTS_BYTES = 8 * 1024;
const MAX_GUIDE_BYTES = 6 * 1024;
function checkSize(rel, text) {
  const size = Buffer.byteLength(text);
  const kb = (size / 1024).toFixed(1);
  if (rel === "AGENTS.md" && size > MAX_AGENTS_BYTES)
    return [
      say(
        `pesa ${kb} KB y el tope es 8 KB: es lo primero que lee el asistente; enlaza lo largo a su documento (process.md, Lectura)`,
        `it is ${kb} KB and the limit is 8 KB: it is the first thing the assistant reads; link the long parts to their own document (process.md, Lectura)`,
      ),
    ];
  if (/^docs\/guidelines\/(?!README\.md)[^/]+\.md$/.test(rel) && size > MAX_GUIDE_BYTES)
    return [
      say(
        `pesa ${kb} KB y el tope es 6 KB: divídela por tema o enlaza lo largo a su documento (process.md, Lectura)`,
        `it is ${kb} KB and the limit is 6 KB: split it by topic or link the long parts to their own document (process.md, Lectura)`,
      ),
    ];
  return [];
}

// El mapa de lectura de AGENTS.md: existe, nombra solo archivos que existen y no deja ninguna guía fuera.
function checkReadingMap(dir, text) {
  if (!text.includes(START)) return [];
  const match = text.match(/^### Qué leer según la tarea\r?\n([\s\S]*?)(?=^### |<!-- agentic-project-standard:end -->)/m);
  if (!match)
    return [
      say(
        'falta el apartado "Qué leer según la tarea": /aps:update lo añade con las guías que el proyecto tiene',
        'the "Qué leer según la tarea" section is missing: /aps:update adds it with the guides the project has',
      ),
    ];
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
  for (const file of new Set(named))
    if (!fs.existsSync(path.join(dir, file))) problems.push(say(`el mapa de lectura nombra ${file}, que no existe`, `the reading map names ${file}, which does not exist`));
  const guides = path.join(dir, "docs", "guidelines");
  if (fs.existsSync(guides)) {
    for (const name of fs.readdirSync(guides)) {
      if (name.endsWith(".md") && name !== "README.md" && !match[1].includes(`docs/guidelines/${name}`))
        problems.push(say(`docs/guidelines/${name} no está en el mapa de lectura`, `docs/guidelines/${name} is not in the reading map`));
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
    if (lines.length > 1) problems.push(say(`la preferencia ${name} está dos veces; deja una sola`, `the preference ${name} appears twice; keep only one`));
    if (lines[0] && !values.includes(lines[0][1]))
      problems.push(
        say(
          `${name}: "${lines[0][1]}" no es un valor válido; usa ${values.slice(0, -1).join(", ")} o ${values.at(-1)}`,
          `${name}: "${lines[0][1]}" is not a valid value; use ${values.slice(0, -1).join(", ")} or ${values.at(-1)}`,
        ),
      );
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
  return [
    ...recent.slice(-5).map((line) => say(`un hook falló por un error propio: ${line.slice(25)}`, `a hook failed because of an error of its own: ${line.slice(25)}`)),
    say(`${recent.length} error(es) en las últimas 24 horas; el detalle está en ${file}`, `${recent.length} error(s) in the last 24 hours; the details are in ${file}`),
  ];
}

// Cada lección enlaza la prueba o el eval que impide que el error vuelva, o dice por qué no se puede probar.
function checkLessonProof(dir, rel, text) {
  if (!/^docs\/lessons\/(?!README\.md)[^/]+\.md$/.test(rel) || /^\|\s*Obsolete\s*\|/m.test(text)) return [];
  const section = text.split(/\r?\n## /).find((part) => /^(Prueba|Test)\s*(\r?\n|$)/.test(part));
  if (section === undefined)
    return [
      say(
        'falta el apartado "## Prueba": la prueba o el eval que impide que el error vuelva, o "No se puede probar:" y el motivo',
        'the "## Test" section is missing: the test or eval that keeps the error from coming back, or "Cannot be tested:" and the reason',
      ),
    ];
  if (/^(No se puede probar|Cannot be tested):[ \t]*\S/m.test(section)) return [];
  const files = [...section.matchAll(/`([^`]+\/[^`]+)`/g)].map((m) => m[1]);
  if (!files.length)
    return [
      say(
        'en "## Prueba", enlaza la prueba con su ruta entre acentos graves o escribe "No se puede probar:" y el motivo',
        'in "## Test", link the test with its path between backticks or write "Cannot be tested:" and the reason',
      ),
    ];
  return files.filter((file) => !fs.existsSync(path.join(dir, file))).map((file) => say(`la prueba nombra ${file}, que no existe`, `the test names ${file}, which does not exist`));
}

// Con "según modelo", la tabla que lo declara: cada fila, con un papel del conjunto y sin abarcar las ramas de trabajo.
function checkBranches(text) {
  if (!branches.DECLARED.test(text)) return [];
  const rows = branches.rows(text);
  if (!rows.length)
    return [
      say(
        'con "Ramas: según modelo" falta la tabla "Rama | Papel | Origen | Destino | Representa" (git.md, Modelo de ramas)',
        'with "Ramas: según modelo" the table "Rama | Papel | Origen | Destino | Representa" is missing (git.md, Branch model)',
      ),
    ];
  return rows
    .filter((row) => !branches.valid(row))
    .map((row) =>
      say(
        `la fila de la rama "${row.name}" no vale: el papel es ${branches.ROLES.join(", ")}, y la rama no puede ser de trabajo (<tipo>/…), empezar por comodín ni alcanzarlas con él`,
        `the row for branch "${row.name}" is not valid: the role is one of ${branches.ROLES.join(", ")}, and the branch cannot be a work branch (<type>/…), start with a wildcard nor reach them with one`,
      ),
    );
}

function checkFile(dir, relative) {
  const rel = relative.split(path.sep).join("/");
  const text = read(path.join(dir, rel));
  if (text === null) return [];
  if (rel === "README.md") return checkReadme(text, dir).concat(checkReadable(text));
  if (rel === "AGENTS.md") return checkAgents(text).concat(checkSize(rel, text), checkReadingMap(dir, text), checkReadable(text));
  if (rel === "docs/preferences.md") {
    const problems = checkPreferences(text);
    if (!/^- Ramas: (troncal|con versiones|según modelo)\./m.test(text))
      problems.push(
        say(
          'falta la preferencia de ramas ("- Ramas: troncal.", "- Ramas: con versiones." o "- Ramas: según modelo.")',
          'the branch preference is missing ("- Ramas: troncal.", "- Ramas: con versiones." or "- Ramas: según modelo.")',
        ),
      );
    problems.push(...checkBranches(text));
    if (!/^- Historial: (por cambio|por día)\./m.test(text))
      problems.push(
        say('falta la preferencia de historial ("- Historial: por cambio." o "- Historial: por día.")', 'the history preference is missing ("- Historial: por cambio." or "- Historial: por día.")'),
      );
    return problems.concat(checkPlaceholders(text), checkReadable(text));
  }
  if (rel === "docs/user-guide.md") return checkUserGuide(text, fs.existsSync(path.join(dir, "docs", "guidelines", "frontend.md"))).concat(checkPlaceholders(text), checkReadable(text));
  if (/\.(md|ya?ml|json)$/.test(rel) && (rel.startsWith("docs/") || rel.startsWith(".github/") || !rel.includes("/"))) {
    const problems = checkPlaceholders(text);
    if (rel.endsWith(".md")) problems.push(...checkFormat(rel, text), ...checkLessonProof(dir, rel, text), ...checkSize(rel, text), ...checkReadable(text));
    return problems;
  }
  return [];
}

// Qué hay en una ruta del proyecto: "folder", "file", "link" si ella o una carpeta de su camino es un enlace, o null.
function kindOf(dir, relative) {
  let kind = null;
  let base = dir;
  for (const name of relative.split("/")) {
    base = path.join(base, name);
    const stat = fs.lstatSync(base, { throwIfNoEntry: false });
    if (!stat) return null;
    if (stat.isSymbolicLink()) return "link";
    kind = stat.isDirectory() ? "folder" : "file";
    if (kind === "file") break;
  }
  return kind;
}

// Lo que contiene una carpeta y las que hay dentro: sus archivos y sus enlaces. Un enlace no se sigue, porque puede salir
// del proyecto o volver a él sin fin. El de una carpeta acaba en /.
function entries(dir, folder) {
  const kind = kindOf(dir, folder);
  if (kind === "link") {
    const target = fs.statSync(path.join(dir, folder), { throwIfNoEntry: false });
    return { files: [], links: [target?.isDirectory() ? `${folder}/` : folder] };
  }
  const found = { files: [], links: [] };
  if (kind !== "folder") return found;
  for (const entry of fs.readdirSync(path.join(dir, folder), { withFileTypes: true })) {
    const rel = `${folder}/${entry.name}`;
    if (entry.isFile()) found.files.push(rel);
    else {
      const inside = entries(dir, rel);
      found.files.push(...inside.files);
      found.links.push(...inside.links);
    }
  }
  return found;
}

// Los documentos del proyecto que se revisan.
const documents = (dir) => ["README.md", "AGENTS.md", "CLAUDE.md", ...entries(dir, "docs").files, ...entries(dir, ".github").files];

// En un marketplace solo cuenta el plugin de este repositorio: su origen es una ruta, no otro repositorio.
const isLocal = ({ source }) => (typeof source === "string" ? source.startsWith(".") : source?.source === "local");
const readJson = (file) => {
  try {
    return JSON.parse(read(file));
  } catch {
    return null;
  }
};
// Los plugins propios que lista un marketplace.
const localPlugins = (data) => (Array.isArray(data?.plugins) ? data.plugins.filter((plugin) => plugin && isLocal(plugin)) : []);

// Un plugin o una skill propia (structure.md, Cómo se elige el perfil), en la carpeta del proyecto o de un paquete. Las
// skills copiadas en .claude/skills/ o .agents/skills/ son del proyecto que las usa y no cuentan.
function isPlugin(dir) {
  if ([".claude-plugin", ".codex-plugin"].some((folder) => fs.existsSync(path.join(dir, folder)))) return true;
  if (localPlugins(readJson(path.join(dir, ".agents/plugins/marketplace.json"))).length) return true;
  const skills = path.join(dir, "skills");
  return !!fs.statSync(skills, { throwIfNoEntry: false })?.isDirectory() && fs.readdirSync(skills).some((name) => fs.existsSync(path.join(skills, name, "SKILL.md")));
}

// Los manifiestos que repiten la versión del plugin: los que leen Claude Code y Codex.
const MANIFESTS = [".claude-plugin/plugin.json", ".claude-plugin/marketplace.json", ".codex-plugin/plugin.json", ".agents/plugins/marketplace.json"];

// En un plugin, release-please sube la versión de cada manifiesto solo si está en extra-files de su paquete.
function checkManifestVersions(dir) {
  const problems = [];
  for (const [folder, options] of Object.entries(readJson(path.join(dir, "release-please-config.json"))?.packages || {})) {
    const base = path.join(dir, folder);
    if (!isPlugin(base)) continue;
    // Una ruta que empieza por / es desde la raíz del repositorio; las demás, desde la del paquete.
    const listed = new Set(
      (options["extra-files"] || []).map((entry) => {
        const file = typeof entry === "string" ? entry : entry.path;
        return path.resolve(file.startsWith("/") ? dir : base, file.replace(/^\//, ""));
      }),
    );
    for (const manifest of MANIFESTS) {
      const data = readJson(path.join(base, manifest));
      const versioned = data?.version || localPlugins(data).some((plugin) => plugin.version);
      if (!versioned || listed.has(path.resolve(base, manifest))) continue;
      const file = path.posix.join(folder, manifest);
      problems.push(
        say(
          `${file} tiene versión y no está en extra-files: al publicar se queda con la anterior (files.md, Plugin)`,
          `${file} has a version and is not in extra-files: publishing leaves the old one (files.md, Plugin)`,
        ),
      );
    }
  }
  return problems;
}

function checkAll(dir) {
  const result = {};
  const add = (rel, problems) => {
    if (problems.length) result[rel] = (result[rel] || []).concat(problems);
  };
  add("(raíz)", checkRoot(dir));
  if (read(path.join(dir, "AGENTS.md"))?.includes(START) && !fs.existsSync(path.join(dir, "docs", "preferences.md"))) {
    add("docs/preferences.md", [
      say(
        "falta: es donde el proyecto guarda sus preferencias, como el modo de historial (process.md, Preferencias)",
        "missing: it is where the project keeps its preferences, such as the history mode (process.md, Preferencias)",
      ),
    ]);
  }
  if (fs.existsSync(path.join(dir, "docs", "user-guide.md")) && !read(path.join(dir, "README.md"))?.includes("docs/user-guide.md")) {
    add("README.md", [say("no enlaza la guía de uso (docs/user-guide.md)", "it does not link the user guide (docs/user-guide.md)")]);
  }
  const [docs, github] = [entries(dir, "docs"), entries(dir, ".github")];
  for (const rel of [...docs.links, ...github.links]) add(rel, [say("es un enlace: lo que contiene no se comprueba", "it is a link: what it contains is not checked")]);
  for (const rel of documents(dir)) {
    add(rel, checkFile(dir, rel));
    const text = rel.endsWith(".md") && read(path.join(dir, rel));
    if (text) add(rel, checkLinks(dir, rel, text));
  }
  for (const [rel, problems] of Object.entries(checkIndexes(dir))) add(rel, problems);
  add("CHANGELOG.md", checkChangelog(dir));
  add("release-please-config.json", checkManifestVersions(dir));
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

// Lo que se puede medir de una parte del registro (references/parts.md): lo que la comprobación de todo el proyecto dice
// de sus archivos, y solo de ellos, para que una parte nunca diga otra cosa que el todo. Una ruta vale con las mayúsculas
// con que la persona la escribió. Devuelve null si el proyecto no tiene ninguno de sus archivos y nada que decir de ellos.
function checkPart(dir, routes) {
  const same = (rel) => rel.toLowerCase();
  // Una clave que acaba en / es una carpeta que no se leyó, por ser un enlace: afecta a todo lo que habría dentro.
  const holds = (folder, rel) => folder.endsWith("/") && same(rel).startsWith(same(folder));
  const within = (rel) => routes.some((route) => same(rel) === same(route) || holds(route, rel) || holds(rel, route));
  const result = Object.fromEntries(Object.entries(checkAll(dir)).filter(([rel]) => within(rel)));
  const exists = routes.some((route) => fs.existsSync(path.join(dir, route)));
  return Object.keys(result).length || exists ? result : null;
}
// Los archivos que lee la comprobación de todo el proyecto. De los demás (.editorconfig, LICENSE…) no se mide nada.
const measures = (route) => /^(?:docs|\.github)\//i.test(route) || ["readme.md", "agents.md", "claude.md", "changelog.md"].includes(route.toLowerCase());

function checkGitignore(dir) {
  const git = (args) => require("node:child_process").execFileSync("git", ["-c", "core.quotepath=false", ...args], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  try {
    git(["rev-parse", "--git-dir"]);
  } catch {
    return [];
  }
  const problems = [];
  if (!fs.existsSync(path.join(dir, ".gitignore")))
    problems.push(
      say(
        "falta el .gitignore: ignora dependencias, compilados, cachés, secretos y archivos personales de los asistentes (files.md, .gitignore)",
        "the .gitignore is missing: it ignores dependencies, build output, caches, secrets and the assistants' personal files (files.md, .gitignore)",
      ),
    );
  for (const file of SECRET_SAMPLES)
    if (!ignored(dir, file))
      problems.push(
        say(
          `${file} no está ignorado: un secreto puede subirse; añade su línea al .gitignore (security.md)`,
          `${file} is not ignored: a secret can get pushed; add its line to the .gitignore (security.md)`,
        ),
      );
  for (const file of PERSONAL_SAMPLES)
    if (!ignored(dir, file))
      problems.push(
        say(`${file} no está ignorado: es personal de cada persona; añade su línea al .gitignore`, `${file} is not ignored: it is personal to each person; add its line to the .gitignore`),
      );
  if (ignored(dir, ".env.example"))
    problems.push(
      say(
        ".env.example está ignorado: es el ejemplo sin valores y se sube; añade !.env.example después de .env.*",
        ".env.example is ignored: it is the example without values and it is committed; add !.env.example after .env.*",
      ),
    );
  for (const file of MAP_SAMPLES)
    if (file !== ".env.example" && ignored(dir, file))
      problems.push(
        say(
          `${file} queda oculto: una línea del .gitignore ignora una ruta que rige el estándar; búscala con git check-ignore -v ${file}`,
          `${file} is hidden: a line in the .gitignore ignores a path the standard governs; find it with git check-ignore -v ${file}`,
        ),
      );
  let tracked = [];
  let tracked_ignored = [];
  try {
    tracked = git(["ls-files"]).split("\n").filter(Boolean);
    tracked_ignored = git(["ls-files", "-ci", "--exclude-standard"]).split("\n").filter(Boolean);
  } catch {
    // Sin lista de archivos no se comprueba.
  }
  for (const file of tracked.filter((f) => SECRET_FILE.test(f)))
    problems.push(
      say(
        `${file} está subido y puede llevar secretos: sácalo del índice (git rm --cached ${file}), rota sus claves y añade su línea al .gitignore`,
        `${file} is tracked and may hold secrets: remove it from the index (git rm --cached ${file}), rotate its keys and add its line to the .gitignore`,
      ),
    );
  for (const file of tracked_ignored.filter((f) => !SECRET_FILE.test(f)))
    problems.push(
      say(
        `${file} está subido y el .gitignore ya lo ignora: git rm --cached ${file} lo saca del índice sin borrar el archivo ni el historial`,
        `${file} is tracked and the .gitignore already ignores it: git rm --cached ${file} removes it from the index without deleting the file or the history`,
      ),
    );
  return problems;
}

// ODD: la lista cerrada de lo que es de alto riesgo (la misma que la guía de pruebas, "Alto riesgo"). Todo lo demás son
// documentos y textos: nivel orgánico. Una ruta devuelve su categoría o null.
const RISK = [
  [
    "dependencias",
    /(^|\/)(package(-lock)?\.json|pnpm-lock\.yaml|yarn\.lock|pyproject\.toml|uv\.lock|poetry\.lock|requirements[\w.-]*\.txt|go\.(mod|sum)|Cargo\.(toml|lock)|pom\.xml|build\.gradle(\.kts)?|composer\.(json|lock)|Gemfile(\.lock)?)$/,
  ],
  ["secretos", SECRET_FILE],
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
  return SOURCE.test(file) ? "código" : null;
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
  SECRET_FILE,
  checkHookErrors,
  isPlugin,
  checkPreferences,
  classify,
  riskOf,
  isTest,
  checkGitignore,
  branchMode,
  historyMode,
  checkReadable,
  wordingWarnings,
  documents,
  ignored,
  hasStandard,
  projectRoot,
  checkReadme,
  readmeWarnings,
  SECTIONS,
  checkAgents,
  checkPlaceholders,
  checkRoot,
  checkFile,
  checkPart,
  measures,
  checkAll,
  read,
  words,
  START,
};
