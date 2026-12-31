# Sync

> Translation of [sync.md](../sync.md). The Spanish version is the reference.

It keeps a project that already has the standard up to date, with no command and no plan. It is followed when the session start note, a rule in the project's `AGENTS.md` or the person in their own words asks for it. Paths are relative to the plugin root; read them with the file reading tool and, if you have none, with the terminal, only to read.

## When

- The project has `AGENTS.md` with the marks `<!-- agentic-project-standard:start -->` and `<!-- agentic-project-standard:end -->`. Without them nothing is done: if the person asked, `/aps:init` is suggested.
- It does not act in plan mode, inside an `/aps:` command, if the person asked for no edits, or from a subagent.

## Does

It only adds, and every change is undone with Git. There is no plan and no question: it is done in full in this same turn, after what the person asked for, without offering it or asking whether to finish it. Being a lot of work is no reason to ask.

| Change | How |
|---|---|
| A `.md` document the project should have is missing | From its template in `assets/templates/`, with what is in the code; what is unknown, `Por definir`. When it applies: [files.md](files.md#when-each-one-is-created), only that table and the marks of the template |
| `.gitignore` is missing | It is created from scratch; an existing one is not touched |
| An index row is missing | It is added, also to the reading map of `AGENTS.md` |
| A failure was not obvious or the person corrected something that should have been known | A lesson in `docs/lessons/`, with the format of its `README.md` |
| The person explicitly stated a project preference | A line in `docs/preferences.md`. Those in their personal instructions are theirs and are not copied into the project |
| The `AGENTS.md` block is from an older version | What is between the marks and its version are brought up to date |

- **Version:** the `Estándar:` line of the block is compared with the plugin's `VERSION` file. It never goes down: if the project's is newer, neither the block nor the version is touched, nothing is created from the templates and you say that the plugin has to be updated.
- **The team's content stays:** the project's values and the lines the team added or changed are kept. If it is unknown whose a line is (`git log -p AGENTS.md`), it is the team's. The version only goes up if the block ended up to date.

## Asks

None of this is done without a yes. The questions go together at the end and do not stop the rest:

- Delete, move, rename or overwrite the team's content.
- Create or touch code, tests, scripts or configuration that runs (`.github/workflows/`, release-please, Dependabot, Codex rules, `.env.example`), or run anything from the project.
- Install or update tools and dependencies.
- Change permissions, GitHub settings or labels, or anything outside the repository.
- Relax a rule or a protection, or contradict an existing line.
- Publish: push, open a pull request or merge.
- Choose what belongs to the person, such as the license, a contact or the reviewers.

## Branches

- **In parallel:** only one session raises the version, the one that received the session start note (the note reserves a lock) or the one the person names.
- **The version** goes in its own branch from an up-to-date main (`chore/estandar-<versión>`, or however the project names its branches). With unfinished work, in another worktree.
- **Documents that follow the code** go in that change's branch. The rest follows the project's branch rule: never on a permanent branch or an already merged one.
- **Before calling it done,** `node <raíz del plugin>/scripts/validate.js todo .`: only what fails in what was written here is fixed.
- **Local commit,** without asking and only with these files. A file with uncommitted changes from the person is not touched.

## Closing

A single line, with its status: what changed, in which branch and what is left for the person. Inside another task, it goes in that task's closing. If there was nothing to do or ask, nothing is said.

## Codex

Where hooks do not run (Codex on Windows) there is no session start note: the version and the missing documents are not brought up to date on their own, so ask for it with `$aps:update`. Documents that follow a change are still requested by `AGENTS.md`.
