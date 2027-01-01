# Files

> Translation of [files.md](../files.md). The Spanish version is the reference.

Which templates are created depending on what is detected, and how they are filled in.

## When each one is created

| Template | When |
|---|---|
| `AGENTS.md`, `CLAUDE.md`, `README.md`, `.editorconfig`, `docs/architecture.md`, `docs/glossary.md`, `docs/preferences.md`, `docs/adr/`, `docs/lessons/`, `docs/guidelines/README.md`, `readme-style.md`, `docs/guidelines/coding.md`, `security.md`, `testing.md`, `git.md`, `writing.md` | Always |
| `docs/guidelines/dependencies.md` | Code |
| `.codex/rules/git.rules` | Always: in Codex, it asks before uploading. The summary says to trust the project and restart Codex |
| `CHANGELOG.md` | Outside GitHub (on GitHub, release-please creates it) |
| `.github/pull_request_template.md`, `.github/dependabot.yml`, `.github/workflows/ci.yml` and `release-please.yml`, `release-please-config.json`, `.release-please-manifest.json` | GitHub |
| `.github/workflows/architecture.yml` | GitHub and Modules |
| `docs/guidelines/api.md`, `.github/workflows/openapi.yml`, `.spectral.yaml` | API (the last two, on GitHub) |
| `docs/guidelines/frontend.md` and `design.md` | Interface |
| `docs/user-guide.md` | Interface; an API others use; or a skill, plugin, CLI or library that does not fit in the README |
| `docs/data-model.md`, `docs/runbooks/restore-backup.md` | Database |
| `docs/runbooks/deploy.md` | Deployment |
| `.env.example`, `docs/runbooks/rotate-secrets.md` | Secrets |
| `docs/runbooks/incident-response.md`, `docs/postmortems/`, `docs/guidelines/observability.md` | Production |
| `docs/runbooks/release.md` | Publishes releases manually |
| `docs/specs/` | Never at install time: it is created with the first specification |
| `docs/roadmap.md` | Public or Team |
| `.github/CONTRIBUTING.md`, `.github/SECURITY.md`, `.github/CODE_OF_CONDUCT.md`, `.github/CODEOWNERS`, `.github/ISSUE_TEMPLATE/` | Public (the last two, on GitHub) |
| `docs/runbooks/README.md` | With at least one runbook |

Also:

