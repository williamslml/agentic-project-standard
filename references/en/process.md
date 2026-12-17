# Development process

> Translation of [process.md](../process.md). The Spanish version is the reference.

Development work (specifying, planning, building, testing, debugging and reviewing) is guided by [agent-skills](catalog.md#agent-skills). This standard does not cover how it is done: it says which project documents are kept up to date at each moment and which catalog tool helps.

| Moment | Update | Tool |
|---|---|---|
| A hard-to-reverse decision is made (framework, database, structure, public contract) | An ADR in `docs/adr/` and its line in the index | — |
| The modules or their dependencies change | `docs/architecture.md`, by the assistant | Archify, if the project has modules; in the CI, its analysis warns about drift |
| The API changes | `docs/api/openapi.json`, regenerated in the same change; the CI checks that it matches | Spectral and oasdiff |
| How it is installed, used or tested changes | `README.md` and the `AGENTS.md` block | — |
| A problem appears that is not solved in this change | An issue with its label; if it is decided to solve it, a line in `docs/roadmap.md` that links the issue | GitHub CLI |
| A failure was not obvious and may happen again | A lesson in `docs/lessons/` | — |
| A manual step appears that someone will repeat | A runbook in `docs/runbooks/` | — |
| The pull request is prepared | The description with the template; the commit subject, which will be the CHANGELOG line | GitHub CLI |
| A version is released | CHANGELOG, version, tag and release | release-please |
| A dependency has a new version | The pull request Dependabot opens | Dependabot |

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
- **A new preference is recorded:** if the person expresses one ("I want one commit per day", "reply with one-word titles"), the assistant proposes recording it where it belongs, project or personal, and never writes it without their approval.
- **Response preferences:** a closed set, so that a filter can check it; nothing like "whatever the person wants". `Detalle`: breve, normal or detallado (normal by default). `Idioma`: español or inglés (the person's own by default). Personal ones go in the "Preferencias" section (`- Detalle: breve.`); in `docs/preferences.md` only what the team decides to share, and `validate.js` checks its values.
- **Breve** is the first line with the result and only the blocks that change what the person does (**Avisos**, **Riesgos**, **Pendiente** and **Siguiente**), with **Cambios** and **Pruebas** on one line each. **Detallado** adds the why of each change and the evidence of the tests. With "breve" there is no need to install short-answer tools ([catalog](catalog.md#reviewed-and-excluded)).
- **Breve never trims** the plan of `init`, `update` and `remove`, the security warnings (secrets, deletions) or the approval questions: those messages are written for someone who does not know the standard ([Messages](rules.md#messages)). The standard titles, the single question at the end and the **Siguiente** block of the summary hold at all three levels, and the format filter checks them the same.
- **No new question:** if the personal section is missing, the plan of `init` and `update` says so in **Avisos** and only writes it with the plan's approval, like everything else.
- **Format of the personal section,** one preference per line:

```markdown
## Preferencias

- Respuestas: títulos de una palabra, bloques cortos y una sola pregunta al final.
- Aprobación: una sola pregunta para el commit, el push y la solicitud de cambios; el merge, aparte.
- Historial por defecto: por cambio.
- Cuenta de GitHub: <cuenta>; no usar <otra cuenta>.
```

## On-demand documents

At install time only what the project needs today is created. **Updating** looks at the whole project again and adds what now applies, without touching what already exists. The assistant proposes updating when a change brings any of these new elements, and the audit warns if it was forgotten:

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
- **The assistant uploads nothing without approval:** commit, push, pull request and merge, as [git.md](git.md#merge) says.
