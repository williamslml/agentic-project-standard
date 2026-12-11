#!/usr/bin/env node
// Stop: mientras se ejecuta un comando /aps:, revisa el formato del mensaje final (Mensajes, en references/rules.md).
// Si no cumple, pide a Claude que lo reescriba una vez.

const { input, loadState, lastAssistantText, block } = require("../lib/hook");

const data = input();
const state = loadState(data.session_id);
if (!state.aps || data.stop_hook_active) process.exit(0);

const TITLES = ["Documentos", "Herramientas", "GitHub", "Avisos", "Prioridades", "Pendiente", "Siguiente"];
const AREAS = ["Orden", "Necesidades", "Secretos", "Estructura", "Pruebas", "Documentos", "Aprendizaje", "Git", "Comunidad", "Detalle", "Plan", "Resumen"];
const EMOJI = /\p{Extended_Pictographic}/u;

const text = lastAssistantText(data.transcript_path);
if (!text) process.exit(0);

const lines = [];
let fenced = false;
for (const line of text.split(/\r?\n/)) {
  if (line.startsWith("```")) fenced = !fenced;
  else if (!fenced) lines.push(line);
}

const problems = [];
for (const line of lines) {
  const title = line.match(/^\s*(?:\d+\.\s*)?\*\*([^*]+?)\*\*\s*(?:\(.*\))?:?\s*$/) || line.match(/^\s*\*\*([^*]+?):\*\*/);
  if (!title) continue;
  const name = title[1].replace(/:$/, "").trim();
  if (/\d/.test(name) || /cumple/i.test(name)) continue;
  if (/^\s*\d+\./.test(line)) problems.push(`"${line.trim()}": los bloques no van numerados`);
  if (name.split(/\s+/).length > 1 || ![...TITLES, ...AREAS].includes(name)) {
    problems.push(`"${name}" no es un título estándar; usa uno de una palabra: ${TITLES.join(", ")}`);
  }
}
const questions = lines.filter((l) => /\?\s*\**\s*$/.test(l.trim()));
if (questions.length > 1) problems.push(`hay ${questions.length} preguntas; deja una sola, al final`);
if (EMOJI.test(text)) problems.push("quita los emojis");
if (/^#{1,6}\s/m.test(lines.join("\n"))) problems.push("usa títulos en negrita, no encabezados con #");

if (problems.length) {
  block(`El mensaje no sigue el formato de Mensajes (references/rules.md). Reescríbelo entero, sin hacer nada más:\n- ${problems.join("\n- ")}`);
}
