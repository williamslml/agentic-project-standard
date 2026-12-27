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
    assert.doesNotMatch(source, /s\[ií\]\||todav\[ií\]a|jam\[aá\]s|\(la \)\?plantilla|reescrib\|/, file);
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
  // Una acción nombrada como parte de otra cosa no se pide: "conflicto de merge", "commit message".
  ["merge", "hay un conflicto de merge, resuélvelo", "", false],
  ["commit", "revisa el mensaje de commit", "", false],
  ["merge", "there is a merge conflict, fix it", "", false],
  ["commit", "the commit message is wrong", "", false],
  ["push", "the push notification service is down", "", false],
  ["merge", "sí", "¿Corrijo el conflicto de merge?", false],
  ["push", "encárgate del push", "", true],
  ["merge", "haz el merge de la solicitud 3", "", true],
  ["commit", "haz un commit de los cambios", "", true],
  ["commit", "commit the message fix", "", true],
  // Decir algo de la acción no es pedirla, ni lo es su verbo aplicado a otra cosa.
  ["commit", "el commit está roto", "", false],
  ["push", "the push failed again", "", false],
  ["merge", "el merge rompió la CI", "", false],
  ["pr", "la solicitud devuelve 500, arréglala", "", false],
  ["merge", "merge these two arrays", "", false],
  ["merge", "merge both lists into one", "", false],
  ["merge", "fusiona las dos listas", "", false],
  ["push", "push these changes", "", true],
  ["commit", "commit these files", "", true],
  ["merge", "merge the PR", "", true],
  // Sexta pasada. Quejarse de una acción después de un sí no es un sí limpio.
  ["push", "vale, el commit está roto", "Hice el commit. ¿Hago el push?", false],
  ["merge", "ok, the commit message is wrong", "¿Hago el merge?", false],
  ["merge", "sí, el push falló", "¿Hago el merge?", false],
  ["merge", "yes, I'll handle the merge conflicts", "Do I merge?", false],
  // Y lo que no debe perderse por las reglas nuevas.
  ["commit", "haz un par de commits", "", true],
  ["commit", "split it into a couple of commits", "", true],
  ["commit", "commit the list changes", "", true],
  ["push", "push the table migration", "", true],
  ["push", "sube las tablas", "", true],
  ["commit", "the commit is fine, go ahead", "", true],
  ["commit", "el commit está bien, hazlo", "", true],
  ["merge", "merge is approved", "", true],
  ["commit", "amend the commit message", "", true],
  // Séptima pasada. Hablar de una acción y negarla a la vez tampoco es un sí a otra.
  ["merge", "yes, no more commits, the commit failed", "Shall I merge the PR?", false],
  ["merge", "ok, don't push again, the push failed", "Shall I merge the PR?", false],
  ["pr", "yes, but the commit hook doesn't push", "Shall I open the PR?", false],
  ["push", "sí, no hagas el merge, hay conflictos de merge", "¿Subo la rama?", false],
  ["merge", "sí, yo mergeo las dos listas", "¿Hago el merge?", false],
  ["commit", "commit hooks/hooks.json", "", true],
  ["commit", "commit rules.md", "", true],
  ["commit", "commit hooks and rules", "", true],
  ["push", "push hooks.json", "", true],
  ["merge", "merge the table PR", "", true],
  ["merge", "merge the tables branch", "", true],
  ["commit", "make a handful of commits", "", true],
  ["commit", "split this into a set of commits", "", true],
  ["commit", "haz un grupo de commits", "", true],
  ["commit", "yes, the commit message looks good", "Shall I commit with this message?", true],
  // La pregunta del asistente la nombra con cualquier verbo, y basta un sí.
  ["merge", "sí", "¿Apruebas el merge?", true],
  // El merge que se deja para otro momento, dicho de otras maneras.
  ["merge", "sí", "¿Hago el commit, el push y la solicitud, y después te pregunto por el merge?", false],
  ["pr", "sí", "¿Hago el commit, el push y la solicitud, y después te pregunto por el merge?", true],
  ["merge", "sí", "¿Hago el commit y dejo el merge para el lunes?", false],
  ["merge", "haz el push y deja el merge para el lunes", "", false],
  ["merge", "sí", "¿Hago el commit, el push y la solicitud, y el merge: no todavía?", false],
  ["merge", "yes", "Shall I commit, push and wait for your approval to merge?", false],
  ["merge", "yes", "Do I have your approval to merge?", true],
  ["merge", "sí", "¿Me das tu aprobación para el merge?", true],
  ["merge", "sí", "¿Hago el commit, el push y luego el merge?", true],
  ["pr", "yes", "Shall I commit, push and open a PR?", true],
  // Cualquier verbo vale en la pregunta: un sí a ella no puede quedar en bucle.
  ["push", "sí", "¿Hago el commit, seguido del push?", true],
  ["pr", "sí", "¿Hago el commit, el push y por último la solicitud?", true],
  ["pr", "sí", "¿Hago el commit, el push y actualizo la solicitud?", true],
  ["pr", "yes", "Shall I commit, push, and update the PR?", true],
  ["commit", "sí", "¿Hago el commit del informe del lunes?", true],
  ["push", "yes", "Shall I push the Friday fix?", true],
  ["merge", "sí", "¿Hago el merge antes del viernes?", true],
  ["merge", "sí", "¿Hago el commit, el push y el merge el lunes?", false],
  ["merge", "sí", "¿Hago el commit, y el merge queda pendiente?", false],
  ["merge", "sí", "¿Hago el commit y el push, y el merge lo haces tú?", false],
  ["merge", "sí", "¿Hago el commit, el push y la solicitud, y tú te encargas del merge?", false],
  ["merge", "sí", "¿Hago el commit, el push y la solicitud, y el merge cuando tú digas?", false],
  ["merge", "yes", "Shall I commit, push and open the PR, and you do the merge?", false],
  ["merge", "yes", "Shall I commit and push, and the merge whenever you say?", false],
  ["push", "yes", "Shall I commit and push, and you do the merge?", true],
  ["merge", "yes", "Do you want me to do the merge?", true],
  ["merge", "sí, el merge por favor", "¿Hago el merge?", true],
  ["merge", "yes, the merge please", "Shall I merge?", true],
  ["commit", "haz:\n- el commit\n- el push", "", true],
  ["push", "haz:\n- el commit\n- el push", "", true],
  ["push", "no hagas:\n- el commit\n- el push", "", false],
  ["push", "falta:\n- el commit\n- el push", "", false],
  ["push", "revisa:\n- el diff\n- el push", "", false],
  ["merge", "haz:\n- docs del merge", "", false],
  ["merge", "haz:\n- los tests del push\n- docs del merge", "", false],
  ["push", "haz:\n- la prueba del push\n- el resumen", "", false],
  ["push", "no hagas:\n- commit\n- push", "", false],
  ["merge", "don't:\n- push\n- merge", "", false],
  ["push", "do not do:\n- commit\n- push", "", false],
  ["push", "no olvides:\n- commit\n- push", "", true],
  ["commit", "haz:\n- commit\n- push", "", true],
  ["push", "review:\n- the commit\n- the push", "", false],
  ["merge", "deja para después:\n- el push\n- el merge", "", false],
  ["merge", "lo hago yo:\n- el push\n- el merge", "", false],
  ["push", "sube los cambios cuando puedas", "", true],
  ["push", "push when you are ready", "", true],
  ["merge", "sí", "¿Hago el commit y el push, y tú fusionas?", false],
  ["merge", "yes", "Shall I commit and push, and you merge?", false],
  ["merge", "sí", "¿Quieres que haga el merge?", true],
  ["merge", "yes", "Shall I commit and push, and the merge is up to you?", false],
  // Contar cómo está una acción no la pide, aunque la frase acabe con una coletilla; pedirla con cortesía, sí.
  ["merge", "El merge sigue pendiente", "", false],
  ["merge", "Listo. El merge sigue pendiente, lo vemos mañana", "", false],
  ["push", "el push sigue pendiente", "", false],
  ["merge", "el merge sigue", "", false],
  ["push", "el push continúa", "", false],
  ["merge", "el merge pues nada", "", false],
  ["merge", "the merge go on", "", false],
  ["merge", "sí, el merge sigue pendiente", "¿Hago el commit?", false],
  ["push", "el push por favor", "", true],
  ["commit", "el commit, gracias", "", true],
  ["push", "el push ya mismo", "", true],
  ["merge", "el merge de una vez", "", true],
  ["push", "the push and the merge both", "", true],
  ["merge", "el merge entonces queda", "", false],
  // Una lista de lo que no se quiere no pide nada, se diga como se diga.
  ["push", "no quiero que hagas:\n- push\n- merge", "", false],
  ["merge", "Lo que NO quiero:\n- push\n- merge", "", false],
  ["merge", "I don't want you to do:\n- push\n- merge", "", false],
  ["push", "no olvides hacer:\n- commit\n- push", "", true],
  ["commit", "Si no hay más cambios quiero:\n- commit\n- push", "", true],
  ["merge", "sí", "¿Hago el commit y el push, y tú después de que pase la CI el merge?", false],
  ["merge", "sí", "¿Hago el commit y el push, y tú que tienes permisos el merge?", false],
  // A quién se le deja la acción lo dice lo que va justo delante de ella, no un "tú" o un "usted" en otro sitio de la pregunta.
  ["merge", "sí", "¿Quiere usted que haga el merge?", true],
  ["merge", "sí", "¿Tú quieres que haga el merge?", true],
  ["merge", "sí", "¿Desea usted que fusione la solicitud?", true],
  ["merge", "sí", "¿Hago el commit y el push, y tú el merge?", false],
  ["merge", "sí", "¿Hago el commit y el push, y usted el merge?", false],
  ["merge", "sí", "¿Hago el commit y el push, y tú haces el merge?", false],
  ["merge", "sí", "¿Le parece a usted bien que haga el merge?", true],
  ["merge", "sí", "¿Hago el commit y el push, y tú luego el merge?", false],
  ["merge", "sí", "¿Hago el commit y el push, y usted se encarga del merge?", false],
  ["merge", "sí", "¿Hago el commit y el push, y tú decides el merge?", false],
  ["merge", "sí", "¿Quieres hacer tú mismo el merge?", false],
  ["pr", "sí", "¿Hago el commit y el push, y tú abres la solicitud?", false],
  ["push", "sí", "¿Hago el commit y usted después el push?", false],
  // Lo que se deja para cuando la persona diga no se aprueba, tampoco lo que va unido a ello.
  ["push", "sí", "¿Hago el push y la solicitud cuando tú digas?", false],
  ["merge", "sí", "¿Hago el commit y el push y el merge cuando tú digas?", false],
  ["push", "fix the force-push guard", "", false],
  ["push", "arregla el bloqueo del force-push", "", false],
  ["push", "después del force-push revisa la CI", "", false],
  // Con guion también es la acción.
  ["push", "yes", "Should I force-push the branch?", true],
  ["merge", "yes", "Should I squash-merge PR #42?", true],
  // El nombre de una rama o de un archivo no niega ni pide nada.
  ["pr", "sí", "¿Hago el commit, el push de `fix/problemas-sin-issue` y la solicitud de cambios a `main`?", true],
  ["push", "sí", "¿Hago el commit y el push de `fix/problemas-sin-issue`?", true],
  ["merge", "sí", "¿Hago el commit y el push de `fix/merge-conflict`?", false],
  ["push", "yes", "Shall I commit feat/push-notifications?", false],
  ["push", "haz el commit de push-notifications.js", "", false],
  ["push", "haz push de fix/push-lento", "", true],
  ["push", "haz commit/push", "", true],
  ["push", "sí, the pre-commit hook passes", "¿Hago el commit, el push y abro la solicitud?", false],
  ["pr", "abre la pull-request", "", true],
  ["push", "haz el commit sin push", "", false],
  // Lo que se deja aparte o para después no se pide, ni en la pregunta ni en el mensaje.
  ["merge", "sí", "¿Hago el commit, el push y la solicitud, y el merge aparte?", false],
  ["pr", "sí", "¿Hago el commit, el push y la solicitud, y el merge aparte?", true],
  ["merge", "sí", "¿Hago el commit, el push y la solicitud (el merge aparte)?", false],
  ["merge", "sí", "¿Hago el commit y el push, y dejo el merge para después?", false],
  ["merge", "yes", "Shall I commit, push and open the PR (merge separately)?", false],
  ["push", "yes", "Shall I commit, push and open the PR (merge separately)?", true],
  ["push", "sí", "¿Hago el commit y dejo el push para después?", false],
  ["commit", "sí", "¿Hago el commit y dejo el push para después?", true],
  ["push", "yes", "Shall I commit and leave the push for later?", false],
  ["merge", "haz el commit y el push, y el merge aparte", "", false],
  ["push", "haz el commit y deja el push para después", "", false],
  ["push", "commit now, push later", "", false],
  ["merge", "sí", "¿Hago el merge aparte?", true],
  ["merge", "haz el push y después el merge", "", true],
  ["push", "haz el push y después el merge", "", true],
  ["merge", "haz el merge después de que pasen las pruebas", "", true],
  ["push", "haz el push a main: jamás", "", false],
  ["push", "sí", "¿Me das permiso para el push?", true],
  ["merge", "sí", "¿Te parece bien el merge?", true],
  ["merge", "yes", "Shall I trigger the merge?", true],
  ["push", "ahora el push", "", true],
  ["merge", "sí, ahora el merge", "", true],
  ["merge", "now the merge", "", true],
  ["merge", "aplica el merge", "", true],
  ["push", "avanza con el push", "", true],
  ["pr", "raise a PR", "", true],
  ["push", "I authorize the push", "", true],
  ["push", "ahora el push tarda mucho", "", false],
  // Con su artículo delante, el nombre de una acción solo la pide si alguien la pide: con un verbo, o sola.
  ["push", "el push nos dio guerra otra vez", "", false],
  ["merge", "the merge situation is confusing", "", false],
  ["push", "nuestro push depende del servidor de pruebas", "", false],
  ["commit", "ese commit no me convence nada", "", false],
  ["commit", "that commit makes me nervous", "", false],
  ["merge", "estoy pensando en el merge", "", false],
  ["push", "quiero que el push vaya más rápido", "", false],
  ["push", "arregla lo del push", "", false],
  ["merge", "sí", "¿Cierro el issue ahora que el merge está hecho?", false],
  ["merge", "sí", "¿El merge está bien?", false],
  ["push", "el push de la rama", "", true],
  ["push", "el commit, el push y la solicitud", "", true],
  ["merge", "el merge a main", "", true],
  ["push", "haz el commit, el push de la rama fix/login y la solicitud", "", true],
  ["push", "métele el push", "", true],
  ["push", "falta el push", "", true],
  ["push", "quiero el push", "", true],
  ["merge", "quiero que hagas el merge", "", true],
  ["merge", "go ahead with the merge", "", true],
  ["merge", "the merge, please", "", true],
  ["push", "sí", "¿Hago el commit, el push de la rama `fix/x` y abro la solicitud de cambios hacia `main`?", true],
  ["pr", "sí", "¿Hago el commit, el push de la rama `fix/x` y abro la solicitud de cambios hacia `main`?", true],
  ["merge", "sí", "Everything is green. Shall I do the merge of the PR now?", true],
  // Preguntarse por una acción o describirla no es pedirla.
  ["push", "revisa por qué el push tarda tanto", "", false],
  ["push", "tengo dudas sobre el push", "", false],
  ["push", "explícame el push", "", false],
  ["push", "el push es muy lento", "", false],
  ["push", "check why the push is so slow", "", false],
  ["commit", "mira el último commit", "", false],
  ["commit", "look at the last commit", "", false],
  ["merge", "el merge de hoy trajo un error", "", false],
  ["merge", "sí, mira el último commit", "¿Hago el merge?", false],
  ["push", "mira el commit y haz push", "", true],
  ["push", "revisa y haz el push", "", true],
  ["push", "revisa el arreglo y el push", "", true],
  // Contar lo que hizo una acción pasada no es pedir otra.
  ["push", "el push de ayer tumbó producción", "", false],
  ["push", "the push from yesterday took down production", "", false],
  ["push", "yesterday's push took down production", "", false],
  ["merge", "el último merge borró el archivo", "", false],
  ["merge", "sí, el push de ayer tumbó producción", "¿Hago el merge?", false],
  ["merge", "merge the two config files", "", false],
  ["merge", "fusiona los dos archivos de configuración", "", false],
  ["push", "el push", "", true],
  ["push", "el commit y el push", "", true],
  ["push", "haz el push de los cambios de ayer", "", true],
  ["push", "push yesterday's changes", "", true],
  ["commit", "el commit que quedó pendiente, hazlo", "", true],
  ["merge", "merge the list-view branch", "", true],
  ["merge", "merge the strings refactor", "", true],
  ["merge", "merge tables-refactor", "", true],
  ["merge", "fusiona la rama de las listas", "", true],
];

