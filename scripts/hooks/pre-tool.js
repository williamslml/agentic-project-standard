#!/usr/bin/env node
// PreToolUse: bloquea, antes de que ocurra, lo que rompe una regla del estándar. Por pasos:
// - En un proyecto con el estándar, siempre: las reglas de Git (git.md), el mapa de la raíz y los destinos que Git ignora.
// - /aps: en el paso plan o lectura: no se cambia nada, ni en el proyecto ni fuera; solo se lee.
// - /aps:audit en el paso issues: solo se abren los issues aprobados (gh issue create y gh label create).
// - /aps: en el paso aplicar: no se toca el código, no se ejecuta el proyecto y no se sube nada.
// En proyectos sin el estándar, y fuera de /aps:, no hace nada.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const {
  main,
  logError,
  input,
  loadState,
  saveState,
  edits,
  deny,
  ask,
  note,
  heredocs,
  withoutHeredocs,
  shellWrites,
  split,
  walk,
  quoteAfterHash,
  resolvePath,
  commandOf,
  DIR,
} = require("../lib/hook");
const { useLanguage, say } = require("../lib/language");
const { hasStandard, projectRoot, ignored, historyMode, branchMode, riskOf, read, SECRET_FILE } = require("../lib/standard");
const receipt = require("../lib/receipt");
const flow = require("../lib/flow");
const batch = require("../lib/batch");
const { EXECUTABLE } = require("../lib/code");
const layout = require("../lib/branches");
const { secretCommand } = require("../lib/secrets");

