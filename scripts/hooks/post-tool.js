#!/usr/bin/env node
// PostToolUse: guarda el recibo de las pruebas (RDD) y, en un proyecto con el estándar, o mientras /aps: lo aplica, valida cada archivo que rige el estándar al escribirlo
// (README, AGENTS.md, docs/, .github/) y avisa si Git lo ignoraría. Si algo no cumple, se lo anota a Claude sin bloquear.
// Además anota que en este turno se escribieron archivos del proyecto, para que stop.js exija el estado de cierre; el
// siguiente mensaje de la persona reemplaza el estado de la sesión y lo olvida (prompt.js).

const fs = require("node:fs");
const path = require("node:path");
const { main, input, loadState, saveState, edits, note } = require("../lib/hook");
const { hasStandard, projectRoot, checkFile, ignored, readmeWarnings, wordingWarnings, read } = require("../lib/standard");
const receipt = require("../lib/receipt");
const flow = require("../lib/flow");
const { useLanguage, say } = require("../lib/language");

// Las órdenes que traen a la rama el trabajo de otra.
const INTEGRATES = /^(cherry-pick|merge|rebase|apply|commit)$/;

// Tras integrar trabajo, borra lo de los agentes ya terminados y lo cuenta en una línea, con el commit para recuperarlo.
// Lo integrado que se conserva se nombra en otra, con su motivo y una vez por sesión.
function agentCleanup(data, cwd) {
  const command = String(data.tool_input?.command || "");
  if (!["Bash", "PowerShell"].includes(data.tool_name) || !/\bgit\b/i.test(command)) return "";
  const dirs = new Set(
    flow
      .gitOrders(command, cwd)
      .filter(({ sub }) => INTEGRATES.test(sub))
      .map(({ dir }) => dir || cwd),
  );
  const used = [cwd, process.env.CLAUDE_PROJECT_DIR, ...dirs].filter(Boolean);
  const results = [...dirs].filter(hasStandard).map((dir) => flow.cleanAgents(dir, used));
  const removed = results.flatMap((result) => result.removed);
  const state = loadState(data.session_id);
  const told = new Set(state.keptAgents);
  const kept = results.flatMap((result) => result.kept).filter(({ branch }) => !told.has(branch) && told.add(branch));
  if (kept.length) saveState(data.session_id, { ...state, keptAgents: [...told] });
  const list = removed.map(({ branch, sha }) => `${branch} (${sha})`).join(", ");
  const rest = kept.map(({ branch, why }) => `${branch}: ${say(...why)}`).join("; ");
  return [
    list &&
      say(
        `Borrados, con su worktree, porque su trabajo ya está en la rama actual: ${list}. Para recuperar una: git branch <rama> <sha>.`,
        `Deleted, with their worktree, because their work is already in the current branch: ${list}. To recover one: git branch <branch> <sha>.`,
      ),
    rest &&
      say(
        `Se conservan, aunque su trabajo ya está en la rama actual, porque queda algo en su worktree: ${rest}.`,
        `Kept, although their work is already in the current branch, because something is left in their worktree: ${rest}.`,
      ),
  ]
    .filter(Boolean)
    .join("\n");
}

