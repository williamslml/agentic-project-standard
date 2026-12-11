#!/usr/bin/env node
// UserPromptSubmit: marca la sesión como "aps en curso" mientras dura un comando /aps:.
// Sigue en curso solo si la persona responde a una pregunta del comando (sí, no, detalle…);
// cualquier otro mensaje la cierra, así que los hooks no actúan fuera de los comandos.

const { input, loadState, saveState, lastAssistantText } = require("../lib/hook");

const data = input();
const prompt = String(data.prompt || "").trim();
const previous = loadState(data.session_id);
const command = prompt.match(/^[/$]aps:(\w+)/);
const answered = lastAssistantText(data.transcript_path).trim();

let aps = null;
if (command) aps = command[1];
else if (previous.aps && !prompt.startsWith("/") && /\?\s*\**\s*$/.test(answered)) aps = previous.aps;

saveState(data.session_id, { aps });
