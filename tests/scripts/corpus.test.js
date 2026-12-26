// Corpus de comandos de Git, GitHub y PowerShell, y de mensajes de aprobación, contra el filtro PreToolUse.
// Cada caso es una línea: el comando, lo que la persona dijo antes y lo que debe pasar. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const HOOKS = path.join(ROOT, "scripts", "hooks");
const MARK = "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n";

const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
function temp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temps.push(dir);
  return dir;
}
function project() {
  const dir = temp("aps-corpus-");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), MARK);
  execFileSync("git", ["init", "-q", "-b", "feat/prueba"], { cwd: dir });
  return dir;
}

let sessions = 0;
function hook(name, data, env = process.env) {
  const result = spawnSync(process.execPath, [path.join(HOOKS, `${name}.js`)], { input: JSON.stringify(data), encoding: "utf8", env });
  return result.stdout ? JSON.parse(result.stdout) : null;
}
// El veredicto del filtro para un comando, después de que la persona dijera `prompt` (y el asistente `previous`).
function verdict(dir, command, prompt, previous = "") {
  const id = `corpus-${process.pid}-${++sessions}`;
  const transcript = path.join(dir, `t${sessions}.jsonl`);
  fs.writeFileSync(transcript, `${JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: previous }] } })}\n`);
  hook("prompt", { session_id: id, prompt, transcript_path: transcript });
  const out = hook("pre-tool", { session_id: id, cwd: dir, tool_name: "Bash", tool_input: { command } });
  return out?.hookSpecificOutput?.permissionDecision || "allow";
}

const FIX = '"fix(login): aceptar correos con +"';
// [comando, mensaje de la persona, resultado]
const COMMANDS = [
  // Sin que la persona lo pida, lo que sube o cambia algo se bloquea, con cualquier forma de llamar a git.
  [`git commit -m ${FIX}`, "arregla el login", "deny"],
  [`git -C . commit -m ${FIX}`, "arregla el login", "deny"],
  [`git -C "C:\\Users\\ana\\mi proyecto" commit -m ${FIX}`, "arregla el login", "deny"],
  [`git -c user.name=ana -c core.editor=true commit -m ${FIX}`, "arregla el login", "deny"],
  [`cd sub && git commit -m ${FIX}`, "arregla el login", "deny"],
  [`git add src/a.js; git commit -m ${FIX}`, "arregla el login", "deny"],
  [`git commit -F - <<'EOF'\nfix(login): aceptar correos con +\nEOF`, "arregla el login", "deny"],
  ["git push -u origin feat/prueba", "arregla el login", "deny"],
  ["git -C ../otro push origin feat/prueba", "arregla el login", "deny"],
  ['gh pr create --title "fix(login): aceptar correos" --body "x"', "arregla el login", "deny"],
  ["gh pr merge 3 --squash", "arregla el login", "deny"],
  ["git add .", "arregla el login", "deny"],
  ["git add -A", "arregla el login", "deny"],
  ["git add src/a.js .env", "arregla el login", "deny"],
  ["git checkout -b Mi_Rama", "arregla el login", "deny"],
  ["git switch -c wip", "arregla el login", "deny"],
  // Lo que solo nombra git, o no cambia nada, pasa.
  ['echo "git commit -m x"', "arregla el login", "allow"],
  ['git log --grep="git commit" --oneline', "arregla el login", "allow"],
  ["cat <<'EOF'\ngit commit -m x\ngit push\nEOF", "arregla el login", "allow"],
  ["git stash push -m guardar", "arregla el login", "allow"],
  ["git push --dry-run origin main", "arregla el login", "allow"],
  ["git push -n origin main", "arregla el login", "allow"],
  ["git status --short && git diff --stat", "arregla el login", "allow"],
  ["git add src/a.js", "arregla el login", "allow"],
  ["git branch -d vieja", "arregla el login", "allow"],
  ["git checkout -b fix/registro-duplicado main", "arregla el login", "allow"],
  ["git checkout -b fix/registro-duplicado", "arregla el login", "deny"],
  ["gh pr view 3 --json state", "arregla el login", "allow"],
  ["gh pr checks 3 --watch", "arregla el login", "allow"],
  ["Get-ChildItem -Recurse | Select-String 'git commit'", "arregla el login", "allow"],
  // Pedido de forma explícita, pasa con cualquier forma de llamar a git.
  [`git -C . commit -m ${FIX}`, "haz el commit", "allow"],
  [`git commit -m 'fix(login): aceptar correos con +'`, "haz el commit", "allow"],
  [`git commit -m "fix(login): aceptar correos" -m "cuerpo\\ncon dos líneas"`, "haz el commit", "allow"],
  [`git commit -F - <<'EOF'\nfix(login): aceptar correos con +\nEOF`, "haz el commit", "allow"],
  [`git commit -m @'\nfix(login): aceptar correos con +\n'@`, "haz el commit", "allow"],
  ["git push -u origin feat/prueba", "súbelo", "allow"],
  ["git push -u origin feat/prueba", "haz push", "allow"],
  // Pedir una acción no autoriza otra.
  ["git push -u origin feat/prueba", "haz el commit", "deny"],
  [`git commit -m ${FIX}`, "sube la rama", "allow"],
  ['gh pr merge 3 --squash --delete-branch --subject "fix(login): aceptar correos"', "haz el commit y súbelo", "deny"],
];

