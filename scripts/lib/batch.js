// Varias solicitudes listas, un solo diálogo (ADR 0029). La aprobación vale para esa lista, en squash hacia la
// principal, hasta el siguiente pedido de la persona. Ante la duda, cada función responde lo que hace preguntar.

const { execFileSync } = require("node:child_process");
const flow = require("./flow");
const { say } = require("./language");

const WAIT_MS = 3000;
const FIELDS = "number,title,headRefName,headRefOid,baseRefName,state,isDraft,isCrossRepository,statusCheckRollup";
const git = (dir, args, more = {}) => {
  try {
    // Sin reemplazos: "git replace" haría comparar un commit distinto del que el servidor fusiona.
    return execFileSync("git", args, {
      cwd: dir,
      env: { ...process.env, GIT_NO_REPLACE_OBJECTS: "1" },
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
      maxBuffer: 16 * 1024 * 1024,
      timeout: WAIT_MS,
      ...more,
    }).trim();
  } catch {
    return null;
  }
};

// Los cambios propios de la solicitud frente a su base, sin números de línea y con sus espacios: actualizarla con la
// principal no los cambia, y cualquier otro commit sí. null si no se puede saber (--verbatim pide Git 2.39). La base es la
// punta que dice el remoto: origin/<rama> de esta copia se puede mover a mano.
const tipOf = (dir, branch) => (git(dir, ["ls-remote", "origin", `refs/heads/${branch}`]) || "").split(/\s/)[0];
function changes(dir, base, head) {
  const diff = git(dir, ["diff", "--binary", `${base}...${head}`]);
  const id = diff ? git(dir, ["patch-id", "--verbatim"], { input: `${diff}\n` }) : null;
  return id ? id.split(" ")[0] : null;
}

const green = (checks) => Array.isArray(checks) && checks.length > 0 && checks.every((check) => /^(SUCCESS|NEUTRAL|SKIPPED)$/i.test(check.conclusion || check.state || ""));

// Por qué una solicitud no entra en la lista, o null.
function unfit(pr, before, mains, isPermanent) {
  if (!pr) return say("no está abierta", "it is not open");
  if (pr.isDraft) return say("es un borrador", "it is a draft");
  if (pr.isCrossRepository) return say("viene de un fork", "it comes from a fork");
  if (/^release-please/.test(pr.headRefName)) return say("publica una versión y se aprueba aparte", "it releases a version and is approved on its own");
  if (isPermanent(pr.headRefName)) return say("su rama es permanente", "its branch is permanent");
  if (!mains.includes(pr.baseRefName) && !before.includes(pr.baseRefName))
    return say(`entra en ${pr.baseRefName}, que no es la principal ni una anterior de la lista`, `it goes into ${pr.baseRefName}, neither the main branch nor an earlier one in the list`);
  if (!green(pr.statusCheckRollup)) return say("su CI no está en verde", "its CI is not green");
  return null;
}

// La lista que se va a aprobar: { prs } o { problems }.
function plan(dir, numbers, mains, isPermanent) {
  let open;
  try {
    open = flow.gh(dir, ["pr", "list", "--state", "open", "--limit", "100", "--json", FIELDS]);
  } catch {
    return { problems: [say("no pude leer las solicitudes con gh", "I could not read the pull requests with gh")] };
  }
  const prs = [];
  const problems = [];
  for (const number of numbers) {
    const pr = open.find((other) => other.number === number);
    let why = unfit(
      pr,
      prs.map((other) => other.head),
      mains,
      isPermanent,
    );
    const tip = why ? null : tipOf(dir, pr.baseRefName);
    const id = tip ? changes(dir, tip, pr.headRefOid) : null;
    if (!why && !id) why = say("no puedo comparar sus cambios: ejecuta git fetch", "I cannot compare its changes: run git fetch");
    if (why) problems.push(`#${number}: ${why}`);
    else prs.push({ number, title: pr.title, head: pr.headRefName, base: pr.baseRefName, oid: pr.headRefOid, id });
  }
  return problems.length ? { problems } : { prs };
}

