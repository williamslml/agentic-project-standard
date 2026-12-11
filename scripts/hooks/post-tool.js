#!/usr/bin/env node
// PostToolUse: en un proyecto con el estándar, o mientras /aps: lo aplica, valida cada archivo que rige el estándar al escribirlo
// (README, AGENTS.md, docs/, .github/) y, si algo no cumple, se lo dice a Claude para que lo corrija.

const path = require("node:path");
const { input, loadState, block } = require("../lib/hook");
const { hasStandard, checkFile, ignored } = require("../lib/standard");

const data = input();
const cwd = data.cwd || process.cwd();
const file = data.tool_input?.file_path;
if (!file || (!loadState(data.session_id).aps && !hasStandard(cwd))) process.exit(0);

const rel = path.relative(cwd, path.resolve(cwd, file)).split(path.sep).join("/");
if (rel.startsWith("..")) process.exit(0);

const problems = checkFile(cwd, rel);
const governed = /^(README|AGENTS|CLAUDE|CHANGELOG)\.md$/.test(rel) || /^(docs|\.github)\//.test(rel) || /^\.(claude|agents)\/skills\//.test(rel);
if (governed && ignored(cwd, rel)) {
  problems.push("Git ignora esta ruta y no se subiría: ajusta la línea del .gitignore que la cubre (git check-ignore -v) o elige otro sitio del mapa");
}
if (problems.length) {
  block(`${rel} no cumple el estándar. Corrígelo antes de seguir:\n- ${problems.join("\n- ")}`);
}
