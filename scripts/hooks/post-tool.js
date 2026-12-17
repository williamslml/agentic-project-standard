#!/usr/bin/env node
// PostToolUse: guarda el recibo de las pruebas (RDD) y, en un proyecto con el estándar, o mientras /aps: lo aplica, valida cada archivo que rige el estándar al escribirlo
// (README, AGENTS.md, docs/, .github/) y avisa si Git lo ignoraría. Si algo no cumple, se lo dice a Claude para que lo corrija.

const path = require("node:path");
const { main, input, loadState, edits, block } = require("../lib/hook");
const { hasStandard, checkFile, ignored } = require("../lib/standard");
const receipt = require("../lib/receipt");

main(() => {
  const data = input();
  const cwd = data.cwd || process.cwd();
  // RDD: una ejecución de las pruebas del proyecto deja su recibo con el código de ese momento.
  if (["Bash", "PowerShell"].includes(data.tool_name) && hasStandard(cwd)) receipt.record(cwd, data);
  const changed = edits(data);
  if (!changed.length || (!loadState(data.session_id).aps && !hasStandard(cwd))) return;

  const report = [];
  for (const { file } of changed) {
    const rel = path.relative(cwd, path.resolve(cwd, file)).split(path.sep).join("/");
    if (rel.startsWith("..") || path.isAbsolute(rel)) continue;
    const problems = checkFile(cwd, rel);
    const governed = /^(README|AGENTS|CLAUDE|CHANGELOG)\.md$/.test(rel) || /^(docs|\.github)\//.test(rel) || /^\.(claude|agents)\/skills\//.test(rel);
    if (governed && ignored(cwd, rel)) {
      problems.push("Git ignora esta ruta y no se subiría: ajusta la línea del .gitignore que la cubre (git check-ignore -v) o elige otro sitio del mapa");
    }
    if (problems.length) report.push(`${rel} no cumple el estándar:\n- ${problems.join("\n- ")}`);
  }
  if (report.length) block(`${report.join("\n\n")}\n\nCorrígelo antes de seguir.`);
});
