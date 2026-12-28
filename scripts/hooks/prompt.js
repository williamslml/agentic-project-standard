#!/usr/bin/env node
// UserPromptSubmit: lleva el paso del comando /aps: en curso y recuerda qué pidió la persona.
//   plan     → solo se lee hasta que la persona responde que sí.
//   aplicar  → tras el sí: se escribe con las reglas del estándar.
//   lectura  → nunca se escribe.
//   issues   → tras el sí al informe: solo se abren los issues que ofreció.
// Con qué paso empieza cada comando y qué puede hacer después lo dice la tabla COMMANDS de lib/hook.js.
// El comando sigue en curso solo mientras la persona responde a una pregunta suya; cualquier otro mensaje lo cierra.

const { main, input, loadState, saveState, lastAssistantText, asks, commandOf, note, SCORE } = require("../lib/hook");
const receipt = require("../lib/receipt");
const { agrees, refuses, asksToApply, useLanguage, say } = require("../lib/language");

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
  const read = lastAssistantText(data.transcript_path);
  const answered = (read || previous.lastAssistant || "").trim();
  // La puntuación va al principio del informe, y del último mensaje solo se guarda el final.
  const reported = read ? SCORE.test(read) : previous.scored;
  const command = prompt.match(/^[/$]aps:(\w+)(.*)$/s);

  let aps = null;
  let step = null;
  if (command) {
    aps = command[1];
    step = commandOf(aps).enters;
  } else if (previous.aps && !prompt.startsWith("/") && asks(answered) && !(previous.step === "plan" && refuses(prompt, answered))) {
    const { issues, frees } = commandOf(previous.aps);
    const yes = agrees(prompt);
    // El comando termina con el sí al plan de fix, o si tras el informe de audit se pide otra cosa ("corrige lo que falla").
    const closes = (frees && yes && asksToApply(answered)) || (issues && !yes && (reported || previous.step === "issues"));
    if (!closes) {
      aps = previous.aps;
      step = previous.step;
      if (yes && previous.step === "plan" && !frees) step = "aplicar";
      if (yes && previous.step === "lectura" && issues) step = "issues";
    }
  }

  // El código cambiado sin sus pruebas no se olvida con el turno: stop.js lo necesita para no aceptar un "Completado".
  const wroteCode = Boolean(previous.wroteCode) && receipt.missing(data.cwd || process.cwd()).length > 0;
  // Las reglas del README ya entregadas en el turno anterior valen para el sí que las sigue (ADR 0021).
  const readme = previous.readme === "entregado" && agrees(prompt) ? "aprobado" : undefined;
  saveState(data.session_id, { aps, step, prompt, prevAssistant: answered.slice(-4000), wroteCode, readme });
  // Lo que stop.js vio en el trabajo normal llega ahora, sin haber obligado a repetir la respuesta.
  if (previous.notes?.length) {
    useLanguage({ dir: data.cwd || process.cwd(), prompt });
    note(
      `${say(
        "Sobre una respuesta anterior (no la repitas ni la reescribas; aplícalo desde ahora):",
        "About an earlier reply (do not repeat or rewrite it; apply this from now on):",
      )}\n- ${previous.notes.join("\n- ")}`,
      "UserPromptSubmit",
    );
  }
});
