# Development process

> Translation of [process.md](../process.md). The Spanish version is the reference.

Development work (specifying, planning, building, testing, debugging and reviewing) is guided by [agent-skills](catalog.md#agent-skills). This standard does not cover how it is done: it says which project documents are kept up to date at each moment and which catalog tool helps.

| Moment | Update | Tool |
|---|---|---|
| A hard-to-reverse decision is made (framework, database, structure, public contract) | An ADR in `docs/adr/` and its line in the index | — |
| The modules or their dependencies change | `docs/architecture.md`, by the assistant | Archify, if the project has modules; in the CI, its analysis warns about drift |
| The API changes | `docs/api/openapi.json`, regenerated in the same change; the CI checks that it matches | Spectral and oasdiff |
| How it is installed, used or tested changes | `README.md`, if how it is installed or used changes, and the `AGENTS.md` block | — |
| A problem, idea or tool appears that is not solved in this change | It is evaluated before being dropped or postponed and is reported in the closing; the issue only if the person asks and, if it is decided to solve it, a line of `docs/roadmap.md` that links it | GitHub CLI |
| A failure was not obvious and may happen again | A lesson in `docs/lessons/` | — |
| A manual step appears that someone will repeat | A runbook in `docs/runbooks/` | — |
| A business term appears or changes | `docs/glossary.md` | — |
| The entities or their relations change | `docs/data-model.md` | — |
| The pull request is prepared | The description with the template; the commit subject, which will be the CHANGELOG line | GitHub CLI |
| A version is released | CHANGELOG, version, tag and release | release-please |
| A dependency has a new version | The pull request Dependabot opens | Dependabot |

## Autonomy

The assistant asks only when there is a decision that belongs to the person. This table is the only place for the rule.

| Action | Cases |
|---|---|
| Do without asking | Documents that follow the code, lessons, project preferences the person states (approved in the dialog when written or, without one, with their yes) and the documents that a new database, API, deployment or secret requires |
| Do and say it in one line | Bringing the standard version up to date, additive only, on its own branch |
| Ask | Deleting or moving team content, touching code outside the request, installing, permissions, secrets, GitHub settings, relaxing a rule, writing to personal instructions and publishing |

- **Push and merge** are confirmed as [git.md](git.md#publishing) says.
- **Never relaxed:** the confirmation of push and merge, secret protection, tests or what protects against things that cannot be undone.
- **What the table does not name,** if it can be undone and does not leave the machine, is decided with a reasonable value and stated.

## Methodology

This section is the standard's complete methodology. `AGENTS.md` and the guides only point to it, so that each idea has a single owner. Each idea fixes one thing and, when it can be checked, a plugin filter enforces it.

| Idea | Fixes | Owner | Check |
|---|---|---|---|
| ODD | How much ceremony each change requires | This standard | Commit filter and audit |
| TDD | What is verified | `test-driven-development`, from [agent-skills](catalog.md#agent-skills) | Commit filter and audit |
| GDD | Which goal is pursued and how it is checked | This standard | Audit |
| RDD | That what was verified ran with this code | This standard | Commit filter |

### ODD: ceremony according to risk

*Organic Driven Development.* Ceremony is proportional to risk: a high-risk change gets every rule; a low-risk one, only the rules that protect the person.

- **Two levels.** The **full** one is that of the `AGENTS.md` rules: its own branch from the main one, a test written first and seen failing, and a pull request with its template. The **organic** one is the exception: a change whose files are all documents or text needs no new test, but follows the branch rule of [git.md](git.md#branches).
- **The high-risk list is closed** and lives in each project's testing guide ([testing.md](../../assets/templates/docs/guidelines/testing.md#ceremonia-según-el-riesgo)). What is not listed is low risk; when in doubt, the level is full.
- **Never relaxed:** approval of the push, the pull request and the merge, secret protection and a green CI. Nobody works on the main branch either.
- **With the history modes** of [git.md](git.md#history): per change, each purpose has its branch ([Branches](git.md#branches)) and the small stuff is grouped ([Grouping the small stuff](git.md#grouping-the-small-stuff)), whatever its level; per day, everything goes on the day's branch and the level only decides whether the test is needed.
- **The commit filter enforces it:** on a `feat` or a `fix` that changes code with no test at all it warns the assistant without blocking; the test is added before pushing, or the summary says why there is none. It looks at the staged files, those the same command adds and, with `-a`, the modified ones.

### TDD: what is verified

The red, green and refactor cycle belongs to `test-driven-development`; the standard does not rewrite it. It adds three things:

- **When it is required,** according to the ODD level: in the full one the test is written first; in the organic one it is not needed.
- **A `fix` with code carries the test that reproduces the error,** in the same commit. The filter blocks it and the audit measures it over the last 30 commits.
- **A plugin's commands have their case** in `tests/evals/`, to check what they do with a real assistant. When they run is in [testing.md](../../assets/templates/docs/guidelines/testing.md#evals).

### GDD: the goal before the change

A new change declares its measurable goal: which number or behavior changes and how it is checked. One field, **Meta medible**, in the improvement issue and one line in the pull request's "Why" are enough. It is not a specification and does not replace one: specifying belongs to agent-skills. If the goal cannot be measured, it says so and notes what will be observed. Limit: a badly measured goal gives false confidence and does not replace review.

### Evaluate before dropping

No idea, tool or problem is dropped or postponed without evaluating it first. The evaluation has five points (scope, effort, risk, fit with the standard and reason) and a classification: standard rule, tool with an owner, hook or out ([who decides on each topic](catalog.md#who-decides-on-each-topic)). Its result is one of three:

- **Do it now:** it goes into the current change.
- **Pending:** it is reported in the closing. If the person asks, its issue is opened with the label and the **Evaluación** field; if it is decided to solve it, it goes into `docs/roadmap.md` linking that issue.
- **Out:** it is closed with the reason and the date. A tool goes to [Reviewed and excluded](catalog.md#reviewed-and-excluded); a decision about direction, to Discarded in `docs/roadmap.md`.

## Judgment before fixed cases

The standard and the assistant build judgment: what is wanted, why and how to decide. A rule that only serves one exact scenario fails in all the others.

- **Examples illustrate.** The phrases, case tables and situations of a rule or a request are not a closed list, and they are not copied as cases. Between two solutions, the one that solves the general case wins, in any project, programming language and human language.
- **What belongs to the project is read from the project:** branches, files, folders, tools, commands and language. They are not taken for granted; if they cannot be known, the value that neither loses nor publishes anything is taken and stated, and if there is none, the person is asked.
- **What needs judgment goes into a rule or a skill,** not into a list of words in a filter. A filter that can only guess warns and does not block.
- **What protects stays fixed:** blocks, secrets, steps that require approval and whatever must always give the same result. It lives in a single place, with its test and the reason it is fixed, and it is not copied into the skills.
- **A fixed list is a floor, not the limit.** A command, a programming language or a tool that is not on it is treated with the same judgment: if something can be lost, published or deployed, ask first.
- **Generalizing never relaxes** a block or a permission: the person decides that.
- **It is checked with new cases:** tests and evals use situations the rules do not name.

## Reading

What the assistant reads at the start costs context, so it reads the minimum and knows where the rest is.

- **The reading map:** `AGENTS.md` carries a "Qué leer según la tarea" table: if you are going to do X, read Y and nothing else. `/aps:init` and `/aps:update` generate it with the guides the project has ([files.md](files.md)), and `/aps:audit` checks that it is still current: every file it names exists and every guide appears in some row.
- **Outside the map, only if needed:** what the map does not name is opened only if the task needs it, without announcing it; in Claude Code, `read.js` reminds the assistant without blocking.
- **A one-line index per file** in `docs/guidelines/` and in `docs/lessons/`, following the pattern of the Applies column: the index is read and only the needed file is opened.
- **It scales with ODD:** an organic change reads its row and the document it changes; a high-risk one also reads the testing and security guides. Reading less does not change what is verified: the test (TDD), the goal (GDD) and the receipt (RDD) are required all the same.
- **Size caps,** which `validate.js` checks in each person's project and the hooks check on writing: `AGENTS.md`, 8 KB, and each guide in `docs/guidelines/`, 6 KB. They come from the current guides (median 1 KB, the largest in a project 2.7 KB); what is long is linked to its document ([ADR 0013](../../docs/adr/0013-lectura-minima-al-empezar.md)).
- **Who rules:** `AGENTS.md` and its structure belong to this standard; `context-engineering` from agent-skills stays as support ([catalog](catalog.md#who-decides-on-each-topic)).

## Learning

The project learns from its mistakes: what cost time once should not cost it twice.

```mermaid
flowchart LR
    E["Algo no obvio<br/>costó tiempo"] --> L["Lección en<br/>docs/lessons/"]
    L -->|vuelve a servir| C["Occurrences + 1"]
    C -->|3 apariciones<br/>independientes| R["Regla en una guía<br/>o en AGENTS.md"]
    R --> A["Lección Adopted,<br/>con enlace a la regla"]
    L -->|en varios proyectos| G["Instrucciones personales<br/>de la persona"]
```

- **When a lesson is recorded:** when a mistake was not obvious and may happen again, when the person corrects the assistant on something it should have known, or when an incident leaves a takeaway ([postmortems](documents.md#postmortems)).
- **Before starting a change,** the assistant checks `docs/lessons/`.
- **When a lesson is useful again** in an independent case, an occurrence is added with its evidence.
- **With 3 occurrences,** the assistant proposes turning it into a rule in the corresponding guideline (`docs/guidelines/`) or in the `AGENTS.md` block. The lesson becomes `Adopted` with the link to the rule. Always with the person's approval.
- **If the same lesson appears in several projects,** it is proposed to move it to the personal instructions (`~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`), also with approval.
- **Nothing is learned from the chat alone:** what must last is written in the repository.

## Preferences

There are two kinds, and each has its place:

| Kind | Where | Examples |
|---|---|---|
| Project | `docs/preferences.md`, shared by the team and which `AGENTS.md` says to read | The branch and history modes ([git.md](git.md#methodology)) |
| Person | A "Preferencias" section in their personal instructions: `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md`, with the same text | How the assistant replies to them, how it asks for approval, their history mode for new projects and which account to use |

- **What prevails:** in what belongs to the project, `AGENTS.md`; in how each person works, their preferences.
- **The skill reads them:** `/aps:init` and `/aps:update` look for the "Preferencias" section of the personal instructions. If it carries a history mode, they propose it for the project instead of "por cambio".
- **A new preference is recorded:** if the person expresses one ("I want one commit per day", "reply with one-word titles"), the assistant records a project one without asking in the chat first (it is approved in the dialog when written or, without one, with their yes); a personal one, or one that relaxes a rule, only with their yes ([Autonomy](#autonomy)). If a filter opens a dialog when writing it, that dialog is the only question.
- **Response preferences:** a closed set, so that a filter can check it; nothing like "whatever the person wants". `Detalle`: breve, normal or detallado (normal by default). `Idioma`: español or inglés (the person's own by default). Personal ones go in the "Preferencias" section (`- Detalle: breve.`); in `docs/preferences.md` only what the team decides to share, and `validate.js` checks its values.
- **Breve** is the first line with the state and the result and only the blocks that change what the person does (**Avisos**, **Riesgos**, **Pendiente** and **Siguiente**), with **Cambios** and **Pruebas** on one line each. **Detallado** adds the why of each change and the evidence of the tests. With "breve" there is no need to install short-answer tools ([catalog](catalog.md#reviewed-and-excluded)).
- **Breve never trims** the plan of `init`, `update`, `fix` and `remove`, the security warnings (secrets, deletions) or the approval questions: those messages are written for someone who does not know the standard ([Messages](rules.md#messages)). The standard titles, the single question at the end and the **Siguiente** block of the summary hold at all three levels.
- **No new question:** if the personal section is missing, the plan of `init` and `update` says so in **Avisos** and only writes it with the plan's approval, like everything else.
- **Format of the personal section,** one preference per line:

```markdown
## Preferencias

- Respuestas: títulos de una palabra, bloques cortos y, si hay una decisión, una sola pregunta al final.
- Aprobación: el commit local se hace sin preguntar; una confirmación para el push con su solicitud y otra para el merge.
- Historial por defecto: por cambio.
- Cuenta de GitHub: <cuenta>; no usar <otra cuenta>.
```

## Test receipt (RDD)

Verifying belongs to TDD; proving it was verified belongs to RDD: a commit with code carries the receipt of the tests run with that code. The rule and its limits are in [rules.md](rules.md#test-receipt). The audit does not measure it, because the receipt lives in the temporary folder and not in the repository.

## On-demand documents

At install time only what the project needs today is created. **Updating** looks at the whole project again and adds what now applies, without touching what already exists. When a change brings any of these new elements, the assistant creates the documents in the same change, following [sync.md](sync.md); workflows, settings and tools are asked about ([Autonomy](#autonomy)). The audit warns if it was forgotten:

| Moment | Document |
|---|---|
| First deployment | `docs/runbooks/deploy.md` |
| First database or migration | `docs/data-model.md` and `docs/runbooks/restore-backup.md` |
| First API | `docs/api/openapi.json` and `docs/guidelines/api.md` |
| First interface | `docs/guidelines/frontend.md` and `design.md` |
| First secret or token | `docs/runbooks/rotate-secrets.md` |
| Move to production | `docs/runbooks/incident-response.md`, `docs/postmortems/` and `docs/guidelines/observability.md` |
| First specification with agent-skills | `docs/specs/` |
| The project goes to GitHub | `.github/` templates, CI workflows, release-please, Dependabot, settings and labels |
| The project becomes public or a team joins | `docs/roadmap.md`; if it is public, `CONTRIBUTING.md`, `SECURITY.md` and `CODE_OF_CONDUCT.md` in `.github/` |
| First incident | A postmortem in `docs/postmortems/` |

## Without GitHub

The standard's automations use GitHub Actions. On GitLab, Bitbucket or another server, each one has its manual equivalent or one in that server's own CI:

| GitHub | Alternative |
|---|---|
| `ci.yml` runs the tests with coverage | The same command in the server's CI (`.gitlab-ci.yml`, `bitbucket-pipelines.yml`) |
| `openapi.yml` regenerates the contract and fails if it does not match the committed one | The assistant regenerates it in the same change that modifies the API; Spectral and oasdiff run in the server's CI with the same commands |
| `architecture.yml` checks for architecture drift | The same Archify command in the server's CI |
| release-please writes the CHANGELOG and publishes | CHANGELOG by hand with Keep a Changelog, annotated tag `vX.Y.Z` and notes copied from the CHANGELOG |
| Dependabot updates dependencies | Renovate, if the server supports it, or a manual review once a month |
| `.github/pull_request_template.md` template | The server's template (`.gitlab/merge_request_templates/Default.md`) with the same content |

## Rules

- **Documents are updated in the same change** that makes them incorrect ([documents.md](documents.md)).
- **In names, documents and structure, this standard prevails** over any skill ([catalog.md](catalog.md#who-decides-on-each-topic)).
- **What is asked** is stated in [Autonomy](#autonomy). The local commit is not asked about.
