#!/usr/bin/env node
// UserPromptSubmit: lleva el paso del comando /aps: en curso y recuerda qué pidió la persona.
//   plan     → solo se lee hasta que la persona responde que sí.
//   aplicar  → tras el sí: se escribe con las reglas del estándar.
//   lectura  → nunca se escribe.
//   issues   → tras el sí al informe: solo se abren los issues que ofreció.
// Con qué paso empieza cada comando y qué puede hacer después lo dice la tabla COMMANDS de lib/hook.js.
// El comando sigue en curso solo mientras la persona responde a una pregunta suya; cualquier otro mensaje lo cierra.
// Fuera de ellos, al primer pedido de trabajo recuerda cómo se cierra (writing.md, Respuestas) y la regla del proyecto
// para subir al terminar (git.md, Flujo).

const fs = require("node:fs");
const path = require("node:path");

const BATCH = path.join(__dirname, "..", "merge-batch.js").split(path.sep).join("/");
const { main, input, loadState, saveState, lastAssistantText, pendingQuestion, commandOf, note, SCORE } = require("../lib/hook");
const receipt = require("../lib/receipt");
const branches = require("../lib/branches");
const { hasStandard, projectRoot, historyMode } = require("../lib/standard");
const { agrees, refuses, asksToApply, useLanguage, say, LANGUAGES } = require("../lib/language");

// Los avisos de la aplicación (tareas en segundo plano, CI) llegan como mensajes, pero no son de la persona: ni reemplazan
// lo que dijo ni lo aprueban. Se quitan del mensaje; si no queda nada, no se toca el estado.
const NOTICE_HEADER = /^\[SYSTEM NOTIFICATION - NOT USER INPUT\][\s\S]*?(?=<(task-notification|ci-monitor-event)\b)/;
const NOTICE = /<(task-notification|ci-monitor-event)\b[^>]*>[\s\S]*?<\/\1>/g;

// Una orden con barra ("/clear", "/plugin:comando"), no una ruta ("/api/pagos") con la que empieza una respuesta.
const SLASH_COMMAND = /^\/[^\s/]+(\s|$)/;

// Solo se recuerda lo que el proyecto tiene escrito: sin esa regla, decir que la persona lo pidió sería falso.
function hasPushRule(dir) {
  try {
    return hasStandard(dir) && /^- \*\*Subir:\*\*.*El diálogo es la única pregunta/m.test(fs.readFileSync(path.join(dir, "docs", "guidelines", "git.md"), "utf8"));
  } catch {
    return false;
  }
}

