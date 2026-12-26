#!/usr/bin/env node
// UserPromptSubmit: lleva el paso del comando /aps: en curso y recuerda qué pidió la persona.
//   plan     → /aps:init, update, remove o add sin documento: solo se lee hasta que la persona responde que sí.
//   aplicar  → tras el sí (o /aps:add con documento): se escribe con las reglas del estándar.
//   lectura  → /aps:audit: nunca se escribe.
//   issues   → tras el sí al informe de /aps:audit: solo se abren los issues que ofreció.
// El comando sigue en curso solo mientras la persona responde a una pregunta suya; cualquier otro mensaje lo cierra.

const { main, input, loadState, saveState, lastAssistantText, asks } = require("../lib/hook");
const { agrees, refuses } = require("../lib/language");

// Los avisos de la aplicación (tareas en segundo plano, CI) llegan como mensajes, pero no son de la persona: ni reemplazan
// lo que dijo ni lo aprueban. Se quitan del mensaje; si no queda nada, no se toca el estado.
const NOTICE_HEADER = /^\[SYSTEM NOTIFICATION - NOT USER INPUT\][\s\S]*?(?=<(task-notification|ci-monitor-event)\b)/;
const NOTICE = /<(task-notification|ci-monitor-event)\b[^>]*>[\s\S]*?<\/\1>/g;

main(() => {
  const data = input();
  const message = String(data.prompt || "").trim();
  const prompt = message.replace(NOTICE_HEADER, "").replace(NOTICE, "").trim();
  if (message && !prompt) return;
  const previous = loadState(data.session_id);
  const answered = (lastAssistantText(data.transcript_path) || previous.lastAssistant || "").trim();
  const command = prompt.match(/^[/$]aps:(\w+)(.*)$/s);

  let aps = null;
  let step = null;
  if (command) {
    aps = command[1];
    const argument = command[2].trim();
    if (aps === "audit" || aps === "check") step = "lectura";
    else if (aps === "add" && argument) step = "aplicar";
    else step = "plan";
  } else if (previous.aps && !prompt.startsWith("/") && asks(answered) && !(previous.step === "plan" && refuses(prompt, answered))) {
    aps = previous.aps;
    step = previous.step;
    if (agrees(prompt) && previous.step === "plan") step = "aplicar";
    if (agrees(prompt) && previous.step === "lectura") step = "issues";
    if (aps === "add" && previous.step === "plan") step = "aplicar";
  }

  saveState(data.session_id, { aps, step, prompt, prevAssistant: answered.slice(-4000) });
});
