#!/usr/bin/env node
// SessionStart: avisa, sin bloquear, si el proyecto quedó atrás del plugin, va por delante de él o le faltan documentos.

const { main, input, note } = require("../lib/hook");
const { projectRoot } = require("../lib/standard");
const { useLanguage } = require("../lib/language");
const { upgradeNote } = require("../lib/upgrade");

main(() => {
  const data = input();
  const dir = projectRoot(data.cwd || process.cwd());
  if (!dir) return;
  useLanguage({ dir });
  const text = upgradeNote(dir, data.session_id);
  if (text) note(text, "SessionStart");
});