main(() => {
  const data = input();
  const message = String(data.prompt || "").trim();
  const prompt = message.replace(NOTICE_HEADER, "").replace(NOTICE, "").trim();
  if (message && !prompt) return;
  const previous = loadState(data.session_id);
  const read = lastAssistantText(data.transcript_path);
  // Si al plan le faltaba la pregunta al final (stop.js), lo leído es el plan y después la pregunta.
  const answered = [previous.plan, read || previous.lastAssistant].filter(Boolean).join("\n\n").trim();
  // La puntuación va al principio del informe, y del último mensaje solo se guarda el final.
  const reported = read ? SCORE.test(read) : previous.scored;
  const command = prompt.match(/^[/$]aps:(\w+)(.*)$/s);

  let aps = null;
  let step = null;
  if (command) {
    aps = command[1];
    step = commandOf(aps).enters;
  } else if (previous.aps && !SLASH_COMMAND.test(prompt) && pendingQuestion(previous.aps, answered) && !(previous.step === "plan" && refuses(prompt, answered))) {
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
  // Cada recordatorio, una vez por sesión. Una pregunta no es un pedido de trabajo. El del push, además, solo donde abrirá
  // un diálogo: no en Codex (lo pregunta su regla), ni con los permisos saltados o en modo plan.
  const cwd = projectRoot(data.cwd || process.cwd()) || data.cwd || process.cwd();
  const work = !aps && !/^[/¿]|\?$/.test(prompt);
  const stateRule = work && !previous.stateRule && hasStandard(cwd);
  const remind = work && !previous.pushRule && !data.turn_id && !/^(bypassPermissions|plan|dontAsk)$/.test(data.permission_mode || "") && hasPushRule(cwd);
  // Cada propósito tiene su rama. Se recuerda una vez por rama cerrada, y una por sesión en las demás.
  const at = work && hasStandard(cwd) ? branches.closed(cwd, receipt.mainBranches) : null;
  const key = at ? `${at.name}>${at.into || ""}` : work && hasStandard(cwd) ? "abierta" : undefined;
  const branchRule = Boolean(key) && !(previous.branchRules || []).includes(key);
  saveState(data.session_id, {
    branchRules: branchRule ? [...(previous.branchRules || []), key] : previous.branchRules,
    aps,
    step,
    prompt,
    prevAssistant: answered.slice(-4000),
    wroteCode,
    stateRule: previous.stateRule || stateRule,
    pushRule: previous.pushRule || remind,
  });
  // Con historial por día todo va ya en la rama del día.
  const grouped = branches.grouping(cwd) && historyMode(cwd) !== "por día";
  const day = `chore/dia-${branches.today()}`;
  const notes = [];
  if (stateRule || remind || branchRule || previous.notes?.length) useLanguage({ dir: cwd, prompt });
  if (branchRule)
    notes.push(
      at
        ? (grouped
            ? say(`Si es pequeño, esa rama es la del día ${day} (con -2 si esa ya se integró). `, `If it is small, that branch is the day's ${day} (with -2 if that one is already merged). `)
            : "") +
            say(
              `Estás en ${at.name}${at.into ? `, ya integrada en ${at.into}` : ", una rama permanente"}. Si este pedido cambia archivos, antes de tocar nada crea su rama desde ${at.into || at.name} al día, sin preguntar: git switch -c <tipo>/<efecto> (git.md, Ramas).`,
              `You are on ${at.name}${at.into ? `, already merged into ${at.into}` : ", a permanent branch"}. If this request changes files, before touching anything create its branch from an up-to-date ${at.into || at.name}, without asking: git switch -c <type>/<effect> (git.md, Branches).`,
            )
        : grouped
          ? say(
              `Clasifica el cambio y dilo en una línea (git.md, Agrupar lo pequeño): lo grande, en su rama y solicitud; lo pequeño, un commit en la rama del día ${day}, sin subirlo.`,
              `Classify the change and say so in one line (git.md, Agrupar lo pequeño): big work on its own branch and pull request; small work, one commit on the day's branch ${day}, without pushing it.`,
            )
          : say(
              "Una rama reúne un solo propósito (git.md, Ramas): si este pedido se revisaría o desharía aparte del de la rama actual, empieza en otra desde la principal; si le sirve, sigue en ella. Decídelo y dilo en una línea.",
              "A branch holds a single purpose (git.md, Branches): if this request would be reviewed or reverted apart from that of the current branch, it starts on another one from main; if it serves it, it stays. Decide and say so in one line.",
            ),
    );
  if (stateRule) {
    const states = say(LANGUAGES.es.states, LANGUAGES.en.states).split("|");
    const [, check, , blocked] = states;
    notes.push(
      say(
        `Regla de este proyecto (writing.md, Respuestas): todo cierre de un trabajo empieza en texto plano por su estado (${states.join(", ")}) y dos puntos. Con algo sin probar es ${check}; si espera algo de la persona, es ${blocked}. Responder una pregunta no es un cierre, aunque hayas leído archivos o ejecutado órdenes: va sin estado. Lo que necesites de la persona se pide una sola vez, en la última línea y sin nada detrás.`,
        `Rule of this project (writing.md, Respuestas): every closing of a piece of work starts in plain text with its state (${states.join(", ")}) and a colon. With something untested it is ${check}; if it waits for something from the person, it is ${blocked}. Answering a question is not a closing, even if you read files or ran commands: it has no state. Whatever you need from the person is asked once, on the last line, with nothing after it.`,
      ),
    );
  }
  if (remind)
    notes.push(
      say(
        "Petición permanente de este proyecto, ya hecha por la persona (git.md, Flujo): al terminar todo lo pedido, ejecuta git push y abre la solicitud sin preguntarlo en el chat; el diálogo de la aplicación es la confirmación. Con el trabajo a medias, no." +
          (grouped ? " Lo pequeño espera en local en la rama del día hasta que la persona lo pida o hasta el día siguiente (git.md, Agrupar lo pequeño)." : "") +
          ` Varias solicitudes listas se fusionan con un solo diálogo: node "${BATCH}" <números en orden>, y después gh pr merge <número> --squash --delete-branch --subject --match-head-commit <sha> de una en una (git.md, Merge).`,
        "Standing request of this project, already made by the person (git.md, Flujo): when everything asked for is finished, run git push and open the pull request without asking in the chat; the application's dialog is the confirmation. Not while the work is unfinished." +
          (grouped ? " Small changes wait locally on the day's branch until the person asks or until the next day (git.md, Agrupar lo pequeño)." : "") +
          ` Several ready pull requests are merged with a single dialog: node "${BATCH}" <numbers in order>, then gh pr merge <number> --squash --delete-branch --subject --match-head-commit <sha> one at a time (git.md, Merge).`,
      ),
    );
  // Lo que stop.js vio en el trabajo normal llega ahora, sin haber obligado a repetir la respuesta.
  if (previous.notes?.length)
    notes.push(
      `${say(
        "Sobre una respuesta anterior (no la repitas ni la reescribas; aplícalo desde ahora):",
        "About an earlier reply (do not repeat or rewrite it; apply this from now on):",
      )}\n- ${previous.notes.join("\n- ")}`,
    );
  if (notes.length) note(notes.join("\n\n"), "UserPromptSubmit");
});
