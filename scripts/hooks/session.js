#!/usr/bin/env node
// SessionStart: avisa, sin bloquear, si el proyecto quedó atrás del plugin, va por delante de él o le faltan documentos,
// y si quedó sin subir la rama del día de una fecha anterior.

const { main, input, note } = require("../lib/hook");
const { projectRoot } = require("../lib/standard");
const { useLanguage, say } = require("../lib/language");
const { upgradeNote, claim } = require("../lib/upgrade");
const receipt = require("../lib/receipt");
const branches = require("../lib/branches");

main(() => {
  const data = input();
  const dir = projectRoot(data.cwd || process.cwd());
  if (!dir) return;
  useLanguage({ dir });
  const pending = branches.grouping(dir) ? branches.pendingDays(dir, receipt.mainBranches(dir)) : [];
  // Con sesiones en paralelo, solo una la sube: dos darían push y solicitud duplicados.
  const mine = pending.length && claim(dir, data.session_id, pending.map(({ name }) => name).join(" "), "aps-day.lock");
  const late = (mine ? pending : []).map(({ name, count }) =>
    say(
      `La rama del día ${name} quedó sin subir (commits pendientes: ${count}): súbela y abre su solicitud antes de seguir con otra cosa, sin preguntarlo en el chat; el diálogo del push es la confirmación (git.md, Agrupar lo pequeño).`,
      `The day's branch ${name} was left unpushed (pending commits: ${count}): push it and open its pull request before going on with anything else, without asking in the chat; the push dialog is the confirmation (git.md, Agrupar lo pequeño).`,
    ),
  );
  const text = [upgradeNote(dir, data.session_id), ...late].filter(Boolean).join("\n\n");
  if (text) note(text, "SessionStart");
});
