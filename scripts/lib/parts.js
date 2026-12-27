// El registro de partes del estándar (references/parts.md): la única lista de lo que un comando puede crear, comprobar,
// revisar o retirar. El validador la lee de ahí, igual que los comandos: una parte nueva es una fila, no código.

const fs = require("node:fs");
const path = require("node:path");

const REGISTRY = path.join(__dirname, "..", "..", "references", "parts.md");

// Un nombre como lo escribiría cualquiera: sin mayúsculas, sin tildes, con un solo espacio y sin la barra final.
const plain = (text) =>
  String(text || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .replace(/\\/g, "/")
    .replace(/\/+$/, "");
// El nombre de un archivo sin su carpeta ni su extensión: docs/guidelines/security.md → security.
const last = (route) => plain(route).split("/").pop();
const base = (route) => last(route).replace(/\.(?:md|ya?ml|json)$/, "") || last(route);
// Lo que acompaña al nombre sin cambiarlo: "guía de seguridad", "the security guide", "runbook de deploy".
const bare = (text) =>
  plain(text)
    .replace(/^(?:el|la|los|las|the) /, "")
    .replace(/^(?:guia|runbook|documento|archivo|carpeta|flujo|plantilla|indice)s? (?:del? )?(?:(?:el|la|los|las) )?/, "")
    .replace(/ (?:guide|runbook|file|folder|workflow|template)s?$/, "");
// Nadie nombra una parte con un texto tan largo: no se mira, y así un texto enorme no agota el tiempo.
const MAX_NAME = 200;

let cache = null;
// Las filas de la tabla Registro: nombre, otros nombres, rutas (una carpeta acaba en /) y clase.
function parts() {
  if (cache) return cache;
  const text = fs.readFileSync(REGISTRY, "utf8");
  const table = text.slice(text.indexOf("\n## Registro"));
  cache = [];
  for (const line of table.split(/\r?\n/)) {
    if (!line.startsWith("|")) continue;
    const cells = line
      .slice(1, line.lastIndexOf("|"))
      .split("|")
      .map((cell) => cell.trim());
    if (cells.length !== 4 || /^[-: ]*$/.test(cells[0]) || cells[0] === "Parte") continue;
    const [name, also, routes, kind] = cells;
    cache.push({
      name,
      also: also === "—" ? [] : also.split(",").map((word) => word.trim()),
      routes: [...routes.matchAll(/`([^`]+)`/g)].map((match) => match[1]),
      kind,
    });
  }
  if (!cache.length) throw new Error(`el registro de partes no tiene filas: ${REGISTRY}`);
  return cache;
}

// La parte que nombra un texto, y las rutas a las que se refiere: todas las suyas, o solo el archivo nombrado.
// Una ruta con carpeta vale por la ruta, no por el nombre de su archivo: docs/adr/README.md es de adr, no el README.
// Nada resuelve fuera del proyecto: ni "..", ni una ruta absoluta.
function findPart(text) {
  // La ruta como se escribió, con sus mayúsculas: sin "./", sin barras dobles y sin la barra final.
  const written = String(text || "")
    .trim()
    .slice(0, MAX_NAME + 1)
    .replace(/\\/g, "/")
    .replace(/\/(?:\.?\/)+/g, "/")
    .replace(/^\.\//, "")
    .replace(/\/+$/, "");
  const given = plain(written);
  if (!given || given.length > MAX_NAME || given.split("/").includes("..") || /^(?:[a-z]:|\/)/.test(given)) return null;
  const all = parts();
  const whole = (part) => ({ part, routes: part.routes });
  const one = (part, route) => (part.routes.length > 1 ? { part, routes: [route] } : whole(part));
  // El texto tal cual y sin lo que acompaña al nombre ("el archivo …", "… guide").
  const forms = [...new Set([given, bare(written)])].filter(Boolean);
  for (const wanted of forms) {
    if (!wanted.includes("/")) {
      const named = all.find((part) => [part.name, ...part.also].some((word) => plain(word) === wanted));
      if (named) return whole(named);
      continue;
    }
    for (const part of all) {
      const route = part.routes.find((candidate) => plain(candidate) === wanted || plain(candidate).endsWith(`/${wanted}`));
      if (route) return one(part, route);
    }
    // Un archivo dentro de la carpeta de una parte, con las mayúsculas con que se escribió.
    for (const part of all) {
      const folder = part.routes.find((candidate) => candidate.endsWith("/") && wanted.startsWith(`${plain(candidate)}/`));
      if (folder) return { part, routes: [folder + (wanted === given ? written : wanted).slice(folder.length)] };
    }
  }
  if (forms.every((wanted) => wanted.includes("/"))) return null;
  // Por el nombre de su archivo: tal cual (SECURITY.md no es security.md), sin mirar mayúsculas y sin extensión.
  // Manda la primera fila que lo tenga.
  const names = forms.filter((wanted) => !wanted.includes("/"));
  const sames = [(route) => route.split("/").pop() === written, (route) => names.includes(last(route)), (route) => names.some((wanted) => base(route) === base(wanted))];
  for (const same of sames) {
    for (const part of all) {
      const route = part.routes.find((candidate) => !candidate.endsWith("/") && same(candidate));
      if (route) return one(part, route);
    }
  }
  return null;
}

module.exports = { parts, findPart };
