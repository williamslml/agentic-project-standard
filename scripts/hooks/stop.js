#!/usr/bin/env node
// Stop: mientras se ejecuta un comando /aps:, revisa el mensaje final según su paso (Mensajes, en references/rules.md),
// y que el cierre de un trabajo empiece por su estado (writing.md, Respuestas):
//   plan     → títulos estándar y una sola pregunta, al final.
//   aplicar  → el resumen dice que no hubo commits y termina con Siguiente.
//   lectura  → el informe empieza con la puntuación.
// Nunca hace reescribir: anota los fallos para el siguiente mensaje y, si un "Completado" es falso, avisa a la persona. Solo
// pide algo más si la pregunta de un plan no quedó al final, y entonces solo la pregunta (ADR 0028).

const fs = require("node:fs");
const path = require("node:path");
const { main, input, loadState, saveState, lastAssistantText, rememberAnswer, block, warn, asks, commandOf, outsideFences, SCORE } = require("../lib/hook");
const { hasStandard } = require("../lib/standard");
const receipt = require("../lib/receipt");
const { useLanguage, say, asksToApply, stateOf, LANGUAGES } = require("../lib/language");

const TITLES = ["Documentos", "Herramientas", "GitHub", "Avisos", "Prioridades", "Pendiente", "Siguiente"];
// Los de writing.md, para las respuestas del asistente cuando trabaja en un proyecto con el estándar, en cualquier idioma.
const titlesOf = (language) => LANGUAGES[language].titles.split("|");
const WORK_TITLES = Object.keys(LANGUAGES).flatMap(titlesOf);
const AREAS = ["Orden", "Necesidades", "Secretos", "Estructura", "Pruebas", "Documentos", "Aprendizaje", "Git", "Comunidad", "Detalle", "Plan", "Resumen"];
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
// Solo el bloque Cambios cierra un trabajo: con Pruebas, Hallazgos o Pendiente también se responde una pregunta (ADR 0028).
const PENDING = 5;
const NO_COMMITS = new RegExp(
  Object.values(LANGUAGES)
    .map((language) => language.noCommits)
    .join("|"),
  "i",
);
const blockNames = (at) => Object.keys(LANGUAGES).map((language) => titlesOf(language)[at]);
const CLOSING_BLOCKS = blockNames(0);
// El último título de writing.md, en negrita donde sea.
const NEXT_BLOCK = new RegExp(`\\*\\*(?:${blockNames(6).join("|")}):?\\*\\*`);
// Las posiciones en `states` de lib/language.js.
const DONE = 0;
const PROPOSAL = 4;

// El estado de la primera línea: cuándo se exige y cuándo no vale.
function stateProblems({ state, cwd, text, first, blocks, working }) {
  const command = commandOf(state.aps);
  const plan = (working || state.step === "plan") && asksToApply(text);
  const summary = state.step === "aplicar" && command.summary;
  const closes = plan || summary || (working && (state.wrote || CLOSING_BLOCKS.some((name) => blocks.includes(name))));
  const found = stateOf(first);
  const list = say("Completado, Comprobar, Pendiente, Bloqueado o Propuesta", "Done, Check, Pending, Blocked or Proposal");
  if (state.step === "plan" && plan && found !== PROPOSAL)
    return [say('el plan empieza por "Propuesta: ": nada cambia hasta el sí', 'the plan starts with "Proposal: ": nothing changes until the yes')];
  if (found < 0)
    return closes
      ? [
          say(
            `la primera línea empieza por el estado en texto plano (${list}) y dice qué funciona o qué falta`,
            `the first line starts with the state in plain text (${list}) and says what works or what is missing`,
          ),
        ]
      : [];
  const problems = [];
  if (/^\s*[*_]/.test(first)) problems.push(say("el estado va en texto plano, sin negrita", "the state goes in plain text, not in bold"));
  if (found === PROPOSAL && (state.wrote || summary))
    problems.push(
      say('ya cambiaste archivos: no es "Propuesta"; si falta un sí para seguir, es "Bloqueado"', 'you already changed files: it is not "Proposal"; if a yes is missing to go on, it is "Blocked"'),
    );
  return found === DONE ? [...problems, ...doneProblems({ state, cwd, blocks }).map(explain)] : problems;
}

// Lo que desmiente un "Completado": por qué, para la persona, y qué estado toca, para el asistente.
function doneProblems({ state, cwd, blocks }) {
  const problems = [];
  if (blockNames(PENDING).some((name) => blocks.includes(name)))
    problems.push({
      why: say("queda un bloque **Pendiente**", "there is a **Pendiente** block left"),
      fix: say(
        'es "Pendiente" si puedes terminar lo que falta; es "Bloqueado" solo si no puedes seguir sin algo de la persona',
        'it is "Pending" if you can finish what is missing; it is "Blocked" only if you cannot go on without something from the person',
      ),
    });
  const missing = state.wroteCode ? receipt.missing(cwd) : [];
  if (missing.length)
    problems.push({
      why: say(`hay código cambiado sin ejecutar: ${missing.join(", ")}`, `code changed and this did not run with it: ${missing.join(", ")}`),
      fix: say('ejecútalo o usa "Comprobar"', 'run it or use "Check"'),
    });
  return problems;
}
const explain = ({ why, fix }) => say(`no es "Completado" porque ${why}: ${fix}`, `it is not "Done" because ${why}: ${fix}`);