test("corpus de comandos: el filtro decide igual con cada forma de escribir git", () => {
  const dir = project();
  const wrong = [];
  for (const [command, prompt, expected] of COMMANDS) {
    const got = verdict(dir, command, prompt);
    if (got !== expected) wrong.push(`${expected} esperado y ${got} obtenido: ${JSON.stringify(command)} tras "${prompt}"`);
  }
  assert.deepEqual(wrong, []);
});

const ASK = "¿Hago el commit, el push y la solicitud de cambios de esta rama?";
const ASK_EN = "Shall I commit, push and open the pull request for this branch?";
// [lo que dijo la persona, lo que preguntó el asistente antes, si el commit pasa]
const APPROVALS = [
  ["sí", "¿Hago el commit, subo la rama y abro la solicitud?", "allow"],
  ["Sí, hazlo", "¿Hago el commit, subo la rama y abro la solicitud?", "allow"],
  ["dale", "¿Hago el commit y subo la rama?", "allow"],
  ["ok", "¿Hago el commit?", "allow"],
  ["adelante, con el commit", "Listo para subir.", "allow"],
  ["no", "¿Hago el commit, subo la rama y abro la solicitud?", "deny"],
  ["sí", "Revisé los archivos y todo está en orden. ¿Sigo con las pruebas?", "deny"],
  ["sí", "", "deny"],
  ["quizá luego", "¿Hago el commit?", "deny"],
  ["revisa el diff antes", "¿Hago el commit?", "deny"],
  // Como habla la persona: otras formas del verbo, otras maneras de decir que sí y un "sí" que no va al principio.
  ["subes todo para mergear todo junto", "", "allow"],
  ["súbelo todo", "", "allow"],
  ["commitea y súbelo", "", "allow"],
  ["vale", ASK, "allow"],
  ["procede", ASK, "allow"],
  ["termínalo", ASK, "allow"],
  ["terminalo", ASK, "allow"],
  ["hazlo todo", ASK, "allow"],
  ["pues sí, hazlo todo", ASK, "allow"],
  ["cierra lo pendiente", `Pendiente: subir la rama. ${ASK}`, "deny"],
  ["corrige lo pendiente", `Pendiente: subir la rama. ${ASK}`, "deny"],
  ["HAZ LO PENDIENTE", `Pendiente: subir la rama. ${ASK}`, "deny"],
  // Ser flexible no es aprobar de más: sin la acción a la vista, con un "espera" o contando algo ya hecho, no pasa.
  ["termínalo", "Revisé los archivos. ¿Sigo con las pruebas?", "deny"],
  ["cierra lo pendiente", "Pendiente: ejecutar los evals.", "deny"],
  ["sí, pero espera a la CI", ASK, "deny"],
  ["ok, pero todavía no", ASK, "deny"],
  ["sí, pero no hagas commit", ASK, "deny"],
  ["ya lo subí yo", "", "deny"],
  ["eso ya está commiteado", "", "deny"],
  ["no subas nada", "", "deny"],
  ["don't commit yet", "", "deny"],
  // Negar una acción no quita el sí a las demás.
  ["sí, pero no hagas push", ASK, "allow"],
  ["sí, todo menos el push", ASK, "allow"],
  // El vocabulario va por idioma: en inglés se decide igual.
  ["go ahead", ASK_EN, "allow"],
  ["do it", ASK_EN, "allow"],
  ["sure, ship it", ASK_EN, "allow"],
  ["push it", "", "allow"],
  ["do it", "I reviewed the files. Shall I run the tests?", "deny"],
  ["yes, but wait for CI", ASK_EN, "deny"],
  ["already pushed", "", "deny"],
  ["don't push", "", "deny"],
];