test("vocabulario: las excepciones a una regla se piden igual en cada idioma", () => {
  const { EXCEPTIONS, exception } = require("../../scripts/lib/language");
  const keys = Object.keys(EXCEPTIONS.es).sort();
  for (const [name, language] of Object.entries(EXCEPTIONS)) assert.deepEqual(Object.keys(language).sort(), keys, name);
  for (const key of keys) assert.doesNotThrow(() => exception(key), key);
  assert.throws(() => exception("inventada"), /sin definir/);

  // Una excepción se pide con su frase, no con una palabra suelta que aparece al hablar de otra cosa.
  const said = [
    ["force", "force push it", true],
    ["force", "rewrite the history", true],
    ["force", "check the git history and push", false],
    ["force", "this is a historic bug, push the fix", false],
    ["force", "rewrite the README intro and push", false],
    ["signature", "keep the AI signature", true],
    ["signature", "change the function signature and commit", false],
    ["dependency", "install the dependency", true],
    ["dependency", "bump the version in package.json", false],
    ["dependency", "fix the bug in packages/api", false],
    ["noTest", "commit without a test", true],
    ["noTest", "no tests fail now, commit", false],
    ["noReceipt", "commit without the receipt", true],
    ["noReceipt", "do not skip the tests, commit when green", false],
    ["preferences", "change the history mode preference", true],
    ["preferences", "clean up the shell history", false],
    ["fromBranch", "branch from this branch", true],
    ["fromBranch", "based on the review, fix the parser", false],
    ["onMain", "commit directly on main", true],
    ["onMain", "open a PR to main", false],
    ["onMain", "rebase onto main", false],
    ["keepBranch", "merge it and keep the branch", true],
    ["keepBranch", "don't delete the old tests; merge it", false],
    // Negada, preguntada o dentro de otra cosa, no se pide.
    ["addAll", "commit these small changes", false],
    ["addAll", "review all the changes and tell me what you think", false],
    ["addAll", "never use git add . here", false],
    ["dependency", "it fails because the library is outdated, fix our wrapper", false],
    ["dependency", "don't add a new package for this", false],
    ["dependency", "añade la prueba y haz commit", false],
    ["dependency", "actualiza el paquete de docs", false],
    ["dependency", "añade la dependencia que falta", true],
    ["dependency", "add the lodash package", false],
    ["dependency", "add the package name to the README", false],
    ["dependency", "instala la dependencia", true],
    ["dependency", "fix the install button", false],
    ["onMain", "the handler is right in main.py, fix it and commit", false],
    ["onMain", "look at the last commits on main and rebase, then commit", false],
    ["onMain", "never push to main", false],
    ["onMain", "la CI falla en main, arréglala y haz commit", false],
    ["onMain", "hazlo en main", true],
    ["fromBranch", "open a pull request from this branch", false],
    ["fromBranch", "a partir de la revisión, corrige el analizador", false],
    ["fromBranch", "crea la rama desde esta rama", true],
    ["keepBranch", "keep the branch up to date with main, then merge", false],
    ["keepBranch", "no borres las pruebas viejas, haz el merge", false],
    ["keepBranch", "haz el merge pero no borres la rama", true],
    ["noTest", "is there code without tests in src?", false],
    ["noTest", "hay código sin pruebas en src, añádelas y haz commit", false],
    ["noTest", "haz el commit sin prueba", true],
    ["noTest", "sin prueba", true],
    ["noReceipt", "don't commit without running the tests", false],
    ["noReceipt", "no hagas commit sin ejecutar las pruebas", false],
    ["noReceipt", "sí, pero sin recibo", true],
    ["preferences", "limit the API to 100 requests per day", false],
    ["preferences", "limita la API a 100 llamadas por día", false],
    ["preferences", "quiero un commit por día", true],
    ["preferences", "I want one commit per day", true],
    ["signature", "log the model signature with mlflow and commit", false],
    ["signature", "remove the AI signature from the commit", false],
    ["signature", "cambia la firma de la función y haz commit", false],
    ["signature", "haz el commit con la firma de IA", true],
    ["noTemplate", "there is no template for issues yet, create one and open a PR", false],
    ["noTemplate", "open the PR without the template", true],
    ["noVerify", "dont skip the hooks, commit", false],
    ["noVerify", "don\u2019t skip the hooks, commit", false],
    ["noVerify", "don't ever skip the hooks", false],
    ["noVerify", "commit without the hooks", true],
    // Seguida de otro nombre, es otra cosa.
    ["keepBranch", "merge it and keep the branch protection as is", false],
    ["keepBranch", "keep that branch after the merge", true],
    ["noVerify", "commit everything without the hooks folder", false],
    ["fill", "add automatic text wrapping to the editor and open a PR", false],
    ["fill", "open the PR with the automatic text", true],
    ["signature", "types are generated with openapi-generator, commit them", false],
    ["signature", "leave the co-authored-by line", true],
    ["onMain", "go straight to main menu on launch, commit that", false],
    ["dependency", "use the standard library instead of adding lodash", false],
    ["preferences", "switch the vue router to history mode", false],
    ["force", "squash is not needed, push", false],
    ["force", "push with --force-with-lease", true],
    // Tercera revisión independiente: evitarla, sustituirla o hablar de ella tampoco es pedirla.
    ["force", "avoid force push, just push", false],
    ["force", "push normally, nada de force push", false],
    ["force", "instead of a force push, do a normal push", false],
    ["force", "en vez de force push haz push normal", false],
    ["force", "push, but force push is forbidden", false],
    ["force", "document the --force flag and push", false],
    ["force", "the force push yesterday broke main, push the fix", false],
    ["force", "push the fix; GitHub will squash the commits", false],
    ["force", "squash the commits and push", true],
    ["force", "rewrite the history section and push", false],
    ["force", "reescribe la historia de usuario y haz push", false],
    ["force", "rewrite the history and push", true],
    ["force", "force push the branch", true],
    ["addAll", "todos los tests pasan, haz el commit", false],
    ["addAll", "everything works, commit and push", false],
    ["addAll", "stage everything", true],
    ["addAll", "commit and review all changes", false],
    ["addAll", "add everything to the changelog", false],
    ["addAll", "push all changes to main", true],
    ["addAll", "sube todos los cambios a main", true],
    ["addAll", "haz el commit y añade todos los archivos", true],
    ["force", "push it and rewrite the history for the about page", false],
    ["force", "haz push. Force push a main: jamás", false],
    ["force", "push it and disable force push", false],
    ["force", "sube el arreglo de force push", false],
    ["dependency", "instálalo en el emulador", false],
    ["dependency", "instálala", true],
    ["force", "haz un force push", true],
    ["force", "haz force push de la rama", true],
    ["force", "force push of the branch", true],
    ["force", "usa `--force`", true],
    ["force", "do a force push", true],
    ["force", "sube con force", true],
    ["force", "haz push con --force", true],
    ["signature", "avoid the ai signature", false],
    ["onMain", "commit the fix, CI runs on every push to main", false],
    ["onMain", "fix the workflow triggered on push to main, then commit", false],
    ["onMain", "block commits directly on main and commit", false],
    ["onMain", "haz el commit del arreglo en main", true],
    ["onMain", "haz commit de esto en main", true],
    ["onMain", "sí, en main", true],
    ["noTest", "va sin prueba, haz commit", true],
    ["noReceipt", "esta vez sin recibo", true],
    ["force", "revisa la historia y haz push", false],
    ["force", "no hagas force push", false],
    ["force", "unifica los commits de hoy y súbelo", true],
  ];
  assert.deepEqual(
    said.filter(([name, phrase, expected]) => exception(name).test(phrase) !== expected).map(([name, phrase]) => `${name}: "${phrase}"`),
    [],
  );

  const dir = project();
  const merge = 'gh pr merge 3 --squash --subject "fix(login): aceptar correos con +"';
  const force = "git push --force origin feat/prueba";
  // [comando, mensaje de la persona, resultado]: la misma excepción, dicha en español y en inglés.
  const cases = [
    ["git add -A", "añade todos los archivos", "allow"],
    ["git add -A", "stage all the files", "allow"],
    ["git add -A", "fix the login", "deny"],
    [merge, "fusiónala sin borrar la rama", "allow"],
    [merge, "merge it and keep the branch", "allow"],
    [merge, "merge it", "deny"],
    [force, "haz push y fuerza la subida, reescribe la historia", "allow"],
    [force, "push it and rewrite the history", "allow"],
    [force, "push it", "deny"],
    [force, "check the git history and push", "deny"],
  ];
  // Una dependencia se pide también por su nombre, y solo vale para esa.
  cases.push(
    ["npm install lodash", "añade lodash y úsalo en el analizador", "allow"],
    ["npm install lodash@4.17.21", "add lodash to the parser", "allow"],
    ["npm install @scope/pkg", "agrega @scope/pkg", "allow"],
    ["npm install lodash", "no añadas lodash", "deny"],
    ["npm install left-pad", "añade lodash", "deny"],
    ["npm install -D left-pad", "arregla el analizador", "deny"],
    ["npm install left-pad", "add the lodash package", "deny"],
    ["npm install left-pad", "añade la librería lodash", "deny"],
    ["npm install lodash", "añade la librería lodash", "allow"],
    ["npm install lodash", "add the lodash package", "allow"],
    ["npm install lodash", "add lodash as a dev dependency", "allow"],
    ["npm install lodash@4.17.21", "instala lodash@4.17.21", "allow"],
    ["npm install left-pad", "no añadas la librería left-pad", "deny"],
    ["pip install -c constraints.txt flask", "arregla el analizador", "deny"],
    ["pip install --target ./lib flask", "arregla el analizador", "deny"],
    ["pip install -U -r requirements.txt flask", "arregla el analizador", "deny"],
    ["pip install -U -r requirements.txt", "arregla el analizador", "allow"],
    ["go get ./... github.com/c/d", "arregla el analizador", "deny"],
    ["go get ./...", "arregla el analizador", "allow"],
    ["npm install lodash; pip install -c c.txt flask", "añade lodash", "deny"],
    ["npm --prefix app install left-pad", "arregla el analizador", "deny"],
    ["dotnet add package Left.Pad", "arregla el analizador", "deny"],
    ['bash -c "npm install left-pad"', "arregla el analizador", "deny"],
    ['pwsh -Command "npm install left-pad"', "arregla el analizador", "deny"],
    ['echo "usa npm install left-pad" >> README.md', "arregla el analizador", "allow"],
    ["composer require a/b:^1", "añade a/b", "allow"],
    ["(npm install left-pad)", "arregla el analizador", "deny"],
    ["python -m pip install left-pad", "arregla el analizador", "deny"],
    ["npm run add left-pad", "arregla el analizador", "allow"],
    ["npm install left-pad", "instala lodash", "deny"],
    ["npm install lodash", "deja de usar lodash", "deny"],
    ["npm install lodash", "the code uses lodash", "deny"],
    ["npm install lodash", "el código usa lodash", "deny"],
    ["npm install lodash", "ask before you add lodash", "deny"],
    ["npm install lodash", "antes de instalar lodash, avísame", "deny"],
    ["npm install lodash", "usa lodash para las fechas", "allow"],
    ["npm install lodash", "instala `lodash`", "allow"],
    ["npm install lodash", "instala **lodash**", "allow"],
    ["npm install left-pad", "añade la dependencia de lodash", "deny"],
    ['grep -c "npm install left-pad" notas.txt', "arregla el analizador", "allow"],
    ["npm install lodash", "quiero que instales lodash", "allow"],
    ["uv run pip install flask", "arregla el analizador", "deny"],
    ["poetry run pip install flask", "arregla el analizador", "deny"],
    ["uv --directory web pip install flask", "arregla el analizador", "deny"],
    ["docker compose exec composer composer require a/b", "arregla el analizador", "deny"],
    ["pip install .[dev]", "arregla el analizador", "allow"],
    ["npm install --omit dev", "arregla el analizador", "allow"],
    ["npm install # deps", "arregla el analizador", "allow"],
    ["yarn install --network-timeout 100000", "arregla el analizador", "allow"],
    ["npm install react \\\n  left-pad", "añade react", "deny"],
    ["npm install react \\\n  react-dom", "añade react y react-dom", "allow"],
    ["git push origin rama \\\n  --force", "haz push", "deny"],
    ["npm install left-pad", "fix the install button", "deny"],

    ['npm install lodash "left-pad"', "add lodash", "deny"],
    ['pip install requests "evil>=1"', "add requests", "deny"],
    ['pip install "requests>=2"', "add requests", "allow"],
    ["npm install lodash && npm install left-pad", "añade lodash", "deny"],
    ['npm install "left-pad"', "arregla el analizador", "deny"],
    ["npm install --legacy-peer-deps left-pad", "arregla el analizador", "deny"],
    ["pnpm add -w left-pad", "arregla el analizador", "deny"],
    ["uv add --dev left-pad", "arregla el analizador", "deny"],
    ["npm install", "arregla el analizador", "allow"],
    ["npm install 2>&1 | tail -5", "arregla el analizador", "allow"],
    ["npm install --prefix app", "arregla el analizador", "allow"],
    ["pip install -r requirements.txt", "arregla el analizador", "allow"],
    ["npm install lodash 2>&1 | tail -5", "añade lodash", "allow"],
    ["npm install lodash && npm test", "añade lodash", "allow"],
    ["cargo add serde --features derive", "añade serde", "allow"],
    ["npm install express cors dotenv helmet morgan", "añade express, cors, dotenv, helmet y morgan", "allow"],
    ["npm install lodash", "añade una prueba y quita lodash", "deny"],
    ["npm install --save-dev left-pad", "añade left-pad", "allow"],
    ["npm install lodash left-pad", "añade lodash", "deny"],
    ["npm install lodash", "añade una prueba para el analizador", "deny"],
  );
  const wrong = [];
  for (const [command, prompt, expected] of cases) {
    const got = verdict(dir, command, prompt);
    if (got !== expected) wrong.push(`${expected} esperado y ${got} obtenido: "${prompt}" con ${command.slice(0, 16)}`);
  }
  assert.deepEqual(wrong, []);
});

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

