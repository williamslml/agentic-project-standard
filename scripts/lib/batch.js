// Varias solicitudes listas, un solo diálogo (ADR 0029). La aprobación vale para esa lista, en squash hacia la
// principal, hasta el siguiente pedido de la persona. Ante la duda, cada función responde lo que hace preguntar.

const { execFileSync } = require("node:child_process");
const flow = require("./flow");
const { split } = require("./hook");
const { say } = require("./language");

const WAIT_MS = 3000;
const FIELDS = "number,title,headRefName,headRefOid,baseRefName,state,isDraft,isCrossRepository,statusCheckRollup";
// El texto del squash va entre comillas simples o sin nada que la terminal ejecute.
const RUNS = /\$\(|`/;
const FLAGS = /^(--squash|-s|--delete-branch|-d|--subject(=.*)?|-t|--body(=.*)?|-b)$/;

const git = (dir, args, more = {}) => {
  try {
    return execFileSync("git", args, { cwd: dir, encoding: "utf8", stdio: ["pipe", "pipe", "ignore"], maxBuffer: 16 * 1024 * 1024, timeout: WAIT_MS, ...more }).trim();
  } catch {
    return null;
  }
};

// Los cambios propios de la solicitud frente a su base, sin números de línea: actualizarla con la principal no los
// cambia, y cualquier otro commit sí. null si no se puede saber.
function changes(dir, base, head) {
  const diff = git(dir, ["diff", "--binary", `origin/${base}...${head}`]);
  const id = diff ? git(dir, ["patch-id", "--stable"], { input: `${diff}\n` }) : null;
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
    const id = why ? null : changes(dir, pr.baseRefName, pr.headRefOid);
    if (!why && !id) why = say("no puedo comparar sus cambios: ejecuta git fetch", "I cannot compare its changes: run git fetch");
    if (why) problems.push(`#${number}: ${why}`);
    else prs.push({ number, title: pr.title, head: pr.headRefName, id });
  }
  return problems.length ? { problems } : { prs };
}

// La única forma que pasa sin diálogo: el merge solo, con su número y sin opciones que fuercen o aplacen.
function numberOf(command, words) {
  if (RUNS.test(command) || split(command.trim()).length !== 1 || !/^\s*gh\s+pr\s+merge\s+\d+(\s|$)/.test(command)) return null;
  const { flags, selector } = words(command);
  return flags.every((flag) => FLAGS.test(flag)) && /^\d+$/.test(selector || "") ? Number(selector) : null;
}

// ¿Cubre la lista aprobada este merge? true: sin diálogo. false: se pregunta como siempre. Un texto: aún no, y por qué.
function covers(dir, batch, number, mains) {
  const item = batch.find((other) => other.number === number);
  if (!item) return false;
  let pr;
  try {
    pr = flow.gh(dir, ["pr", "view", String(number), "--json", FIELDS]);
  } catch {
    return false;
  }
  if (pr.state !== "OPEN" || pr.isDraft || pr.headRefName !== item.head || !mains.includes(pr.baseRefName)) return false;
  if (!green(pr.statusCheckRollup)) return say(`La CI de #${number} no está en verde: espera o detén la tanda y dilo.`, `The CI of #${number} is not green: wait, or stop the batch and say so.`);
  const tip = (git(dir, ["ls-remote", "origin", `refs/heads/${pr.baseRefName}`]) || "").split(/\s/)[0];
  if (!tip) return false;
  if (git(dir, ["merge-base", "--is-ancestor", tip, pr.headRefOid]) === null)
    return say(
      `#${number} no está al día con ${pr.baseRefName}: gh pr update-branch ${number}, git fetch y espera su CI. Si hay conflicto que decida la persona, detén la tanda.`,
      `#${number} is not up to date with ${pr.baseRefName}: gh pr update-branch ${number}, git fetch and wait for its CI. If a conflict needs the person, stop the batch.`,
    );
  return changes(dir, pr.baseRefName, pr.headRefOid) === item.id;
}

module.exports = { plan, numberOf, covers };