const ROOT_DOCS = new Set(["README.md", "AGENTS.md", "CLAUDE.md", "CHANGELOG.md"]);
// Una terminal que ejecuta lo que lleva detrás entre comillas: bash -c "git push".
const SHELL = "(?:(?:ba|z|da|k|fi)?sh|pwsh|powershell|cmd)";
const RUNS = String.raw`(?:\b${SHELL}(?:\.exe)?["']?\s+(?:[-/]\S+\s+(?:[^\s"'-]\S*\s+)?){0,5}?(?:-\w*c|-[cC]ommand|/[cC])|\beval|\biex|\b[iI]nvoke-[eE]xpression|\b${SHELL}\s+<<<|\b(?:ssh|su|watch|trap|wsl)\s[^;&|\n"']{0,200}?)\s*\(?["']`;
// Lo que se escribe en una terminal también se ejecuta: echo "git push" | bash.
const PIPED = new RegExp(`\\|&?\\s*(?:sudo\\s+)?(?:[\\w.~/-]*/)?${SHELL}(?:\\.exe)?(?![\\w./-])`);
// Un programa como comando (al principio, tras ; & | ( { o un espacio, o dentro de bash -c "…"), con su ruta o su .exe.
// Así no cuenta un texto como "git.md#commits" dentro de un script o un mensaje. En Windows, GIT y Git.exe son git; "Git"
// a secas es su nombre en un texto ("Use Git push").
const anyCase = (word) => word.replace(/[a-z]/g, (letter) => `[${letter}${letter.toUpperCase()}]`);
const program = (word, name = String.raw`(?:${word}|${word.toUpperCase()}|${anyCase(word)}\.${anyCase("exe")})`) => {
  return String.raw`(?:^|[\s;&|({]|(?<!\\)\x60|${RUNS})(?:"(?:[^"]{0,200}[\\/])?${name}"|'(?:[^']{0,200}[\\/])?${name}'|(?:[\w.:~\\/-]*[\\/])?${name})`;
};
// El subcomando puede ir entre comillas: git "push".
const sub = (name) => String.raw`(?:"${name}"|'${name}'|${name}\b)`;
// Con sus opciones globales delante del subcomando: git -C otra push, git --no-pager push, gh -R a/b pr merge.
// Tras --help o --version, git no ejecuta el subcomando: git --help push.
// Las que llevan un valor aparte (-C otra, --git-dir .git) o pegado y entre comillas (--git-dir=".git").
const VALUE = String.raw`(?:[^\s'"]|'[^']*'|"[^"]*")+`;
const GIT = String.raw`${program("git")}(?:\s+(?:(?:-[cC]|--(?:git-dir|work-tree|namespace))\s+${VALUE}|(?!-[cC]\s|--(?:git-dir|work-tree|namespace)\s|(?:--help|-h|--version|-v)(?![\w-]))--?[a-zA-Z][\w-]*(?:=${VALUE})?))*\s+`;
const REPO = String.raw`(?:\s+(?:-R|--repo)(?:\s+|=)\S+)*\s+`;
const GH = program("gh") + REPO;
// gh api también abre o fusiona una solicitud: con POST (o con campos, que lo implican, salvo con GET) a /pulls o a /merges
// de un repositorio, y con PUT a /merge. Una dirección dentro de un texto (github.com/a/b/pulls) no es la ruta.
const POST = String.raw`(?:-X|--method)[\s=]*[pP][oO][sS][tT]`;
const POSTS = String.raw`(?=[^\n;|]{0,300}(?:${POST}|\s(?:-[fF]|--field|--raw-field|--input)[\s=]))(?![^\n;|]{0,300}(?:-X|--method)[\s=]*[gG][eE][tT]\b(?![^\n;|]{0,300}${POST}))[^\n;|]{0,300}repos/[^\s/]+/[^\s/]+`;
const PUTS = String.raw`(?=[^\n;|]{0,300}(?:-X|--method)[\s=]*[pP][uU][tT])[^\n;|]{0,300}`;
const ACTIONS = [
  { trial: /\s--dry-run(\s|$)/, run: new RegExp(GIT + sub("commit")), name: "commit", label: ["el commit", "the commit"] },
  { trial: /\s(--dry-run|-n|--help)(\s|$)/, run: new RegExp(GIT + sub("push")), name: "push", label: ["el push", "the push"] },
  {
    trial: /\s(--dry-run|--help)(\s|$)/,
    run: new RegExp(String.raw`${GH}(?:${sub("pr")}${REPO}${sub("(?:create|new)")}|api\b${POSTS}/pulls(?![\w/-]))`),
    name: "pr",
    label: ["abrir la solicitud de cambios", "opening the pull request"],
  },
  {
    trial: /\s--help(\s|$)/,
    run: new RegExp(String.raw`${GH}(?:${sub("pr")}${REPO}${sub("merge")}|api\b(?:${PUTS}/merge|${POSTS}/merges)(?![\w/-]))`),
    name: "merge",
    label: ["el merge", "the merge"],
  },
];
// Las acciones de una línea que se hacen de verdad. Un ensayo (--dry-run, o -n en push) no sube ni cambia nada; pero en un
// commit, -n es --no-verify, y la opción de otra orden ("git push | tail -n 3") no cuenta.
// Las opciones propias de una acción llegan hasta el final de su orden o de su comentario, y un texto entre comillas no es
// una opción. Si la acción va dentro de unas comillas (bash -c "git push" -n), llegan hasta la primera que encuentren. Solo
// se mira el principio: una opción más lejos no cuenta, y así una línea enorme no agota el tiempo.
const VIA_API = new RegExp(String.raw`${GH}api\b`);
const OPTIONS_MAX = 2000;
const EXECUTED = new RegExp(RUNS);
const optionsOf = (rest, quoted) => {
  const own = (quoted ? rest.split(/["']/, 1)[0] : rest.replace(/"[^"]*"|'[^']*'/g, " ")).split(/[;&|]|\s#/, 1)[0];
  // Una comilla que queda suelta dice que no se sabe dónde acaba la orden.
  return /["']/.test(own) ? "" : own;
};
const actionsOf = (text) => {
  const line = PIPED.test(text) ? text.replace(/["']/g, " ") : text;
  return ACTIONS.filter(({ run, trial }) => {
    // Con un número impar de comillas delante, la acción está dentro de unas.
    let [at, double, single] = [0, 0, 0];
    for (const m of line.matchAll(new RegExp(run.source, "g"))) {
      const end = m.index + m[0].length;
      for (; at < end; at++) {
        if (line[at] === '"') double++;
        else if (line[at] === "'") single++;
      }
      // Dentro de comillas simples, y sin dobles ni barras delante que lo pongan en duda, un acento grave es texto.
      const tick = m[0].search(/\S/);
      const text = line.slice(0, m.index + tick);
      if (m[0][tick] === "\x60" && /^[^"\\]*$/.test(text) && text.split("'").length % 2 === 0 && !EXECUTED.test(text)) continue;
      if (!trial.test(optionsOf(line.slice(end, end + OPTIONS_MAX), double % 2 || single % 2))) return true;
    }
    return false;
  });
};
// Una orden cuyas líneas solo muestran textos literales o añaden un comentario a palabras sin comillas ni variables: sin eso,
// lo que ejecuta. Con cualquier otra cosa, la orden tal cual.
const SILENT = /^(?:[ \t]*(?:echo|Write-Output|Write-Host)(?:[ \t]+(?:"[^"$`\\\n]*"|'[^'\n]*'))+[ \t]*|([\w \t./=:,+-]*))(?:(?<![^ \t])#[^\n]*)?\r?$/;
function bare(command) {
  const lines = command.split("\n").map((line) => line.match(SILENT));
  return lines.every(Boolean) ? lines.map((line) => line[1] || "").join("\n") : command;
}
// El texto que solo se busca o se muestra no cambia nada. Ante la duda (un #, comillas escapadas o sin cerrar, $'…', `) se
// mira todo. Lo que se escribe en una terminal sí cuenta: echo "git push" | bash.
const TRICKY = /\$'|\\["']|`["']/;
const READER = /^\s*(?:(?:grep|egrep|fgrep|rg|findstr|Select-String|sls)\b|(echo|printf|Write-Output|Write-Host)\b|git(?:\s+-C\s+[^\s"']+)?\s+(?:log|show|diff|grep|for-each-ref)\b)/i;
function inert(text) {
  if (TRICKY.test(text) || text.includes("#")) return text;
  const orders = split(text);
  if (orders.some(({ tokens }) => tokens.some((token) => token === '"' || token === "'"))) return text;
  const piped = PIPED.test(text);
  return orders
    .map(({ tokens, sep }) => {
      let order = "";
      for (const token of tokens) {
        const reader = !piped && /^["']/.test(token) && order.match(READER);
        const runs = token[0] === '"' && /\$\(|`/.test(token);
        const hidden = reader && !runs && !(reader[1] && sep === "|") && !/>\s*$/.test(order) && !/\s(--pre\b|-O|--open-files-in-pager)/.test(order);
        order += hidden ? token[0] + token.replace(/[^\n]/g, "") + token[0] : token;
      }
      return order + sep;
    })
    .join("");
}

// Una línea que solo busca (grep, rg, git grep o log) y como mucho recorta el resultado: su patrón no ejecuta nada. Sin
// redirecciones, sustituciones ni opciones que corran un programa.
const SEARCH = /^\s*(?:grep|egrep|fgrep|rg|findstr|Select-String|sls|git(?:\s+-C\s+[^\s"']+)?\s+(?:grep|log))(?=\s)/i;
const TRIM = /^\s*(?:head|tail|wc|sort|uniq|Select-Object)\b[\w\s.-]*$/i;
function searches(line) {
  const orders = split(line).map(({ tokens, sep }) => ({ text: tokens.join(""), bare: tokens.filter((token) => !/^["']/.test(token)).join(""), sep }));
  return (
    orders.length > 0 &&
    orders.every(({ text, bare, sep }, i) => (i ? SEARCH.test(text) || TRIM.test(text) : SEARCH.test(text)) && (!sep || sep === "|") && !/[<>`#]|\$\(/.test(bare)) &&
    !/\$\(|`|\s--pre\b|\s-O|--open-files-in-pager/.test(line)
  );
}

// Un eval consume cupo o saldo. claude, también con otra extensión, en mayúsculas o en una variable ($CLAUDE); entre él, plugin y
// eval pueden ir opciones. Con --help o -h no ejecuta nada.
const CLAUDE = program("claude", String.raw`\$?(?:env:)?\{?${anyCase("claude")}\}?(?:\.(?:exe|cmd|bat|ps1))?`);
const FLAGS = String.raw`(?:\s+--?[\w-]+(?:=${VALUE}|\s+(?!plugins?\b|eval\b)[^\s"'-][^\s;&|]*)?){0,10}\s+`;
const PAID = new RegExp(String.raw`${CLAUDE}${FLAGS}(?:${sub("plugin")}|${sub("plugins")})${FLAGS}${sub("eval")}(?![\w-])(?![^;&|\n]*\s(?:--help|-h)(?![\w-]))`);
// ¿La línea ejecuta un eval? Lo que solo se muestra o se busca no cuenta, y las rutas, las comillas y npx se reducen a claude.
function paid(line) {
  const piped = PIPED.test(line);
  let text = split(line)
    .map(({ tokens, sep }) => {
      const order = tokens.join("");
      const reads = !piped && READER.test(order) && !/\$\(|`/.test(order.replace(/'[^']*'/g, ""));
      return (reads ? "" : order) + sep;
    })
    .join("")
    .replace(/(["'])(?:(?!\1)[^\n]){0,300}?[\\/](claude(?:\.(?:exe|cmd|bat|ps1))?)\1/gi, "$2")
    .replace(/(["'])((?:\$(?:env:)?)?\{?[\w@.:^~\\/-]+\}?)\1/g, "$2")
    .replace(/(?<![^\s=;&|({`])[^\s"';&|]{0,300}?[\\/](?=claude(?:\.(?:exe|cmd|bat|ps1))?(?![\w.\\/-]))/gi, "")
    .replace(/\b(?:npx|bunx|(?:pnpm|yarn)\s+dlx|npm\s+(?:exec|x))(?:\s+-\S*)*\s+@anthropic-ai\/claude-code(?:@[\w.^~-]+)?/g, "claude");
  // Start-Process recibe los argumentos como texto o como lista.
  if (/(?:^|[;&|({])\s*(?:Start-Process|saps|start)\s/i.test(text)) text = text.replace(/\s-(?:ArgumentList|Args|FilePath)\b/gi, " ").replace(/["',]|@\(|\)/g, " ");
  else if (piped) text = text.replace(/["']/g, " ");
  else if (!EXECUTED.test(text)) text = withoutWritten(text);
  return PAID.test(text.replace(/["']/g, " ").replace(/(?<!\S)#.*/g, ""));
}

// ¿La ruta está en la carpeta temporal del sistema, fuera del proyecto y del estado de los filtros?
function real(target) {
  try {
    return fs.realpathSync.native(target);
  } catch {
    const parent = path.dirname(target);
    return parent === target ? target : path.join(real(parent), path.basename(target));
  }
}
const under = (child, parent) => {
  const rel = path.relative(parent, child);
  return !rel.startsWith("..") && !path.isAbsolute(rel);
};
function inTemp(target, cwd) {
  if (!target) return false;
  const [at, tmp, project] = [real(target), real(os.tmpdir()), real(cwd)];
  return under(at, tmp) && path.relative(tmp, at) !== "" && !under(at, project) && !under(project, at) && !under(at, real(DIR));
}

// Una orden que solo cambia cosas en la carpeta temporal, donde van las descargas (rules.md). Lo que no se entiende, no pasa.
function onlyTemp({ text, dir, temps }, cwd) {
  const order = text.replace(/\s\d*>&\d|\s[12&]?>\s*(?:\/dev\/null|\$null|nul)\b/gi, "");
  if (/\$\(|`|<<<|[(){},[\]]/.test(order)) return false;
  const inside = (word) => !word.replace(/["'\\]/g, "").includes("..") && inTemp(resolvePath(dir, word, temps), cwd);
  const all = order.match(/\d*>>?|<<-?\s*['"]?[\w-]+['"]?|(?:"[^"]*"|'[^']*'|[^\s"'<>])+/g) || [];
  const words = [];
  for (let i = 0; i < all.length; i++) {
    if (/^\d*>>?$/.test(all[i])) {
      if (!inside(all[++i] || "..")) return false;
    } else if (!all[i].startsWith("<<")) words.push(all[i]);
  }
  if (!CHANGES.test(words.join(" "))) return true;
  const [name, ...args] = words;
  if (name === "git" && args[0] === "clone") {
    const rest = args
      .slice(1)
      .join(" ")
      .replace(/(?:^|\s)(?:(?:--depth|--branch|-b)\s+\S+|-q|--quiet|--single-branch|--no-tags)(?=\s|$)/g, "")
      .trim()
      .split(/\s+/);
    return rest.length === 2 && !rest[0].startsWith("-") && inside(rest[1]);
  }
  if (/^(mkdir|rmdir|rm|touch|tee|mv|cp)$/.test(name)) {
    if (args.some((arg) => /^-[a-zA-Z]*t|^--target/.test(arg))) return false;
    const paths = args.filter((arg) => !arg.startsWith("-"));
    if (name === "cp") return paths.length > 1 && inside(paths[paths.length - 1]);
    return paths.length > 0 && paths.every(inside);
  }
  if (/^(New-Item|Set-Content|Add-Content|Out-File|Remove-Item)$/i.test(name)) {
    const paths = args.filter((arg, i) => !arg.startsWith("-") && !/^-(Value|ItemType|Encoding)$/i.test(args[i - 1] || ""));
    return paths.length > 0 && paths.every(inside);
  }
  return false;
}

// Vacía el texto de los mensajes (-m "…", --body "…"), que se escribe y no se ejecuta, y conserva sus líneas. Todo lo demás se
// mira entero: ante la duda, una orden entre comillas cuenta. También si lleva otra dentro o no se sabe dónde acaba el texto.
const WITH_MESSAGE = new RegExp(String.raw`${GIT}${sub("commit")}|${GH}(?:pr|issue)\s+\w+`, "g");
const ACTED = new RegExp(ACTIONS.map(({ run }) => run.source).join("|"));
const MESSAGE_OPTION = /^(?:-[a-zA-Z]*m|-b|-t|--(?:message|body|title|subject)=?)$/;
// En PowerShell, "C:\app\" acaba ahí: lo que parece seguir dentro de las comillas puede ser otra orden.
const hidesAction = (quoted) => {
  const from = quoted.indexOf('\\"');
  const next = from < 0 ? -1 : quoted.slice(from).search(/[;&|\n]/);
  return next >= 0 && ACTIONS.some((a) => a.run.test(quoted.slice(from + next)));
};
function withoutMessages(text) {
  let out = "";
  let at = 0;
  for (const m of text.matchAll(WITH_MESSAGE)) {
    if (m.index < at) continue;
    const start = m.index + m[0].length;
    const token = /[^\S\n]+|"(?:\\[\s\S]|[^"\\])*"|'[^']*'|[^\s"';&|()<>]+/y;
    out += text.slice(at, start);
    at = start;
    // Dentro de otras comillas (bash -c "git commit -m '…'") no se vacía nada.
    if (
      /["']/.test(
        text
          .slice(Math.max(0, m.index - 300), m.index + 1)
          .split(/[;&|\n]/)
          .pop(),
      )
    )
      continue;
    let option = "";
    for (token.lastIndex = at; ; at = token.lastIndex) {
      const [found] = token.exec(text) || [];
      if (!found) break;
      const written = /^["']/.test(found) && MESSAGE_OPTION.test(option) && !(found[0] === '"' && (/(?<!\\)(?:\$\(|`)/.test(found) || hidesAction(found)));
      out += written ? found[0] + found.replace(/[^\n]/g, "") + found[0] : MESSAGE_OPTION.test(option) ? found.replace(/(?<!\\)`/g, "(") : found;
      if (/\S/.test(found)) option = found;
    }
  }
  return out + text.slice(at);
}
// El commit no sube nada y no se pregunta, salvo que no se sepa con certeza qué parte de la orden es texto: entonces un
// mensaje podría esconder otra orden y decide la persona. Se lee de principio a fin y solo pasa lo que no puede ejecutar
// nada: textos literales, los únicos heredocs de texto literal, un comentario sin comillas, \ ni ` que lo alarguen, la \ de la ruta de
// un cd y, en el mensaje de un commit entre comillas, variables simples y $(date).
const EXPANDS = String.raw`\$(?:[A-Za-z_]\w*(?::\w+)?|\{[A-Za-z_]\w*\}|\(date(?:[ \t]+-u)?(?:[ \t]+\+(?:'[^'"$\x60\\\n]*'|[%\w:./-]+))?\))`;
const PART = new RegExp(
  [
    // 1: texto de un heredoc literal (2 y 3, su marca).
    String.raw`("\$\(cat[ \t]*<<-?[ \t]*'([\w-]+)'\r?\n[\s\S]*?\n\2\r?\n[ \t]*\)"|<<-?[ \t]*'([\w-]+)'[ \t]*\r?\n[\s\S]*?\n\3(?=\r?\n|$))`,
    // 4: un texto entre comillas.
    String.raw`('[^']*'|"(?:\\[\s\S]|[^"\\$\x60])*")`,
    // 5: el mensaje de un commit, con lo que se expande sin ejecutar nada que suba.
    String.raw`(?<=(?:^|[;&|\n])[ \t]*(?:[A-Za-z_]\w*=[\w./:-]*[ \t]+)*git[ \t][^;&|\n]*?\bcommit\b[^;&|\n]*?[ \t](?:-[a-zA-Z]*m|--message=?)[ \t]*)("(?:\\[\s\S]|[^"\\$\x60]|${EXPANDS})*")`,
    String.raw`(?<![^ \t\n])#[^\n\\\x60'"\u2018-\u201e]*(?![^\n])`,
    String.raw`(?<=(?:^|[;&\n])[ \t]*(?:cd|pushd|Set-Location)[ \t]+(?:[\w.:/~-]|\\[\w.~-])*)\\[\w.~-]`,
    String.raw`@(?!['"])`,
    String.raw`[^'"\\#<\x60$(){}@\u2018-\u201e]+`,
  ].join("|"),
  "y",
);
const HERE_STRING = /@(['"])\r?\n[\s\S]*?\r?\n\1@/y;
function clearCommit(command, powershell) {
  let texts = 0;
  for (let at = 0; at < command.length;) {
    HERE_STRING.lastIndex = PART.lastIndex = at;
    const here = powershell && HERE_STRING.exec(command);
    const part = here || PART.exec(command);
    if (!part) return false;
    if (here || part[1]) texts++;
    // Un texto que nombra un commit o una solicitud confunde dónde empieza el mensaje.
    else if (new RegExp(WITH_MESSAGE.source).test(part[4] || part[5] || "")) return false;
    at += part[0].length;
  }
  return !PIPED.test(command) && heredocs(command).found.length === texts;
}
// Una terminal que lee su entrada: bash <<'EOF', o cat <<'EOF' | bash. No el archivo al que se escribe: cat > bash <<'EOF'.
const READS = new RegExp(`(?:^|[\\s;&|(/])${SHELL}(?<!>\\s{0,20}[^\\s;&|<>]{0,200})(?:\\.exe)?(?:\\s+-\\S+)*\\s*(?:<<|$)|${PIPED.source}`);
// Las ramas principales del repositorio de la sesión y el modelo de ramas que declara, o null; check() los lee antes de
// mirar la orden. Toda rama permanente del modelo se cuida como la principal.
// Carpetas o estados distintos que se revisan en una orden con varios push.
const MAX_PUSHES = 5;
// En repositorios grandes cada carpeta tarda: pasado este tiempo, se pregunta antes de que hooks.json corte el filtro.
// El entorno solo puede acortarlo (pruebas).
const PUSH_MS = Math.min(3000, Number(process.env.APS_PUSH_MS || 3000));
let mains = ["main", "master"];
let model = null;
const declared = (name) => layout.find(model, name);
const isMain = (name) => mains.includes(name) || Boolean(declared(name));
const mainPattern = () => [...mains.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), ...(model || []).map(layout.pattern)].join("|");
// Lo que dicen los diálogos de las solicitudes que se fusionan, con un modelo declarado: check() lo llena.
let merges = [];
// La rama a la que cambia la orden antes de un punto: "git switch main && git pull && git switch -c fix/x", también con
// su salida redirigida (2>&1). `sure`, si para llegar hasta ahí el cambio tuvo que salir bien (todo unido con &&).
// `apart`, si crea la rama en una línea anterior y nada indica que pueda no crearse o que la orden vuelva a otra rama: la
// línea solo crea la rama (sin punto de partida, que puede no existir), se ejecuta siempre (no cuelga de la línea anterior
// ni va entre comillas) y después no hay otro cambio de rama. Falta saber que la rama no existe: lo comprueba quien llama.
const moves = (text) =>
  text.matchAll(
    new RegExp(
      String.raw`(?:^|[\s;&|(])git\s+(?:switch|checkout)\s+(?:(?:-q|--quiet)\s+)?(-[cCbB]\s+|--create\s+)?["']?([\w./-]+)["']?(\s+(?:origin\/)?(?:${mainPattern()}))?(?:\s+(?:--no-track|--quiet|-q))*(?:\s*\d*>>?\s*(?:&\d|[\w./-]+))*\s*(?=$|[;&|\n])`,
      "g",
    ),
  );
const LOOSE = /[;|]|(?<![&>])&(?!&)/;
const even = (text, quote) => text.split(quote).length % 2 === 1;
function movedTo(before) {
  const [move] = [...moves(before)].reverse();
  if (!move || !(move[1] || isMain(move[2]))) return null;
  const [line, ...later] = before.slice(move.index + move[0].length).split("\n");
  if (!later.length) return { to: move[2], sure: !LOOSE.test(line) };
  const git = move.index + move[0].indexOf("git");
  const start = before.lastIndexOf("\n", git) + 1;
  const above = before.slice(0, start);
  const apart =
    /^(?:-[cb]|--create)\s/.test(move[1] || "") &&
    !move[3] &&
    /^\w/.test(move[2]) &&
    !/\S/.test(before.slice(start, git)) &&
    !/(?:[&|\\({]|\b(?:then|do|else))\s*$/m.test(above) &&
    !/^\s*(?:fi|done|esac|[})])/m.test(later.join("\n")) &&
    even(above, '"') &&
    even(above, "'") &&
    !LOOSE.test(line) &&
    !/\b(?:switch|checkout|cd|pushd|popd|chdir|[sS]et-[lL]ocation)\b/.test(`${above}\n${later.join("\n")}`);
  return { to: move[2], sure: false, apart };
}
// Dentro de comillas, un > es texto (una flecha, una comparación), no una redirección: se oculta solo ese signo, así un
// destino entre comillas sigue contando. Lo que ejecuta otra terminal llega ya sin comillas (loosen). No se oculta lo que
// corre de todos modos: $( ) o acentos graves entre comillas dobles, ni lo que recibe awk o un programa que lanza otra orden.
const RUNS_QUOTED = /\b(?:[gmn]?awk|system|exec\w*|spawn\w*|popen|subprocess|child_process)\b/i;
const unquotedRedirects = (order) =>
  RUNS_QUOTED.test(order)
    ? order
    : order.replace(/\\[\s\S]|"(?:\\[\s\S]|[^"\\])*"|'[^']*'/g, (part) => (part[0] === "\\" || (part[0] === '"' && /\$\(|`/.test(part)) ? part : part.replace(/>/g, "_")));
// Marca de un apartado obligatorio en la plantilla de solicitud.
const REQUIRED_SECTION = "<!-- aps:required -->";
const AI_SIGNATURE = /(Co-Authored-By:[^\n]*(Claude|Anthropic|Codex|OpenAI|GPT|Copilot|noreply@anthropic)|Generated with \[?(Claude|Codex))/i;
const COMMIT_FORMAT = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([^)]+\))?!?: \S/;
const PROJECT_RUN =
  /\b(npm|pnpm|yarn|bun)(?:\s+-[\w-]+(?:=\S+|\s+[^\s-]\S*)?){0,9}\s+(install|i|add|ci|run|test|start|build|exec)\b|\b(npx|bunx)\s|\b(pip3?|poetry|uv|pipenv)\s+(install|add|sync|run)\b|\b(cargo|go|mvn|gradle|dotnet)\s+(build|run|test|install|get|add)\b|^(make|task|(?:pytest|jest|vitest|mocha|tox)(?!\s+--(?:version|help)))\b|\bpython3?\s+-m\s+(pytest|unittest)\b|\bnode\s+--test\b|\bcomposer\s+(install|require)\b|\bbundle\s+(install|exec)\b/;
// Un texto entre comillas, con espacios, que la orden escribe y no ejecuta: sed 's/{{TEST_COMMAND}}/npm test/'. No bash -c "npm test".
// Ante la duda no se quita: si hay una terminal delante, una orden dentro o unas comillas escapadas o sin cerrar.
const EXECUTES = new RegExp(`(?:^|[\\s/\\\\"'])(?:${SHELL}(?:\\.exe)?["']?|eval|iex|invoke-expression)[\\s(]`, "i");
const withoutWritten = (line) =>
  line.replace(/"(?:\\[\s\S]?|[^"\\])*(?:"|$)|'[^']*(?:'|$)/g, (text, at) => {
    const written = /\s/.test(text) && text.length > 1 && text.endsWith(text[0]) && !(text[0] === '"' && /\$\(|`|\\"/.test(text));
    const before = line
      .slice(Math.max(0, at - 300), at)
      .split(/[;&|\n]|(?<!iex|invoke-expression)\(/i)
      .pop();
    return written && !EXECUTES.test(before) ? " " : text;
  });
// Los gestores de paquetes: con qué verbo añaden y qué opciones llevan un valor, que no es un paquete.
// Solo cuenta lo que cambia lo que el proyecto declara: no una instalación global, un ensayo, sin guardar, ni las
// herramientas del propio pip (`own`).
const JS = {
  verbs: ["add", "install", "i"],
  apart: ["-g", "--global", "--location=global", "--no-save"],
  valued: ["--prefix", "--registry", "--tag", "--cache", "--filter", "-F", "--dir", "-C", "--cwd", "--omit", "--include", "--loglevel", "--network-timeout"],
};
const PIP = {
  verbs: ["install"],
  own: ["pip", "setuptools", "wheel"],
  valued: [
    "-r",
    "--requirement",
    "-c",
    "--constraint",
    "-e",
    "--editable",
    "-t",
    "--target",
    "-i",
    "--index-url",
    "--extra-index-url",
    "-f",
    "--find-links",
    "--cache-dir",
    "--prefix",
    "--root",
    "--platform",
    "--python-version",
    "--python",
    "--timeout",
    "--proxy",
    "--log",
  ],
};
const PY = { verbs: ["add"], valued: ["--group", "-G", "--extra", "-E", "--source", "--python", "-p", "--index", "--optional", "--package"] };
const MANAGERS = {
  npm: { ...JS, valued: [...JS.valued, "-w", "--workspace"] },
  pnpm: JS,
  yarn: JS,
  bun: JS,
  pip: PIP,
  pip3: PIP,
  poetry: PY,
  uv: PY,
  cargo: { verbs: ["add"], valued: ["--features", "-F", "--path", "--rename", "--registry", "--package", "-p", "--branch", "--tag", "--rev", "--target", "--manifest-path"] },
  go: { verbs: ["get"], valued: [] },
  composer: { verbs: ["require"], valued: ["--working-dir", "-d"] },
  dotnet: { verbs: ["add"], valued: ["--version", "-v", "--source", "-s", "--framework", "-f"] },
  bundle: { verbs: ["add"], valued: ["--group", "-g", "--version", "-v", "--source", "-s"] },
};
// Los paquetes que añade una línea, en todas sus partes y sin su versión: "npm install -D 'lodash@4' && npm test" → ["lodash"].
// Recorre las palabras una vez, sin una expresión que las relea: así una línea enorme no agota el tiempo del hook.
function packagesOf(line) {
  const names = [];
  let words = [];
  let skip = false;
  let runs = false;
  let shell = false;
  const close = () => {
    // Un gestor puede ir detrás de otro: "uv run pip install flask". Con mirar los primeros basta.
    let seen = 0;
    for (let at = 0; at < words.length && seen < 5; at++) {
      const name = managerOf(words[at]);
      if (!Object.hasOwn(MANAGERS, name)) continue;
      seen++;
      const found = installed(MANAGERS[name], words.slice(at + 1), name === "dotnet");
      names.push(...found);
      if (found.length) break;
    }
    words = [];
    runs = false;
    shell = false;
  };
  for (const [token] of line.matchAll(/(?<!\S)#[^\n]*|\d*>>?(?:&\d)?|[()`|;&<\n]|(?:"[^"]*"|'[^']*'|[^\s"'()`;&|<>])+|["']/g)) {
    if (token[0] === "#") continue;
    if (/^[()`|;&\n]$/.test(token)) close();
    else if (/^\d*>|^<$/.test(token)) skip = !/&\d$/.test(token);
    else if (skip) skip = false;
    // Una orden entera entre comillas, que se ejecuta (bash -c "npm install lodash"); un mensaje que la nombra, no.
    else if (/^["'].*\s/.test(token) && runs) names.push(...packagesOf(token.slice(1, -1)));
    else {
      words.push(token.replace(/["']/g, ""));
      // Solo una terminal ejecuta lo que lleva detrás de -c; en "grep -c", es contar.
      shell ||= IS_SHELL.test(managerOf(token.replace(/["']/g, "")));
      runs ||= /^eval$/i.test(token) || (shell && /^(?:-\w*c|-command|\/c)$/i.test(token));
    }
  }
  close();
  return names;
}
const IS_SHELL = /^(?:(?:ba|z|da|k)?sh|pwsh|powershell|cmd)$/i;
const managerOf = (word) => word.replace(/^.*[\\/]/, "").replace(/\.(?:cmd|exe)$/i, "");
function installed({ verbs, valued, apart = [], own = [] }, words, dotnet) {
  // En npm, "false" detrás anula la opción y un --save explícito gana a --no-save: entonces sí cambia lo declarado.
  const skips = (word, i) => words[i + 1] !== "false" && (word === "--dry-run" || apart.includes(word) || (word === "--location" && words[i + 1] === "global" && apart.length));
  if (words.some(skips) && !words.some((word) => /^(--save(-[\w-]+)?|-[SDOP])$/.test(word))) return [];
  const plain = [];
  for (let i = 0; i < words.length; i++) {
    if (valued.includes(words[i])) i++;
    else if (words[i] && !words[i].startsWith("-")) plain.push(words[i]);
  }
  // "yarn global add x" y "composer global require x" no tocan el proyecto; "yarn workspace app add x", sí.
  if (plain[0] === "global") return [];
  if (plain[0] === "workspace") plain.splice(0, 2);
  if (!verbs.includes(plain[0])) return [];
  if (dotnet && !plain.includes("package")) return [];
  return (
    plain
      .slice(dotnet ? plain.indexOf("package") + 1 : 1)
      // Una carpeta del proyecto no es una dependencia nueva.
      .filter((word) => !/^\.{1,2}(?:[\\/[]|$)/.test(word))
      .map((word) => (word.includes("://") ? word : word.replace(/(?<=.)(?:@|:?[=<>~^![]|:\d).*$/, "")))
      .filter((name) => !own.includes(name.toLowerCase()))
  );
}
// Linters y formateadores de structure.md: al aplicar, se instalan y revisan los que el plan aprobado nombra (regla 2).
const LINT_TOOLS = /\b(ruff|prettier|biome|eslint|golangci-lint|clippy|rustfmt|spotless|checkstyle|ktlint|php-cs-fixer|phpstan|rubocop)\b/gi;
const LINT_PACKAGE = /^(ruff|prettier|eslint|@eslint\/[\w-]+|typescript-eslint|globals|@biomejs\/biome|phpstan\/phpstan|friendsofphp\/php-cs-fixer|rubocop)(@[\w.^~-]+)?$/;
const LINT_INSTALL = /^(?:(?:npm|pnpm|yarn|bun)\s+(?:install|i|add)|(?:uv|poetry)\s+add|pip3?\s+install|composer\s+require|bundle\s+add)\s+(.+)$/;
const LINT_CHECK = /^(?:(?:npx|bunx)\s+(?:--no-install\s+)?|uv\s+run\s+|poetry\s+run\s+)(ruff|prettier|eslint|biome|@biomejs\/biome)\b/;
const LINT_CONFIG = { "pyproject.toml": "ruff", "eslint.config": "eslint", "prettier.config": "prettier" };
// Lo que cambia algo: archivos, Git, herramientas instaladas o ajustes de GitHub. En el paso plan o lectura no se permite.
const CHANGES =
  /(^|[^2&])>>?\s*(?!&|\/dev\/null|\$null|nul\b)\S|(?:^|[\s;&|(])(rm|mv|cp|mkdir|rmdir|touch|ln|chmod|tee|sed\s+-i|del|copy|move|ren)(?=\s|$)|\b(New-Item|Remove-Item|Copy-Item|Move-Item|Rename-Item|Set-Content|Add-Content|Out-File|Clear-Content)\b|\bgit\s+(mv|rm|add|commit|push|checkout|switch|restore|reset|stash(?!\s+(?:list|show)\b)|clone|merge|rebase|tag\s+(?!-l\b|--list\b|-n\d*\b)\S|branch\s+-[dDmM])|\b(claude|codex)\s+plugin\s+(install|add|update|uninstall|remove|marketplace\s+(add|upgrade|remove))\b|\bgh\s+(api\s+[^\n]*-X\s*(PUT|PATCH|POST|DELETE)|label\s+create|repo\s+edit|issue\s+create|pr\s+(create|merge)|auth\s+switch|config\s+set)\b/i;
// La copia que /aps:squash guarda antes de reescribir: local y temporal, fuera de las reglas de nombres (git.md, Ramas).
const BACKUP = /(?:^|[\s;&|(])git\s+branch\s+"?copia\/[\w./-]+-\d{8}-\d{6}"?$/;
const BRANCH_TYPES = "feat|fix|refactor|docs|test|chore|perf|ci|build";
const EMPTY_WORDS = /(^|-)(tmp|temp|final|nuevo|nueva|cambios|wip|varios|test\d*)(-|$)/;
const SECRET_VALUE =
  /(ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}|gho_[A-Za-z0-9]{36}|sk-ant-[A-Za-z0-9_-]{20,}|sk-(proj-)?[A-Za-z0-9]{32,}|AKIA[0-9A-Z]{16}|xox[abposr]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{35}|-----BEGIN (RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----)/;

// Qué hace cada regla cuando se rompe; un falso positivo que no merezca interrumpir a la persona es "note".
// - block: se deniega. Si la persona quiere saltarla, "# aps:exception" la lleva al diálogo (al escribir un archivo, va directa).
// - ask: decide la persona en el diálogo.
// - note: llega al asistente y no detiene nada.
// Sin diálogo (Codex), "block" y "ask" deniegan. Lo que no admite excepción (secretos, /aps:, escribir en una permanente) es
// un deny aparte; el push, la solicitud y el merge preguntan en approval().
const SEVERITY = {
  "add-all": "block",
  "add-secret": "block",
  "ai-signature": "block",
  "commit-on-merged": "block",
  "commit-on-permanent": "block",
  "daily-branch": "block",
  "develop-branch": "block",
  "force-push": "block",
  "merge-delete-branch": "block",
  "merge-history": "block",
  "merge-keeps-permanent": "block",
  "merge-refs": "block",
  "merge-squash": "block",
  "merge-subject": "block",
  "moved-to-ignored": "block",
  "no-verify": "block",
  "permanent-branch": "block",
  preferences: "block",
  "push-count": "block",
  "push-dirty": "block",
  "push-untested": "block",
  "release-branch": "block",
  "release-only-fix": "block",
  "squash-length": "block",
  "test-receipt": "block",
  "bring-into-permanent": "ask",
  dependency: "ask",
  eval: "ask",
  irreversible: "ask",
  "branch-base": "note",
  "branch-name": "note",
  "doc-in-code": "note",
  "doc-in-root": "note",
  "missing-test": "note",
  "pr-fill": "note",
  "pr-template": "note",
  "pr-title": "note",
  readme: "note",
  "subject-format": "note",
  "subject-length": "note",
  "test-row": "note",
};

// La marca con la que el asistente repite una orden para que la persona decida si se salta la regla.
// Al final de la línea: dentro de un mensaje entre comillas no cuenta.
const EXCEPTION_MARK = /#\s*aps:exception\s*$/m;
// El filtro tiene 10 segundos, y uno que los agota deja pasar: a la mitad, deja de revisar y pregunta.
const BUDGET_MS = Math.min(5000, Number(process.env.APS_BUDGET_MS || 5000));
// El corte es para órdenes enormes: una corta se revisa entera aunque Git tarde, porque cortarla la dejaría pasar.
const SHORT = 10;
const overBudget = (index, started) => index >= SHORT && Date.now() - started > BUDGET_MS;
// Codex no deja que un filtro pregunte: preguntan sus reglas, del proyecto o de la persona. Solo reconocen la orden
// escrita tal cual, sin opciones antes del subcomando.
const CODEX_RULES = { push: ["git", "push"], pr: ["gh", "pr", "create"], merge: ["gh", "pr", "merge"] };
function codexRules(cwd) {
  const dirs = [process.env.APS_HOME || os.homedir()];
  for (let dir = path.resolve(cwd); ; dir = path.dirname(dir)) {
    dirs.push(dir);
    if (dir === path.dirname(dir) || fs.existsSync(path.join(dir, ".git"))) break;
  }
  return dirs
    .flatMap((dir) => {
      try {
        const rules = path.join(dir, ".codex", "rules");
        return fs
          .readdirSync(rules)
          .filter((file) => file.endsWith(".rules"))
          .map((file) => fs.readFileSync(path.join(rules, file), "utf8"));
      } catch {
        return [];
      }
    })
    .join("\n")
    .replace(/#.*$/gm, "");
}

function codexAsks(rules, words) {
  const listed = words.map((word) => `"${word}"`).join(String.raw`\s*,\s*`);
  const pattern = new RegExp(String.raw`pattern\s*=\s*\[\s*${listed}\s*\]`);
  return rules
    .split(/\bprefix_rule\s*\(/)
    .slice(1)
    .some((rule) => pattern.test(rule) && /\bdecision\s*=\s*["'](?:prompt|forbidden)["']/.test(rule));
}

// Codex solo parte en órdenes, para aplicar sus reglas, un texto simple: palabras y comillas literales unidas por ; && ||.
// Con redirecciones, tuberías, variables, otra terminal u otras líneas, la regla no la ve. Devuelve las órdenes, o ninguna.
function simpleOrders(command) {
  const bare = command
    .trim()
    .replace(/'[^']*'|"(?:[^"$`\\]|\\[^"$`])*"/g, "Q")
    .replace(/&&|\|\|/g, ";");
  return /["'$`\\<>(){}#*?~@|&\r\n]/.test(bare) ? [] : bare.split(";").map((order) => order.trim());
}

// La solicitud sola y escrita tal cual, desde esta rama hacia la principal: solo opciones conocidas; cualquier otra pregunta.
const PR_VALUED = /^(--title|-t|--body|-b|--body-file|-F|--label|-l|--assignee|-a|--reviewer|-r|--milestone|-m|--project|-p|--template|-T|--head|-H|--base|-B)$/;
const PR_WORD = /[^\S\n]*((?:'[^']*'|"(?:[^"$`\\]|\\[^"$`])*"|[^\s'"$`\\<>(){}|&;#*?~[\]])+)/y;
function plainPr(code, branch) {
  const text = code
    .replace(/"\$\(cat\s*<<-?\s*(['"])[\w-]+\1\s*\)"/g, '""')
    .replace(/@'\s*$/, '""')
    .trim()
    .replace(/\s+2>&1$/, "");
  const words = [];
  PR_WORD.lastIndex = 0;
  while (PR_WORD.lastIndex < text.length) {
    const found = PR_WORD.exec(text);
    // En PowerShell, @algo reparte una variable en opciones.
    if (!found || (found[1].startsWith("@") && found[1] !== "@me")) return false;
    words.push(found[1].replace(/'([^']*)'|"((?:\\.|[^"\\])*)"/g, "$1$2"));
  }
  if (words.slice(0, 3).join(" ") !== "gh pr create") return false;
  for (let i = 3; i < words.length; i++) {
    const [, option = words[i], joined] = words[i].match(/^(--[\w-]+)=([\s\S]*)$/) || [];
    if (/^(--draft|-d)$/.test(option) && joined === undefined) continue;
    if (!PR_VALUED.test(option)) return false;
    const value = joined ?? words[++i];
    if (value === undefined) return false;
    if (/^(--head|-H)$/.test(option) && value !== branch) return false;
    if (/^(--base|-B)$/.test(option) && !isMain(value)) return false;
  }
  return true;
}

// Las opciones de un merge, sin las que llevan el texto del squash, y la solicitud que nombra, sin comillas.
const MERGE_VALUED = /^(--subject|-t|--body|-b|--body-file|-F|--author-email|-A|--match-head-commit)$/;
function mergeWords(code) {
  const text = code.split(/\s+merge(?=\s|$)/)[1] || "";
  const all = text.match(/(?:[^\s"';&|]|"(?:\\[\s\S]|[^"\\])*"|'[^']*')+|[;&|]/g) || [];
  const end = all.findIndex((word) => /^[;&|]$/.test(word));
  // Sin comillas, que la terminal quita: "--delete-branch" borra igual. El valor de una opción no es otra opción.
  const words = (end < 0 ? all : all.slice(0, end)).filter((word) => !/^\d*[<>]/.test(word)).map((word) => word.replace(/"((?:\\[\s\S]|[^"\\])*)"|'([^']*)'/g, "$1$2"));
  const own = words.filter((word, i) => !MERGE_VALUED.test(words[i - 1] || ""));
  return { flags: own.filter((word) => word.startsWith("-")), selector: own.find((word) => !word.startsWith("-")) };
}
// Lo que borra o reescribe: la forma larga, o su letra entre las cortas que van juntas, antes de la que ya lleva valor.
const mergeFlag = (flags, long, short) => flags.some((flag) => flag === long || (flag.startsWith(`${long}=`) && !/=false$/.test(flag)) || new RegExp(`^-[^-tbFAR=]*${short}`).test(flag));
// Las ramas de la solicitud que fusiona una línea, o null: por gh api, en otro repositorio, desde otra carpeta o, sin
// número, con algo delante que puede haber cambiado de rama, no se puede saber.
function mergeRefs(cwd, code, command) {
  // Con dos merges en una línea no se sabe qué borra cada uno.
  if ((code.match(/\bpr\s+merge\b/g) || []).length > 1) return null;
  const { selector } = mergeWords(code);
  if (VIA_API.test(code) || /\s(-[a-zA-Z]*R|--repo\b)/.test(code) || /\bGH_(REPO|HOST)\b/.test(command) || /(?:^|[\s;&|(])(cd|pushd|chdir|[sS]et-[lL]ocation)\s/.test(command)) return null;
  if (!selector && !/^\s*gh\s+pr\s+merge(?=\s|$)/.test(command)) return null;
  return flow.prRefs(cwd, selector);
}

// Lo que la persona aprueba con el diálogo, en una línea.
const APPROVES = {
  push: (branch, command, code, cwd) => {
    if (/\bpush\b[^;&|\n]*\s--(follow-)?tags\b/.test(code)) return say("el push de etiquetas al remoto", "the push of tags to the remote");
    const to = receipt.pushWhat(code);
    const names = (refs) => refs.map((ref) => (ref === "HEAD" ? branch : ref.replace(/^refs\/(heads|tags)\//, ""))).join(", ");
    const tags = (to ? [...to.to, ...to.drop] : []).filter((ref) => flow.isTag(cwd, ref.split(":")[0]));
    if (tags.length && tags.length === to.to.length + to.drop.length)
      return to.drop.length
        ? say(`borrar del remoto la etiqueta ${names(tags)}`, `deleting tag ${names(tags)} from the remote`)
        : say(`el push de la etiqueta ${names(tags)} al remoto`, `the push of tag ${names(tags)} to the remote`);
    if (to?.drop.length) {
      const also = to.to.length ? say(` y el push a ${names(to.to)}`, ` and the push to ${names(to.to)}`) : "";
      return say(`borrar del remoto la rama ${names(to.drop)}${also}`, `deleting branch ${names(to.drop)} from the remote${also}`);
    }
    if (!to || !branch) return say("el push al remoto", "the push to the remote");
    if (to.to.every((ref) => receipt.sameBranch(ref, branch))) return say(`el push de la rama ${branch} al remoto`, `the push of branch ${branch} to the remote`);
    const dest = names(to.to.map((ref) => ref.split(":").pop()));
    return say(`el push a la rama ${dest} del remoto (desde ${branch})`, `the push to the remote branch ${dest} (from ${branch})`);
  },
  commit: () =>
    say("el commit (no se distingue con certeza su mensaje del resto: lee la orden entera)", "the commit (its message cannot be told apart from the rest for certain: read the whole command)"),
  pr: () => say("abrir la solicitud de cambios", "opening the pull request"),
  merge: (branch, command) => {
    if (model && merges.length) return merges.join(say("; ", "; "));
    const drops = /--delete-branch\b|\s-d\b/.test(command);
    return say(
      `el merge: la solicitud entra en la rama principal${drops ? " y se borra su rama" : ""}`,
      `the merge: the pull request goes into the main branch${drops ? " and its branch is deleted" : ""}`,
    );
  },
};

// La aprobación: con las reglas del estándar cumplidas, la persona confirma cada orden que sube algo. El commit no sube nada
// y no se pregunta. Cuando no hay que preguntar, el filtro no responde nada (ADR 0021).
function approval(pending, asks, data, cwd, code, advice) {
  if (!pending.size && !asks.length) return;
  const command = String((data.tool_input || {}).command || "");
  if (data.permission_mode === "bypassPermissions")
    deny(
      [
        say(
          "Con los permisos saltados no hay diálogo que confirme. Cambia de modo de permisos (Shift+Tab) y pídelo otra vez, o ejecuta tú la orden en tu terminal.",
          "With permissions bypassed there is no dialog to confirm. Change the permission mode (Shift+Tab) and ask again, or run the command yourself in your terminal.",
        ),
        ...asks,
      ].join(" "),
    );
  // Codex manda turn_id en cada llamada; Claude Code, no.
  if (!data.turn_id) {
    const state = loadState(data.session_id);
    // La corrección de la CI, con sus límites, sube sin diálogo: es la única excepción del push.
    if (pending.size === 1 && pending.has("push") && !asks.length && !EXCEPTION_MARK.test(command) && flow.ciFix(projectRoot(cwd) || cwd, data.session_id, command)) return;
    // El push de este turno ya se aprobó incluyendo su solicitud: no se pregunta otra vez, y vale para una.
    if (pending.has("pr") && !pending.has("push") && state.push?.solo !== false && receipt.pushedNow(cwd, data, state.push) && plainPr(code, receipt.branchOf(cwd))) {
      pending.delete("pr");
      saveState(data.session_id, { ...state, push: undefined });
      if (!pending.size && !asks.length) return;
    }
    // La lista que la persona aprobó: ese merge, solo y sin cambios desde entonces, ya tiene su confirmación.
    if (pending.size === 1 && pending.has("merge") && !asks.length && state.batch?.granted) {
      const number = batch.numberOf(command);
      const covered = number !== null && batch.covers(cwd, state.batch.prs, number, mains, command);
      if (covered === true) return;
      if (covered) deny(covered);
    }
    let includes = "";
    const branch = pending.has("push") ? receipt.branchOf(cwd) : "";
    if (pending.has("push")) {
      const solo = !pending.has("pr");
      const target = receipt.turnOf(data) ? receipt.pushTarget(code) : null;
      saveState(data.session_id, {
        ...loadState(data.session_id),
        push: target ? { ...target, solo, turn: receipt.turnOf(data), id: data.tool_use_id, command } : undefined,
      });
      if (solo && target && branch && !isMain(branch) && receipt.sameBranch(target.ref, branch)) {
        const pr = flow.prState(cwd, branch);
        includes = pr.open
          ? say(`La solicitud #${pr.number} ya está abierta: esto la actualiza.`, `Pull request #${pr.number} is already open: this updates it.`)
          : say(
              "Incluye abrir después la solicitud de cambios, en este mismo turno, sin volver a preguntar.",
              "It includes opening the pull request afterwards, in this same turn, without asking again.",
            );
      }
    }
    const what = ACTIONS.filter(({ name }) => pending.has(name))
      .map(({ name }) => APPROVES[name](branch, command, code, cwd))
      .join(say(" y ", " and "));
    // Lo que cambia un entorno o publica una versión dice qué cambia.
    const ref = (receipt.pushWhat(code)?.to[0] || "").split(":").pop();
    const touched = pending.has("push") ? declared(ref && ref !== "HEAD" ? ref : branch) : undefined;
    const means = touched?.means ? say(`${touched.name} representa ${touched.means}.`, `${touched.name} stands for ${touched.means}.`) : "";
    ask([what && say(`Apruebas ${what}.`, `You approve ${what}.`), means, includes, ...asks].filter(Boolean).join(" "), advice);
  }
  const actions = ACTIONS.filter(({ name }) => pending.has(name));
  const rules = codexRules(cwd);
  const orders = simpleOrders(command);
  for (const { name, run } of actions) {
    const words = CODEX_RULES[name];
    if (!words)
      deny(
        say(
          'En Codex, escribe el commit en una orden aparte y sencilla (git commit -m "…"), sin comentarios, variables ni barras: así se distingue el mensaje del resto.',
          'In Codex, write the commit as a separate, simple command (git commit -m "…"), with no comments, variables or backslashes: that way the message can be told apart from the rest.',
        ),
      );
    const written = words.join(" ");
    if (!codexAsks(rules, words)) {
      deny(
        say(
          `En Codex la aprobación la piden las reglas de .codex/rules/ y falta una que pregunte por "${written}". Propón /aps:update.`,
          `In Codex the approval is requested by the rules in .codex/rules/, and one that asks for "${written}" is missing. Suggest /aps:update.`,
        ),
      );
    }
    // Cada vez que la orden hace la acción, tiene que ir escrita tal cual y en una orden simple.
    const plain = new RegExp(String.raw`^${words.join(String.raw`\s+`)}(?![\w-])`);
    const done = pending.get(name).reduce((total, line) => total + [...line.matchAll(new RegExp(run.source, "g"))].length, 0);
    if (orders.filter((order) => plain.test(order)).length < done) {
      deny(
        say(
          `Escribe la orden tal cual ("${written} …"), sola o unida con ; o &&, sin redirecciones, tuberías, variables ni otra terminal: así la regla de Codex la reconoce y pregunta.`,
          `Write the command as is ("${written} …"), alone or joined with ; or &&, with no redirections, pipes, variables or another shell: that way the Codex rule recognizes it and asks.`,
        ),
      );
    }
  }
}

// El README de la raíz (ADR 0020): la primera escritura de la sesión pasa y entrega sus reglas como nota, una vez (ADR 0028).
// Con un plan /aps: aprobado no actúa: la persona ya dijo que sí.
function readmeRules(step, changed, data, state, cwd, root, flag) {
  if (step || state.readme) return;
  if (!changed.some(({ file }) => path.relative(root, path.resolve(cwd, file)).toLowerCase() === "readme.md")) return;
  saveState(data.session_id, { ...state, readme: "entregado" });
  flag(
    "readme",
    say(
      "Reglas del README, para este cambio: 1) comprueba que aporta valor a quien lee (decidir, instalar o usar el proyecto); si no, deshazlo y dilo; ante la duda, no lo cambies. 2) Déjalo en su sección, corto, y revisa el README entero. 3) Muestra cómo queda. Reglas completas: docs/guidelines/readme-style.md.",
      "README rules, for this change: 1) check that it adds value for the reader (choosing, installing or using the project); if not, undo it and say so; when in doubt, leave it unchanged. 2) Keep it in its section and short, and review the whole README. 3) Show how it looks. Full rules: docs/guidelines/readme-style.md.",
    ),
  );
}

// Si el filtro falla con una orden que sube algo, no la deja pasar. Sin tiempo no llegó a leer la orden entera, así que
// no deja pasar ninguna: al final puede ir algo que no se deshace.
function unchecked(data, error) {
  const command = String((data.tool_input || {}).command || "");
  const timedOut = String(error?.message).startsWith("sin tiempo");
  if (!["Bash", "PowerShell"].includes(data.tool_name) || !(timedOut || ACTIONS.some((a) => a.run.test(command)))) return;
  if (!loadState(data.session_id).aps && !hasStandard(data.cwd || process.cwd())) return;
  const reason = say(
    "El filtro no pudo comprobar las reglas de esta orden (el error está en aps-hooks/errores.log).",
    "The filter could not check the rules for this command (the error is in aps-hooks/errores.log).",
  );
  if (data.turn_id || data.permission_mode === "bypassPermissions")
    deny(`${reason} ${say("Si la quieres hacer, ejecútala tú en tu terminal.", "If you want it done, run it yourself in your terminal.")}`);
  ask(`${reason} ${say("Revisa la orden antes de aceptar.", "Check the command before accepting.")}`);
}

// Los dos scripts que el filtro nombra al asistente.
const script = (name) => path.join(__dirname, "..", name).split(path.sep).join("/");
const ALLOW = script("allow-permanent.js");
const RECEIPT = script("test-receipt.js");
const BATCH = script("merge-batch.js");

// La orden sola, tal cual la da el filtro. Se compara el texto, sin resolver la ruta: una ruta con $(...) y ".." apunta al
// mismo archivo y ejecutaría lo de dentro.
function asksPermanent(command) {
  const given = command.trim().replace(/\\/g, "/");
  return [`node "${ALLOW}"`, `node '${ALLOW}'`, `node ${ALLOW}`].includes(given);
}

function permitted(data, state, cwd) {
  const root = projectRoot(cwd);
  const why = root ? layout.closed(root, () => mains) : null;
  if (!why || why.into) return;
  if (data.turn_id || /^(bypassPermissions|dontAsk)$/.test(data.permission_mode || ""))
    deny(
      say(
        `Aquí no hay diálogo que lo confirme. Si la persona quiere cambiar ${why.name} igualmente, lo hace por su cuenta.`,
        `There is no dialog here to confirm it. If the person wants to change ${why.name} anyway, they do it themselves.`,
      ),
    );
  const top = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd, encoding: "utf8" }).trim();
  saveState(data.session_id, { ...state, permit: { id: data.tool_use_id, branch: why.name, top } });
  ask(say(`Apruebas trabajar directamente en ${why.name}, solo para este pedido (git.md, Ramas).`, `You approve working directly on ${why.name}, for this request only (git.md, Branches).`));
}

// Los números de "node …/merge-batch.js 12 14", en el orden en que se fusionan, o null. Como con asksPermanent, se
// compara el texto de la ruta, sin resolverla.
function batchOf(command) {
  const [, start, list] =
    command
      .trim()
      .replace(/\\/g, "/")
      .match(/^(.*merge-batch\.js["']?)((?: +\d{1,7}){1,20})$/) || [];
  return [`node "${BATCH}"`, `node '${BATCH}'`, `node ${BATCH}`].includes(start) ? [...new Set(list.trim().split(/ +/).map(Number))] : null;
}

function askBatch(data, state, cwd, numbers) {
  const root = projectRoot(cwd);
  if (!root) return;
  if (data.turn_id || /^(bypassPermissions|dontAsk)$/.test(data.permission_mode || ""))
    deny(
      say(
        "Aquí no hay diálogo que confirme la lista: cada merge lo aprueba o lo ejecuta la persona por separado.",
        "There is no dialog here to confirm the list: the person approves or runs each merge on its own.",
      ),
    );
  const model = layout.model(root, mains);
  const found = batch.plan(cwd, numbers, mains, (name) => mains.includes(name) || Boolean(layout.find(model, name)));
  if (found.problems) deny(`${say("La lista no está lista; quita o arregla", "The list is not ready; remove or fix")}: ${found.problems.join("; ")}.`);
  saveState(data.session_id, { ...state, batch: { id: data.tool_use_id, prs: found.prs } });
  const list = found.prs.map((pr) => `#${pr.number} ${pr.title} (${pr.head})`).join("; ");
  ask(
    say(
      `Apruebas fusionar una por una, con squash en la principal y borrando su rama, en este orden: ${list}. Vale hasta tu próximo mensaje; si una cambia, se vuelve a preguntar.`,
      `You approve merging one by one, squashed into the main branch and deleting its branch, in this order: ${list}. It lasts until your next message; if one changes, you are asked again.`,
    ),
  );
}

function check(data) {
  const started = Date.now();
  const cwd = data.cwd || process.cwd();
  const state = loadState(data.session_id);
  // Las órdenes corren en cwd; las reglas y los documentos del proyecto se leen desde su raíz.
  const project = projectRoot(cwd);
  const root = project || cwd;
  useLanguage({ dir: root, prompt: state.prompt });
  const step = state.aps ? state.step || "plan" : null;
  if (!step && !project) return;
  mains = receipt.mainBranches(cwd);

  const tool = data.tool_name;
  const args = data.tool_input || {};
  const command = tool === "Bash" || tool === "PowerShell" ? String(args.command || "") : null;
  const changed = edits(data);
  model = command !== null && /\b(git|gh)\b/i.test(command) ? layout.model(root, mains) : null;

  if (step === "plan" || step === "lectura" || step === "issues") {
    const why =
      step === "plan"
        ? say(
            "Primero se muestra el plan y se pregunta una vez: hasta que la persona responda que sí, no se cambia nada (Flujo, en rules.md).",
            "The plan is shown first and the question is asked once: until the person says yes, nothing is changed (Flow, in rules.md).",
          )
        : say("Este comando solo lee: no cambia ningún archivo ni Git.", "This command only reads: it changes no file and nothing in Git.") +
          (commandOf(state.aps).issues
            ? say(" Con la aprobación de la persona, /aps:audit solo abre los issues que ofreció.", " With the person's approval, /aps:audit only opens the issues it offered.")
            : "");
    const allowed = (s) => step === "issues" && /^gh\s+(issue\s+create|label\s+create)\b/.test(s);
    const secret = command !== null && commandOf(state.aps).reserved && secretCommand(command, cwd, tool === "PowerShell");
    if (secret) deny(secret);
    // Leer no cambia nada, y en la carpeta temporal se puede escribir: allí van las descargas.
    if (command === null || /^\*\*\* Begin Patch/m.test(command)) {
      if (changed.some(({ file }) => !inTemp(path.resolve(cwd, file), root))) deny(why);
      return;
    }
    const rest = withoutHeredocs(command);
    const changes = (order) => (CHANGES.test(order.text) || shellWrites(order.text).length > 0) && !/^[\w.-]+\s+--(help|version)$/.test(order.text) && !allowed(order.text) && !onlyTemp(order, root);
    if (walk(PIPED.test(rest) ? rest.replace(/["']/g, " ") : inert(bare(rest)), cwd).some(changes)) deny(why);
    return;
  }

  // Saltar una regla lo decide la persona en el diálogo, no una frase (SEVERITY, arriba).
  // La persona pidió trabajar en la permanente: lo confirma ella, en su diálogo, y vale para este pedido.
  if (command !== null && asksPermanent(command)) return permitted(data, state, cwd);
  const listed = command !== null && batchOf(command);
  if (listed) return askBatch(data, state, cwd, listed);
  const asks = [];
  // Lo que no detiene nada llega al asistente como nota (ADR 0021).
  const notes = [];
  let executed = "";
  const confirm = (reason) => {
    if (data.turn_id)
      deny(
        reason +
          say(
            " En Codex un filtro no puede preguntar: si la persona quiere hacerlo igualmente, lo hace por su cuenta.",
            " In Codex a filter cannot ask: if the person wants to do it anyway, they do it themselves.",
          ),
      );
    asks.push(reason);
  };
  const dialog = !data.turn_id && data.permission_mode !== "bypassPermissions";
  const unless = (reason) => {
    if (!data.turn_id && command !== null && !EXCEPTION_MARK.test(command))
      deny(
        reason +
          say(
            ' Si la persona quiere saltar esta regla, repite la orden terminada en "# aps:exception": la aplicación le preguntará.',
            ' If the person wants to skip this rule, repeat the command ending in "# aps:exception": the application will ask them.',
          ),
      );
    // En el diálogo, la primera frase dice qué se aprueba.
    confirm(data.turn_id || /^(Apruebas|You approve)/.test(reason) ? reason : say("Apruebas saltarte una regla: ", "You approve skipping a rule: ") + reason);
  };
  const act = { block: unless, ask: confirm, note: (reason) => notes.push(reason) };
  const flag = (rule, reason) => act[SEVERITY[rule]](reason);

  // Git se consulta una vez por orden, aunque la orden traiga muchos commits.
  const once = (ask) => {
    const known = new Map();
    return (key) => (known.has(key) ? known : known.set(key, ask(key))).get(key);
  };
  const branch = once((dir) => receipt.branchOf(dir || cwd));
  // Dónde puede correr la última orden de un trozo, la más probable primero: tras sus cd, con los -C del propio git y con
  // la carpeta de Git que nombre (--git-dir, GIT_DIR).
  const dirsAt = (prefix, match, others = []) => {
    const last = walk(prefix, cwd).pop();
    let dirs = [last?.dir || cwd, ...(last?.also || []), ...others];
    for (const option of match.matchAll(/\s-C\s+((?:[^\s'"]|'[^']*'|"[^"]*")+)/g)) dirs = dirs.map((dir) => resolvePath(dir, option[1]) || cwd);
    for (const named of `${prefix} ${match}`.matchAll(/(?:--git-dir(?:=|\s+)|\bGIT_DIR=)((?:[^\s'";&|]|'[^']*'|"[^"]*")+)/g))
      dirs.push(...dirs.map((dir) => resolvePath(dir, named[1])).filter((dir) => dir && fs.existsSync(dir)));
    return dirs.map((dir) => (path.relative(dir, cwd) ? dir : cwd));
  };

  const gitIn = (folder, ...args) => {
    try {
      return execFileSync("git", args, { cwd: folder, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).replace(/\r?\n$/, "");
    } catch {
      return null;
    }
  };
  // El repositorio de una carpeta, el mismo en todas sus copias (worktrees); de la que aún no existe, el de la más cercana.
  const repoOf = once((dir) => {
    let at = dir;
    while (!fs.existsSync(at) && at !== path.dirname(at)) at = path.dirname(at);
    const common = gitIn(at, "rev-parse", "--git-common-dir");
    return common === null ? null : real(path.resolve(at, common));
  });
  // ¿Un commit en esa carpeta queda fuera de lo que rige el estándar? En otro repositorio sin él; o fuera de todo
  // repositorio, si la orden crea uno nuevo y nada en ella saca otra copia de este ni apunta a él.
  // Con un cambio de carpeta que no se sigue, no se sabe dónde corre el commit: las reglas de la sesión rigen además.
  const untracked = /\b(?:push-location|pop-location|popd|builtin|command|source|eval)\b|(?:^|[;&|\n])[^\S\n]*\.\s/i.test(String(command || "").replace(/"[^"]*"|'[^']*'/g, "Q"));
  const foreign = (dir) => {
    const repo = repoOf(dir);
    if (repo === null) return /\bgit\s+(?:init|clone)\b/.test(command) && !/\bworktree\b|\bln\b|mklink|SymbolicLink|Junction|GIT_DIR|git-dir/i.test(command);
    return repo !== repoOf(root) && !hasStandard(dir);
  };

  // Las ramas del repositorio, en una sola consulta. Si no se pueden leer, cualquiera puede existir.
  const branches = once(() => {
    try {
      const out = execFileSync("git", ["for-each-ref", "--format=%(refname)", "refs/heads"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      return out.split(/\r?\n/).map((ref) => ref.replace("refs/heads/", ""));
    } catch {
      return null;
    }
  });
  // ¿Fallaría crear esta rama? Existe ya, o su nombre choca con otra: fix y fix/login-roto no caben a la vez.
  const exists = (name) => {
    const all = branches();
    const [low, lows] = [name.toLowerCase(), (all || []).map((other) => other.toLowerCase())];
    return !all || lows.some((other) => other === low || other.startsWith(`${low}/`) || low.startsWith(`${other}/`));
  };
  // La rama en la que estará la orden: la que acaba de crear o, si no se sabe, la actual.
  const reached = (move) => (move && (move.sure || (move.apart && !exists(move.to))) ? move.to : null);

  // Una orden partida con \\ o con ` al final de la línea es una sola.
  const joined = (text) => text.replace(/[\\`]\r?\n/g, " ");
  // Git da las rutas desde la raíz; las de "git add" se escriben desde la carpeta de la orden. En una que no existe, Git no
  // responde y quedan solo las escritas.
  const committed = once((all) => {
    const tracked = receipt.commitFiles(root, "", all);
    const added = receipt.commitFiles(path.join(DIR, "sin-git"), command, false);
    return [...new Set([...tracked, ...added.map((file) => path.relative(root, path.resolve(cwd, file)).split(path.sep).join("/") || file)])];
  });
  const missing = once((dir) => receipt.missing(dir));
  // El texto del mensaje de un commit o de una solicitud: -m o --body, aunque ocupe varias líneas, un heredoc, o el archivo
  // de -F o --body-file, también si lo crea la misma orden. Llega desde la acción hasta la siguiente.
  const messageText = (segment, next) => {
    const whole = command.includes(segment) ? command : joined(command);
    const start = whole.indexOf(segment);
    const stop = next ? whole.indexOf(next, start + segment.length) : -1;
    // Desde la acción: el -m de otra orden de la línea (git stash push -m "wip" && git commit …) no es su mensaje.
    const from = Math.max(0, segment.search(ACTED));
    const { rest, found } = heredocs(start < 0 ? segment.slice(from) : whole.slice(start + from, stop < 0 ? undefined : stop));
    const parts = [];
    // En gh, -t y -b son el título y el cuerpo; en git commit, -t es un archivo de plantilla.
    const short = ACTIONS[0].run.test(segment) ? "" : String.raw`\s-[bt]\s+|`;
    for (const m of rest.matchAll(new RegExp(String.raw`(?:\s-[a-zA-Z]{0,8}m\s*|${short}(?:--message|--body|--title|--subject)(?:\s+|=))(?:"((?:\\[\s\S]|[^"\\])*)"|\$?'([^']*)')`, "g"))) {
      if (!/^\$\(cat\s*<</.test(m[1] || "")) parts.push(m[2] ?? m[1].replace(/\\(["$`\\])/g, "$1"));
    }
    for (const { line, body } of found) if (!/(?<!<)>/.test(line)) parts.push(body);
    const own = segment.slice(Math.max(0, segment.search(ACTIONS[0].run))).split(/[;&|]/, 1)[0];
    const bare = own.match(/\s-[a-zA-Z]{0,8}m\s*([^\s"'@$%(-]\S*)/);
    if (bare && !parts.length) parts.push(bare[1]);
    const fileArg = segment.match(/(?:-F|--file|--body-file)\s+("([^"]+)"|'([^']+)'|(\S+))/);
    const name = fileArg && (fileArg[2] || fileArg[3] || fileArg[4]);
    if (name && name !== "-") {
      const created = heredocs(command).found.find(({ line }) => new RegExp(`>\\s*["']?${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']?(?:\\s|$)`).test(line));
      try {
        parts.push(created ? created.body : fs.readFileSync(path.resolve(cwd, name), "utf8"));
      } catch {
        // Un archivo que no se puede leer no se comprueba.
      }
    }
    return parts.join("\n");
  };
  // El asunto de un commit, también el del squash y el título de la solicitud, que acaban siendo uno.
  const checkLength = (subject, rule = "subject-length") => {
    if (subject && subject.length >= 72)
      flag(rule, say(`El asunto tiene ${subject.length} caracteres; deben ser menos de 72 (git.md, Commits).`, `The subject has ${subject.length} characters; it must be under 72 (git.md, Commits).`));
  };

  const planned = new Set((`${state.prevAssistant || ""}\n${state.prompt || ""}`.match(LINT_TOOLS) || []).map((t) => t.toLowerCase()));
  const toolOf = (name) =>
    /eslint|globals/.test(name)
      ? "eslint"
      : /biome/.test(name)
        ? "biome"
        : /php-cs-fixer/.test(name)
          ? "php-cs-fixer"
          : name
              .replace(/@[\w.^~-]+$/, "")
              .split("/")
              .pop();
  const plannedLint = (whole) => {
    // Sin su redirección: npm install -D prettier 2>&1
    const part = whole.replace(/\s\d*>>?\s*(?:&\d|[^\s&]+)/g, "");
    const install = part.match(LINT_INSTALL);
    if (install) {
      const packages = install[1].split(/\s+/).filter((a) => !a.startsWith("-"));
      return packages.length > 0 && packages.every((p) => LINT_PACKAGE.test(p) && planned.has(toolOf(p)));
    }
    const check = part.match(LINT_CHECK);
    if (!check || !planned.has(toolOf(check[1]))) return false;
    // Solo revisar: nada de arreglar ni reformatear el código.
    return !/--fix\b|--write\b|\s-w\b/.test(part) && (!/\bformat\b/.test(part) || /--(check|diff)\b/.test(part));
  };

  // Lo que la orden sube: se pregunta al final, cuando ya no queda ninguna regla que la bloquee.
  const pending = new Map();

  // Una vez por carpeta: preguntar a git por cada línea agotaría el tiempo.
  const closings = new Map();
  const closedAt = (dir) => {
    if (!closings.has(dir))
      closings.set(
        dir,
        layout.closed(dir, () => mains),
      );
    return closings.get(dir);
  };

  if (command) {
    // Cada línea entera, sin partir por ; ni &&: las opciones de git pueden llevar esos signos entre comillas.
    // Un heredoc que lee una terminal sí se ejecuta: bash <<'EOF' … EOF.
    const parts = heredocs(command);
    const run = parts.found.filter(({ line }) => READS.test(line)).map(({ body }) => `\n${body}`);
    const raw = parts.rest + run.join("");
    const whole = joined(raw);
    const segments = whole.split(/\n/).map((s) => s.trim());
    // Las mismas líneas, sin el texto de los mensajes: lo que se ejecuta.
    const shown = bare(command);
    const onlyShown = shown !== command && !ACTIONS.some((a) => a.run.test(shown));
    // Si nada se ejecuta como acción, los mensajes no se vacían: los demás bloqueos ven la orden entera.
    const lines = (onlyShown ? whole : withoutMessages(whole)).split(/\n/);
    const clear = clearCommit(command, tool === "PowerShell") && !run.length;
    // Lo que lee una terminal corre en otra: su cd no mueve a las demás órdenes.
    const elsewhere = run.length ? [cwd] : [];
    const unclear = !clear && /\bcommit\b/.test(command);
    executed = lines.join("\n");
    // Lo que va delante de un punto de la orden. Con lo más cercano basta, y así una línea enorme no agota el tiempo.
    const NEAR = 4000;
    const before = (index, text, at) => [...lines.slice(Math.max(0, index - 50), index), text.slice(Math.max(0, at - NEAR), at)].join("\n").slice(-NEAR);
    // ¿Quedó fuera de lo cercano algún cambio de rama? Entonces no se sabe en cuál se está.
    const far = (index, text, at) => {
      const parts = [...lines.slice(Math.max(0, index - 50), index), text.slice(0, at)];
      return parts.reduce((size, part) => size + part.length + 1, 0) > NEAR && parts.some((part) => part.includes("switch") || part.includes("checkout"));
    };
    if (lines.some((s) => ACTIONS.some((a) => a.run.test(s))) && AI_SIGNATURE.test(command)) {
      flag(
        "ai-signature",
        say(
          "Sin firmas de asistentes de IA en commits ni en solicitudes (Co-Authored-By de un modelo, Generated with…). Quítala y vuelve a intentarlo.",
          "No AI assistant signatures in commits or pull requests (a model's Co-Authored-By, Generated with…). Remove it and try again.",
        ),
      );
    }
    for (const [index, s] of segments.entries()) {
      if (overBudget(index, started)) throw new Error("sin tiempo: la orden tiene demasiadas líneas");
      const code = lines[index].trim();
      const packages = step ? [] : packagesOf(s);
      if (packages.length) {
        flag(
          "dependency",
          say(
            `${dialog ? "Apruebas añadir una dependencia" : "Añadir una dependencia la decide la persona"}: "${s}". ${dialog ? "Este diálogo es la única aprobación: d" : "D"}i para qué es y qué miraste${dialog ? ", sin pedir otro sí en el chat" : ""} (dependencies.md).`,
            `${dialog ? "You approve adding a dependency" : "The person decides about adding a dependency"}: "${s}". ${dialog ? "This dialog is the only approval: s" : "S"}ay what it is for and what you looked at${dialog ? ", without asking for another yes in the chat" : ""} (dependencies.md).`,
          ),
        );
      }
      if (
        step === "aplicar" &&
        withoutWritten(s)
          .split(/&&|\|\||;|\|/)
          .some((p) => PROJECT_RUN.test(p.trim()) && !plannedLint(p.trim()))
      ) {
        deny(
          say(
            `Mientras se aplica el estándar no se ejecuta nada del proyecto ni se instalan dependencias (regla 2). Propón "${s}" en el resumen, en Pendiente.`,
            `While the standard is being applied, nothing from the project is run and no dependencies are installed (rule 2). Propose "${s}" in the summary, under Pendiente.`,
          ),
        );
      }
      const move = s.match(/(?:^|[\s;&|(])git\s+mv\s+(?:-\S+\s+)*("[^"]+"|[^\s;&|]+)\s+("[^"]+"|[^\s;&|]+)/);
      if (move) {
        const target = move[2].replace(/"/g, "");
        if (ignored(cwd, target))
          flag(
            "moved-to-ignored",
            say(
              `Git ignora ${target}: el documento movido no se subiría. Ajusta antes la línea del .gitignore que lo cubre (git check-ignore -v ${target}).`,
              `Git ignores ${target}: the moved document would not be pushed. First adjust the .gitignore line that covers it (git check-ignore -v ${target}).`,
            ),
          );
      }
      if (/(?:^|[\s;&|(])git\s+add\s+(\.|-A|--all)(\s|$)/.test(s))
        flag(
          "add-all",
          say(
            "No se añade todo a ciegas (git.md, Commits): podría entrar lo que no debe. Añade cada archivo: git add <ruta> <ruta>.",
            "Never add everything blindly (git.md, Commits): something that should not go in might. Add each file: git add <path> <path>.",
          ),
        );
      const added = s.match(/(?:^|[\s;&|(])git\s+add\s+(.+)$/);
      if (added) {
        const secret = added[1]
          .split(/\s+/)
          .map((f) => f.replace(/^["']|["']$/g, ""))
          .find((f) => SECRET_FILE.test(f.replace(/\\/g, "/")));
        if (secret)
          flag(
            "add-secret",
            say(
              `${secret} tiene o puede tener secretos: no se sube nunca. Añádelo al .gitignore y sube solo su ejemplo (.env.example) sin valores (security.md).`,
              `${secret} has or may have secrets: it is never pushed. Add it to .gitignore and push only its example (.env.example) without values (security.md).`,
            ),
          );
      }
      // Cada rama que crea la línea: la segunda de "git switch -c fix/a && git switch -c fix/b" sale de la primera. Nadie
      // crea tantas en una línea: las que pasan del tope no se miran, y así una línea enorme no agota el tiempo.
      let seen = 0;
      // Con un commit cuyo mensaje no se distingue de la orden, se mira la línea entera.
      const literal = unclear ? s : code;
      for (const created of literal.matchAll(/(?:^|[\s;&|(])git\s+(?:switch\s+(?:-c|--create|-C)|checkout\s+-[bB]|branch)\s+(?!\d*[|&;<>()#])("[^"]+"|[^\s-][^\s|&;<>()]*)/g)) {
        if (++seen > 20) break;
        if (BACKUP.test(created[0])) continue;
        const name = created[1].replace(/"/g, "");
        const release = /^release\/\d+\.\d+$/.test(name);
        // La que el modelo del proyecto declara se permite con su nombre; el resto de reglas sigue igual.
        const listed = Boolean(declared(name));
        if (!listed && release && branchMode(root) !== "con versiones") {
          flag(
            "release-branch",
            say(
              `Las ramas release/X.Y solo existen con "Ramas: con versiones" en docs/preferences.md (git.md, Metodología). En desarrollo troncal se publica desde main con una etiqueta.`,
              `release/X.Y branches only exist with "Ramas: con versiones" in docs/preferences.md (git.md, Metodología). In trunk-based development, releases are published from main with a tag.`,
            ),
          );
        }
        if (!listed && /^(develop|hotfix\/)/.test(name)) {
          flag(
            "develop-branch",
            say(
              "El estándar usa desarrollo troncal, sin develop ni hotfix/ (git.md, Metodología): un arreglo urgente es una rama fix/ desde main.",
              "The standard uses trunk-based development, with no develop or hotfix/ (git.md, Metodología): an urgent fix is a fix/ branch from main.",
            ),
          );
        }
        const valid = listed || release || (new RegExp(`^(${BRANCH_TYPES})/[a-z0-9]+(-[a-z0-9]+){1,4}(-\\d+)?$`).test(name) && name.length < 50 && !EMPTY_WORDS.test(name.split("/")[1] || ""));
        if (!valid)
          flag(
            "branch-name",
            say(
              `La rama "${name}" no sigue git.md: <tipo>/<efecto-en-2-a-5-palabras>, en minúsculas y con guiones, menos de 50 caracteres y sin palabras vacías (wip, final, cambios). Renómbrala antes de subirla: git branch -m ${name} fix/<efecto-corto>.`,
              `The branch "${name}" does not follow git.md: <type>/<effect-in-2-to-5-words>, lowercase with hyphens, under 50 characters and without empty words (wip, final, tmp). Rename it before pushing: git branch -m ${name} fix/<short-effect>.`,
            ),
          );
        if (!listed && historyMode(root) === "por día" && !/^chore\/dia-\d{4}-\d{2}-\d{2}$/.test(name)) {
          const today = new Date().toISOString().slice(0, 10);
          flag(
            "daily-branch",
            say(
              `En este proyecto el historial es por día (docs/preferences.md): los cambios van en la rama del día, chore/dia-${today}, cada uno en su commit.`,
              `In this project the history is per day (docs/preferences.md): changes go on the day's branch, chore/dia-${today}, each in its own commit.`,
            ),
          );
        }
        const prefix = before(index, literal, created.index + 1) + created[0].slice(1);
        const moved = reached(movedTo(before(index, literal, created.index + 1)));
        const from =
          moved ||
          dirsAt(prefix, "")
            .map(branch)
            .find((name) => name && !isMain(name));
        const own = literal
          .slice(created.index + 1, created.index + NEAR)
          .replace(/\d*>>?\s*(?:&\d|[\w./-]+)/g, "")
          .split(/[;&|]/, 1)[0]
          // Una opción detrás del punto de partida no lo cambia.
          .replace(/\s(?:--no-track|--quiet|-q)(?=\s|$)/g, "");
        if (from && !isMain(from) && !new RegExp(String.raw`\s(?:origin\/)?(?:${mainPattern()})\s*$`).test(own)) {
          flag(
            "branch-base",
            say(
              `Las ramas salen de la rama principal actualizada (git.md, Ramas), y esta sale de ${from}. Si sirve al mismo propósito, basta seguir en ${from}; si se revisaría o desharía aparte, créala desde main.`,
              `Branches start from the up-to-date main branch (git.md, Ramas), and this one starts from ${from}. If it serves the same purpose, stay on ${from}; if it would be reviewed or reverted apart, create it from main.`,
            ),
          );
        }
      }
      // Un eval consume cupo o saldo: lo ejecuta la sesión principal y lo confirma la persona (testing.md, Evals).
      if (paid(literal)) {
        if (data.agent_id)
          deny(
            say(
              "Un eval lo ejecuta solo la sesión principal, nunca un subagente (testing.md, Evals). Devuelve qué habría que medir.",
              "Only the main session runs an eval, never a subagent (testing.md, Evals). Report back what would need measuring.",
            ),
          );
        flag(
          "eval",
          say(
            "Un eval consume el cupo del plan (con clave de API, se cobra): acepta solo si es necesario, la auditoría quedó limpia y cabe en el tope del cambio (testing.md, Evals).",
            "An eval spends money: accept only if it is needed, the audit came out clean and it fits the change's cap (testing.md, Evals).",
          ),
        );
      }
      const actions = onlyShown || searches(literal) ? [] : actionsOf(literal);
      if (!actions.length) continue;
      const has = (name) => actions.some((a) => a.name === name);
      if (step === "aplicar")
        deny(
          say(
            "Los comandos /aps: no hacen commits, push ni solicitudes de cambios (regla 4). Di en el resumen que revise los cambios con git status.",
            "The /aps: commands do not make commits, pushes or pull requests (rule 4). Say in the summary to review the changes with git status.",
          ),
        );
      for (const { name } of actions) if (name !== "commit" || !clear) pending.set(name, [...(pending.get(name) || []), literal]);
      if (literal.split(/[;&|]/).some((c) => ACTIONS[1].run.test(c) && /(--force\b|--force-with-lease|\s-[a-zA-Z]{0,5}f[a-zA-Z]{0,5}\b|\s\+[\w/])/.test(c)))
        flag(
          "force-push",
          say(
            "No se reescribe la historia publicada (git.md, Merge): push --force borra lo que hay en el remoto. Si la rama se quedó atrás: git pull --rebase y después git push.",
            "Published history is not rewritten (git.md, Merge): push --force deletes what is on the remote. If the branch is behind: git pull --rebase and then git push.",
          ),
        );
      if (/--no-veri(?:fy?)?(?![\w-])/.test(literal) || literal.split(/[;&|]/).some((c) => ACTIONS[0].run.test(c) && /\s-(?!u)[a-zA-Z]{0,8}n[a-zA-Z]{0,8}(\s|$)/.test(c)))
        flag(
          "no-verify",
          say(
            "No se saltan los hooks del repositorio: comprueban el código. Repite la orden sin --no-verify y arregla lo que marquen.",
            "The repository hooks are not skipped: they check the code. Repeat the command without --no-verify and fix what they report.",
          ),
        );
      const text = messageText(
        s,
        segments.slice(index + 1).find((other, i) => ACTIONS.some((a) => a.run.test(lines[index + 1 + i]))),
      );
      if (AI_SIGNATURE.test(text))
        flag("ai-signature", say("El mensaje lleva una firma de asistente de IA. Quítala y vuelve a intentarlo.", "The message carries an AI assistant signature. Remove it and try again."));
      // Por gh api no hay título ni plantilla que comprobar.
      if (has("pr") && !VIA_API.test(code)) {
        if (/--fill\b/.test(s))
          flag(
            "pr-fill",
            say(
              "La solicitud lleva el título en formato de commit y la plantilla del proyecto, no el texto automático (--fill).",
              "The pull request carries a commit-format title and the project template, not the automatic text (--fill).",
            ),
          );
        const title = (s.match(/\s(?:--title|-t)(?:\s+|=)("([^"]*)"|'([^']*)')/) || [])[2] ?? (s.match(/\s(?:--title|-t)(?:\s+|=)'([^']*)'/) || [])[1];
        if (!title || !COMMIT_FORMAT.test(title))
          flag(
            "pr-title",
            say(
              "El título de la solicitud es el asunto del commit principal: <tipo>(<ámbito>): <asunto> (git.md, Solicitudes de cambios).",
              "The pull request title is the subject of the main commit: <type>(<scope>): <subject> (git.md, Solicitudes de cambios).",
            ),
          );
        checkLength(title);
        const template = path.join(root, ".github", "pull_request_template.md");
        // Qué apartados no pueden faltar lo dice la propia plantilla, con la marca; los demás se omiten si no dicen nada.
        // Sin ninguna marca no se sabe: solo se avisa de una descripción que no sigue la plantilla en nada.
        const sections = (read(template) || "").split(/^(?=## )/m).filter((part) => part.startsWith("## "));
        const headingOf = (part) => part.split("\n", 1)[0].trim();
        const required = sections.filter((part) => part.includes(REQUIRED_SECTION)).map(headingOf);
        const all = sections.map(headingOf);
        const missing = required.length ? required.filter((h) => !text.includes(h)) : all.some((h) => text.includes(h)) ? [] : all;
        if (missing.length)
          flag(
            "pr-template",
            say(
              `La descripción sigue la plantilla del proyecto (.github/pull_request_template.md). Faltan: ${missing.join(", ")}.`,
              `The description follows the project template (.github/pull_request_template.md). Missing: ${missing.join(", ")}.`,
            ),
          );
      }
      // Con un modelo, qué ramas une la solicitud decide cómo se integra. Solo entre dos permanentes declaradas se conserva
      // la historia, y nunca se borra una permanente.
      const refs = has("merge") && model ? mergeRefs(cwd, code, command) : null;
      const keeps = Boolean(refs) && isMain(refs.head);
      // La rama de un fork no es de este proyecto: su solicitud no es una promoción.
      const promotes = Boolean(refs) && !refs.fork && Boolean(declared(refs.head)) && Boolean(declared(refs.base)) && refs.head !== refs.base;
      if (has("merge") && model) {
        if (!refs)
          flag(
            "merge-refs",
            say(
              "No pude leer de qué rama a qué rama va la solicitud, así que no sé si borraría una rama permanente. Indica su número y comprueba gh: gh pr view <número> --json headRefName,baseRefName.",
              "I could not read which branches the pull request joins, so I do not know whether it would delete a permanent branch. Give its number and check gh: gh pr view <number> --json headRefName,baseRefName.",
            ),
          );
        // Solo las opciones del merge, no las de otra orden de la línea.
        const { flags } = mergeWords(code);
        const drops = mergeFlag(flags, "--delete-branch", "d");
        const to = refs && declared(refs.base);
        const means = to?.means ? ` (${to.means})` : "";
        merges.push(
          refs
            ? say(
                `el merge: la solicitud de ${refs.head} entra en ${refs.base}${means}${drops ? " y se borra su rama" : ""}`,
                `the merge: the pull request from ${refs.head} goes into ${refs.base}${means}${drops ? " and its branch is deleted" : ""}`,
              )
            : say("el merge, sin saber en qué rama entra", "the merge, without knowing which branch it goes into"),
        );
        if (keeps && drops)
          flag(
            "merge-keeps-permanent",
            say(
              `${refs.head} es una rama permanente y no se borra: repite el merge sin --delete-branch (git.md, Modelo de ramas).`,
              `${refs.head} is a permanent branch and is not deleted: repeat the merge without --delete-branch (git.md, Branch model).`,
            ),
          );
        const squashes = mergeFlag(flags, "--squash", "s") || mergeFlag(flags, "--rebase", "r");
        if (promotes && (squashes || !mergeFlag(flags, "--merge", "m")))
          flag(
            "merge-history",
            say(
              "Entre dos ramas permanentes se conserva la historia: gh pr merge <número> --merge, sin --squash ni --rebase (git.md, Modelo de ramas).",
              "Between two permanent branches the history is kept: gh pr merge <number> --merge, without --squash or --rebase (git.md, Branch model).",
            ),
          );
      }
      if (has("merge") && !promotes) {
        if (!keeps && !/--delete-branch\b|\s-d\b/.test(s))
          flag("merge-delete-branch", say("La rama se borra al fusionar: añade --delete-branch (git.md, Merge).", "The branch is deleted on merge: add --delete-branch (git.md, Merge)."));
        if (!/--squash\b/.test(s))
          flag(
            "merge-squash",
            say('Siempre squash: gh pr merge <número> --squash --subject "<asunto>" (git.md, Merge).', 'Always squash: gh pr merge <number> --squash --subject "<subject>" (git.md, Merge).'),
          );
        const quoted = s.match(/\s(?:--subject|-t)(?:\s+|=)(?:"([^"]*)"|'([^']*)')/) || [];
        const subject = quoted[1] ?? quoted[2];
        if (!subject)
          flag(
            "merge-subject",
            say(
              "Escribe el asunto del squash con --subject, en formato de commit y sin el número de la solicitud (git.md, Merge).",
              "Write the squash subject with --subject, in commit format and without the pull request number (git.md, Merge).",
            ),
          );
        checkLength(subject, "squash-length");
        if (/\(#\d+\)\s*$/.test(subject))
          flag(
            "merge-subject",
            say("El asunto del squash va sin el número de la solicitud al final, (#42) (git.md, Merge).", "The squash subject goes without the pull request number at the end, (#42) (git.md, Merge)."),
          );
        if (!COMMIT_FORMAT.test(subject))
          flag("merge-subject", say(`El asunto "${subject}" no sigue Conventional Commits (git.md, Commits).`, `The subject "${subject}" does not follow Conventional Commits (git.md, Commits).`));
      }
      // Cada commit de la línea, en la rama en la que estará: el segundo de "… && git switch main && git commit" cae en main.
      const folders = new Set();
      // Los proyectos en los que puede caer algún commit; null, el de la sesión.
      const targets = new Set();
      const commits = has("commit") ? [...code.matchAll(new RegExp(ACTIONS[0].run.source, "g"))].slice(0, 20) : [];
      const lands = commits.flatMap((commit) => {
        const prefix = before(index, code, commit.index + 1);
        const [dir, ...also] = dirsAt(prefix + commit[0].slice(1), commit[0], elsewhere);
        if (untracked) also.push(cwd);
        const others = also.filter((folder) => !foreign(folder)).map(branch);
        for (const at of [dir, ...also]) if (!at || !foreign(at)) targets.add(at ? projectRoot(at) : null);
        if (foreign(dir)) return others;
        // En otra carpeta solo cuentan los cambios de rama hechos allí, después del cd.
        const since = dir === cwd ? prefix : /\s-C\s/.test(commit[0]) ? "" : prefix.split(/(?:^|[\s;&|])(?:cd|pushd|chdir|[sS]et-[lL]ocation)\s/).pop();
        const move = movedTo(since);
        if (!move) folders.add(dir);
        return reached(move) || [move && isMain(move.to) ? move.to : !move && far(index, code, commit.index + 1) ? "main" : branch(dir), ...others];
      });
      // Si todos caen fuera, sus reglas no son las de este proyecto.
      if (has("commit") && (lands.length || !commits.length)) {
        // RDD: un commit con código pide el recibo de que las pruebas se ejecutaron con ese mismo código.
        const all = /\s-[a-zA-Z]*a[a-zA-Z]*(\s|$)|\s--all(\s|$)/.test(s);
        // En otro worktree o proyecto (cd … && git commit) cuentan sus archivos y su recibo, no los de la sesión.
        const elsewise = (dir) => Boolean(dir && path.relative(dir, root));
        const others = [...targets].filter(elsewise);
        const here = !others.length || [...targets].some((dir) => !elsewise(dir));
        const pending = [...(here && committed(all).some(receipt.isCode) ? [root] : []), ...others.filter((dir) => receipt.commitFiles(dir, command, all).some(receipt.isCode))];
        if (pending.length) {
          const untested = [...new Set(pending.flatMap((dir) => missing(dir)))];
          if (receipt.unknownTestRow(root))
            flag(
              "test-row",
              say(
                'AGENTS.md no tiene una fila de pruebas que el filtro reconozca, así que no comprueba que pasaron. Ejecútalas antes de cerrar y nombra esa fila "Probar" (rules.md, Recibo de pruebas).',
                'AGENTS.md has no test row the filter recognizes (fila de pruebas), so it does not check that they passed. Run them before closing and name that row "Test" (rules.md, Test receipt).',
              ),
            );
          if (untested.length) {
            flag(
              "test-receipt",
              say(
                `Faltan las pruebas con este código: ejecuta ${untested.map((c) => `"${c}"`).join(" y ")} en primer plano. Si tardan, en segundo plano node "${RECEIPT}"; espera su resultado y vuelve a intentarlo (rules.md, Recibo de pruebas).`,
                `The tests with this code are missing: run ${untested.map((c) => `"${c}"`).join(" and ")} in the foreground. If they are slow, run node "${RECEIPT}" in the background, wait for its result and try again (rules.md, Test receipt).`,
              ),
            );
          }
        }
        const current = lands.find(isMain) || lands[0] || branch(cwd);
        if (isMain(current))
          flag(
            "commit-on-permanent",
            say(
              `Estás en ${current}. Todo cambio empieza en su rama: crea una (git switch -c <tipo>/<descripción>) y haz el commit allí.`,
              `You are on ${current}. Every change starts on its own branch: create one (git switch -c <type>/<description>) and commit there.`,
            ),
          );
        const merged = !isMain(current) && [...folders].map(closedAt).find((why) => why?.into && why.name === current);
        if (merged)
          flag(
            "commit-on-merged",
            say(
              `La rama ${current} ya se integró en ${merged.into}: el trabajo nuevo empieza en otra rama. Créala (git switch -c <tipo>/<efecto>) y haz el commit allí.`,
              `Branch ${current} is already merged into ${merged.into}: new work starts on another branch. Create it (git switch -c <type>/<effect>) and commit there.`,
            ),
          );
        const subject = text.split("\n").find((l) => l.trim());
        if (subject && !/^Merge /.test(subject)) {
          if (/^release\//.test(current) && !/^fix(\(|!?:)/.test(subject)) {
            flag(
              "release-only-fix",
              say(
                `En ${current} solo entran arreglos (fix), copiados de main con git cherry-pick (git.md, Metodología).`,
                `Only fixes (fix) go into ${current}, copied from main with git cherry-pick (git.md, Metodología).`,
              ),
            );
          }
          if (!COMMIT_FORMAT.test(subject))
            flag(
              "subject-format",
              say(
                `El asunto "${subject}" no sigue Conventional Commits: <tipo>(<ámbito>): <asunto> (git.md, Commits). Corrígelo con git commit --amend antes de subirlo.`,
                `The subject "${subject}" does not follow Conventional Commits: <type>(<scope>): <subject> (git.md, Commits). Fix it with git commit --amend before pushing.`,
              ),
            );
          checkLength(subject);
          // TDD y ODD: un feat o un fix con código lleva su prueba en el mismo commit; un cambio solo de documentos no.
          if (/^(feat|fix)(\(|!?:)/.test(subject)) {
            const risk = riskOf(committed(/\s-[a-zA-Z]*a[a-zA-Z]*(\s|$)|\s--all(\s|$)/.test(s)));
            if (risk.code.length && !risk.tests.length) {
              flag(
                "missing-test",
                say(
                  `El commit cambia código (${risk.code.slice(0, 3).join(", ")}) sin ninguna prueba. Un cambio, con su prueba, escrita antes (testing.md, Ceremonia según el riesgo). Añádela antes de subirlo, o di en el cierre por qué no la lleva.`,
                  `The commit changes code (${risk.code.slice(0, 3).join(", ")}) without any test. Each change comes with its test, written first (testing.md, Ceremonia según el riesgo). Add it before pushing, or say in the summary why it has none.`,
                ),
              );
            }
          }
        }
      }
    }
  }

  // Lo que ejecuta otra terminal (bash -c "…") se mira sin sus comillas.
  const loosen = (text) => (PIPED.test(text) || EXECUTED.test(text) ? text.replace(/["']/g, " ") : text);
  // Una rama permanente del modelo no se borra ni se reescribe.
  if (command && /\b(git|gh)\b/i.test(command) && hasStandard(cwd)) {
    const list = (args) => {
      try {
        return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
          .split(/\r?\n/)
          .filter(Boolean);
      } catch {
        return [];
      }
    };
    const remotes = list(["remote"]);
    // Las ramas a las que se puede cambiar: las locales y las que un remoto tiene con ese nombre.
    const refs = list(["for-each-ref", "--format=%(refname)", "refs/heads", "refs/remotes"]);
    const known = new Set(refs.map((ref) => ref.replace(/^refs\/(heads|remotes\/[^/]+)\//, "")));
    const heads = new Set(refs.filter((ref) => ref.startsWith("refs/heads/")).map((ref) => ref.slice("refs/heads/".length)));
    const context = { remotes, all: (model || []).map((row) => row.name) };
    const text = inert(bare(executed));
    const hit = new Set(model ? layout.apiEndangered(text, isMain) : []);
    const work = new Map();
    // Las ramas en las que puede correr cada orden. La que no se puede saber cuenta como permanente.
    let on = [branch(cwd)];
    // Las de antes de un cambio de rama que puede no haber pasado. `hung`, si colgaba de && o ||: cuentan desde que la
    // cadena se corta. `weak`, si corría seguro: cuentan desde un || o un &, que corren también si falló.
    let hung = [];
    let weak = [];
    const permanent = (name) => name === layout.UNKNOWN || isMain(name);
    for (const order of flow.gitOrders(text, cwd, loosen)) {
      for (const sep of order.joins) {
        if (sep === "&&" || sep === "|") continue;
        on = [...new Set([...on, ...hung, ...(sep === "||" || sep === "&" ? weak : [])])];
        [hung, weak] = [[], []];
      }
      const same = order.dir && !path.relative(order.dir, cwd);
      const here = same ? on : [order.dir ? branch(order.dir) : layout.UNKNOWN];
      for (const current of here) {
        // Una ruta: está en disco o Git la tiene (quitar de lo preparado un borrado).
        const isPath = (word) => {
          const at = order.dir || cwd;
          const tracked = (...args) => {
            try {
              return execFileSync("git", [...args, "--", word], { cwd: at, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }) !== "";
            } catch {
              return false;
            }
          };
          return fs.existsSync(path.resolve(at, word)) || tracked("ls-files") || tracked("ls-tree", "--name-only", "HEAD");
        };
        // Sin modelo, la principal es la única permanente y solo se cuida de un reset que la mueva; en una rama que no se
        // puede saber, nada cambia.
        if (model || (order.sub === "reset" && current !== layout.UNKNOWN)) for (const name of layout.endangered(order, permanent, current, { ...context, isPath, trunk: !model })) hit.add(name);
        for (const name of layout.brings(order, current, remotes).filter(permanent)) work.set(name, order.sub);
      }
      // Un commit suelto o una ruta dejan la rama como está.
      const stays = (name, sub) => list(["rev-parse", "--verify", "-q", `${name}^{commit}`]).length > 0 || (sub === "checkout" && fs.existsSync(path.resolve(cwd, name)));
      if (same && ["switch", "checkout"].includes(order.sub)) {
        (["&&", "||"].includes(order.joins.at(-1)) ? hung : weak).push(...on);
        on = layout.switched(order, on, { exists: (name) => known.has(name), local: (name) => heads.has(name), stays });
      }
    }
    if (hit.size) {
      const names = [...hit].filter((name) => name !== layout.UNKNOWN).join(", ");
      flag(
        "permanent-branch",
        names
          ? say(
              `${names}: una rama permanente no se borra ni se reescribe. Haz el cambio en una rama de trabajo (git switch -c <tipo>/<efecto> <permanente>) y entra con su solicitud (git.md, Modelo de ramas).`,
              `${names}: a permanent branch is neither deleted nor rewritten. Make the change on a work branch (git switch -c <type>/<effect> <permanent>) and bring it in with a pull request (git.md, Branch model).`,
            )
          : say(
              "No se puede saber en qué rama correría, y podría reescribir una permanente. Cambia de rama en una orden aparte y repite esta (git.md, Modelo de ramas).",
              "The branch this would run on cannot be known, and it could rewrite a permanent one. Switch branches in a separate command and repeat this one (git.md, Branch model).",
            ),
      );
    }
    // Meter trabajo en una permanente sin solicitud no pasa solo: lo decide la persona.
    if (work.size) {
      const names = [...work.keys()].map((name) => (name === layout.UNKNOWN ? say("una rama que no se puede saber", "a branch that cannot be known") : name)).join(", ");
      const subs = [...new Set(work.values())].join(", ");
      flag(
        "bring-into-permanent",
        dialog
          ? say(
              `Apruebas meter trabajo en ${names} con git ${subs}, sin solicitud de cambios (git.md, Ramas).`,
              `You approve bringing work into ${names} with git ${subs}, without a pull request (git.md, Branches).`,
            )
          : say(
              `git ${subs} mete trabajo en ${names}, que es permanente: lo decide la persona. Deja el trabajo en su rama y entra con su solicitud (git.md, Ramas).`,
              `git ${subs} brings work into ${names}, a permanent branch: the person decides. Leave the work on its branch and bring it in with a pull request (git.md, Branches).`,
            ),
      );
    }
  }
  // Subir pide el trabajo confirmado y, si lleva código, probado.
  if (pending.has("push") && !step) {
    const ordered = flow.gitOrders(executed, cwd, loosen);
    const pushes = ordered.filter((order) => order.sub === "push");
    // Borrar ramas o subir solo etiquetas no lleva el trabajo de la rama.
    const sends = ({ args }) => {
      const refs = args.filter((arg) => !arg.startsWith("-")).slice(1);
      return !args.some((arg) => /^(--delete|-d)$/.test(arg)) && !(refs.length && refs.every((ref) => ref.startsWith(":"))) && !(args.includes("--tags") && !refs.length);
    };
    // Todos los push de la orden, una vez por carpeta y por lo confirmado antes de cada uno en ella. Si hay un push que no
    // se sabe leer, cuenta la carpeta de la sesión.
    const committedIn = new Map();
    const targets = new Map(pushes.length ? [] : [["", { at: cwd, all: null }]]);
    for (const order of ordered) {
      const at = order.dir || cwd;
      if (order.sub === "commit") committedIn.set(at, committedIn.get(at) || order.args.some((arg) => arg === "--all" || /^-[a-zA-Z]*a/.test(arg)));
      else if (order.sub === "push" && sends(order)) {
        const all = committedIn.has(at) ? committedIn.get(at) : null;
        targets.set(`${at}\0${all}`, { at, all });
      }
    }
    // Comprobar cada carpeta cuesta: con demasiadas, el filtro agotaría su tiempo y la orden pasaría sin revisar.
    if (targets.size > MAX_PUSHES) flag("push-count", say("Demasiados push en una orden para revisarlos: sube de uno en uno.", "Too many pushes in one command to check: push one at a time."));
    const started = Date.now();
    const untestedIn = new Map();
    for (const [index, { at, all }] of [...targets.values()].slice(0, MAX_PUSHES).entries()) {
      if (index && Date.now() - started >= PUSH_MS) throw new Error("sin tiempo: hay demasiado que revisar antes de este push");
      const included = new Set(all === null ? [] : committed(all));
      const left = flow.dirty(at).filter((file) => !included.has(file));
      if (left.length)
        flag(
          "push-dirty",
          say(
            `No se sube con cambios sin confirmar: ${left.slice(0, 8).join(", ")}${left.length > 8 ? "…" : ""}. Si son tuyos, confírmalos (git add <ruta> y git commit); si no, no los incluyas ni los borres: nómbralos, y la persona decide si sube sin ellos (git.md, Flujo).`,
            `Nothing is pushed with uncommitted changes: ${left.slice(0, 8).join(", ")}${left.length > 8 ? "…" : ""}. If they are yours, commit them (git add <path> and git commit); if not, neither include nor delete them: name them, and the person decides whether to push without them (git.md, Flujo).`,
          ),
        );
      // Un commit en la misma orden no sustituye al recibo: lo que ya está confirmado sube igual.
      if (!untestedIn.has(at)) untestedIn.set(at, flow.untested(projectRoot(at) || at));
      const untested = untestedIn.get(at);
      if (untested.length)
        flag(
          "push-untested",
          say(
            `No se sube código sin probar: ejecuta ${untested.map((c) => `"${c}"`).join(" y ")} en primer plano. Si tardan, en segundo plano node "${RECEIPT}"; espera su resultado y vuelve a intentarlo (rules.md, Recibo de pruebas).`,
            `Untested code is not pushed: run ${untested.map((c) => `"${c}"`).join(" and ")} in the foreground. If they are slow, run node "${RECEIPT}" in the background, wait for its result and try again (rules.md, Test receipt).`,
          ),
        );
    }
  }
  // Lo que no se puede deshacer lo decide la persona. En Codex pregunta su regla; sin ella, lo hace por su cuenta.
  if (command) {
    // Codex aplica cada regla a una orden suelta: cada una irreversible tiene que tener la suya.
    const loose = data.turn_id ? simpleOrders(command) : [];
    for (const { name, rule, words } of flow.irreversible(inert(bare(executed)), cwd, loosen)) {
      if (data.turn_id && rule && codexAsks(codexRules(cwd), rule) && rule.every((word, i) => words[i] === word)) {
        const at = loose.findIndex((order) => order.startsWith(rule.join(" ")));
        if (at >= 0) {
          loose.splice(at, 1);
          continue;
        }
      }
      flag(
        "irreversible",
        dialog
          ? say(`Apruebas "${name}": no se puede deshacer.`, `You approve "${name}": it cannot be undone.`)
          : say(`"${name}" no se puede deshacer y lo decide la persona.`, `"${name}" cannot be undone and the person decides.`),
      );
    }
  }

  // Nada se escribe en una rama permanente ni en una ya integrada: el trabajo empieza en su rama. Cuenta el repositorio de
  // cada archivo; fuera de uno con el estándar o en lo que Git ignora no estorba.
  const spots = new Map();
  const spot = (folder) => {
    if (!spots.has(folder)) {
      const [top, prefix] = (gitIn(folder, "rev-parse", "--show-toplevel", "--show-prefix") ?? "").split(/\r?\n/);
      const own = top ? projectRoot(folder) : null;
      const why = own ? layout.closed(own, receipt.mainBranches) : null;
      spots.set(folder, why && { ...why, top, prefix: prefix || "" });
    }
    return spots.get(folder);
  };
  // Lo que la persona aprobó en el diálogo de allow-permanent.js; el siguiente pedido lo olvida (prompt.js).
  const permit = state.permit?.granted ? state.permit : null;
  const way = (name) =>
    dialog
      ? say(
          ` Si la persona pidió expresamente cambiar ${name}, ejecuta sola esta orden y lo confirma en un diálogo: node "${ALLOW}".`,
          ` If the person expressly asked to change ${name}, run this command on its own and they confirm it in a dialog: node "${ALLOW}".`,
        )
      : "";
  const guard = ({ full, any, loss }) => {
    let folder = any ? full : path.dirname(full);
    while (!fs.existsSync(folder) && folder !== path.dirname(folder)) folder = path.dirname(folder);
    const why = spot(folder);
    if (!why || (permit && !why.into && permit.branch === why.name && permit.top === why.top)) return;
    if (!any) {
      const inside = why.prefix + path.relative(folder, full).split(path.sep).join("/");
      if (ignored(why.top, inside)) return;
      // Borrar o mover lo que Git no sigue no cambia la rama.
      if (loss && !gitIn(why.top, "ls-files", "--", inside)) return;
    }
    deny(
      why.into
        ? say(
            `La rama ${why.name} ya se integró en ${why.into}: el trabajo nuevo empieza en otra rama. Créala y sigue, sin preguntar a la persona (los cambios sin confirmar se conservan): git fetch y git switch -c <tipo>/<efecto> origin/${why.into}, o ${why.into} sin remoto (git.md, Ramas).`,
            `Branch ${why.name} is already merged into ${why.into}: new work starts on another branch. Create it and continue, without asking the person (uncommitted changes are kept): git fetch and git switch -c <type>/<effect> origin/${why.into}, or ${why.into} with no remote (git.md, Branches).`,
          )
        : say(
            `${why.name} es una rama permanente: no se trabaja en ella. Crea la rama del trabajo y sigue, sin preguntar a la persona (los cambios sin confirmar se conservan): git switch -c <tipo>/<efecto> (git.md, Ramas).`,
            `${why.name} is a permanent branch: no work is done on it. Create the branch for this work and continue, without asking the person (uncommitted changes are kept): git switch -c <type>/<effect> (git.md, Branches).`,
          ) + way(why.name),
    );
  };
  // Con una variable o un comodín no se sabe qué se escribe.
  const known = (file) => !/[$`*?%]/.test(file) && !/^nul$/i.test(file);
  if (command === null || /^\*\*\* Begin Patch/m.test(command)) {
    for (const { file } of changed) if (known(file)) guard({ full: path.resolve(cwd, file) });
  } else if (layout.MAY_WRITE.test(command)) {
    // Cada orden por separado: la rama a la que la línea cambió antes, unida con &&, es donde corre.
    let free = false;
    const branches = new Map();
    let seen = 0;
    const line = loosen(inert(bare(withoutHeredocs(command))));
    // Con comillas que no se saben emparejar, se mira todo.
    const paired = !TRICKY.test(line) && !quoteAfterHash(line);
    for (const order of walk(line, cwd, { made: true })) {
      if (overBudget(seen++, started)) throw new Error("sin tiempo: la orden tiene demasiadas líneas");
      const [go] = flow.gitOrders(order.text, order.dir || cwd);
      const words = flow.wordsOf(order.text);
      if (words[0] === "sudo") words.shift();
      if (!free) {
        const folders = go?.dir ? [go.dir] : order.dir ? [order.dir] : [cwd, ...order.also];
        const found = go ? layout.rewrites("git", go.args, go.sub) : words.length ? layout.rewrites(flow.nameOf(words[0]), words.slice(1)) : null;
        for (const folder of folders) {
          for (const { file } of shellWrites(paired ? unquotedRedirects(order.text) : order.text, folder)) if (known(file)) guard({ full: path.resolve(folder, file) });
          if (found?.any) guard({ full: folder, any: true });
          for (const file of found?.paths || []) if (known(file)) guard({ full: path.resolve(folder, file), loss: found.loss });
        }
      }
      if (go && ["switch", "checkout"].includes(go.sub)) {
        const exists = (name) => {
          const key = `${go.dir || cwd}\0${name}`;
          if (!branches.has(key)) branches.set(key, gitIn(go.dir || cwd, "rev-parse", "--verify", "-q", `refs/heads/${name}`) !== null);
          return branches.get(key);
        };
        // Crear una que ya existe falla y corta la línea: no hace falta preguntarlo.
        const to = layout.switched(go, [layout.UNKNOWN], { exists, local: () => false, stays: () => true });
        free = to.length === 1 && to[0] !== layout.UNKNOWN && !isMain(to[0]);
      }
      free &&= order.sep === "&&";
    }
  }
  for (const { file, content } of changed) {
    const rel = path.relative(root, path.resolve(cwd, file)).split(path.sep).join("/");
    // Las preferencias, del proyecto o personales, solo cambian con la aprobación de la persona (process.md, Preferencias).
    const personal = /[\\/]\.claude[\\/]CLAUDE\.md$|[\\/]\.codex[\\/]AGENTS\.md$/.test(path.resolve(cwd, file));
    if (personal || (rel === "docs/preferences.md" && fs.existsSync(path.join(root, rel)))) {
      flag(
        "preferences",
        say(
          dialog
            ? "Apruebas cambiar las preferencias. Este diálogo es la única aprobación: di qué anotas y dónde, sin pedir otro sí en el chat (process.md, Preferencias)."
            : "Las preferencias las cambia la persona: propón qué anotar y dónde (process.md, Preferencias).",
          dialog
            ? "You approve changing the preferences. This dialog is the only approval: say what you record and where, without asking for another yes in the chat (process.md, Preferences)."
            : "The person changes the preferences: propose what to record and where (process.md, Preferences).",
        ),
      );
    }
    if (rel.startsWith("..") || path.isAbsolute(rel)) continue;
    // Los casos de eval no son documentación: claude plugin eval los lee como .md.
    const evalCase = /^tests?\/evals\/.+\/(prompt|graders\/[^/]+)\.md$/i.test(rel);
    if (/^(src|app|lib|scripts|tests?)\/.+\.md$/i.test(rel) && !evalCase && !/(^|\/)(README|AGENTS|CLAUDE|CHANGELOG|SKILL)\.md$/i.test(rel) && !fs.existsSync(path.join(root, rel))) {
      flag(
        "doc-in-code",
        say(
          `La documentación va en docs/, no dentro del código: ${rel}. Busca su sitio en el mapa de AGENTS.md (Dónde va cada cosa).`,
          `Documentation goes in docs/, not inside the code: ${rel}. Find its place in the AGENTS.md map (Dónde va cada cosa).`,
        ),
      );
    }
    if (!rel.includes("/") && rel.toLowerCase().endsWith(".md") && !ROOT_DOCS.has(rel) && !fs.existsSync(path.join(root, rel))) {
      flag(
        "doc-in-root",
        say(
          `En la raíz solo van README.md, AGENTS.md, CLAUDE.md y CHANGELOG.md. ${rel} va en su sitio del mapa (docs/) o, si es un borrador, en la carpeta temporal del sistema.`,
          `Only README.md, AGENTS.md, CLAUDE.md and CHANGELOG.md go in the root. ${rel} goes in its place on the map (docs/) or, if it is a draft, in the system's temporary folder.`,
        ),
      );
    }
    const secret = content.match(SECRET_VALUE);
    if (secret && !ignored(root, rel)) {
      deny(
        say(
          `${rel} llevaría un valor con forma de secreto (${secret[0].slice(0, 8)}…) en un archivo que Git sube. Léelo de una variable de entorno y deja el valor en .env, que no se versiona (security.md).`,
          `${rel} would carry a value shaped like a secret (${secret[0].slice(0, 8)}…) in a file that Git pushes. Read it from an environment variable and leave the value in .env, which is not versioned (security.md).`,
        ),
      );
    }
    const config = Object.entries(LINT_CONFIG).some(([file_, name]) => path.basename(rel).startsWith(file_) && planned.has(name));
    if (step === "aplicar" && !config && !/^\.(claude|agents)\/skills\//.test(rel) && EXECUTABLE.test(rel)) {
      deny(
        say(
          `Mientras se aplica el estándar no se toca el código ni los archivos que se ejecutan (regla 2): ${rel}. Propón el cambio en el resumen, en Pendiente.`,
          `While the standard is being applied, the code and the files that are run are not touched (rule 2): ${rel}. Propose the change in the summary, under Pendiente.`,
        ),
      );
    }
  }
  readmeRules(step, changed, data, state, cwd, root, flag);
  const advice = notes.length ? `${say("Nota (no bloquea):", "Note (not blocking):")}\n- ${[...new Set(notes)].join("\n- ")}` : "";
  approval(pending, asks, data, cwd, executed, advice);
  if (advice) note(advice, "PreToolUse");
}

main(() => {
  const data = input();
  try {
    check(data);
  } catch (error) {
    logError(error);
    unchecked(data, error);
  }
});
