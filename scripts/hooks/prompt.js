#!/usr/bin/env node
// UserPromptSubmit: recuerda qué pidió la persona y a qué mensaje respondía, para saber si aprobó un commit o un push.
// Marca además la sesión como "aps en curso" mientras dura un comando /aps: y la persona responde a sus preguntas.

const { input, loadState, saveState, lastAssistantText } = require("../lib/hook");

const data = input();
const prompt = String(data.prompt || "").trim();
const previous = loadState(data.session_id);
const command = prompt.match(/^[/$]aps:(\w+)/);
const answered = lastAssistantText(data.transcript_path).trim();

let aps = null;
if (command) aps = command[1];
else if (previous.aps && !prompt.startsWith("/") && /\?\s*\**\s*$/.test(answered)) aps = previous.aps;

saveState(data.session_id, { aps, prompt, prevAssistant: answered.slice(-4000) });