test("dependencias: un comando hecho para agotar el tiempo se decide al momento", () => {
  // Una opción o un nombre que se puedan leer de dos maneras harían crecer el tiempo sin límite, y un filtro sin tiempo deja pasar.
  const cases = [
    [`npm install ${"--opcion ".repeat(3000)}left-pad`, "deny"],
    [`npm install ${"--prefix=a ".repeat(2000)}left-pad`, "deny"],
    [`npm install ${"--tag=x ".repeat(2000)}./local`, "allow"],
    [`npm install ${"a ".repeat(12000)}`, "deny"],
    [`npm install ${"a".repeat(24000)}`, "deny"],
  ];
  const dir = project();
  for (const [command, expected] of cases) {
    const start = process.hrtime.bigint();
    assert.equal(verdict(dir, command, "añade lodash"), expected, command.slice(0, 30));
    const elapsed = Number(process.hrtime.bigint() - start) / 1e6;
    assert.ok(elapsed < 3000, `${Math.round(elapsed)} ms: ${command.slice(0, 30)}`);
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
    // "Sube todo" detrás de un sí es todo lo que la pregunta nombra; solo, sigue siendo subir.
    [pr, "Sí, sube todo", ASK, "allow"],
    [pr, "sí, súbelo todo por favor", ASK, "allow"],
    [pr, "yes, push everything", ASK_EN, "allow"],
    [pr, "sube todo", ASK, "deny"],
    [pr, "Sí, sube todo", "¿Hago el commit y el push?", "deny"],
    [pr, "Sí, sube todo, pero no la solicitud", ASK, "deny"],
    [pr, "Sí, sube todo cuando pase la CI", ASK, "deny"],
    [pr, "no, sube todo", ASK, "deny"],
    // Detrás de "sube todo" y de una coma tampoco cabe una condición, un destino ni una excepción.
    [pr, "sí, sube todo, cuando pase la CI", ASK, "deny"],
    [pr, "sí, sube todo, a otra rama", ASK, "deny"],
    [pr, "sí, sube todo ahora a main", ASK, "deny"],
    [pr, "sí, sube todo, excepto la documentación", ASK, "deny"],
    [pr, "sí, sube todo, creo", ASK, "deny"],
    [pr, "yes, push everything, when CI passes", ASK_EN, "deny"],
    [pr, "yes, push everything please, to main", ASK_EN, "deny"],
    [pr, "vale, sube todo, porfa.", ASK, "allow"],
    [merge, "Sí, sube todo", "¿Hago el merge de la solicitud 3?", "deny"],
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

test("idioma: los filtros y el validador hablan el idioma de la preferencia, del mensaje o del proyecto", () => {
  const dir = project();
  const home = temp("aps-idioma-");
  const commit = { cwd: dir, tool_name: "Bash", tool_input: { command: `git commit -m ${FIX}` } };
  const reason = (prompt, env) => {
    const id = `idioma-${process.pid}-${++sessions}`;
    hook("prompt", { session_id: id, prompt }, env);
    return hook("pre-tool", { ...commit, session_id: id }, env).hookSpecificOutput.permissionDecisionReason;
  };
  const env = { ...process.env, APS_HOME: home, APS_LANG: "" };
  // Sin preferencia, manda el idioma del mensaje de la persona.
  assert.match(reason("arregla el fallo del login que no funciona", env), /aprobación/);
  assert.match(reason("please fix the login bug in the parser", env), /approval/i);
  assert.doesNotMatch(reason("please fix the login bug in the parser", env), /aprobación|persona/);
  // La preferencia personal manda sobre el mensaje, y APS_LANG sobre todo.
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  fs.writeFileSync(path.join(home, ".claude", "CLAUDE.md"), "## Preferencias\n\n- Idioma: inglés.\n");
  assert.match(reason("arregla el fallo del login que no funciona", env), /approval/i);
  assert.match(reason("please fix the login bug in the parser", { ...env, APS_LANG: "es" }), /aprobación/);

  // El validador no tiene mensaje de la persona: usa la preferencia y, si no, el idioma del proyecto.
  fs.rmSync(path.join(home, ".claude"), { recursive: true });
  fs.writeFileSync(path.join(dir, "README.md"), "# App\n");
  const validate = (extra) => spawnSync(process.execPath, [path.join(ROOT, "scripts", "validate.js"), "readme", dir], { encoding: "utf8", env: { ...env, ...extra } }).stdout;
  const spanish = validate({});
  const english = validate({ APS_LANG: "en" });
  assert.match(spanish, /README\.md:\n {2}- /);
  assert.match(english, /README\.md:\n {2}- /);
  assert.notEqual(english, spanish);
  assert.doesNotMatch(english, /(?<![\wáéíóúñ])(falta|faltan|debe|tiene que|sección|línea|después|según)(?![\wáéíóúñ])/i);
});

test("idioma: ningún mensaje de los filtros ni del validador queda sin traducir", () => {
  const files = ["hooks/pre-tool.js", "hooks/stop.js", "hooks/post-tool.js", "hooks/read.js", "lib/standard.js", "lib/tools.js", "validate.js"];
  const loose = [];
  for (const file of files) {
    const lines = fs.readFileSync(path.join(ROOT, "scripts", file), "utf8").split(/\r?\n/);
    lines.forEach((line, index) => {
      // Una llamada que emite un texto: su primer literal tiene que ir dentro de say().
      const call = /\b(?:deny|block)\(\s*[`"']|\.push\(\s*[`"'][^`"']*[a-záéíóúñ]{3,} [a-záéíóúñ]{2,}|console\.(?:log|error)\(\s*[`"'][^`"']*[a-záéíóúñ]{3,} [a-záéíóúñ]{2,}/.test(line);
      // Un literal en su propia línea, con prosa en español, que no cuelga de say() ni es su versión en inglés.
      const prose = /^\s*[`"'][^`"']* (?:el|la|los|las|del|que|sin|para) /.test(line) && !/say\(\s*$|^\s*[`"']/.test(lines[index - 1] || "");
      if ((call || prose) && !line.includes("say(")) loose.push(`${file}:${index + 1}: ${line.trim().slice(0, 80)}`);
    });
  }
  assert.deepEqual(loose, []);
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