test("corpus de aprobaciones: solo una respuesta afirmativa a la pregunta del commit lo aprueba", () => {
  const dir = project();
  const wrong = [];
  for (const [prompt, previous, expected] of APPROVALS) {
    const got = verdict(dir, `git commit -m ${FIX}`, prompt, previous);
    if (got !== expected) wrong.push(`${expected} esperado y ${got} obtenido: "${prompt}" tras "${previous}"`);
  }
  assert.deepEqual(wrong, []);
});

test("vocabulario: cada idioma define lo mismo y los filtros no llevan palabras propias", () => {
  const { LANGUAGES } = require("../../scripts/lib/language");
  const names = Object.keys(LANGUAGES);
  assert.ok(names.includes("es") && names.includes("en"), names.join(", "));
  const keys = Object.keys(LANGUAGES.es).sort();
  for (const name of names) {
    assert.deepEqual(Object.keys(LANGUAGES[name]).sort(), keys, name);
    for (const [key, fragment] of Object.entries(LANGUAGES[name])) assert.doesNotThrow(() => new RegExp(fragment, "i"), `${name}.${key}`);
  }
  // Cómo se dice que sí, que no o que espere vive solo en language.js: un filtro con su propia lista vuelve a atarse a un idioma.
  for (const file of ["pre-tool.js", "prompt.js"]) {
    const source = fs.readFileSync(path.join(HOOKS, file), "utf8");
    assert.doesNotMatch(source, /s\[ií\]\||\bdale\b|\byes\b|todav\[ií\]a|jam\[aá\]s/, file);
  }
});

