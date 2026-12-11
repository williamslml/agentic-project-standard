# Project documents

> Translation of [documents.md](../documents.md). The Spanish version is the reference.

Rules for all of them:

- **For someone who does not know the code.** First what happens and what it means; jargon is explained or avoided. Short sentences, lists when there are several ideas, no filler or emojis.
- **No references nobody will follow:** no "see file X" or commit identifiers instead of explaining.
- **They are updated in the same change** that makes them incorrect, not afterwards.
- **Nothing is deleted for being old:** its status and its place in the index change.

The templates are in `assets/templates/` of this skill. Each `docs/` folder has the index and the format of its files in its `README.md`.

## README

Like the READMEs of [agentic-project-standard](https://github.com/williamslml/agentic-project-standard) and [gtm-tracking-agent](https://github.com/williamslml/gtm-tracking-agent):

1. **Centered header,** and only this: logo or a single name; a short sentence in bold, of 20 words or fewer, that says what it is and what it does (`A desktop application that…`, `An organization standard for…`); the badges; the menu, with one link per section; and a separator line. A description in another language goes in the repository description, not here.
2. **Installation:** "You need…" with all the requirements in one sentence, a block with the commands, or one per assistant or system if they differ, each with a line saying which one (`bash`, or `powershell` if the project only works on Windows) and, if needed, one or two sentences on first use (what to configure and where) and how to update. Another way to install, such as a deploy button, goes in one sentence with its button.
3. **One or two sections about the project,** with the name its content calls for (Usage, How it works, Security…): a real example in one or two sentences (or a short code block, if it is a library or a command), a two-column table whose rows are of the same kind (screens, commands or documents; or a commands table, with one column per assistant or system) and, if it adds something, a single closing sentence under 30 words. In Security, the closing is the limits and the link to the details.
4. **Development:** table of folders, automated tests in a block with a comment per command (without them, the block is removed and `testing.md` is linked), a link to the architecture or to what is pending, and `**License:**` at the end.

**Short tables:** in every README table, each cell is a single sentence, without steps, under 30 words not counting code; steps go to first use in Installation and details to `docs/`.

**Nothing else:** three or four `##` sections in total: Installation, one or two about the project and Development. Whatever does not help someone arriving for the first time does not go in the README: how to update goes at the end of Installation; privacy, in Security; limits, frequently asked questions and details, in their document in `docs/`, linked. `Por definir` is not written either: what is missing is left out of the README and the summary says so.

Addressing the reader as "you", in the present tense, with short sentences and no sales adjectives or emojis. One-word headings. In the project's language.

## CHANGELOG

[SemVer](https://semver.org/) versions and sections with the names from [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), which are in English: `Added`, `Changed`, `Removed`, `Fixed`.

- **On GitHub it is written by [release-please](catalog.md#release-please)** from the commits: nobody edits it by hand. That is why the subject of each commit ([git.md](git.md#commits)) is written as a CHANGELOG line: the effect for whoever uses the project, not the internal detail.
- **The commit type decides the section:** `feat` goes to Added, `fix` to Fixed, `perf` and `refactor` to Changed, `revert` to Removed. `docs`, `test`, `ci`, `build` and `chore` do not appear.
- **Outside GitHub** it is written by hand with the full Keep a Changelog format: `## [Unreleased]` at the top, each version as `## [X.Y.Z] - YYYY-MM-DD`, and the entry in the same change, not at release time.

## ADR

An ADR (architecture decision record) explains a decision that is hard to reverse: a framework, a database, a structure, a public contract.

- File: `docs/adr/NNNN-title-in-kebab-case.md`, numbered from `0001` and without reusing numbers.
- Status: `Proposed`, `Accepted`, `Deprecated` or `Superseded by NNNN`. A superseded ADR is not deleted: it points to the one that supersedes it.
- Sections: **Context** (what problem there was and what constraints), **Decision** (what was chosen, in one or two sentences), **Alternatives** (what else was considered and why not), **Consequences** (what is gained, what is lost and what changes).
- It is written when the decision is made, not afterwards. If nobody is going to ask "why is this like this?", no ADR is needed.
- `docs/adr/README.md` is the index: one line per current ADR with its link, and the superseded ones separately.

## Lessons

A lesson records something non-obvious that cost time and may happen again: a bug that reappeared, a tool's pitfall, a decision that turned out to be wrong.

- File: `docs/lessons/title-in-kebab-case.md`.
- Sections: **When it applies**, **Problem**, **Solution**, **Evidence** (where it was seen: pull request or incident).
- Status: `Active`, `Adopted` (it is already a project rule, and it says which one) or `Obsolete` (with the reason).
- `Occurrences`: how many independent times it has proved useful again, with the evidence for each. At 3, it is proposed to turn it into a rule ([process.md](process.md#learning)).
- A lesson is not written for every mistake: only if someone will need it.
- `docs/lessons/README.md` is the index: the current ones with their occurrences, and separately the adopted ones with the link to their rule.

## Specifications

This standard does not say how a change is specified or planned, but it does say where what is written goes:

- **With agent-skills:** one folder per feature in `docs/specs/<feature>/`, with `spec.md` (what it must do) and `plan.md` (small, verifiable tasks, in order, with `- [ ]` checkboxes; the complete feature goes in a single pull request). The `README.md` of `docs/specs/` is the index.
- **With OpenSpec:** `openspec/`, with its own structure. It is not moved.
- **Each large task links to its issue,** and each issue to its pull request, to follow the thread from the roadmap to the code.
- **A finished specification is not deleted:** it stays with status `Done`. If a decision matters beyond that feature, it also goes to an ADR.

## Roadmap

`docs/roadmap.md`: where the project is going, not the task list. It is created in public repositories and in team projects.

- **Sections:** Vision, Now, Next, Later and Discarded (with the reason).
- **No dates,** only priority order. If a date is needed, it goes in the GitHub milestone and is linked.
- **Problems go to issues first.** Every problem that is not solved in the current change (a bug, an audit point that is not met, a pending test, an idea) is recorded as an issue with its label. If it is decided to solve it, it goes into Now, Next or Later with a link to its issue; if it is dropped, the issue is closed with the reason and, if it is a decision about direction, it is noted under Discarded.
- **Every item** links to its issue, and to its milestone or its specification if it has them. Outside GitHub, to the server's issue tracker.
- **What is finished is removed** in the same change that closes it; it remains recorded in the CHANGELOG.
- Loose tasks, sprints and estimates do not go here: they belong to the issues or to the team's tool.

## Glossary

`docs/glossary.md`: one row per business term, with its meaning and the exact name it has in the code (class, table or field). If a term is here, it is always used with that name, in the code and in the documents. It is updated in the same change that introduces a new term.

## Guidelines

`docs/guidelines/` gathers the rules of this project. They do not explain theory: they say what is done here, with an example of what to do and what not to do.

| Guideline | Content | When |
|---|---|---|
| `coding.md` | Naming, errors and what is forbidden | Always |
| `security.md` | Secrets, inputs, access, dependencies and data; the threat model if there is personal data or payments | Always |
| `testing.md` | What is tested, test types and tools | Always |
| `git.md` | Branches, commits, pull requests, merge and versions of the project (the standard's [git.md](git.md)) | Always |
| `api.md` | Routes, error format, versions and pagination | With an API |
| `frontend.md` | Components, state, loading and error states, performance and compatibility | With an interface |
| `design.md` | Identity (tokens), components, interaction, copy, accessibility and responsiveness | With an interface |
| `observability.md` | Logs, metrics, alerts and service level objectives | In production |

- **They are filled in with what the project already does.** What does not exist stays `Por definir`, never invented.
- **They take precedence over skills.** If a skill proposes something else on these topics, the guideline is followed.
- **The review** of a pull request checks the change against these guidelines.
- **They grow with learning:** a lesson that repeats becomes a rule in the relevant guideline ([process.md](process.md#learning)).

## Runbooks

A runbook is a procedure someone repeats by hand. The usual ones have a fixed name and their own template:

| Runbook | When |
|---|---|
| `deploy.md` | It is deployed; includes how to roll back |
| `incident-response.md` | It is in production |
| `restore-backup.md` | It has a database |
| `rotate-secrets.md` | It uses keys or tokens |
| `release.md` | It publishes versions by hand (without release-please) |

- A custom one carries its title in `kebab-case` and follows the format of the folder's `README.md`.
- Sections: **When to use it**, **Prerequisites**, **Steps** (numbered, with the exact commands), **How to check it went well**, **If something fails**.
- It carries its status and the `Verified` date of the last time it was followed in full. If the system changed and nobody has checked it, its status becomes `Needs review`.
- `docs/runbooks/README.md` is the index.

## Data model

`docs/data-model.md`, in projects with a database: an entity-relationship diagram taken from the real models or migrations, a table with each entity and its table, and the rules not visible in the diagram (unique fields, soft deletes, personal data). It is updated in the same change that adds a migration.

## Postmortems

`docs/postmortems/`, in projects in production: one analysis per incident, `YYYY-MM-DD-title.md`, without looking for culprits. Severity, duration, timeline, root cause and actions with an owner. It is written after [incident-response](../../assets/templates/docs/runbooks/incident-response.md), and what is learned also goes to `docs/lessons/`.

## Architecture

`docs/architecture.md` is the map of the system: which modules there are, what each one does and which one it depends on.

- A diagram of modules and dependencies, taken from the real code (the imports), not from how it should be. The assistant regenerates it with [Archify](catalog.md#archify) in the same change that touches the modules, and links it from this file. If the project has no modules Archify analyzes, or Archify cannot run, a hand-written Mermaid diagram with the same criteria, which in a repository without code shows how its folders relate.
- On GitHub, if the project has modules, the `.github/workflows/architecture.yml` workflow runs Archify's code analysis on every pull request and warns if the code stopped respecting the architecture.
- One line per module with its responsibility.
- The profile's dependency rules ([structure.md](structure.md)).
- It is updated when a module appears, disappears or changes its dependencies.

## OpenAPI

Only in projects with an API. `docs/api/openapi.json` is the contract: which routes there are, what they receive, what they return and what errors they give.

- **OpenAPI version 3.1, generated from the code.** The project has a command that writes it (`npm run openapi`, `make openapi`…), and the README says which one:

| Framework | Generation |
|---|---|
| FastAPI | `json.dump(app.openapi(), ...)` in a script |
| NestJS | `SwaggerModule.createDocument()` written to a file |
| Spring Boot | springdoc plugin: `./gradlew generateOpenApiDocs` or `mvn verify` |
| ASP.NET Core | Generated on `dotnet build` with `Microsoft.Extensions.ApiDescription.Server` |
| Express | tsoa (`tsoa spec`) or zod-to-openapi |
| Go | swag (`swag init`), which produces Swagger 2.0 instead of OpenAPI 3 |

- **It maintains itself.** On GitHub, the `.github/workflows/openapi.yml` workflow regenerates it on every pull request and fails if it does not match the committed one, with the command to update it; in addition, [Spectral](catalog.md#spectral) checks that it is complete and oasdiff detects incompatible changes. Outside GitHub, the assistant regenerates it in the same change that modifies the API.
- **Each route has** a summary, its parameters, the request body, the possible responses with their code and an example.
- **A change is incompatible** if it removes or renames a route or a field, makes something optional required or changes a type. It is checked with [oasdiff](catalog.md#openapi-and-oasdiff) (`oasdiff breaking`) and, if it is, it requires a major version and a `BREAKING CHANGE` notice in the commit ([git.md](git.md#commits)).

## CONTRIBUTING

In `.github/CONTRIBUTING.md`, only in public repositories: how to set up the environment, how to run the tests and a summary of the branch, commit and pull request conventions.

## LICENSE

Every project that is shared has a `LICENSE` file in the root. Without it, nobody has legal permission to use the code, even if it is public. The project owner chooses it:

| License | When |
|---|---|
| MIT | You want anyone to use it, including in closed products, with minimal conditions |
| Apache-2.0 | The same as MIT, plus explicit patent protection. Common in companies |
| GPL-3.0 | Whoever distributes a modified version must publish their code under the same license |
| No license | Private project: all rights reserved |

The text is copied in full from [choosealicense.com](https://choosealicense.com/), with the year and the holder.

## Code of conduct

Only in public repositories. `.github/CODE_OF_CONDUCT.md` adopts the [Contributor Covenant](https://www.contributor-covenant.org/), the standard GitHub recognizes, and says whom to write to in order to report a problem.

## AGENTS.md and CLAUDE.md

`AGENTS.md` is what assistants read when they start: Codex reads it directly and Claude Code through `CLAUDE.md`, which imports it with `@AGENTS.md`. It contains, in a few lines, the project profile, the commands to install, test and run, and a summary of the conventions that apply. It has to be enough on its own: whoever clones the project does not necessarily have this skill installed.
