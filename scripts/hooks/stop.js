#!/usr/bin/env node
// Stop: mientras se ejecuta un comando /aps:, revisa el mensaje final según su paso (Mensajes, en references/rules.md):
//   plan     → títulos estándar y una sola pregunta, al final.
//   aplicar  → el resumen dice que no hubo commits y termina con Siguiente.
//   lectura  → el informe empieza con la puntuación.
// Si no cumple, pide a Claude que lo reescriba una vez.

const { main, input, loadState, lastAssistantText, rememberAnswer, block } = require("../lib/hook");

const TITLES = ["Documentos", "Herramientas", "GitHub", "Avisos", "Prioridades", "Pendiente", "Siguiente"];
const AREAS = ["Orden", "Necesidades", "Secretos", "Estructura", "Pruebas", "Documentos", "Aprendizaje", "Git", "Comunidad", "Detalle", "Plan", "Resumen"];
const EMOJI = /\p{Extended_Pictographic}/u;

main(() => {
  const data = input();
  const text = data.last_assistant_message || lastAssistantText(data.transcript_path);
  rememberAnswer(data.session_id, text);
  const state = loadState(data.session_id);
  if (!state.aps || data.stop_hook_active) return;

  if (!text) return;

  const lines = [];
  let fenced = false;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("```")) fenced = !fenced;
    else if (!fenced) lines.push(line);
  }
  const prose = lines.join("\n");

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
  if (/^#{1,6}\s/m.test(prose)) problems.push("usa títulos en negrita, no encabezados con #");

  const last = lines.filter((l) => l.trim()).pop() || "";
  if (state.step === "plan" && questions.length && !/\?\s*\**\s*$/.test(last.trim())) problems.push("la pregunta va al final del plan, sola en su línea");
  if (state.step === "aplicar" && ["init", "update", "remove"].includes(state.aps)) {
    if (!/No hice commits/i.test(prose)) problems.push('falta la línea "No hice commits: revisa los cambios con git status, o retíralos con /aps:remove."');
    if (!/\*\*Siguiente\*\*/.test(prose)) problems.push("el resumen termina con el bloque **Siguiente** y una sola recomendación");
  }
  if (state.step === "lectura" && state.aps === "audit" && !/cumple \d+ de \d+ puntos/i.test(prose) && !/\?\s*\**\s*$/.test(last.trim())) {
    problems.push('el informe empieza con la puntuación ("Cumple 22 de 27 puntos: 81 %")');
  }

  if (problems.length) {
    block(`El mensaje no sigue el formato de Mensajes (references/rules.md). Reescríbelo entero, sin hacer nada más:\n- ${problems.join("\n- ")}`);
  }
});
