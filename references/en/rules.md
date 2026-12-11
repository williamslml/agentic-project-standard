# Rules and detection

> Translation of [rules.md](../rules.md). The Spanish version is the reference.

Common to all `aps` actions. Paths are relative to the plugin root: the standard is in this folder, `references/`, and the templates in `assets/templates/`.

## Rules

1. **Nothing that already exists is ever deleted or overwritten.** What exists is left in place and reported. Existing `AGENTS.md`, `CLAUDE.md`, `.gitignore` and `.editorconfig` only receive what they are missing. There are two exceptions, always within the plan that is confirmed: the **README**, which is proposed for reorganization if it does not follow the standard ([files.md](files.md#existing-readme)), and **misplaced documents**, which are proposed to be moved to where they belong ([files.md](files.md#misplaced-documents)).
2. **The code is not touched, nothing in the project is run and no dependencies are added.** No tests, no package installation, no project scripts. Nor are executable files created or changed (`Makefile`, `Taskfile`, `scripts/`, the scripts in `package.json` or `pyproject.toml`): the command table uses the ones that already exist or the tool's direct command (`terraform fmt -recursive`). Whatever is missing (a linter, a script) is proposed in the summary with its command.
3. **Ask only once**, with the plan in view in the format of [Messages](#messages), and apply it in full.
4. **No commits or push.** Tools are installed, but only those in the confirmed plan, and always their latest published version ([tools.md](tools.md)).
5. **Nothing in the repository that is not in the map** of [structure.md](structure.md#repository-map). Downloads go to the system temporary folder and are deleted when done; if they cannot be deleted, say where they were left.
6. **Nothing made up:** the commands and rules written are the ones that exist in the project. What is not found stays `Por definir` and is reported.
7. **Names in standard English;** the content in the team's language (if there are no hints, the person's language).
8. **Direct:** read only what is needed to decide, without going over files twice.

## Flow

How the skill is used from start to finish, so the person always knows what is happening, what comes next and how to go back.

- **A single permission, before changing anything.** The analysis is done silently, the plan is shown and the question is asked once. Ask again only if, while applying, something appears that the plan did not show and that deletes, moves or publishes.
- **What was assumed, in view.** If detection is unsure (the profile, the main branch, whether a file is a draft), the plan says what was assumed and how to change it, instead of asking beforehand.
- **Progress while applying:** one line per block (`Step 2 of 3: tools…`), without listing each file.
- **Each step, checked:** when each block is done, the assistant runs `node <raíz del plugin>/scripts/validate.js todo .` and fixes what it lists before continuing. It belongs to the plugin, not to the project, so it does not break rule 2. In Claude Code, the plugin hooks (`hooks/hooks.json`) also act. In a project with the standard, always: they validate each document the standard governs as it is written, warn if Git would ignore it, do not allow loose documents in the root and apply the rules of [git.md](git.md) (approval, branch, commit format and no AI signatures). While an `/aps:` command runs, they also block touching code, running the project and uploading anything, and check the format of each message. In projects without the standard, outside the commands, they do nothing. Codex does not load those hooks, so there the per-step check is the only safety net.
- **Errors that help:** what happened, why and how to fix it, with the command ready to copy. If one part fails, continue with the rest and report it at the end.
- **It can always be undone:** since no commits are made, the summary reminds that `git status` shows each change and that `/aps:remove` (`$aps:remove` in Codex) removes the standard.
- **One next step:** the summary ends with the **Siguiente** block, a single concrete recommendation, such as reviewing the changes and making the commit, or running `/aps:audit`.
- **Running it twice is safe.** If the project already has the standard, `init` says so and proposes `/aps:update` instead of redoing it. If a run was cut off halfway, `update` completes what is missing.
- **Help when something does not fit.** If the command text is not understood or what it needs is missing, the five commands are shown, each with a sentence and an example, and nothing is done.

## Messages

Everything the skill replies (plans, summaries, the audit report, notices and errors) is written for someone who does not know the standard, and well formatted:

- Plain language, with no unexplained technical terms.
- Short blocks with a standard one-word title, in bold and in this order, only those that have something: **Documentos**, **Herramientas**, **GitHub**, **Avisos**, **Prioridades**, **Pendiente** and **Siguiente** (the titles are written in Spanish, as the skill replies). In the audit report, also the name of each area.
- Lists with one idea per line; no paragraph longer than three lines.
- File, folder and command names in backticks (`` `docs/` ``); the commands the person must run, in their own code block.
- A blank line between blocks and no filler: no greetings and no repeating what was already said.
- Tables only in the *detail* and in the audit report, with one-word column titles.

The plan and the summary also follow this structure:

**Plan:**

1. One line: `I am going to organize <project> like this:`.
2. Up to three blocks, only those that have something, in this order:
   - **Documents**, with the total in parentheses (`14 new, 2 improved, 1 moved`), which counts everything that appears in the *detail*, moves included, and two or three sentences on what is created, what is reordered and what is moved.
   - **Tools**, one per line: its name, a sentence on what it is for, where it lives (`only on your machine` or `in the project`) and what is done with it (`I install it`, `I update it from v5.2.0 to v5.3.3` or `it is already up to date`).
   - **GitHub**, with what it will do for the person (check each change, publish releases, keep dependencies up to date) and the settings it changes.
3. **Avisos**, what needs attention before starting: secret values in the code, files that are moved or reorganized, what was assumed and the permissions that will be requested.
4. A line with what is not done: `I do not touch your code, I do not run anything and I do not make commits.`
5. The question: `Shall I apply it? Answer yes, no or what you want to change. If you want to see the full list of files, type detail.`

**Detail:** if the person types *detail*, each file is shown with its action (created, completed, moved, reorganized, already exists) and each tool with its version, license and what it sends out. Then the question is asked again.

**Summary:** one line with the result (`I organized <project>.` or what was left half done), the same blocks in the past tense (`I created 14 documents…`) and **Pendiente**: what failed with its command to retry it, what is missing in the project with its command, the settings the person turns on and what was left `Por definir`. Then, `I made no commits: review the changes with git status, or remove them with /aps:remove.` and, at the end, **Siguiente**: a single recommendation.

## Detection

Read, without running anything: the manifests (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `*.csproj`, `composer.json`, `Gemfile`), the folder structure, the existing documents, the remote (`git remote -v`), the main branch and the last 20 commits.

| Trait | Signal |
|---|---|
| Profile | "How the profile is chosen" in [structure.md](structure.md); in a monorepo, one per package |
| API | HTTP routes declared with a framework |
| Interface | Code that runs in the browser, on mobile or on desktop |
| Database | Migrations, ORM models or a database client |
| Deployment | `Dockerfile`, `compose.yaml`, a deployment workflow or a deployment script |
| Secrets | Environment variables read in the code, and **values written in the code** that look like configuration or secrets (connection strings, keys, tokens, URLs with credentials). These are listed in the summary to move them to environment variables; the code is not changed |
| GitHub | The remote points to `github.com`. The main branch is GitHub's (`gh repo view --json defaultBranchRef`) or the remote's (`git symbolic-ref refs/remotes/origin/HEAD`), never the current branch |
| Public | The repository is public on GitHub (`gh repo view --json visibility`) |
| Team | More than one person in the commit history |
| Production | A deployment to a production environment, or the person says so |
| Code | The project's own code for the application, the API, the library or the interface (`src/`, `app/` or equivalent). Check scripts, configuration and documentation do not count |
| Modules | That code, in a language Archify analyzes (TypeScript, JavaScript, Python, Java, Go, Rust, C, C++), split into modules that import each other |