main(() => {
  const data = input();
  const text = data.last_assistant_message || lastAssistantText(data.transcript_path);
  rememberAnswer(data.session_id, text);
  const state = loadState(data.session_id);
  useLanguage({ dir: data.cwd || process.cwd(), prompt: state.prompt });
  const working = !state.aps && hasStandard(data.cwd || process.cwd());
  const active = Boolean(data.stop_hook_active);
  // La respuesta al pedido de la pregunta no es un mensaje completo: no se revisa.
  if ((!state.aps && !working) || !text || (active && state.plan)) return;

  const lines = outsideFences(text);
  const prose = lines.join("\n");

  const cwd = data.cwd || process.cwd();
  const first = lines.find((l) => l.trim()) || "";
  // Un encabezado con # no vale como título, pero su contenido es un bloque: la reescritura también lleva estado.
  const blocks = [...prose.matchAll(/^#{1,6}\s+(.+?):?\s*$/gm)].map((m) => m[1]);
  const problems = [];
  const command = commandOf(state.aps);
  for (const line of lines) {
    if (line === first && stateOf(first) >= 0) continue;
    const title = line.match(/^\s*(?:\d+\.\s*)?\*\*([^*]+?)\*\*\s*(?:\(.*\))?:?\s*$/) || line.match(/^\s*\*\*([^*]+?):\*\*/);
    if (!title) continue;
    const name = title[1].replace(/:$/, "").trim();
    blocks.push(name);
    // Un bloque por archivo (/aps:check) no es un título estándar.
    if (/\d/.test(name) || /cumple/i.test(name) || (state.step === "lectura" && command.files)) continue;
    if (/^\s*\d+\./.test(line)) problems.push(say(`"${line.trim()}": los bloques no van numerados`, `"${line.trim()}": blocks must not be numbered`));
    // Los títulos de los comandos solo existen en español: en otro idioma se pide que sean de una palabra.
    const allowed = working ? WORK_TITLES : say([...TITLES, ...AREAS], null);
    if (name.split(/\s+/).length > 1 || (allowed && !allowed.includes(name))) {
      problems.push(
        say(
          `"${name}" no es un título estándar; usa uno de una palabra: ${(working ? titlesOf("es") : TITLES).join(", ")}`,
          `"${name}" is not a standard title; use a one-word one: ${(working ? titlesOf("en") : TITLES).join(", ")}`,
        ),
      );
    }
  }
  const questions = lines.filter((l) => /\?\s*\**\s*$/.test(l.trim()));
  if (questions.length > 1) problems.push(say(`hay ${questions.length} preguntas; deja una sola, al final`, `there are ${questions.length} questions; keep only one, at the end`));
  if (EMOJI.test(command.reserved ? prose : text)) problems.push(say("quita los emojis", "remove the emojis"));
  if (/^#{1,6}\s/m.test(prose)) problems.push(say("usa títulos en negrita, no encabezados con #", "use bold titles, not # headings"));

  const last = lines.filter((l) => l.trim()).pop() || "";
  const misplaced = state.step === "plan" && questions.length > 0 && !/\?\s*\**\s*$/.test(last.trim());
  if (state.step === "plan" && command.linter && asksToApply(prose)) {
    const linter = missingLinter(data.cwd || process.cwd());
    if (linter && !linter.test(prose))
      problems.push(
        say(
          `el proyecto tiene código sin linter: nómbralo (${linter.source.replace("|", " o ")}) y el formateador en Herramientas (regla 2)`,
          `the project has code without a linter: name it (${linter.source.replace("|", " or ")}) and the formatter in Herramientas (rule 2)`,
        ),
      );
  }
  problems.push(...stateProblems({ state, cwd, text: prose, first, blocks, working }));
  if (state.step === "aplicar" && command.summary) {
    if (!NO_COMMITS.test(prose))
      problems.push(
        say(
          'falta la línea "No hice commits: revisa los cambios con git status, o retíralos con /aps:remove."',
          'the line "No hice commits: revisa los cambios con git status, o retíralos con /aps:remove." is missing',
        ),
      );
    if (!NEXT_BLOCK.test(prose)) problems.push(say("el resumen termina con el bloque **Siguiente** y una sola recomendación", "the summary ends with the **Next** block and a single recommendation"));
  }
  if (state.step === "lectura" && command.score && !SCORE.test(prose) && !asks(text)) {
    problems.push(say('el informe empieza con la puntuación ("Cumple 25 de 31 puntos: 81 %")', 'the report starts with the score ("Cumple 25 de 31 puntos: 81 %")'));
  }

  // Sin la pregunta al final, el sí no se podría atar al plan. El plan se guarda: la pregunta se le suma, no lo reemplaza.
  if (misplaced && !active) {
    // Las notas se guardan aquí: tras pedir la pregunta, esta respuesta ya no se vuelve a revisar.
    saveState(data.session_id, { ...loadState(data.session_id), plan: text.slice(-4000), notes: [...new Set([...(state.notes || []), ...problems])] });
    block(
      say(
        "La pregunta del plan no quedó al final y el sí no se podría atar a él. Escribe solo la pregunta, en la última línea; no repitas el plan.",
        "The plan's question is not at the end, so the yes could not be tied to it. Write only the question, on the last line; do not repeat the plan.",
      ),
    );
  }
  if (!problems.length) return;
  saveState(data.session_id, { ...loadState(data.session_id), notes: [...new Set([...(state.notes || []), ...problems])] });
  const incoherent = stateOf(first) === DONE ? doneProblems({ state, cwd, blocks }) : [];
  if (incoherent.length) {
    const why = incoherent.map((problem) => problem.why).join("; ");
    warn(
      say(
        `Aviso: esto no está completado, aunque la respuesta lo diga: ${why}. Qué hacer: pide que lo termine o lo pruebe antes de darlo por hecho.`,
        `Warning: this is not done, even if the reply says so: ${why}. What to do: ask for it to be finished or tested before counting on it.`,
      ),
    );
  }
});
