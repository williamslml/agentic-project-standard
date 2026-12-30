// Las reglas de fluidez y de retomar (ADR 0028), en la plantilla y en sus copias. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..", "..");
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8").replace(/\r\n/g, "\n");
const examples = fs.readdirSync(path.join(ROOT, "examples")).map((name) => path.join("examples", name));
const PROJECTS = [path.join("assets", "templates"), "", ...examples];

test("lo que se puede averiguar no se pregunta, y lo que se pregunta se entiende solo", () => {
  for (const base of PROJECTS) {
    const text = read(base, "docs", "guidelines", "writing.md");
    assert.match(text, /que se entiende sin leer lo anterior, sola en la última línea/, base);
    assert.match(text, /no se pregunta: se decide y se dice\. Publicar, borrar, gastar o tocar permisos, secretos o datos no se decide así\./, base);
  }
});

test("fuera del mapa no se anuncia, y lo no resuelto no obliga a abrir un issue", () => {
  for (const base of PROJECTS) {
    const agents = read(base, "AGENTS.md");
    assert.match(agents, /se abre solo si la tarea lo pide, sin anunciarlo/, base);
    assert.match(agents, /El issue se abre solo si la persona lo pide/, base);
    assert.doesNotMatch(agents, /dilo antes de abrirlo|El resultado va en un issue/, base);
  }
});

// El único sitio de la regla es el bloque de AGENTS.md.
const RESUME =
  "- **Retomar:** si un trabajo va a quedar a medias (lo pide la persona o hay un aviso), y en uno largo al terminar cada paso, anota donde ya se sigue (su plan en `docs/specs/`, su issue o su solicitud; si no hay, un plan allí) qué falta, lo decidido y lo no comprobado, sin repetir código, Git ni spec, y sin secretos ni datos personales. Nunca en notas sueltas ni solo en tu memoria; publicarlo pide permiso. Al continuar, contrástalo con el estado real.";

test("retomar: la regla está en el bloque de AGENTS.md de la plantilla y de sus copias", () => {
  for (const base of PROJECTS) assert.ok(read(base, "AGENTS.md").includes(RESUME), base);
});

test("sin estado al solo responder: lo dice writing.md y lo migra update", () => {
  for (const base of PROJECTS)
    assert.ok(
      read(base, "docs", "guidelines", "writing.md").includes(
        "El estado depende de si entregas un trabajo, no de haber leído archivos o ejecutado órdenes: la respuesta a una pregunta no lo lleva, aunque haya obligado a revisar el proyecto. Una investigación encargada es un trabajo y su entrega lo lleva.",
      ),
      base,
    );
  assert.ok(
    read("skills", "update", "SKILL.md").includes(
      "| `docs/guidelines/writing.md` que no dice que responder una pregunta va sin estado, o que deja preguntar lo que se puede averiguar | Se proponen las frases de Respuestas de la plantilla, sin cambiar el resto |",
    ),
  );
});