main(() => {
  const data = input();
  const cwd = data.cwd || process.cwd();
  useLanguage({ dir: cwd, prompt: loadState(data.session_id).prompt });
  // RDD: una ejecución de las pruebas del proyecto deja su recibo con el código de ese momento, donde corrió.
  if (["Bash", "PowerShell"].includes(data.tool_name)) receipt.record(cwd, data, hasStandard);
  // La persona aprobó en el diálogo trabajar en la permanente y la orden corrió.
  // Lo mismo con una lista de solicitudes.
  const loaded = loadState(data.session_id);
  for (const key of ["permit", "batch"]) {
    const item = loaded[key];
    if (item && !item.granted && item.id && item.id === data.tool_use_id) saveState(data.session_id, { ...loaded, [key]: { ...item, granted: true } });
  }
  // Un push aprobado que corrió: la solicitud de este turno ya no vuelve a preguntar.
  const session = loadState(data.session_id);
  if (session.push) {
    const push = receipt.confirmPush(cwd, data, session.push);
    saveState(data.session_id, { ...session, push });
    // Ese push abre además la excepción para corregir la CI de su solicitud.
    if (push?.ran && !session.push.ran) flow.approved(cwd, data.session_id, push);
  }
  const cleanup = agentCleanup(data, cwd);
  const changed = edits(data);
  if (!changed.length || (!loadState(data.session_id).aps && !hasStandard(cwd))) {
    if (cleanup) note(cleanup);
    return;
  }

  // Los documentos se juzgan desde la raíz del proyecto, aunque la sesión esté en una subcarpeta.
  const root = projectRoot(cwd) || cwd;
  const inside = changed.map(({ file }) => path.relative(root, path.resolve(cwd, file)).split(path.sep).join("/")).filter((rel) => !rel.startsWith("..") && !path.isAbsolute(rel));
  // De una orden de terminal solo se adivina el destino ("x => x", "n > 1"): cuenta si es un archivo del proyecto y no lleva "$".
  const shell = ["Bash", "PowerShell"].includes(data.tool_name) && !/^\*\*\* Begin Patch/m.test(String(data.tool_input?.command || ""));
  const isFile = (rel) => {
    try {
      return fs.statSync(path.join(root, rel)).isFile();
    } catch {
      return false;
    }
  };
  const project = inside.filter((rel) => (!shell || (!rel.includes("$") && isFile(rel))) && !ignored(root, rel));
  if (project.length) {
    const state = loadState(data.session_id);
    saveState(data.session_id, { ...state, wrote: true, wroteCode: state.wroteCode || project.some(receipt.isCode) });
  }

  const report = [];
  for (const rel of inside) {
    const problems = checkFile(root, rel);
    const governed = /^(README|AGENTS|CLAUDE|CHANGELOG)\.md$/.test(rel) || /^(docs|\.github)\//.test(rel) || /^\.(claude|agents)\/skills\//.test(rel);
    if (governed && ignored(root, rel)) {
      problems.push(
        say(
          "Git ignora esta ruta y no se subiría: ajusta la línea del .gitignore que la cubre (git check-ignore -v) o elige otro sitio del mapa",
          "Git ignores this path and it would not be pushed: adjust the .gitignore line that covers it (git check-ignore -v) or choose another place in the map",
        ),
      );
    }
    if (problems.length) report.push(say(`${rel} no cumple el estándar:\n- ${problems.join("\n- ")}`, `${rel} does not meet the standard:\n- ${problems.join("\n- ")}`));
  }
  // Los avisos llegan al asistente sin bloquearlo: los del README y los de redacción de cada documento.
  const notes = inside
    .filter((rel) => /^(README|AGENTS|CLAUDE)\.md$|^(docs|\.github)\/.*\.md$/.test(rel))
    .map((rel) => {
      const text = read(path.join(root, rel)) || "";
      const warnings = [...(rel === "README.md" ? readmeWarnings(text, root) : []), ...wordingWarnings(text)];
      return warnings.length ? say(`Avisos de ${rel} (no bloquean):\n- ${warnings.join("\n- ")}`, `${rel} warnings (not blocking):\n- ${warnings.join("\n- ")}`) : "";
    })
    .filter(Boolean)
    .join("\n\n");
  // Un fallo de forma no detiene el trabajo: llega como nota (ADR 0021).
  if (report.length) report.push(say("No bloquea: corrígelo en este mismo trabajo, sin preguntar.", "Not blocking: fix it as part of this task, without asking."));
  const all = [cleanup, ...report, notes].filter(Boolean).join("\n\n");
  if (all) note(all);
});
