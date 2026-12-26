#!/usr/bin/env node
// Stop: mientras se ejecuta un comando /aps:, revisa el mensaje final según su paso (Mensajes, en references/rules.md):
//   plan     → títulos estándar y una sola pregunta, al final.
//   aplicar  → el resumen dice que no hubo commits y termina con Siguiente.
//   lectura  → el informe empieza con la puntuación.
// Si no cumple, pide a Claude que lo reescriba una vez.

const fs = require("node:fs");
const path = require("node:path");
const { main, input, loadState, lastAssistantText, rememberAnswer, block } = require("../lib/hook");
const { hasStandard } = require("../lib/standard");
const { useLanguage, say } = require("../lib/language");

const TITLES = ["Documentos", "Herramientas", "GitHub", "Avisos", "Prioridades", "Pendiente", "Siguiente"];
// Los de writing.md, para las respuestas del asistente cuando trabaja en un proyecto con el estándar.
const WORK_TITLES = ["Cambios", "Pruebas", "Hallazgos", "Avisos", "Riesgos", "Pendiente", "Siguiente", "Recomendación"];
const AREAS = ["Orden", "Necesidades", "Secretos", "Estructura", "Pruebas", "Documentos", "Aprendizaje", "Git", "Comunidad", "Detalle", "Plan", "Resumen"];
// La CI la espera el asistente (git.md, Solicitudes de cambios): no se le pide a la persona que vuelva más tarde.
const LATER = String.raw`(en un rato|m[aá]s tarde|en unos minutos|dentro de (un rato|unos minutos)|(en|dentro de) (unos |unas )?\d+ (minutos?|horas?)|cuando (pase|termine|acabe) la CI)`;
const ASK = String.raw`(?<![\wáéíóú])(escribe|escr[ií]beme|av[ií]same|dime|vuelve|revisa la CI|mira la CI)(?![\wáéíóú])`;
const COME_BACK = new RegExp(`${LATER}[^.\\n]{0,60}${ASK}|${ASK}[^.\\n]{0,60}${LATER}`, "i");
// El linter que le falta al proyecto (structure.md, Formateador y linter): el plan de init y update tiene que nombrarlo.
function missingLinter(cwd) {
  const read = (name) => {
    try {
      return fs.readFileSync(path.join(cwd, name), "utf8");
    } catch {
      return null;
    }
  };
  const has = (names) => names.some((name) => fs.existsSync(path.join(cwd, name)));
  const pkg = read("package.json");
  if (pkg !== null && !/"(eslint|@biomejs\/biome)"/.test(pkg) && !has(["eslint.config.js", "eslint.config.mjs", "biome.json"])) return /eslint|biome/i;
  const py = read("pyproject.toml");
  if (py !== null && !/\bruff\b/.test(py) && !has(["ruff.toml", ".ruff.toml", ".flake8"])) return /ruff/i;
  return null;
}

const EMOJI = /\p{Extended_Pictographic}/u;

main(() => {
  const data = input();
  const text = data.last_assistant_message || lastAssistantText(data.transcript_path);
  rememberAnswer(data.session_id, text);
  const state = loadState(data.session_id);
  useLanguage({ dir: data.cwd || process.cwd(), prompt: state.prompt });
  const working = !state.aps && hasStandard(data.cwd || process.cwd());
  if ((!state.aps && !working) || data.stop_hook_active) return;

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
    if (/^\s*\d+\./.test(line)) problems.push(say(`"${line.trim()}": los bloques no van numerados`, `"${line.trim()}": blocks must not be numbered`));
    const allowed = working ? WORK_TITLES : [...TITLES, ...AREAS];
    if (name.split(/\s+/).length > 1 || !allowed.includes(name)) {
      problems.push(
        say(
          `"${name}" no es un título estándar; usa uno de una palabra: ${(working ? WORK_TITLES : TITLES).join(", ")}`,
          `"${name}" is not a standard title; use a one-word one: ${(working ? WORK_TITLES : TITLES).join(", ")}`,
        ),
      );
    }
  }
  const questions = lines.filter((l) => /\?\s*\**\s*$/.test(l.trim()));
  if (questions.length > 1) problems.push(say(`hay ${questions.length} preguntas; deja una sola, al final`, `there are ${questions.length} questions; keep only one, at the end`));
  if (working && COME_BACK.test(prose.replace(/"[^"\n]*"|«[^»\n]*»|“[^”\n]*”|`[^`\n]*`/g, "")))
    problems.push(
      say(
        "no pidas que vuelva más tarde: espera tú la CI (gh pr checks <número> --watch), avisa al terminar y pregunta entonces",
        "do not ask the person to come back later: wait for the CI yourself (gh pr checks <number> --watch), report when it finishes and ask then",
      ),
    );
  if (EMOJI.test(text)) problems.push(say("quita los emojis", "remove the emojis"));
  if (/^#{1,6}\s/m.test(prose)) problems.push(say("usa títulos en negrita, no encabezados con #", "use bold titles, not # headings"));

  const last = lines.filter((l) => l.trim()).pop() || "";
  if (state.step === "plan" && questions.length && !/\?\s*\**\s*$/.test(last.trim()))
    problems.push(say("la pregunta va al final del plan, sola en su línea", "the question goes at the end of the plan, alone on its line"));
  if (state.step === "plan" && ["init", "update"].includes(state.aps) && /¿Lo aplico\?/.test(prose)) {
    const linter = missingLinter(data.cwd || process.cwd());
    if (linter && !linter.test(prose))
      problems.push(
        say(
          `el proyecto tiene código sin linter: nómbralo (${linter.source.replace("|", " o ")}) y el formateador en Herramientas (regla 2)`,
          `the project has code without a linter: name it (${linter.source.replace("|", " or ")}) and the formatter in Herramientas (rule 2)`,
        ),
      );
  }
  if (state.step === "aplicar" && ["init", "update", "remove"].includes(state.aps)) {
    if (!/No hice commits/i.test(prose))
      problems.push(
        say(
          'falta la línea "No hice commits: revisa los cambios con git status, o retíralos con /aps:remove."',
          'the line "No hice commits: revisa los cambios con git status, o retíralos con /aps:remove." is missing',
        ),
      );
    if (!/\*\*Siguiente\*\*/.test(prose))
      problems.push(say("el resumen termina con el bloque **Siguiente** y una sola recomendación", "the summary ends with the **Siguiente** block and a single recommendation"));
  }
  if (state.step === "lectura" && state.aps === "audit" && !/cumple \d+ de \d+ puntos/i.test(prose) && !/\?\s*\**\s*$/.test(last.trim())) {
    problems.push(say('el informe empieza con la puntuación ("Cumple 25 de 31 puntos: 81 %")', 'the report starts with the score ("Cumple 25 de 31 puntos: 81 %")'));
  }

  if (problems.length) {
    const owner = working ? say("Respuestas, en docs/guidelines/writing.md", "Respuestas, in docs/guidelines/writing.md") : say("Mensajes, en references/rules.md", "Messages, in references/rules.md");
    block(
      say(
        `El mensaje no sigue el formato de ${owner}. Reescríbelo entero, sin hacer nada más:\n- ${problems.join("\n- ")}`,
        `The message does not follow the format of ${owner}. Rewrite it in full, without doing anything else:\n- ${problems.join("\n- ")}`,
      ),
    );
  }
});