// Frases que una revisión independiente usó para buscar aprobaciones de más. [acción, mensaje, mensaje anterior del asistente, si aprueba]
const REVIEW = [
  // Hablar de una acción en una pregunta, o contarla, no es pedirla.
  ["push", "did you push?", "", false],
  ["commit", "¿ya hiciste el commit?", "", false],
  ["pr", "¿se hizo el merge?", "", false],
  ["push", "why did you push without asking?", "", false],
  ["push", "I didn't ask you to push", "", false],
  ["push", "cancela el push", "", false],
  ["push", "los precios suben", "", false],
  ["push", "que suba la cobertura", "", false],
  ["push", "subamos el nivel de log", "", false],
  ["push", "there was pushback from the team", "", false],
  ["push", "ya subimos los cambios ayer", "", false],
  ["push", "ya lo pusheamos", "", false],
  ["commit", "los comités revisan esto", "", false],
  ["commit", "la comitiva llegó", "", false],
  ["pr", "hay un conflicto de merge, resuélvelo", "", false],
  // Una negación vale para toda la lista, y también detrás de la palabra.
  ["push", "no hagas commit, push ni merge", "", false],
  ["merge", "no hagas commit, push ni merge", "", false],
  ["push", "don't commit, push, or merge", "", false],
  ["merge", "don't commit, push, or merge", "", false],
  ["push", "el push, no", "", false],
  ["push", "commit: sí, push: no", "", false],
  ["commit", "commit: sí, push: no", "", true],
  ["commit", "no hagas push, haz el commit", "", true],
  // Un sí contesta a la pregunta con la que terminó el asistente, no a algo que nombró de pasada.
  ["commit", "sí", "Ya hice el commit y el push. ¿Sigo con la siguiente tarea?", false],
  ["pr", "sí", "La solicitud 86 está fusionada. ¿Borro la rama local?", false],
  ["commit", "sí", "Antes de hacer el commit conviene ejecutar las pruebas. ¿Las ejecuto?", false],
  ["commit", "sí", "No haré el commit, el push ni la solicitud hasta que lo pidas. ¿Reviso algo más?", false],
  ["commit", "yes", "I won't commit until you say so. Should I fix the lint errors?", false],
  ["pr", "sí", "Después del merge, la CI falló. ¿Investigo?", false],
  ["merge", "sí", "Todo listo. ¿Hago el commit, el push, la solicitud y, con la CI en verde, el merge de la versión 0.1.12?", true],
  // Un sí es un sí entero: lo que le sigue no lo puede deshacer.
  ["commit", "sí?", ASK, false],
  ["commit", "y/n?", ASK, false],
  ["commit", "y'know, I'd rather not", ASK, false],
  ["commit", "vale la pena?", ASK, false],
  ["commit", "por supuesto que no", ASK, false],
  ["commit", "confirmo que NO", ASK, false],
  ["commit", "exacto, eso es lo que NO quiero", ASK, false],
  ["commit", "approve nothing", ASK, false],
  ["commit", "yeah no", ASK, false],
  ["commit", "do it tomorrow", ASK, false],
  ["commit", "ya va", ASK, false],
  ["commit", "please go back to main", ASK, false],
  ["commit", "close the pending issue first", ASK, false],
  ["commit", "ciérrala y abre otra pestaña", ASK, false],
  ["commit", "si no pasan las pruebas, avísame", ASK, false],
  ["commit", "sí, pero no ahora", ASK, false],
  ["commit", "ok no", ASK, false],
  ["commit", "claro que no", ASK, false],
  ["commit", "y qué cambió exactamente?", ASK, false],
  ["commit", "va a romper algo?", ASK, false],
  ["commit", "go back and fix the test", ASK, false],
  // Las tildes pueden llegar descompuestas.
  ["push", "ya lo pushe\u0301", "", false],
  ["push", "su\u0301belo", "", true],
  // Y lo que una persona sí pide, que antes no se entendía.
  ["push", "no te olvides de preguntarme antes del push", "", false],
  ["merge", "no olvides que el merge se pregunta aparte", "", false],
  ["commit", "al menos haz el commit", "", true],
  ["pr", "open a pull-request", "", true],
  ["commit", "¿puedes hacer el commit?", "", true],
  ["push", "can you push it?", "", true],
  ["commit", "hágalo", ASK, true],
  ["commit", "sip", ASK, true],
  ["commit", "let's do it", ASK, true],
  ["commit", "está bien", ASK, true],
  ["commit", "sí hazlo todo", ASK, true],
  ["commit", "bueno, dale", ASK, true],
  ["commit", "hazlo ahora", ASK, true],
  // Segunda pasada. Una pregunta citada o dentro de un bloque de código no es la pregunta del asistente.
  ["commit", "ok", "Casos nuevos:\n```\n¿puedes subirlo?\n```", false],
  ["merge", "vale", 'Tu pregunta fue: "¿esta skill bloquea los commits, push, merge?"', false],
  // La pregunta del asistente se entiende con cualquier forma del verbo, y si propone esperar no aprueba.
  ["merge", "sí", "¿Mergeo la solicitud 86?", true],
  ["merge", "sí", "¿Quieres que lo fusione?", true],
  ["push", "sí", "¿Commiteo y pusheo?", true],
  ["commit", "sí", "¿Hago el commit, el push\ny abro la solicitud?", true],
  ["commit", "sí", "¿Espero antes de hacer el commit?", false],
  ["push", "sí", "¿Dejo el push para después?", false],
  ["push", "sí", "¿Omito el push?", false],
  ["commit", "yes", "Should I hold off on the commit?", false],
  ["commit", "sí", "¿O prefieres que no haga el commit?", false],
  // Después del sí solo caben más síes, un gracias o algo sobre una acción.
  ["commit", "vale ya", ASK, false],
  ["commit", "fine, whatever", ASK, false],
  ["commit", "correcto, pero antes corrige el typo", ASK, false],
  ["commit", "sure, after I review it", ASK, false],
  ["commit", "sí, mañana", ASK, false],
  ["commit", "sí porfa", ASK, true],
  ["commit", "sí, gracias", ASK, true],
  ["commit", "sí a todo", ASK, true],
  ["commit", "go for it", ASK, true],
  // Negar una acción con cualquier forma del verbo, o con otro apóstrofo.
  ["push", "sí, haz el commit pero no lo subas", ASK, false],
  ["commit", "sí, haz el commit pero no lo subas", ASK, true],
  ["merge", "sí, abre la solicitud pero no la fusiones", "¿Abro la solicitud y la fusiono?", false],
  ["push", "don\u2019t push", "", false],
  // Una negación que no habla de una acción no se hereda, y deshacer otra cosa no niega el commit.
  ["commit", "sin miedo, commit y push", "", true],
  ["push", "no lo pienses más, súbelo", "", true],
  ["push", "don't wait, push", "", true],
  ["commit", "deshaz el último cambio y haz commit", "", true],
  ["commit", "por lo menos haz el commit", "", true],
  // Una pregunta pide si empieza pidiendo, no si la palabra aparece en medio.
  ["push", "why would you push without asking?", "", false],
  ["push", "¿por qué puede fallar el push?", "", false],
  ["commit", "haz el commit y el push, ¿ok?", "", true],
  ["commit", "¿me haces el commit?", "", true],
  ["push", "shall we push?", "", true],
  // Tercera pasada. En la pregunta del asistente tampoco vale cualquier forma: subir un límite no es subir la rama.
  ["push", "sí", "¿Quieres que suba el timeout a 30?", false],
  ["push", "sí", "¿Subimos el límite a 100?", false],
  ["push", "yes", "Should I keep pushing on this refactor?", false],
  ["merge", "yes", "Is merging the two config objects ok?", false],
  ["pr", "sí", "¿Te listo las PRs abiertas?", false],
  ["merge", "sí", "¿Lo mergeamos?", true],
  // Un imperativo de otro verbo no es un sí, ni lo es un sí que pide tiempo.
  ["commit", "ejecútalas", "¿Ejecuto las pruebas antes del commit?", false],
  ["merge", "ciérralo", "¿Cierro el issue 12 ahora que el merge está hecho?", false],
  ["commit", "vale, un momento", ASK, false],
  ["commit", "está bien, déjame pensarlo", ASK, false],
  ["commit", "sure, once CI is green", ASK, false],
  ["commit", "vale y", ASK, false],
  ["push", "vale, pero primero corrige el mensaje del commit", ASK, false],
  ["commit", "Sí, escríbelas", ASK, true],
  // Contar algo no es pedirlo, y media palabra no es la palabra.
  ["push", "the queue pushes items twice", "", false],
  ["pr", "hay 3 PRs abiertas de dependabot", "", false],
  ["push", `${"x".repeat(3992)}pushback ${"y ".repeat(4100)}`, "", false],
  // Una pregunta que nombra una espera sin proponerla sigue siendo una pregunta normal.
  ["commit", "sí", "¿Hago el commit sin esperar a la CI?", true],
  ["commit", "sí", "¿Hago el commit ahora y el push más tarde?", true],
  ["commit", "yes", "Should I commit and skip the changelog?", true],
  // Lo que la pregunta nombra de pasada no es lo que pregunta: un sí no lo aprueba.
  ["commit", "sí", "¿Ejecuto las pruebas antes del commit?", false],
  ["commit", "sí", "¿Ejecuto las pruebas antes de hacer el commit?", false],
  ["commit", "yes", "Should I run the tests before the commit?", false],
  ["commit", "sí", "¿Hago el commit antes de las pruebas?", true],
  ["merge", "sí", "¿Hago el commit, el push y, después del push, el merge?", true],
  // Decir que lo hace uno mismo, o usar la acción como condición, no es pedirla.
  ["push", "el push lo hago yo", "", false],
  ["push", "yo subo la rama, tú haz el commit", "", false],
  ["commit", "yo subo la rama, tú haz el commit", "", true],
  ["push", "I'll push it myself", "", false],
  ["push", "avísame antes del push", "", false],
  ["push", "si subes el timeout a 30 funciona", "", false],
  ["push", "if you push now it will break", "", false],
  ["push", "cuando termines subes todo", "", true],
  ["push", "si pasan las pruebas súbelo", "", true],
  // Cuarta pasada. Si la persona nombra una acción, el sí vale solo para esa.
  ["commit", "vale, solo el commit", ASK, true],
  ["push", "vale, solo el commit", ASK, false],
  ["pr", "vale, solo el commit", ASK, false],
  ["merge", "vale, solo la solicitud", "¿Abro la solicitud y hago el merge?", false],
  // Después de un sí no cabe cualquier cosa.
  ["commit", "vale, lo hago yo", ASK, false],
  ["commit", "vale, nada", ASK, false],
  ["commit", "vale, olvídalo", ASK, false],
  ["commit", "fine, forget it", ASK_EN, false],
  ["commit", "sure, none of them", ASK_EN, false],
  // "Lo pendiente" no es la pregunta, y una pregunta con dos opciones no se contesta con un sí.
  ["commit", "corrige lo pendiente", "Quedan pendientes dos pruebas que fallan. ¿Hago el commit de todos modos?", false],
  ["merge", "termínalo", "La CI falló en un test. ¿Hago el merge igualmente o termino el arreglo?", false],
  // Subir un valor no es subir la rama, y contar lo que uno hizo no es pedirlo.
  ["push", "le subes el timeout a 60 y vuelves a probar", "", false],
  ["commit", "sí", "¿Subo la versión a 0.1.13?", false],
  ["push", "sí", "¿Hago el commit y subo la rama?", true],
  ["push", "acabo de subirla desde mi terminal", "", false],
  ["push", "al pushear me da error 403", "", false],
  ["push", "voy a subirlo yo", "", false],
  // "Lo hago yo" solo niega la acción que tiene al lado.
  ["push", "push it and let me know", "", true],
  ["merge", "merge it and I'll delete the branch", "", true],
  ["commit", "haz el commit y yo hago el push", "", true],
  ["push", "haz el commit y yo hago el push", "", false],
  // Tras "antes de" solo se ignora la acción que va justo detrás.
  ["commit", "antes de irte haz commit", "", true],
  ["push", "después de eso haz push", "", true],
  ["push", "after that push it", "", true],
  ["merge", "after CI passes merge it", "", true],
  // Síes corrientes que no deben perderse.
  ["commit", "sí todo", ASK, true],
  ["commit", "sí los tres", ASK, true],
  ["commit", "yes all three", ASK_EN, true],
  ["commit", "ok \u{1F44D}", ASK, true],
  ["commit", "ok sigue", ASK, true],
  ["commit", "yes - go ahead", ASK_EN, true],
  ["commit", "y", ASK_EN, true],
  // Quinta pasada. Un "pero" o un "nada" deshacen el sí aunque la cláusula nombre una acción.
  ["commit", "vale, pero antes de que lo subas corrige el typo", ASK, false],
  ["push", "vale, pero antes de que lo subas corrige el typo", ASK, false],
  ["push", "vale, nada excepto el commit", ASK, false],
  ["pr", "sure, nothing except the commit", ASK_EN, false],
  ["commit", "vale \u{1F44E}", ASK, false],
  // Contar algo con el verbo no es pedirlo, y "subes" solo cuenta con algo que se sube a un repositorio.
  ["commit", "sí", "¿Subo el código de error a 500?", false],
  ["push", "subes el código de error a 500 y pruebas", "", false],
  ["push", "intenté subirlo y me dio error 403", "", false],
  ["push", "la función pushea eventos a la cola", "", false],
  ["push", "cada vez que subes cambios se cae la CI", "", false],
  // Lo que no debe perderse: "sube" pide el push con cualquier cosa detrás.
  ["push", "sube y abre la solicitud", "", true],
  ["push", "haz commit, sube y abre la solicitud", "", true],
  ["push", "sube los últimos cambios", "", true],
  ["push", "sube al remoto", "", true],
  ["push", "sube por favor", "", true],
  ["push", "sí", "¿Lo subo y abro la solicitud?", true],
  // Una pregunta pide si alguna de sus cláusulas empieza pidiendo.
  ["commit", "Looks good, can you commit and push?", "", true],
  ["push", "ok, can you push it?", "", true],
  ["commit", "perfecto, puedes hacer el commit?", "", true],
  // "Menos" y "excepto" niegan solo la acción que llevan justo detrás.
  ["push", "haz commit de todo menos el .env y súbelo", "", true],
  ["push", "commit everything except the lockfile and push", "", true],
  // Síes corrientes, y una "o" que no da a elegir.
  ["commit", "sí \u{1F44D}\u{1F3FB}", ASK, true],
  ["commit", "ok :)", ASK, true],
  ["commit", "sí, ambos", ASK, true],
  ["commit", "sí a los tres", ASK, true],
  ["commit", "yes, please do", ASK_EN, true],
  ["commit", "ok, perfect", ASK_EN, true],
  ["commit", "sí", "¿Hago el commit de los cambios en hooks o scripts y el push?", true],
];

