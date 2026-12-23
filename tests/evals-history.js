// Anota en tests/evals/README.md el resultado de la última ejecución completa de los evals: una fila por versión.
// Uso: node tests/evals-history.js (después de claude plugin eval)

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const EVALS = path.join(ROOT, "tests", "evals");
const number = (value) => value.toFixed(2).replace(".", ",");

// La fila de una ejecución. Una parcial, o con menos casos de los que hay, no representa a la versión.
function row(result, version, expected = 0) {
  if (result.partial) throw new Error("la ejecución quedó parcial: repítela antes de anotarla");
  const { casesTotal, casesPassed, overallScore } = result.aggregates;
  if (casesTotal < expected) throw new Error(`la ejecución tiene ${casesTotal} de los ${expected} casos: ejecútalos todos antes de anotarla`);
  const failed = result.cases.filter((c) => c.aggregates.passRate < 1).map((c) => c.name);
  return `| ${version} | ${result.startedAt.slice(0, 10)} | ${casesPassed} de ${casesTotal} | ${number(overallScore)} | ${number(result.costUsd)} USD | ${failed.join(", ") || "ninguno"} |`;
}

// Pone la fila arriba de la tabla del historial y quita la anterior de la misma versión.
function record(markdown, line) {
  const version = line.split("|")[1];
  const lines = markdown.split(/\r?\n/).filter((l) => l.split("|")[1] !== version);
  const history = lines.indexOf("## Historial");
  const separator = lines.findIndex((l, i) => i > history && /^\|(\s*-+\s*\|)+$/.test(l));
  lines.splice(separator + 1, 0, line);
  return lines.join("\n");
}

function main() {
  const results = path.join(EVALS, "results");
  const latest = fs.readdirSync(results).sort().pop();
  const cases = fs.readdirSync(EVALS).filter((name) => fs.existsSync(path.join(EVALS, name, "prompt.md"))).length;
  const result = JSON.parse(fs.readFileSync(path.join(results, latest, "aggregate-result.json"), "utf8"));
  const version = fs.readFileSync(path.join(ROOT, "VERSION"), "utf8").trim();
  const file = path.join(EVALS, "README.md");
  const line = row(result, version, cases);
  fs.writeFileSync(file, record(fs.readFileSync(file, "utf8"), line));
  console.log(line);
}

if (require.main === module) main();

module.exports = { row, record };
