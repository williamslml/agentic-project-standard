// Varias solicitudes listas con un solo diálogo (ADR 0029): qué entra en la lista y qué merge pasa sin preguntar.

const { test: declare } = require("node:test");
const mine = require("./helpers/shard")(__filename, 2);
const test = (...args) => mine() && declare(...args);
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const BATCH = path.join(ROOT, "scripts", "merge-batch.js").split(path.sep).join("/");
const temps = [];
process.on("exit", () => temps.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
const temp = (prefix) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temps.push(dir);
  return dir;
};

// Un gh de mentira: responde con las solicitudes del archivo APS_GH_PRS.
const GH = path.join(temp("aps-lote-gh-"), "gh.js");
fs.writeFileSync(
  GH,
  `const prs = JSON.parse(require("fs").readFileSync(process.env.APS_GH_PRS, "utf8"));
const [, , , action, number] = process.argv;
console.log(JSON.stringify(action === "view" ? prs.find((pr) => pr.number === Number(number)) : prs.filter((pr) => pr.state === "OPEN")));
`,
);

const git = (dir, ...args) =>
  execFileSync("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false", ...args], {
    cwd: dir,
    stdio: "pipe",
    encoding: "utf8",
  }).trim();
const commit = (dir, file, text) => {
  fs.writeFileSync(path.join(dir, file), text);
  git(dir, "add", file);
  git(dir, "commit", "-q", "-m", `docs: ${file}`);
  return git(dir, "rev-parse", "HEAD");
};

let sessions = 0;
// Un proyecto con remoto y dos solicitudes en verde, feat/uno y feat/dos, desde main.
function scene(more = {}) {
  const remote = temp("aps-lote-remoto-");
  git(remote, "init", "-q", "--bare", "-b", "main");
  const dir = temp("aps-lote-");
  git(dir, "init", "-q", "-b", "main");
  git(dir, "config", "user.name", "prueba");
  git(dir, "config", "user.email", "prueba@example.com");
  commit(dir, "AGENTS.md", "<!-- agentic-project-standard:start -->\nEstándar: agentic-project-standard 0.1.0\n<!-- agentic-project-standard:end -->\n");
  git(dir, "remote", "add", "origin", remote);
  git(dir, "push", "-q", "origin", "main");
  const prs = ["uno", "dos"].map((name, index) => {
    git(dir, "switch", "-q", "-c", `feat/${name}`, "main");
    const head = commit(dir, `${name}.txt`, `${name}\n`);
    git(dir, "push", "-q", "origin", `feat/${name}`);
    return {
      number: index + 1,
      title: `feat: ${name}`,
      headRefName: `feat/${name}`,
      headRefOid: head,
      baseRefName: "main",
      state: "OPEN",
      isDraft: false,
      isCrossRepository: false,
      statusCheckRollup: [{ conclusion: "SUCCESS" }],
    };
  });
  git(dir, "fetch", "-q", "origin");
  const file = path.join(temp("aps-lote-prs-"), "prs.json");
  const save = () => fs.writeFileSync(file, JSON.stringify(prs));
  save();
  const base = { session_id: `lote-${process.pid}-${++sessions}`, cwd: dir, ...more };
  const run = (hook, data) => {
    const out = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hooks", `${hook}.js`)], {
      input: JSON.stringify({ ...base, ...data }),
      encoding: "utf8",
      env: { ...process.env, APS_LANG: "es", APS_GH: GH, APS_GH_PRS: file },
    }).stdout;
    return out ? JSON.parse(out).hookSpecificOutput : null;
  };
  const bash = (command, id) => run("pre-tool", { tool_name: "Bash", tool_input: { command }, tool_use_id: id });
  const decide = (command) => bash(command, "m")?.permissionDecision || "allow";
  const approve = (list = "1 2") => {
    const answer = bash(`node "${BATCH}" ${list}`, "lista");
    run("post-tool", { tool_name: "Bash", tool_input: { command: `node "${BATCH}" ${list}` }, tool_response: {}, tool_use_id: "lista" });
    return answer;
  };
  return { dir, prs, save, run, bash, decide, approve };
}
const merge = (number, more = "") => `gh pr merge ${number} --squash --delete-branch --subject "feat: entrega ${number}"${more}`;
// El merge tal como pasa sin diálogo: atado al commit comprobado.
const pinned = (s, number) => merge(number, ` --match-head-commit ${s.prs[number - 1].headRefOid}`);
// La principal avanza con el squash de la primera, como hace el servicio.
function squashFirst({ dir, prs, save }) {
  git(dir, "switch", "-q", "main");
  git(dir, "merge", "-q", "--squash", "feat/uno");
  git(dir, "commit", "-q", "-m", "feat: uno");
  git(dir, "push", "-q", "origin", "main");
  prs[0].state = "MERGED";
  save();
}
function update({ dir, prs, save }) {
  git(dir, "switch", "-q", "feat/dos");
  git(dir, "merge", "-q", "--no-edit", "main");
  git(dir, "push", "-q", "origin", "feat/dos");
  prs[1].headRefOid = git(dir, "rev-parse", "HEAD");
  save();
}