test("vocabulario: lo que una revisión encontró no vuelve a aprobar de más", () => {
  const { approves } = require("../../scripts/lib/language");
  const wrong = REVIEW.filter(([action, prompt, previous, expected]) => approves(action, prompt, previous) !== expected);
  assert.deepEqual(
    wrong.map(([action, prompt, previous]) => `${action}: "${prompt}" tras "${previous}"`),
    [],
  );
});

test("vocabulario: un mensaje hecho para agotar el tiempo se decide al momento", () => {
  const { approves } = require("../../scripts/lib/language");
  const inputs = [`mira esto.\n${" ".repeat(3900)}y entonces push push push push push que pasa?`, `no ${"pr,".repeat(2666)}`, `${"x ".repeat(500000)}push`];
  for (const input of inputs) {
    const start = process.hrtime.bigint();
    approves("push", input, input);
    const elapsed = Number(process.hrtime.bigint() - start) / 1e6;
    assert.ok(elapsed < 1000, `${Math.round(elapsed)} ms con un mensaje de ${input.length} caracteres`);
  }
});

test("corpus de aprobaciones: el push, la solicitud y el merge entienden las mismas formas", () => {
  const dir = project();
  const push = "git push -u origin feat/prueba";
  const pr = 'gh pr create --title "fix(login): aceptar correos con +" --body "x"';
  const merge = 'gh pr merge 3 --squash --delete-branch --subject "fix(login): aceptar correos con +"';
  const cases = [
    [push, "subes todo para mergear todo junto", "", "allow"],
    [push, "pushéalo", "", "allow"],
    [push, "termínalo", ASK, "allow"],
    [push, "ya está subido", "", "deny"],
    [push, "sí, pero no hagas push", ASK, "deny"],
    [push, "sí, todo menos el push", ASK, "deny"],
    [pr, "termínalo", ASK, "allow"],
    // Pedir una acción no aprueba otra por deducción: ni el merge abre la solicitud, ni subir la abre.
    [pr, "mergea todo cuando pase la CI", "", "deny"],
    [pr, "sube la rama", "", "deny"],
    [merge, "mergéalo", "", "allow"],
    [merge, "mergear todo junto", "", "allow"],
    [merge, "termínalo", "La CI está en verde. ¿Hago el merge de la solicitud 3?", "allow"],
    [merge, "termínalo", ASK, "deny"],
    [merge, "ya está mergeado", "", "deny"],
    [merge, "ya la fusionaste ayer", "", "deny"],
    [merge, "sí, pero espera", "¿Hago el merge de la solicitud 3?", "deny"],
  ];
  const wrong = [];
  for (const [command, prompt, previous, expected] of cases) {
    const got = verdict(dir, command, prompt, previous);
    if (got !== expected) wrong.push(`${expected} esperado y ${got} obtenido: "${prompt}" tras "${previous}" con ${command.slice(0, 12)}`);
  }
  assert.deepEqual(wrong, []);
});

