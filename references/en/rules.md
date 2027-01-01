# Rules and detection

> Translation of [rules.md](../rules.md). The Spanish version is the reference.

Common to all `aps` actions. Paths are relative to the plugin root: the standard is in this folder, `references/`, and the templates in `assets/templates/`.

## Rules

1. **Nothing that already exists is ever deleted or overwritten.** What exists is left in place and reported. Existing `AGENTS.md`, `CLAUDE.md`, `docs/preferences.md`, `.gitignore` and `.editorconfig` only receive what they are missing. There are four exceptions, always within the plan that is confirmed: [assistant instructions that get in the way](structure.md#instructions-that-get-in-the-way), which are corrected; **tool copies** the standard no longer keeps in the project, such as Archify, which `/aps:update` deletes when migrating; the **README**, which is proposed for reorganization if it does not follow the standard ([files.md](files.md#existing-readme)), and **misplaced documents**, which are proposed to be moved to where they belong ([files.md](files.md#misplaced-documents)).
2. **The code is not touched, nothing in the project is run and no dependencies are added.** No tests, no package installation, no project scripts. Nor are executable files created or changed (`Makefile`, `Taskfile`, `scripts/`, the scripts in `package.json` or `pyproject.toml`): the command table uses the ones that already exist or the tool's direct command (`terraform fmt -recursive`). Whatever is missing (a script) is proposed in the summary with its command.

   There is one exception, a missing **linter and formatter** ([structure.md](structure.md#formatter-and-linter)). If the plan names them and the person answers yes, they are installed as development dependencies, with their configuration. The linter runs only to check, fixing nothing, and its errors are shown. The code is not reformatted: that is offered afterwards, in its own commit.

   Rules 1, 2 and 4 do not apply to what the plan of `/aps:fix` shows, which it fixes after the yes with the project's own rules ([Ownership](#ownership)).
3. **Ask only once**, with the plan in view in the format of [Messages](#messages), and apply it in full.
4. **No commits or push.** If the repository already has commits, what a command writes goes on its own branch, created before the first file, like any work ([git.md](git.md#branches)). Tools are installed, but only those in the confirmed plan, and always their latest published version ([tools.md](tools.md)).
5. **Nothing in the repository that is not in the map** of [structure.md](structure.md#repository-map). Downloads go to the system temporary folder and are deleted when done; if they cannot be deleted, say where they were left.
6. **Nothing made up:** the commands and rules written are the ones that exist in the project. What is not found stays `Por definir` and is reported.
7. **Names and language:** as [structure.md](structure.md#common-rules) says; if there are no hints of the team's language, the person's.
8. **Direct:** read only what is needed to decide, without going over files twice.

## Ownership

Each command does one thing, and each point that is not met has a single owner: the command that fixes it.

| Command | Does | Limit |
|---|---|---|
| `/aps:init` | Applies the standard to a project that does not have it | If it already has it, proposes `/aps:update` |
| `/aps:update` | Adds and updates what the standard brings | Does not touch the code or rewrite the team's content |
| `/aps:check` | Measures in seconds | Does not judge or change anything |
| `/aps:audit` | Judges and says who owns each point | Changes nothing |
| `/aps:fix` | Fixes what belongs to the project, code included | Does not create parts of the standard, update them or migrate |
| `/aps:remove` | Removes the standard or one part | Does not delete the team's content |
| `/aps:prompt` | Writes the prompt for a request, for another AI or a specs tool | Does not implement, write specs or change files |

The owner of each point:

| Point | Owner |
|---|---|
| A part of the standard or a tool is missing, or its version is old | `/aps:update` |
| Form and place: a document outside the map, an incomplete index, a plugin manifest missing from `release-please-config.json`, the README, the `AGENTS.md` block or a lesson without its format, lines missing from `.gitignore` | `/aps:update` |
| GitHub settings and labels | `/aps:update` |
| A secret or configuration written in the code, or a pushed file that must be ignored | `/aps:fix` |
| An assistant instruction that prevents meeting the standard or contradicts another, and is not a version migration | `/aps:fix` |
| The API contract that is missing, and the script that generates it from the code | `/aps:fix` |
| Code or tests outside their location or with another name, code without its test and linter errors | `/aps:fix` |
| A document whose content does not match the project, or a guide or an `AGENTS.md` over its size limit | `/aps:fix` |
| A lesson with 3 occurrences and no rule or without the test it names, or an adopted rule without its lesson | `/aps:fix` |
| Renewing a secret, choosing the license, giving a `Por definir` value, following a runbook to verify it, completing an issue, deciding whether a temporary file or a download is needed, or clarifying a profile that is not recognized | The person |
| Branches, commits and tags already published | Nobody: they are not rewritten, unless the person asks for it explicitly; the rule is met from now on |

If a point fits two rows, it is split in two. A missing document belongs to `/aps:update`; what an existing one says wrong, to `/aps:fix`. For an old `fix` without a test, the commit is not touched and the test missing today belongs to `/aps:fix`. There is only one exception: if `.env.example` does not exist when a secret is taken out of the code, `/aps:fix` creates it with that variable.

## Flow

How the skill is used from start to finish, so the person always knows what is happening, what comes next and how to go back.

- **A single permission, before changing anything.** The analysis is done silently, the plan is shown and the question is asked once. Ask again only if, while applying, something appears that the plan did not show and that deletes, moves or publishes.
- **What was assumed, in view.** If detection is unsure (the profile, the main branch, whether a file is a draft), the plan says what was assumed and how to change it, instead of asking beforehand.
- **Progress while applying:** one line per block (`Step 2 of 3: tools…`), without listing each file.
- **Each step, checked:** when each block is done, the assistant runs `node <raíz del plugin>/scripts/validate.js todo .` and, before continuing, fixes what it lists that belongs to its command ([Ownership](#ownership)). It belongs to the plugin, not to the project, so it does not break rule 2. The plugin hooks (`hooks/hooks.json`) also act, in Claude Code and in Codex, which loads them from the plugin after they are approved once with `/hooks`. They check both edits (in Codex, `apply_patch`) and what is written from the terminal. In a project with the standard, they always interrupt as little as possible ([ADR 0021](../../docs/adr/0021-menos-interrupciones-sin-bajar-la-guardia.md)). They apply the rules of [git.md](git.md): they do not allow writing on a permanent or already merged branch, they ask before work is brought into a permanent one, a dialog to push and to merge, branches by history mode, no AI signatures. The branch name, a branch that starts from one other than the main one, a new loose `.md` document in the root or inside the code, a `feat` or a `fix` without a test, the commit subject, the pull request title and template and the form of each document reach the assistant as a note, without blocking. They also block a push with uncommitted changes in tracked files or with code that has no [receipt](#test-receipt), and open a dialog before what cannot be undone (discarding work, publishing or deploying; the list lives in `scripts/lib/flow.js`; any other tool is decided with [judgment](process.md#judgment-before-fixed-cases)). Fixing CI is the only push without a dialog, within the limits of [git.md](git.md#publishing). A dependency that changes what the project declares and the [preferences](process.md#preferences) are approved once, in the dialog. Where `git.md` groups the small stuff ([git.md](git.md#grouping-the-small-stuff)), they do not ask to push it, they remind of it at the first request and, when the session starts, they warn of a day's branch from another date left unpushed. They do not rewrite replies, in an `/aps:` command either: what is missing from the closing arrives with the next message and a false "Done" warns the person. During an `/aps:` command they also work by steps: in the **plan** they only read, until the person answers yes; when **applying**, code is not touched, the project is not run (except to install the plan's linter and formatter and check with them) and nothing is uploaded; in the **reading** of `/aps:audit` nothing changes and, after the yes, only the issues it offered are opened; any other answer to the report closes the command. `/aps:prompt` is in **reading** while it writes. It does not read or repeat secrets: that is a rule, and the filter only denies, while the command is open, reading the secret files it recognizes. What is inside the block it delivers does not count as a question, and without a pending question, the next message closes it. After the yes to `/aps:fix` it also closes, and the project's normal rules follow: branch, test and approval. Something more is asked only if a plan's question is not at the end, because without that the yes cannot be tied to the plan: only the question is written, without repeating the plan. In the plan and reading steps you can read and write in the temporary folder. Notices from the application (a background task, the CI) are not messages from the person: they neither approve anything nor replace what the person approved. If a hook fails because of its own error, it lets work continue and logs it in the system temporary folder (`aps-hooks/errores.log`). In projects without the standard, outside the commands, they do nothing.
- **Errors that help:** what happened, why and how to fix it, with the command ready to copy. If one part fails, continue with the rest and report it at the end.
- **It can always be undone and there is a next step:** the summary says so as [Messages](#messages) asks.
- **The whole project or one part.** Every command, except `init` and `prompt`, accepts a part of the [registry](parts.md) after it and acts only on that part. `prompt` takes free text.
- **Running it twice is safe.** If the project already has the standard, `init` says so and proposes `/aps:update` instead of redoing it. If a run was cut off halfway, `update` completes what is missing.
- **Help when something does not fit.** If the command text is not understood or what it needs is missing, the commands are shown, each with a sentence and an example, and nothing is done. If what does not fit is the part, the parts of the [registry](parts.md) are listed and the person is asked which one.

## Messages

Everything the skill replies (plans, summaries, the audit report, notices and errors) is written for someone who does not know the standard, and well formatted:

- Voice and form, those of [writing.md](../../assets/templates/docs/guidelines/writing.md): plain language, short sentences and paragraphs, lists with one idea per line, files and commands in backticks, and no filler. What adds nothing is left out, as its Forma section says.
- Blocks with a standard one-word title, in bold and in this order. The `/aps:` commands use these: **Documentos**, **Herramientas**, **GitHub**, **Avisos**, **Prioridades**, **Pendiente** and **Siguiente** (written in Spanish, as the skill replies). When the assistant works on the project, it uses those of `writing.md`. In the audit report, also the name of each area.
- Tables only in the *detail* and in the audit report, with one-word column titles.
- The first line of a closing reply starts with its state, as Respuestas in `writing.md` says: the plan, with `Proposal:`; the summary, with whichever applies. The audit report and that of `/aps:check` keep theirs, and the delivery of `/aps:prompt` is only the prompt, with no state or blocks. The filter demands the state only when it can detect the closing: a **Changes** block, a plan, a summary or files written in the turn.

The plan and the summary also follow this structure. Those of `/aps:fix` have their own, in its command: the plan has one block per area and the summary follows `writing.md`.

**Plan:**

1. One line: `Proposal: I am going to organize <project> like this:`.
2. Up to three blocks, in this order:
   - **Documents**, with the total in parentheses (`14 new, 2 improved, 1 moved`), which counts everything that appears in the *detail*, moves included, and two or three sentences on what is created, what is reordered and what is moved.
   - **Tools**, one per line: its name, a sentence on what it is for, where it lives (`only on your machine` or `in the project`) and what is done with it (`I install it`, `I update it from v5.2.0 to v5.3.3` or `it is already up to date`).
   - **GitHub**, with what it will do for the person (check each change, publish releases, keep dependencies up to date) and the settings it changes.
3. **Avisos**, what needs attention before starting: secret values in the code, files that are moved or reorganized, what was assumed (such as the history mode, if the person did not choose it) and the permissions that will be requested (`.claude/`, `.agents/` and the personal skills folder); with an interface, it also offers visual material for the README (a GIF, a carousel or screenshots, or nothing) and, if the response preferences are missing from the personal instructions, that they can be created ([process.md](process.md#preferences)).
4. A line with what is not done: `I do not touch your code, I do not run anything and I do not make commits.` If the plan installs a linter: `I do not touch your code or make commits; in the project I only run the linter, to see what fails.`
5. The question: `Shall I apply it? Answer yes, no or what you want to change. If you want to see the full list of files, type detail.`

**Detail:** if the person types *detail*, each file is shown with its action (created, completed, moved, reorganized, already exists) and each tool with its version, license and what it sends out. Then the question is asked again.

**Summary:**

1. One line with the state and the result: `Done: I organized <project>.`, or whichever state applies and what was left half done.
2. The same blocks, in the past tense (`I created 14 documents…`).
3. **Pendiente**: what failed with its command to retry it, what is missing in the project (scripts, errors the linter found) with its command, the GitHub settings that could not be applied (without admin permission) and what was left `Por definir`.
4. The line `I made no commits: review the changes with git status, or remove them with /aps:remove.`
5. **Siguiente**: a single recommendation.

## Test receipt

A commit with code is pushed with proof that the tests ran with that same code (RDD, *Receipt-Driven Development*).

- **The receipt:** when a command in the **Probar** (or `Test`) row of the command table in `AGENTS.md` finishes successfully, the filter saves in the system temporary folder (`aps-hooks/recibos/`) the SHA-256 hash of the project's code and which commands passed. The hash covers code files and manifests, with line endings normalized, and is the same on Windows, macOS and Linux.
- **The requirement:** before a commit with any code file, the filter checks that each **Probar** command has a receipt with the current hash. If one is missing, it blocks and says which to run. A documents-only commit does not ask for it, whatever its ODD level, and without a **Probar** row that has a command nothing is required. If the command table, only recognized in Spanish or English, has no test row the filter recognizes, the commit goes through with a note: the assistant runs the tests on its own.
- **How success is known:** in Claude Code, `PostToolUse` only fires if the command finished successfully; a failure arrives as `PostToolUseFailure` with `Exit code N` and leaves no receipt. Tests started in the background leave none either, because they have not finished when it would be saved. If they do not fit in the foreground, the plugin's `scripts/test-receipt.js`, run from the project root, runs the **Probar** row itself and saves the receipt only if everything exits with 0 and the code did not change meanwhile; it takes no commands, and the blocking message gives its own. In Codex, measured with 0.172.0, `PostToolUse` also fires on a non-zero exit and `tool_response` is only the output as text, with no code: a command that exits with 3 arrives as empty text. The filter reads a code if one ever comes (a numeric field or the text `Exit code N`) and otherwise accepts the receipt. There the receipt proves the tests ran, not that they passed.
- **The exception:** with dependencies not installed or tests that cannot run on that machine, the person decides ([Skipping a rule](#skipping-a-rule)).

## Skipping a rule

A filter does not read phrases: the rule blocks. If the person wants to skip it, the assistant repeats the command ending in `# aps:exception` and they decide in the permission dialog, with the rule in sight. When writing a file, the dialog appears directly. After a rejection it is neither retried nor worked around ([git.md](git.md#publishing)).

A dependency is asked only if it changes what the project declares (not a global install, a dry run, an unsaved one or the package manager's own tools), only once: the dialog is the approval and it is not asked beforehand in the chat. A secret value in a file that Git pushes has no exception. Without a dialog (Codex, or with permissions bypassed) it is not skipped: the person does it themselves.
- **Limits:** it detects an oversight or an accidental change, not deliberate cheating, because the assistant can write to the temporary folder. The receipt is valid for 12 hours while the code does not change, so slow tests run once per change.

## Detection

Read, without running anything: the manifests (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `*.csproj`, `composer.json`, `Gemfile`), the plugin manifests (`.claude-plugin/`, `.codex-plugin/`) and `skills/<nombre>/SKILL.md`, the folder structure, the existing documents, the remote (`git remote -v`), the main branch and the last 20 commits.

| Trait | Signal |
|---|---|
| Profile | "How the profile is chosen" in [structure.md](structure.md); in a monorepo, one per package |
| Plugin | `.claude-plugin/`, `.codex-plugin/`, `skills/<nombre>/SKILL.md` or an own plugin in `.agents/plugins/marketplace.json`, per package in a monorepo; skills copied into `.claude/skills/` or `.agents/skills/` do not count. Its `scripts/` and `hooks/` are part of the product and count as Code |
| API | HTTP routes declared with a framework |
| Interface | Code that runs in the browser, on mobile or on desktop |
| Database | Migrations, ORM models or a database client |
| Deployment | `Dockerfile`, `compose.yaml`, a deployment workflow or a deployment script |
| Secrets | Environment variables read in the code, and **values written in the code** that look like configuration or secrets (connection strings, keys, tokens, URLs with credentials). These are listed in the summary to move them to environment variables; the code is not changed |
| GitHub | The remote points to `github.com`. The main branch is GitHub's (`gh repo view --json defaultBranchRef`) or the remote's (`git symbolic-ref refs/remotes/origin/HEAD`), never the current branch. With other permanent branches (environments, versions, integration), their role is inferred ([git.md](git.md#branch-model)) |
| Public | The repository is public on GitHub (`gh repo view --json visibility`) |
| Team | More than one person in the commit history |
| Preferences | The "Preferencias" section of `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md` ([process.md](process.md#preferences)) |
| Production | A deployment to a production environment, or the person says so |
| Code | The project's own code for the application, the API, the library or the interface (`src/`, `app/` or equivalent). Check scripts, configuration and documentation do not count |
| Modules | That code, in a language Archify analyzes (TypeScript, JavaScript, Python, Java, Go, Rust, C, C++), split into modules that import each other |