test("lote: un diálogo nombra la lista en orden y sus merges pasan sin otro", () => {
  const s = scene();
  assert.equal(s.decide(merge(1)), "ask", "sin lista aprobada");
  const dialog = s.approve();
  assert.equal(dialog.permissionDecision, "ask");
  assert.match(dialog.permissionDecisionReason, /#1 feat: uno.*#2 feat: dos/);
  assert.equal(s.decide(merge(1)), "deny", "sin atar al commit");
  assert.equal(s.decide(pinned(s, 1)), "allow");
  squashFirst(s);
  assert.equal(s.decide(pinned(s, 2)), "deny", "todavía no está al día");
  update(s);
  assert.equal(s.decide(pinned(s, 2)), "allow");
});

test("lote: lo que cambia, no está en la lista o no va solo vuelve a preguntar o se detiene", () => {
  const s = scene();
  s.approve("1");
  assert.equal(s.decide(merge(2)), "ask", "fuera de la lista");
  assert.equal(s.decide(`${merge(1)} && ${merge(2)}`), "ask");
  assert.equal(s.decide(merge(1, " --admin")), "ask");
  assert.equal(s.decide(merge(1, " --auto")), "ask");
  assert.equal(s.decide('gh pr merge 1 --squash --delete-branch --subject "feat: $(git push)"'), "ask");
  // Lo que un lector de órdenes parte de una forma y la terminal de otra.
  for (const more of [
    ` # '\ntouch pwned\n# '`,
    ` -b $'a\\'' ; touch pwned ; : \\'`,
    " <(touch pwned)",
    `\\"; New-Item p1; echo "z"`,
    `\\" --admin -b "z"`,
    "\rNew-Item p3",
    " \u201d; New-Item p4; \u201d",
  ])
    assert.notEqual(s.decide(`${pinned(s, 1)}${more}`), "allow", JSON.stringify(more));
  s.prs[0].statusCheckRollup = [{ status: "IN_PROGRESS" }];
  s.save();
  assert.equal(s.decide(merge(1)), "deny", "CI sin terminar");
  s.prs[0].statusCheckRollup = [{ conclusion: "SUCCESS" }];
  git(s.dir, "switch", "-q", "feat/uno");
  s.prs[0].headRefOid = commit(s.dir, "extra.txt", "otro\n");
  s.save();
  assert.equal(s.decide(pinned(s, 1)), "ask", "cambió después del sí");
  // Un cambio solo de espacios también es un cambio.
  git(s.dir, "reset", "-q", "--hard", "HEAD~1");
  fs.writeFileSync(path.join(s.dir, "uno.txt"), "u no\n");
  git(s.dir, "commit", "-qam", "docs: espacio");
  s.prs[0].headRefOid = git(s.dir, "rev-parse", "HEAD");
  s.save();
  assert.equal(s.decide(pinned(s, 1)), "ask", "solo espacios");
  const hidden = `node $(git push --force origin HEAD:main)/../${path.relative(s.dir, BATCH).split(path.sep).join("/")} 1`;
  assert.notEqual(s.decide(hidden), "allow");
  assert.notEqual(s.decide(hidden), "ask");
});

test("lote: el sha solo cuenta como la única marca --match-head-commit", () => {
  const s = scene();
  s.approve("1");
  const sha = s.prs[0].headRefOid;
  const flag = ` --match-head-commit ${sha}`;
  const other = ` --match-head-commit ${"0".repeat(40)}`;
  for (const command of [
    `gh pr merge 1 --squash --delete-branch --subject "feat: ${sha}"`,
    merge(1, ` -b 'ver --match-head-commit ${sha}'`),
    merge(1, `${flag}${other}`),
    merge(1, `${other}${flag}`),
    merge(1, `${flag}${flag}`),
    merge(1, ` --match-head-commit ${sha}${"0".repeat(8)}`),
  ])
    assert.notEqual(s.decide(command), "allow", command);
  assert.equal(s.decide(merge(1, ` -b 'no uses --match-head-commit' --match-head-commit=${sha}`)), "allow");
});

test("lote: mover un cambio a otro bloque idéntico después del sí vuelve a preguntar", () => {
  const s = scene();
  const block = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const added = (at) => [...block, ...block].flatMap((line, i) => (i === at ? [line, "nueva"] : [line])).join("\n") + "\n";
  git(s.dir, "switch", "-q", "main");
  commit(s.dir, "bloques.txt", [...block, ...block].join("\n") + "\n");
  git(s.dir, "push", "-q", "origin", "main");
  git(s.dir, "switch", "-q", "feat/uno");
  git(s.dir, "merge", "-q", "--no-edit", "main");
  s.prs[0].headRefOid = commit(s.dir, "bloques.txt", added(3));
  s.save();
  git(s.dir, "fetch", "-q", "origin");
  s.approve("1");
  assert.equal(s.decide(pinned(s, 1)), "allow", "lo aprobado");
  git(s.dir, "reset", "-q", "--hard", "HEAD~1");
  s.prs[0].headRefOid = commit(s.dir, "bloques.txt", added(11));
  s.save();
  assert.equal(s.decide(pinned(s, 1)), "ask", "la línea cambió de bloque");
});

test("lote: sin el sí o con otro pedido no hay lista", () => {
  const s = scene();
  s.bash(`node "${BATCH}" 1 2`, "lista");
  assert.equal(s.decide(merge(1)), "ask", "el diálogo no se aceptó");
  s.approve();
  s.run("prompt", { prompt: "espera, revisa otra cosa" });
  assert.equal(s.decide(merge(1)), "ask");
});

test("lote: no entran la versión, un borrador, una CI en rojo ni donde no hay diálogo", () => {
  const s = scene();
  s.prs[0].headRefName = "release-please--branches--main";
  s.prs[1].isDraft = true;
  s.save();
  const answer = s.bash(`node "${BATCH}" 1 2 9`, "lista");
  assert.equal(answer.permissionDecision, "deny");
  assert.match(answer.permissionDecisionReason, /#1: publica una versión.*#2: es un borrador.*#9: no está abierta/);
  s.prs[1].isDraft = false;
  s.prs[1].statusCheckRollup = [];
  s.save();
  assert.match(s.bash(`node "${BATCH}" 2`, "lista").permissionDecisionReason, /CI no está en verde/);
  for (const more of [{ permission_mode: "bypassPermissions" }, { turn_id: "t1" }]) assert.equal(scene(more).decide(`node "${BATCH}" 1 2`), "deny", JSON.stringify(more));
});

test("lote: una referencia local movida, un reemplazo de Git u otra base no cuelan lo que no se aprobó", () => {
  // La comparación usa la punta que dice el remoto, no origin/main de esta copia.
  const local = scene();
  local.approve("1");
  git(local.dir, "switch", "-q", "-c", "tmp", "main");
  const extra = commit(local.dir, "extra.txt", "no aprobado\n");
  git(local.dir, "switch", "-q", "feat/uno");
  git(local.dir, "merge", "-q", "--no-edit", extra);
  git(local.dir, "push", "-q", "origin", "feat/uno");
  local.prs[0].headRefOid = git(local.dir, "rev-parse", "HEAD");
  local.save();
  git(local.dir, "update-ref", "refs/remotes/origin/main", extra);
  assert.equal(local.decide(pinned(local, 1)), "ask", "referencia local movida");

  const replaced = scene();
  replaced.approve("1");
  const approved = replaced.prs[0].headRefOid;
  git(replaced.dir, "switch", "-q", "feat/uno");
  const later = commit(replaced.dir, "extra.txt", "no aprobado\n");
  git(replaced.dir, "push", "-q", "origin", "feat/uno");
  replaced.prs[0].headRefOid = later;
  replaced.save();
  git(replaced.dir, "replace", later, approved);
  assert.equal(replaced.decide(pinned(replaced, 1)), "ask", "git replace");

  const moved = scene();
  git(moved.dir, "push", "-q", "origin", "main:master");
  git(moved.dir, "fetch", "-q", "origin");
  moved.approve("1");
  moved.prs[0].baseRefName = "master";
  moved.save();
  assert.equal(moved.decide(pinned(moved, 1)), "ask", "cambió de base");
});