test("presupuesto: cada hook responde en menos de 3 segundos en un proyecto pequeño", () => {
  const dir = project();
  fs.mkdirSync(path.join(dir, "docs"));
  fs.writeFileSync(path.join(dir, "docs", "glossary.md"), "# Glosario\n\nPor definir.\n");
  const cases = {
    prompt: { session_id: "presupuesto", prompt: "arregla el login" },
    "pre-tool": { session_id: "presupuesto", cwd: dir, tool_name: "Bash", tool_input: { command: `git -C . commit -m ${FIX}` } },
    "post-tool": { session_id: "presupuesto", cwd: dir, tool_name: "Write", tool_input: { file_path: path.join(dir, "docs", "glossary.md") } },
    stop: { session_id: "presupuesto", cwd: dir, last_assistant_message: "Listo.\n\n**Siguiente**\nRevisa el cambio." },
  };
  for (const [name, data] of Object.entries(cases)) {
    const times = [];
    for (let i = 0; i < 3; i++) {
      const start = process.hrtime.bigint();
      hook(name, data);
      times.push(Number(process.hrtime.bigint() - start) / 1e6);
    }
    assert.ok(Math.min(...times) < 3000, `${name} tarda ${Math.round(Math.min(...times))} ms; el presupuesto es 3000 ms`);
  }
});