- **A `.gitignore`** with the common block and the language lines ([.gitignore](#gitignore)); the assistant files that are not committed are in [structure.md](structure.md#assistant-files).
- **The missing standard commands** ([structure.md](structure.md#standard-commands)) are not created: they are proposed in the summary with their command (rule 2 of [rules.md](rules.md)).
- **A `LICENSE`** if it is missing in a project that is shared, chosen by the person in the same confirmation.

**Not created:** `docs/README.md` or any file outside the map.

**In a Plugin / Skill** ([structure.md](structure.md#how-the-profile-is-chosen)) the rows apply as in any project: with no API, interface, database or deployment, their documents are not created, and neither are empty code folders.

- The **Evals** section of `testing.md` stays only if the project has evals, which in a plugin go in `tests/evals/`; otherwise it is removed.
- With release-please, every manifest with a version (`.claude-plugin/`, `.codex-plugin/` and `.agents/plugins/`) goes in `extra-files`, with `"type": "json"` and its `jsonpath` (`$.version` or `$.plugins[0].version`).

**The guidelines** (`docs/guidelines/`) are filled in with what the project already does: the framework, the validation library, the existing error format, the theme or the CSS variables. Each section without information stays `Por definir.`

**Template placeholders:**

| Placeholder | Source |
|---|---|
| `{{STANDARD_VERSION}}` | The contents of `VERSION`, at the plugin root |
| `{{ACTION:<dueño/repositorio>}}` | The action pinned to the commit of its latest release, with the tag in a comment (`actions/checkout@<commit> # <etiqueta>`): `gh api repos/<dueño/repositorio>/releases/latest` and `gh api repos/<dueño/repositorio>/git/ref/tags/<etiqueta>` |
| `{{PROFILE}}`, `{{PROFILE_RULE}}` | The profile, and its Start and Dependencies columns in two sentences |
| `{{GUIDE_INTRO}}`, `{{GUIDE_NEEDS}}`, `{{GUIDE_HELP}}` | In the user guide: who it is for and what it lets them do, in one or two sentences; what the person needs (device, browser, account, permissions), as a list; and who to turn to. What is unknown, `Por definir` |
| `{{PROBLEM_SEEN}}`, `{{PROBLEM_CAUSE}}`, `{{PROBLEM_FIX}}` | In the user guide, one row per error message or empty state the code shows: the exact text, its cause and what the person does. If there is none, one row with `Por definir` |
| `{{USER_TASK}}`, `{{TASK_STEPS}}`, `{{TASK_RESULT}}` | In the user guide, one section per task the person does in the interface: its name, the numbered steps and what they see at the end. Only what can be seen in the code; the rest, `Por definir` |
| `{{INSTALL_COMMAND}}`, `{{RUN_COMMAND}}`, `{{TEST_COMMAND}}`, `{{LINT_COMMAND}}`, `{{FORMAT_COMMAND}}`, `{{BUILD_COMMAND}}` | The project's standard commands. A row of the command table without a command is removed. Installation uses the lock file (`npm ci`, `pnpm install --frozen-lockfile`, `uv sync --locked`) only if it is in the repository; otherwise, the normal command (`npm install`, `pnpm install`, `uv sync`), and the summary proposes generating and committing it. In the CI, the lint step is only included if the linter has its configuration in the repository (`eslint.config.js`, `[tool.ruff]`, `.golangci.yml`…) and, if it was just installed, the code passes it; otherwise, it is removed and the summary proposes it. A CI step without a command is removed entirely, with its name. Outside the table, a missing command is written `Por definir` and a code block without commands is removed |
| `{{COVERAGE_COMMAND}}` | The language's test-with-coverage command ([structure.md](structure.md#tests)) |
| `{{CODE_LOCATION}}`, `{{TEST_LOCATION}}` | Where they already are. If the code is organized by feature in another folder (`src/orders/`), new code follows that pattern; `src/features/` only in an empty project |
| `{{BRANCH_MODE}}` | `troncal`, `con versiones` or `según modelo` (with its table below, [git.md](git.md#branch-model)): the one the person chooses ([git.md](git.md#methodology)) or the one in their [preferences](process.md#preferences); with neither, `troncal` |
| `{{HISTORY_MODE}}` | `por cambio` or `por día`: the one the person chooses ([git.md](git.md#history)) or, if they say nothing, the one in their [preferences](process.md#preferences); with neither, `por cambio`. The plan says so in **Avisos** |
| `{{NAMING_LANGUAGE}}`, `{{CONTENT_LANGUAGE}}` | The language of the code names and that of the documents and commits |
| `{{SPECS_LOCATION}}` | `docs/specs/<funcionalidad>/` or `openspec/`, depending on what the project uses |
| `{{API_LOCATION}}` | With API: " Contract: `docs/api/openapi.json`, generated with `<comando>` in the same change that modifies the API." Without API: empty |
| `{{CHANGELOG_RULE}}` | On GitHub: "The CHANGELOG is written by release-please from the commits." Outside: "Entry in `CHANGELOG.md` in the same change." |
| `{{TOOLS}}` | One list item (`- `) per installed tool, with its version and the command a teammate uses to install it; if there are none, the placeholder and its line are removed (the `aps` line always stays below) |
| `{{DEFAULT_BRANCH}}`, `{{CURRENT_VERSION}}` | The main branch (with a model, the integration one, except in release-please, which uses the production one; the CI also runs on every permanent branch) and the last published version; if the project never published, `0.0.0`, so the first one is `0.1.0` |
| `{{RELEASE_TYPE}}` | `node`, `python`, `go`, `rust`, `java`, `maven`, `php`, `ruby` or `simple` (for anything else, such as C# or a project without a manifest) |
| `{{DEPENDABOT_ECOSYSTEM}}` | `npm`, `pip`, `uv`, `gomod`, `cargo`, `maven`, `gradle`, `nuget`, `composer` or `bundler`, `terraform` or `docker`; if the project has none, that entry is removed and only the `github-actions` one remains |
| `{{OPENAPI_COMMAND}}` | The commands that install dependencies and write `docs/api/openapi.json` ([documents.md](documents.md#openapi)), one per line with the indentation of the `run: |` block. If it does not exist, the script is proposed in the summary |
| `{{SPECTRAL_VERSION}}`, `{{OASDIFF_TAG}}` | The latest published version of Spectral (`npm view @stoplight/spectral-cli version`) and the latest oasdiff tag (`gh release view --repo oasdiff/oasdiff --json tagName`), checked when installing and when updating |
| `{{ARCHIFY_LANGUAGE}}` | `ts` (also for JavaScript), `py`, `java`, `go`, `rust`, `c` or `cpp` |
| `{{ARCHIFY_VERSION}}` | The latest Archify tag (`gh release view --repo tt-a1i/archify --json tagName`), the same one recorded in `{{TOOLS}}` |
| `{{CI_SETUP}}` | The language's `actions/setup-*` steps, complete (`- name:`, `uses:` and `with:`), pinned as `{{ACTION:...}}` and with the indentation of the other steps (six spaces); if they are not needed, the placeholder and its blank line are removed |
| `{{READING_MAP}}` | The rows of "Qué leer según la tarea" in `AGENTS.md`, `\| Tarea \| Lee \|`, with the guides the project has: any change (`docs/preferences.md` and the index of `docs/lessons/`), code, new dependency, Git, the README, a document or an answer (the README row has `readme-style.md` and `writing.md`), secrets, API, interface, production, a documents-only change (organic level) and a high-risk change. A row without guides is removed, and every guide of the project appears in some row |
| `{{GUIDES_INDEX}}` | One row per guide of `docs/guidelines/README.md`: `\| [coding](coding.md) \| When writing or changing code \|`, following the pattern of the Applies column of `docs/lessons/README.md` |
| `{{PROJECT_NAME}}`, `{{PROJECT_SUMMARY}}` | The name and a sentence on what it is and what it is for, without sales adjectives |
| `{{REQUIREMENTS}}` | All the requirements in one sentence: system, language and version, services and accounts |
| `{{SETUP_COMMANDS}}` | All the commands, in order, to get it working from scratch: clone, install, configure and run |
| `{{USAGE_EXAMPLE}}` | A real usage example in one or two sentences, and what happens next |
| `{{SECURITY_PRINCIPLE}}`, `{{SECURITY_DATA}}`, `{{SECURITY_LIMITS}}` | The security principle in one paragraph, the rows of the Data and Location table, and what the project does **not** do |
| `{{TEST_COMMANDS}}` | The test commands, one per line, each with its comment (`npm test  # servidor`) |
| `{{LICENSE}}` | The license with its link (`[MIT](LICENSE)`); without a license, the line is removed |
| `{{STRUCTURE}}`, `{{GLOSSARY}}`, `{{ENTITIES}}`, `{{DESIGN_TOKENS}}`, `{{TESTING_TYPES}}` | The rows of those tables, taken from the project: main folders, domain terms, entities, design tokens and test types |
| `{{RUNBOOKS}}` | One row per runbook created: `\| [deploy](deploy.md) \| When to use it \| Nunca \|` |
| `{{ARCHITECTURE_DIAGRAM}}`, `{{MODULES}}` | The Mermaid module diagram (from Archify, or by hand from the imports) and one row per module with its responsibility |
| `{{DATA_MODEL}}` | The entities and relationships in `erDiagram` syntax; without entities, the whole Mermaid block is removed and `Por definir.` remains |
| `{{ENV_VARIABLES}}` | For each variable, a comment line saying what it is for and below it `NAME=`, without a value |
| `{{ROADMAP_VISION}}`, `{{ROADMAP_NOW}}` | The vision from the README and the open issues being worked on now, each with its link (and its milestone or specification if they have one); if there are none, `Por definir` |
| `{{CODEOWNERS}}`, `{{CONDUCT_CONTACT}}` | The people with write permission on GitHub (`gh api repos/<dueño>/<repo>/collaborators --jq '.[]\|select(.permissions.push)\|.login'`, as `@user`), and a contact for whoever maintains the project; without a contact, the private report in the Security tab |

When filling in:

- **No `{{...}}` placeholder is left unreplaced.** A table-rows placeholder without data becomes a `Por definir` row with as many cells as columns. In the README, the table, block or line without data is removed (such as Tests without commands).
- **`<!-- -->` comments are kept.**
- **In the README**, the Security section is removed if the project does not handle data, credentials or permissions and has no risks (along with its menu link), and so is the `.env.example` sentence if that file does not exist. If the project uses another example file, such as `.dev.vars.example`, that one is named.
- **A link to a file that is not created** becomes its name without a link, such as `.env.example` and `rotate-secrets.md` in `security.md`, or `incident-response.md` in `deploy.md`.
- **The sections** are chosen from the catalog in `docs/guidelines/readme-style.md`: **Usage** becomes **Commands** or **Examples** if the project calls for it, with its menu link changed the same way.
- **The logo**, if the project has its own, replaces the header title as [documents.md](documents.md#readme) says.
- **`docs/architecture.md`** is generated with Archify, or by hand from the imports if Archify cannot run, with a notice to regenerate it.

## .gitignore

A single `.gitignore` at the root, with the common block of [the template](../../assets/templates/.gitignore) and, below it, the language or profile lines.

- **The common block** ignores system files, secrets and environment variables (`.env` and its variants, keys and certificates; the example `.env.example` is committed), the assistants' personal settings and coverage. It is the same list the filters treat as secrets.
- **Committed** are the team's skills and settings (`.claude/skills/`, `.agents/skills/` and `.claude/settings.json`), and no path on the [map](structure.md#repository-map) is ever ignored: `docs/`, `.github/` and the root documents.
- **The language or profile lines** are added according to what was detected:

| Language | Lines |
|---|---|
| JavaScript and TypeScript | `node_modules/` `dist/` `build/` `.next/` `.turbo/` `.eslintcache` |
| Python | `__pycache__/` `.venv/` `venv/` `.pytest_cache/` `.ruff_cache/` `.mypy_cache/` `*.egg-info/` `dist/` `build/` |
| Go | `bin/` `*.test` `*.out` |
| Rust | `target/` |
| Java and Kotlin | `target/` `build/` `.gradle/` `out/` `*.class` |
| C# | `bin/` `obj/` `TestResults/` `*.user` |
| PHP | `vendor/` `.phpunit.cache/` |
| Ruby | `.bundle/` `vendor/bundle/` |
| Infrastructure | `.terraform/` `*.tfstate` `*.tfstate.*` |
| Mobile | `.expo/` `Pods/` `.gradle/` `build/` `*.apk` |
| Data and ML | `.ipynb_checkpoints/` `mlruns/` `.venv/` |
| Monorepo | `node_modules/` `.turbo/` `.nx/` |

- **An existing `.gitignore`** only receives the lines it is missing, the ones Git does not already apply, without duplicating or reordering what it has (rule 1 of [rules.md](rules.md#rules)).
- **What is already committed and now ignored** is flagged in the plan with its command (`git rm --cached <path>`), without deleting it from the history.
- **It is checked** with `node <plugin root>/scripts/validate.js gitignore .`: secrets and personal files ignored, no map path hidden, and nothing committed that is now ignored.

## Existing README

If the project already has a README and it does not follow `docs/guidelines/readme-style.md` or the format of [documents.md](documents.md#readme), the plan includes **"README: reorganized"**:

- **Nothing useful is lost:** each piece of information goes to its catalog section. Repeated content is merged, risk warnings go to Security and whatever does not fit is reported.
- **Nothing is made up:** what is missing is not written, and the summary says so.
- **Only what adds value:** whatever does not fit in the README sections (limits, frequently asked questions, details) moves to the `docs/` document that already covers that topic (the specification, a guide or a runbook) with a link, or is removed if it is already in another document. The agentic-project-standard badge left by earlier versions is removed.
- **Shown in full:** the new README is shown in the same single plan confirmation. If the person does not want it, the README stays as it was.

A README follows the standard only if it meets `readme-style.md` and every point of [documents.md](documents.md#readme); what can be measured, with `validate.js readme`. If it meets them, it is not touched. If it fails one, even if the change is small, the plan proposes reorganizing it and shows it: nothing in the README changes without being shown.

## Misplaced documents

If a document exists but is not where the [map](structure.md#repository-map) says, the plan includes moving it, for example `ROADMAP.md` → `docs/roadmap.md` or `CONTRIBUTING.md` → `.github/CONTRIBUTING.md`:

- **Only documents, never code.**
- **With `git mv`,** to keep its history, and with the standard name of the new location.
- **To a place Git does not ignore:** before moving or creating a document, `git check-ignore -v <destination>`. If a `.gitignore` line covers it, the plan fixes it (for example, `argoz/` becomes `/argoz/`) and says so in **Avisos**.
- **The links** that pointed to the old location **are updated** across the whole repository.
- **What does not fit in the map** (notes, drafts, `TODO.md`, loose documents) is neither moved nor deleted: it is shown in the plan with a proposal (merge it into a standard document, move it to its place or delete it) and the person decides: the proposal is applied with the *yes* to the plan, and the person can change it in that same answer, without a second question.
- **Each move is shown** in the plan before it is applied.
