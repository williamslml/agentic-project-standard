# Project documents

> Translation of [documents.md](../documents.md). The Spanish version is the reference.

Rules for all of them:

- **Voice and form:** those of each project's [writing.md](../../assets/templates/docs/guidelines/writing.md) guide, which owns them: addressing the reader as "you", direct, no reports or filler.
- **No references nobody will follow:** no "see file X" or commit identifiers instead of explaining.
- **They are updated in the same change** that makes them incorrect, not afterwards.
- **Nothing is deleted for being old:** its status and its place in the index change.

The templates are in `assets/templates/` of this skill. Each `docs/` folder has the index and the format of its files in its `README.md`.

## README

Like the READMEs of [agentic-project-standard](https://github.com/williamslml/agentic-project-standard) and [gtm-tracking-agent](https://github.com/williamslml/gtm-tracking-agent). Each point has a name, the one used by `/aps:audit readme` and `validate.js readme`:

1. **Header:** centered and only this: the logo or a single name; a sentence in bold of 20 words or fewer that says what it is and what it does (`A desktop application that…`); the badges; the menu, with one link per section and, if the README has a translation, one to it at the end (`Español`); and a separator line. A description in another language goes in the repository description, not in the header.
2. **Logo:** only if it applies. It applies if all these conditions are met; if one fails, it does not appear and the header carries the name:
   - It belongs to the project: it is in the repository and Git does not ignore it.
   - It is not generic: not from the framework, the template or the generator, nor an app icon.
   - It is an image to display: SVG, PNG or WebP, and if PNG, 128 px wide or more.

   When it applies, it goes in the header instead of the title, with the project name in `alt`:
   - With a version for dark backgrounds (`logo-dark`, `logo-oscuro`…), in a `<picture>` with `<source media="(prefers-color-scheme: dark)">`; without it, in an `<img>`.
   - It is looked for in `docs/images/`, `assets/`, `public/`, `static/`, `.github/` and the root: images with "logo", "brand", "marca" or "isotipo" in the name, or that start with the project name.
   - Generic ones from the framework or generator do not count: `vite.svg`, `react.svg`, `next.svg`, `favicon.ico`, `logo192.png` and similar.
3. **Sections:** three or four `##` with standard one-word titles, in this order: **Installation**; one or two about the project, from **Usage**, **Operation**, **Configuration**, **Commands**, **Examples**, **Documentation** and **Security** (if none fits what the project offers, one word that names it, such as **Standard** or **Catalog**); and **Development**. In Spanish: Instalación, Uso, Funcionamiento, Configuración, Comandos, Ejemplos, Documentación, Seguridad and Desarrollo.
4. **Installation:** "You need…" with all the requirements in one sentence and a block with the commands, or one per assistant or system, each with a line saying which one (`bash`, or `powershell` if the project only works on Windows). Then, if needed, one or two sentences on first use and how to update. Another way to install, such as a deploy button, goes in one sentence with its button.
5. **Project:** each section about the project has a real example in one or two sentences (or a short code block, if it is a library or a command), a two-column table whose rows are of the same kind (or a commands table, with one column per assistant or system) and, if it adds something, a single closing sentence under 30 words. In Security, the closing is the limits and the link to the details.
6. **Development:** the folder table, automated tests in a block with a comment per command (without them, `testing.md` is linked), a link to the architecture or to what is pending, and `**License:**` at the end. If needed, one-line sentences that link to other guides: how to contribute, how to report a security problem or how to test something specific.
7. **Tables:** in every README table, each cell is a single sentence, without steps, under 30 words not counting code.
8. **Content:** nothing else. How to update goes at the end of Installation; privacy, in Security; limits, frequently asked questions and details, in their document in `docs/`, linked. `Por definir` is not written either: what is missing is left out of the README and the summary says so.
9. **Voice:** that of [writing.md](../../assets/templates/docs/guidelines/writing.md), in a single language, the project's.

## CHANGELOG

[SemVer](https://semver.org/) versions and sections with the names from [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), which are in English: `Added`, `Changed`, `Removed`, `Fixed`.

- **On GitHub it is written by [release-please](catalog.md#release-please)** from the commits: nobody edits it by hand. That is why the subject of each commit ([git.md](git.md#commits)) is written as a CHANGELOG line: the effect for whoever uses the project, not the internal detail.
- **The commit type decides the section:** `feat` goes to Added, `fix` to Fixed, `perf` and `refactor` to Changed, `revert` to Removed. `docs`, `test`, `ci`, `build` and `chore` do not appear.
- **Outside GitHub** it is written by hand with the full Keep a Changelog format: `## [Unreleased]` at the top, each version as `## [X.Y.Z] - YYYY-MM-DD`, and the entry in the same change, not at release time.

## ADR

An ADR (architecture decision record) explains a decision that is hard to reverse: a framework, a database, a structure, a public contract.

- It is written when the decision is made, not afterwards. If nobody is going to ask "why is this like this?", an ADR is not needed.
- The name, status, sections and index are in the folder's `README.md` ([template](../../assets/templates/docs/adr/README.md)).

## Lessons

A lesson records something non-obvious that cost time and may happen again: a bug that came back, a tool trap, a decision that turned out to be wrong.

- A lesson is not written for every mistake: only if someone will need it. When it is recorded and when it becomes a rule, in [process.md](process.md#learning).
- The name, status, sections and index are in the folder's `README.md` ([template](../../assets/templates/docs/lessons/README.md)).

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
| `security.md` | Secrets, inputs, access and data; the threat model if there is personal data or payments | Always |
| `writing.md` | Voice and form of texts: documents, assistant replies, issues and interface copy | Always |
| `dependencies.md` | When a dependency is added, how it is chosen, how its versions are pinned and how it is updated | Code |
| `testing.md` | What is tested, test types and tools | Always |
| `git.md` | Branches, commits, pull requests, merge and versions of the project (the standard's [git.md](git.md)) | Always |
| `api.md` | Routes, error format, versions and pagination | With an API |
| `frontend.md` | Components, state, loading and error states, performance and compatibility | With an interface |
| `design.md` | Identity (tokens), components, interaction, accessibility and responsiveness; copy, in `writing.md` | With an interface |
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

- The name, the sections, the status and the `Verified` date are in the folder's `README.md`, which is its index ([template](../../assets/templates/docs/runbooks/README.md)).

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
