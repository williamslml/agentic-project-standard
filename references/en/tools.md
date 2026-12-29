# Tools

> Translation of [tools.md](../tools.md). The Spanish version is the reference.

The tools in the [catalog](catalog.md), the GitHub settings and monorepos.

## Installation

Which tool is installed, when, where and how is in the [catalog](catalog.md), one section per tool. Here, how what is already there is detected, which version is installed and how it is checked.

- **What is already installed is updated, not reinstalled.** Before the plan, each tool is checked:
  - Per-person plugins: `claude plugin list --json` and `codex plugin list`. If it is there, it is updated with `claude plugin update <plugin>` or, in Codex, with `codex plugin marketplace upgrade` and `codex plugin add <plugin>` again.
  - Copied skills: the folder in `.claude/skills/` and `.agents/skills/` (Archify, in `~/.claude/skills/` and `~/.agents/skills/`, with its version in `skill-release.json`) and its version recorded in `AGENTS.md`. If it is older than the latest, the whole folder is replaced with the new one; if there is no recorded version, it is compared with the latest and recorded.
  - GitHub CLI: `gh --version`; if it is there, it is not touched.
  - Each tool ends up in one of three states: up to date (not touched), updated (from which version to which) or installed.
  - Except for Archify, if a catalog skill is already installed in the personal folder (`~/.claude/skills/`, `~/.agents/skills/`) or as a plugin, it is still copied into the project so the team has it, and the plan warns that both exist.
- **Always the latest version,** checked at that moment (`gh release view --repo <dueño/repositorio> --json tagName`, or `git ls-remote --tags` if the API does not respond); it is recorded in `{{TOOLS}}`.
- **Without network,** no version is written from memory: everything that does not depend on a version is created, and the workflows and skill copies are left in the summary as pending for `/aps:update` (`$aps:update` in Codex) with a connection.
- **The skill folders are protected:** Claude Code asks for permission to write in `.claude/` and Codex in `.agents/`. The plan warns about it; if it is not granted, say which copy is missing.
- **Checked at the end:** after the tools step, `node <raíz del plugin>/scripts/validate.js herramientas .` checks that each copied skill is in `.claude/skills/` and `.agents/skills/` with its `SKILL.md` and its license, that Archify is not inside the project and is in the personal folder, that the per-person plugins are installed and that the versions match `AGENTS.md`. What it lists goes in the summary, under **Pendiente**, with its command.

**GitHub settings,** each one in view in the plan; without admin permission, they are left as steps for the person:

| Setting | Command |
|---|---|
| Squash only and delete the branch | `gh repo edit --enable-squash-merge --enable-merge-commit=false --enable-rebase-merge=false --delete-branch-on-merge` |
| Actions that create pull requests | `gh api -X PUT repos/<dueño>/<repo>/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=true` |
| Protected branch | `gh api -X PUT repos/<dueño>/<repo>/branches/<rama principal>/protection --input -` with `{"required_status_checks":{"strict":true,"contexts":["<trabajo de CI>"]},"enforce_admins":false,"required_pull_request_reviews":{"required_approving_review_count":<aprobaciones>},"restrictions":null}`. `<trabajo de CI>` is the name of the project's test job (`Pruebas` in the template, or the one its CI already has); `<aprobaciones>` are those [git.md](git.md#pull-requests) asks for: 1 with Team and 0 working alone |
| Secret protection | `gh api -X PATCH repos/<dueño>/<repo> --input -` with `{"security_and_analysis":{"secret_scanning":{"status":"enabled"},"secret_scanning_push_protection":{"status":"enabled"}}}` |
| Private vulnerability reporting | `gh api -X PUT repos/<dueño>/<repo>/private-vulnerability-reporting` |
| Security updates | `gh api -X PUT repos/<dueño>/<repo>/vulnerability-alerts` and, then, `gh api -X PUT repos/<dueño>/<repo>/automated-security-fixes` |
| Labels | `gh label create <nombre> --force` for each label in [git.md](git.md#issue-labels) |

**With a [branch model](git.md#branch-model):** branch protection is applied to every permanent branch before turning on automatic deletion, which then leaves them alone. Merging between permanent branches without squash also needs merge commits to be allowed, ideally limited to them with a ruleset. The person decides and applies that setting: it goes in the summary as their step, and if they already turned it on, it is not turned off again.

**Monorepo:** one `AGENTS.md` per package with its profile and commands; release-please with one entry per package and `include-component-in-tag: true`; Dependabot with `directories`; CI as a matrix or with the workspace manager; one OpenAPI contract per service in `<paquete>/docs/api/`; `docs/architecture.md` at the root with the packages.
