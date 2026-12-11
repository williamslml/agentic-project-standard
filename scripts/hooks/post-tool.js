#!/usr/bin/env node
// PostToolUse: mientras se ejecuta un comando /aps:, valida cada archivo al escribirlo y, si algo no cumple, se lo dice a Claude.
// Fuera de los comandos /aps: no hace nada.

const path = require("node:path");
const { input, loadState, block } = require("../lib/hook");
const { checkFile } = require("../lib/standard");

const data = input();
const cwd = data.cwd || process.cwd();
const file = data.tool_input?.file_path;
if (!file || !loadState(data.session_id).aps) process.exit(0);

const rel = path.relative(cwd, path.resolve(cwd, file)).split(path.sep).join("/");
if (rel.startsWith("..")) process.exit(0);

const problems = checkFile(cwd, rel);
if (problems.length) {
  block(`${rel} no cumple el estándar. Corrígelo antes de seguir:\n- ${problems.join("\n- ")}`);
}
