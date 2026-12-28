<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/logo-oscuro.svg">
  <img src="images/logo.svg" alt="agentic-project-standard" width="460">
</picture>

**A project organization standard for software built with AI coding agents.**

<p>
  <img src="https://img.shields.io/badge/license-MIT-22c55e?style=for-the-badge" alt="MIT license">
  <img src="https://img.shields.io/badge/compatibility-Claude_Code_and_Codex-0ea5e9?style=for-the-badge" alt="Compatible with Claude Code and Codex">
</p>

[Installation](#installation) · [Usage](#usage) · [Standard](#standard) · [Development](#development) · [Español](../README.md)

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

## Usage

In your project folder, type `/aps:init`: the assistant shows you the plan, asks once and organizes the project.

| Action | Claude | Codex |
|---|---|---|
| Apply | `/aps:init` | `$aps:init` |
| Update | `/aps:update` | `$aps:update` |
| Audit | `/aps:audit` | `$aps:audit` |
| Fix code and documents | `/aps:fix` | `$aps:fix` |
| Check in seconds | `/aps:check` | `$aps:check` |
| Remove | `/aps:remove` | `$aps:remove` |
| Only one part | `/aps:update deploy`, `/aps:audit readme` | `$aps:update deploy`, `$aps:audit readme` |

Only `/aps:fix` touches your code, after your yes; no command commits without asking, and the standard adds only what you need today: see the [examples](../examples), one per profile.

## Standard

The standard and its templates are written in Spanish; file, folder and key names follow standard English conventions. For example, [Documents](../references/en/documents.md#readme) says what a README looks like: three or four sections, addressing you and with no blanks left to fill.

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
| `skills/` | The commands: `init`, `update`, `check`, `audit`, `fix` and `remove` |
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