// patch-id no mira la posición: un cambio movido a otro bloque idéntico conserva el id. El árbol del head tiene que ser
// el de juntar lo aprobado con la base (merge-tree --write-tree pide Git 2.38).
function sameTree(dir, approved, base, head) {
  const merged = git(dir, ["merge-tree", "--write-tree", approved, base]);
  return Boolean(merged) && merged === git(dir, ["rev-parse", `${head}^{tree}`]);
}

// La única forma que pasa sin diálogo, casada entera: nada se parte ni se quita, porque lo que un lector de órdenes
// separa de una manera lo ejecuta la terminal de otra. El texto va sin nada que Bash o PowerShell interpreten, incluidas
// las comillas tipográficas, que PowerShell trata como comillas.
const TEXT = String.raw`(?:'[^'\r\n\u2018-\u201e]*'|"[^"\\\x60$\r\n\u2018-\u201e]*")`;
const OPTION = String.raw`(?:--squash|-s|--delete-branch|-d|(?:--subject|-t|--body|-b)(?: +|=)${TEXT}|--match-head-commit(?: +|=)[0-9a-f]{40,64})`;
const ALONE = new RegExp(String.raw`^gh pr merge (\d{1,7})(?: +${OPTION})* *$`);
const QUOTED = new RegExp(TEXT, "g");
// gh toma la última marca, y lo que va entre comillas es texto: exactamente una, fuera de ellas y con ese commit.
const pinnedTo = (command, oid) => {
  const marks = [...command.replace(QUOTED, "").matchAll(/--match-head-commit(?: +|=)([^ ]*)/g)];
  return marks.length === 1 && marks[0][1] === oid;
};
const numberOf = (command) => {
  const found = command.trim().match(ALONE);
  return found ? Number(found[1]) : null;
};

// ¿Cubre la lista aprobada este merge? true: sin diálogo. false: se pregunta como siempre. Un texto: aún no, y por qué.
function covers(dir, batch, number, mains, command) {
  const item = batch.find((other) => other.number === number);
  if (!item) return false;
  let pr;
  try {
    pr = flow.gh(dir, ["pr", "view", String(number), "--json", FIELDS]);
  } catch {
    return false;
  }
  if (pr.state !== "OPEN" || pr.isDraft || pr.headRefName !== item.head || !mains.includes(pr.baseRefName)) return false;
  // La que iba a una rama principal sigue yendo a esa; la apilada sobre otra pasa a la principal al fusionar la anterior.
  if (mains.includes(item.base) && pr.baseRefName !== item.base) return false;
  if (!green(pr.statusCheckRollup)) return say(`La CI de #${number} no está en verde: espera o detén la tanda y dilo.`, `The CI of #${number} is not green: wait, or stop the batch and say so.`);
  const tip = tipOf(dir, pr.baseRefName);
  if (!tip) return false;
  if (git(dir, ["merge-base", "--is-ancestor", tip, pr.headRefOid]) === null)
    return say(
      `#${number} no está al día con ${pr.baseRefName}: gh pr update-branch ${number}, git fetch y espera su CI. Si hay conflicto que decida la persona, detén la tanda.`,
      `#${number} is not up to date with ${pr.baseRefName}: gh pr update-branch ${number}, git fetch and wait for its CI. If a conflict needs the person, stop the batch.`,
    );
  if (changes(dir, tip, pr.headRefOid) !== item.id || !sameTree(dir, item.oid, tip, pr.headRefOid)) return false;
  // Sin esto, un push entre esta comprobación y el merge entraría sin que nadie lo viera.
  if (!pinnedTo(command.trim(), pr.headRefOid))
    return say(
      `Repite el merge de #${number} con --match-head-commit ${pr.headRefOid}: fusiona solo lo que se comprobó.`,
      `Repeat the merge of #${number} with --match-head-commit ${pr.headRefOid}: it merges only what was checked.`,
    );
  return true;
}

module.exports = { plan, numberOf, covers };
