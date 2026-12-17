# Catalog

> Translation of [catalog.md](../catalog.md). The Spanish version is the reference.

The tools that are part of the methodology: each one maintains a document of the standard or guides the project's development process. What only optimizes the assistant on each person's machine (summarizing commands, navigating symbols, looking up external documentation) is left out. The skill installs them within the plan the person confirms once. Each one covers a different need: none duplicates another or the standard.

Licenses and data each tool sends, checked on 2026-12-09 in its official repository.

**Always the latest version:** the skill looks it up when installing or updating and records it in the project ([tools.md](tools.md#installation)). The GitHub actions in the templates are pinned to the commit of their latest version, and Dependabot keeps them up to date.

| Tool | Need | When | License | Network |
|---|---|---|---|---|
| [agent-skills](#agent-skills) | Development process | Always | MIT | Nothing |
| [Archify](#archify) | Architecture diagrams | Projects with modules | Apache-2.0 | A daily update check, which can be turned off |
| [GitHub CLI](#github-cli) | GitHub from the terminal | If the project is on GitHub | MIT | Usage statistics, which can be turned off |
| [OpenAPI and oasdiff](#openapi-and-oasdiff) | API contract | Projects with an API | Apache-2.0 | Nothing |
| [Modern Web Guidance](#modern-web-guidance) | Web best practices | Web projects | Apache-2.0 and CC-BY 4.0 | Usage statistics, which can be turned off |
| [frontend-design](#frontend-design) | Interface design | Web projects | Apache-2.0 | Nothing |
| [Ponytail](#ponytail) | Writing only the necessary code | Projects with code | MIT | Nothing |
| [release-please](#release-please) | CHANGELOG, version and release | If the project is on GitHub | Apache-2.0 | Nothing outside GitHub |
| [Dependabot](#dependabot) | Up-to-date dependencies | If the project is on GitHub | GitHub service | Nothing outside GitHub |
| [Spectral](#spectral) | Complete API contract | Projects with an API | Apache-2.0 | Statistics when installing via npm, which can be turned off |

**Required depending on the project.** Tools marked **Always** are installed in every project. The others are just as required when the project meets their condition ([detection traits](rules.md#detection)); if it does not, they are not installed and the audit marks them as *Not applicable*. A documentation or configuration repository, for example, does not get Ponytail or Archify.

## Who decides on each topic

- **Branches, commits, pull requests, versions, documents, ADRs, structure and `AGENTS.md`:** this standard. If an agent-skills skill (`git-workflow-and-versioning`, `documentation-and-adrs`, `context-engineering`) proposes something else on these topics, the standard is followed.
- **Specifying, planning, building, testing, debugging and reviewing:** agent-skills. The standard does not cover that.
- **The `docs/architecture.md` diagram:** Archify.
- **Web platform best practices** (accessibility, performance, compatibility): Modern Web Guidance. **Visual criteria for interfaces:** frontend-design.
- **API contract:** OpenAPI; Spectral checks that it is complete and oasdiff that it breaks nobody.
- **Writing only what is necessary while coding:** Ponytail. **Simplifying afterwards:** agent-skills' `code-simplification`.
- **CHANGELOG, version and tag:** release-please, from the commits.

## Skills in the project

A skill is committed to the project, in `.claude/skills/` and `.agents/skills/`, only if it meets all four conditions; otherwise it goes per person (like Archify).

- **Text only:** Markdown, JSON or YAML and its license; no file that runs.
- **Small:** under 100 KB for the whole folder.
- **With its license,** copied next to it.
- **With its version noted** in "Herramientas del proyecto" of `AGENTS.md`, or its date if the repository does not publish versions.

`/aps:update` compares that version with the latest published one and proposes replacing the whole folder. `/aps:audit` measures it with `scripts/validate.js herramientas`: version, license, that it does not run code or weigh too much, and whether the same skill is also installed as a plugin (the duplicate copy is flagged, and allowed).

## agent-skills

[addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) · MIT. Skills for each stage of development: define, plan, build, verify, review and ship.

| Assistant | Installation |
|---|---|
| Claude Code | `claude plugin marketplace add addyosmani/agent-skills` and `claude plugin install agent-skills@addy-agent-skills` |
| Codex 0.122 or later | `codex plugin marketplace add addyosmani/agent-skills` and `codex plugin add agent-skills@agent-skills` |

- Requires Git. The marketplace clones over SSH; without SSH keys: `git config --global url."https://github.com/".insteadOf git@github.com:`.
- It ships bash hook scripts, which may not work on Windows without Git Bash.

## Archify

[tt-a1i/archify](https://github.com/tt-a1i/archify) · Apache-2.0. A skill that generates architecture diagrams from the code. The assistant uses it to maintain `docs/architecture.md`, and its code analysis, which needs no assistant, checks in the CI that the code still respects the architecture.

- **Installation per person:** the `archify/` folder from its latest release (`git clone --depth 1 --branch <latest tag> https://github.com/tt-a1i/archify.git`) is copied, with its license, to `~/.claude/skills/archify/` and to `~/.agents/skills/archify/`. It needs Node.js. It is not copied into the project, because it weighs about 26 MB and 670 files; `AGENTS.md` records the version and how to install it.
- **In the CI:** the `architecture.yml` workflow downloads it at the recorded version, outside the project, on every run. `/aps:update` bumps that version.
- **Network:** it checks for updates once a day; it only notifies, it does not download anything. It is turned off with `ARCHIFY_UPDATE_CHECK_DISABLED=1`.
- **Remove:** delete `archify` from `~/.claude/skills/` and `~/.agents/skills/`, and the `architecture.yml` workflow.

## GitHub CLI

[cli/cli](https://github.com/cli/cli) · MIT. Pull requests, issues and CI from the terminal, without an MCP server that consumes context.

- **Installation:** Windows `winget install --id GitHub.cli --source winget`; macOS `brew install gh`; Linux, the official apt or rpm repositories. Then, `gh auth login` and `gh config set telemetry disabled`.
- **Network:** it sends usage statistics by default; `gh config set telemetry disabled` turns them off.
- **Remove:** `winget uninstall --id GitHub.cli` or `brew uninstall gh`.

## OpenAPI and oasdiff

[oasdiff](https://github.com/oasdiff/oasdiff) · Apache-2.0. Compares two versions of the contract and says which changes are incompatible. [OpenAPI](https://spec.openapis.org/oas/latest.html) is the format of the API contract, in `docs/api/openapi.json` ([documents.md](documents.md#openapi)).

- **Local installation:** macOS and Linux `brew install oasdiff`; Windows, the binary from its latest release; with Go, `go install github.com/oasdiff/oasdiff@latest`.
- **Usage:** `oasdiff breaking <previous-contract> docs/api/openapi.json --fail-on ERR`. In the CI its latest binary is downloaded with `gh release download`.
- **Network:** the program sends nothing. Its hosted MCP server is not used, since it does send the contract to its service.

## Modern Web Guidance

[GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) · code Apache-2.0, guides CC-BY 4.0. Best practices for frontend, accessibility, performance and browser compatibility.

| Assistant | Installation |
|---|---|
| Claude Code | `claude plugin marketplace add GoogleChrome/modern-web-guidance` and `claude plugin install modern-web-guidance@googlechrome` |
| Codex | `codex plugin marketplace add GoogleChrome/modern-web-guidance` and `codex plugin add modern-web-guidance@googlechrome` |

- Needs Node.js 22 or later.
- **Network:** it sends anonymous statistics; `DISABLE_TELEMETRY=1` turns them off.

## frontend-design

[anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design) · Apache-2.0 · updated on 2026-09-03. Anthropic's skill for designing interfaces with their own visual criteria, instead of the generic look.

- It is Markdown only: it runs nothing and sends nothing out.
- **Installation in the project:** the `skills/frontend-design/` folder is copied from the main branch of Anthropic's repository, which does not publish releases, with its `LICENSE.txt`, to `.claude/skills/frontend-design/` and to `.agents/skills/frontend-design/`. This way it works the same in Claude Code and in Codex, and the whole team has it when cloning.
- In Claude Code it also exists as a plugin: `claude plugin install frontend-design@claude-plugins-official`.
- **Remove:** delete both folders.

## Ponytail

[DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) · MIT. Before writing code, the assistant climbs a ladder: is it needed?, does it already exist in the project?, does the standard library or the platform provide it?, a dependency? Only at the end, the minimal code with its test. It does not cut validation, error handling, security or accessibility.

- **Only its skill is used, without the plugin.** The `skills/ponytail/` folder from its latest release is copied, with the repository's license, to `.claude/skills/ponytail/` and to `.agents/skills/ponytail/`. This way it runs nothing, works the same in Claude Code and in Codex, and the whole team has it when cloning.
- **Results reported by its author:** 53 % less code and 26 % lower cost across 39 tasks with 5 runs each, without independent verification.
- **Remove:** delete both folders.

## release-please

[googleapis/release-please](https://github.com/googleapis/release-please) · Apache-2.0. Keeps a release pull request open based on the commits with Conventional Commits; when it is merged it writes the `CHANGELOG.md`, bumps the version, creates the `vX.Y.Z` tag and the release on GitHub.

- **Files:** `.github/workflows/release-please.yml`, `release-please-config.json` and `.release-please-manifest.json` (templates in `assets/templates/`).
- **CHANGELOG sections:** those [documents.md](documents.md#changelog) sets by the type of each commit.
- **It only uses the Actions `GITHUB_TOKEN`.** It needs the GitHub setting that lets actions create pull requests ([tools.md](tools.md#installation)). The pull requests it opens with that token do not trigger other CI workflows.
- **Remove:** delete the three files.

## Dependabot

[Dependabot](https://docs.github.com/en/code-security/dependabot) · GitHub service. Opens pull requests when a dependency has a new version, grouped once a week.

- **File:** `.github/dependabot.yml`, with the project's package manager and `github-actions`.
- **It does not consume Actions minutes** on standard runners.
- **Security updates** do not go in the file: the skill enables them as a GitHub setting ([tools.md](tools.md#installation)).
- **Remove:** delete the file.

## Spectral

[stoplightio/spectral](https://github.com/stoplightio/spectral) · Apache-2.0. Checks that the OpenAPI contract is complete: descriptions, examples and error responses.

- **File:** `.spectral.yaml` with `extends: ["spectral:oas"]`. It runs in the CI with `npx @stoplight/spectral-cli lint docs/api/openapi.json`; it needs Node.js 22 or later.
- **Network:** its Scarf dependency may send statistics when installed; `SCARF_NO_ANALYTICS=true` prevents it.

## Reviewed and excluded

| Tool | Reason |
|---|---|
| RTK, Serena, Context7 | They optimize the assistant on each person's machine, not the project |
| Caveman | The short-answers part is requested as an answer preference ([process.md](process.md#preferences)), with nothing to install; the rest (local proxy, usage statistics by default, an account for its automatic mode) breaks [ADR 0003](../../docs/adr/0003-catalogo-una-herramienta-por-necesidad.md). Reviewed on 2026-12-17; it is re-evaluated on 2027-06-17 |
| BMAD-METHOD, AWS AI-DLC | Complete workflows that duplicate agent-skills and write their own folders outside the map (`_bmad/`, `aidlc/`). Reviewed on 2026-12-17 in their official repositories; if a team uses them, it is per person and the standard still rules branches, commits and documents |
| Ponytail plugin | Installs Node hooks and writes to the home folder; only its skill is used |
| skill-creator | Depends on features exclusive to Claude Code; Codex ships its own |
| Ralph loop | Claude Code only, with no iteration limit by default; Codex has `/goal` |
| Playwright, Chrome DevTools | They are testing tools, agent-skills territory |
