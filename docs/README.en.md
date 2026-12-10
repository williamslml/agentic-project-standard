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

[Install](#install) · [Usage](#usage) · [Standard](#standard) · [Development](#development) · [Español](../README.md)

</div>

---

The standard and its templates are written in Spanish; file, folder and key names follow standard English conventions.

## Install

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

## Usage

In your project folder, run:

| Action | Claude | Codex |
|---|---|---|
| Apply | `/aps:init` | `$aps:init` |
| Update | `/aps:update` | `$aps:update` |
| Add | `/aps:add deploy` | `$aps:add deploy` |
| Audit | `/aps:audit` | `$aps:audit` |
| Remove | `/aps:remove` | `$aps:remove` |

They only run when you type the command. Before changing anything it explains, in plain language, what it will create, install or update, and asks once. Tools you already have are only updated. It never overwrites files, never touches or runs the project's code and never commits: when it finishes it tells you what changed, what is left for you and how to undo it.

It starts with only what the project needs; **Update** adds the rest as it grows (an API, a database, a deployment, going to production). **Audit** gives you a score and a badge for the README. See the result in the [examples](../examples), one per profile.

## Standard

| Document | Content |
|---|---|
| [Structure](../references/en/structure.md) | Repository map, folders, assistant files, secrets, commands, formatter, containers, tests and profiles by project type |
| [Documents](../references/en/documents.md) | README, CHANGELOG, roadmap, specs, glossary, guidelines (coding, security, testing, API, frontend, design and observability), ADRs, lessons, runbooks, postmortems, architecture, data model, OpenAPI, license and code of conduct |
| [Git](../references/en/git.md) | Branches, commits, pull requests, merging, versions, labels and repository settings |
| [Process](../references/en/process.md) | What gets updated at each moment, how the project learns from its mistakes and what is added as it grows |
| [Catalog](../references/en/catalog.md) | agent-skills, Ponytail, Archify, release-please, Dependabot, GitHub CLI, Spectral, oasdiff, Modern Web Guidance and frontend-design: what each does, its license and what it sends over the network |

## Development

| Folder | Content |
|---|---|
| `skills/` | The five commands: `init`, `update`, `add`, `audit` and `remove` |
| `references/` | The standard and the rules the commands share, with the English translation in `references/en/` |
| `assets/templates/` | The templates copied into each project |
| `examples/` | One project per profile with the standard applied by `/aps:init` |
| `docs/` | Decisions, lessons, guidelines, roadmap and architecture of this repository |
| `tests/` | The repository checks and the catalog check |

Checks, with Python 3.11 or later and [Ruff](https://docs.astral.sh/ruff/):

```bash
python tests/check.py
ruff check tests
```

The catalog check, `tests/catalog.py`, uses an optional GitHub token: see [.env.example](../.env.example).

How to test the skill on a project: [testing.md](guidelines/testing.md#prueba-real) (Spanish).

To propose a change, read [CONTRIBUTING.md](../.github/CONTRIBUTING.md); for security issues, [SECURITY.md](../.github/SECURITY.md).

**License:** [MIT](../LICENSE).
