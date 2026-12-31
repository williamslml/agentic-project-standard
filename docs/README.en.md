<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/logo-oscuro.svg">
  <img src="images/logo.svg" alt="agentic-project-standard" width="460">
</picture>

**A project organization standard for software built with AI coding agents.**

[Installation](#installation) · [Commands](#commands) · [Documentation](#documentation) · [Development](#development) · [Español](../README.md)

</div>

---

## Installation

You need Claude Code or Codex, Git and Node.js.

In Claude Code:

```text
/plugin marketplace add williamslml/agentic-project-standard
/plugin install aps@agentic-project-standard
```

In Codex:

```bash
codex plugin marketplace add williamslml/agentic-project-standard
codex plugin add aps@agentic-project-standard
```

Then, in Codex, approve the plugin filters with `/hooks`.

## Commands

In your project folder, type `/aps:init`: the assistant shows you the plan, asks once and organizes the project. Only `/aps:fix` touches your code, after your yes. No command pushes anything without your confirmation.

Once the standard is installed, no command is needed to maintain it: when a session starts, the assistant [adds what is missing](../references/en/sync.md) with no plan, in a local commit, and asks about anything that deletes, installs, changes permissions or publishes. In Codex on Windows the filters do not run: the version and the missing documents are not brought up to date on their own, so use `$aps:update`.

`/aps:prompt` only writes: from your request and what it reads in the project, it gives you a prompt to copy into another AI or specs tool. If you say it is for a session already working, it writes only what to add; with several ideas, it splits them into tasks, and into phases when they depend on each other.

| Action | Claude | Codex |
|---|---|---|
| Apply | `/aps:init` | `$aps:init` |
| Update | `/aps:update` | `$aps:update` |
| Audit | `/aps:audit` | `$aps:audit` |
| Fix code and documents | `/aps:fix` | `$aps:fix` |
| Check in seconds | `/aps:check` | `$aps:check` |
| Remove | `/aps:remove` | `$aps:remove` |
| Write a prompt | `/aps:prompt <request>` | `$aps:prompt <request>` |
| Join commits not yet pushed, also when asked in your own words | `/aps:squash` | `$aps:squash` |
| Only one part | `/aps:update deploy`, `/aps:audit readme` | `$aps:update deploy`, `$aps:audit readme` |

The standard adds only what you need today, as the [examples](../examples) show, one per profile.

## Documentation

The standard and its templates are written in Spanish; file, folder and key names follow standard English conventions.

| Document | Content |
|---|---|
| [Structure](../references/en/structure.md) | Repository map, folders, assistant files, secrets, commands, formatter, containers, tests and profiles by project type |
| [Documents](../references/en/documents.md) | README, CHANGELOG, roadmap, specs, glossary, guidelines, ADRs, lessons, runbooks, postmortems, architecture, data model, OpenAPI, license and code of conduct |
| [Git](../references/en/git.md) | Branches, commits, pull requests, merging, versions, labels and repository settings |
| [Process](../references/en/process.md) | What gets updated at each moment, how the project learns from its mistakes and what is added as it grows |
| [Catalog](../references/en/catalog.md) | agent-skills, Ponytail, Archify, release-please, Dependabot, GitHub CLI, Spectral, oasdiff, Modern Web Guidance and frontend-design: what each does, its license and what it sends over the network |

## Development

| Folder | Content |
|---|---|
| `skills/` | The commands: `init`, `update`, `check`, `audit`, `fix`, `remove`, `prompt` and `squash` |
| `references/` | The standard and the rules the commands share, with the English translation in `references/en/` |
| `assets/templates/` | The templates copied into each project |
| `scripts/` and `hooks/` | The JavaScript filters: the per-step validator and the Claude Code and Codex hooks |
| `examples/` | One project per profile with the standard applied by `/aps:init` |
| `docs/` | Decisions, lessons, guidelines, roadmap and architecture of this repository |
| `tests/` | The repository and catalog checks, and the skill's evaluation cases |

Checks, with Python 3.11 or later, [Ruff](https://docs.astral.sh/ruff/) and Node.js 20.19 or later:

```bash
python tests/check.py                    # links, commands, templates and format
ruff check tests                         # style of the checks' code
ruff format --check tests                # format of the checks' code
npm ci && npx eslint .                   # style of the JavaScript filters
npx prettier --check .                   # format of the JavaScript filters
node --test "tests/scripts/*.test.js"    # validator and hooks
```

The catalog check, `tests/catalog.py`, uses an optional GitHub token: see [.env.example](../.env.example).

How to test the skill on a project: [testing.md](guidelines/testing.md#prueba-real) (Spanish). To understand how it is built, start with [architecture.md](architecture.md); what is pending is in [roadmap.md](roadmap.md).

To propose a change, read [CONTRIBUTING.md](../.github/CONTRIBUTING.md); for security issues, [SECURITY.md](../.github/SECURITY.md).

**License:** [MIT](../LICENSE).
