# Git: naming and writing

> Translation of [git.md](../git.md). The Spanish version is the reference.

This standard defines how to work with branches and how commits, pull requests and versions are named and written. The plugin filters apply these rules in projects with the standard ([rules.md](rules.md#flow)). If the repository already has its own convention, that one wins.

## Methodology

Trunk-based development: a single main branch, always ready to release, and short branches that go back to it with squash.

- **The main branch** is protected and requires the CI to be green. Nobody works directly on it.
- **Branches** last hours or a few days; how many are opened depends on the [History](#history) mode.
- **Unfinished work** that has to go in before it is done goes behind a feature flag, not in a long branch.
- **Releases** are published from the main branch, with a `vX.Y.Z` tag ([Versions and releases](#versions-and-releases)).
- **No `develop` or `hotfix/*`:** GitFlow duplicates the work of release-please and squash, and adds merges and conflicts between long branches.

The person chooses the branch mode, recorded in `docs/preferences.md` (`Ramas: troncal` or `Ramas: con versiones`). If they say nothing, trunk-based.

| Mode | Branches | When |
|---|---|---|
| Trunk-based | The main branch and short branches | A single released version: almost always |
| With versions | Also, a `release/X.Y` branch per maintained version | Old versions that someone uses have to be fixed, such as a library with users on 1.x and 2.x |

- **A `release/X.Y` branch** starts from the `vX.Y.0` tag and only receives fixes (`fix`). The fix is made first on the main branch and copied with `git cherry-pick`. It is never merged into the main branch.
- **Its releases** (`vX.Y.Z`) are published from that branch, with release-please configured for it or with [release.md](../../assets/templates/docs/runbooks/release.md).

## Branches

Format: `<type>/<effect-in-a-few-words>`, with a ticket number at the end only if the team uses them (`fix/total-negativo-142`).

- **The type is the same as for commits:** `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`, `build`.
- **The description states the effect**, in 2 to 5 words: what someone will notice when it is done.
- **Lowercase, numbers and hyphens**, without spaces, accents, `ñ` or symbols. Fewer than 50 characters.
- **No names of people, dates or empty words** (`tmp`, `final`, `nuevo`, `cambios`, `wip`).
- **Before touching any file:** every change starts on its own branch, created from the up-to-date main branch. Nobody works directly on the main branch. If the assistant is on it when asked for a change, it proposes the branch name and creates it before editing.
- **Short-lived:** they branch off the main branch and are deleted after the merge.
- **Branches by history mode:** how many branches are opened depends on the project's [History](#history) mode.

| Bad | Good |
|---|---|
| `feature/validacion` | `feat/rechazar-correos-invalidos` |
| `rama-ana-2` | `fix/registro-duplicado` |
| `feat/Arreglos_Varios` | `fix/totales-mal-redondeados` |

## History

The person chooses how they want the main branch history, and it is recorded in `docs/preferences.md` (`Historial: por cambio` or `Historial: por día`). If they say nothing, per change.

| Mode | Branches | Main |
|---|---|---|
| Per change | One branch per large change; small ones go in the open branch, each in its own commit | One commit per pull request, with squash: the trail of each large change remains |
| Per day | One branch per day (`chore/dia-AAAA-MM-DD`), with one commit per change | At the end of the day, a single pull request with squash: one commit per day |

- **In both modes,** the detail of each commit is kept in its pull request, and the main branch is not rewritten.
- **Changing mode** means changing that line of `docs/preferences.md`; it applies from the next change.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `<type>(<scope>): <subject>`.

- **The type and the scope are in English**, because versioning tools read them. The subject and the body are in the team's language.
- **The subject states the effect, not the implementation.** Imperative or infinitive, following the history; no trailing period; fewer than 72 characters.
  - Bad: `feat(signup): validate format before saving`
  - Good: `feat(signup): reject emails with an invalid format`
- **A non-trivial change has a body**: what happened before and whom it affected, what changes from the point of view of whoever uses the system, what does not change if someone might assume it does, and how to verify it. In a `fix`, "How to test it" names the test that reproduces the bug. A typo or a rename only needs the subject.
- **An incompatible change** has `!` after the type (`feat(api)!:`) and a `BREAKING CHANGE:` footer saying what stops working and how to adapt.
- **One commit, one logical unit.** Specific paths are added, never a blind `git add .`. No secret goes in ([structure.md](structure.md#configuration-and-secrets)).
- **No AI assistant signatures** (a model's `Co-Authored-By`, "Generated with…"). If the assistant adds one, it is removed before the commit or before opening the pull request. Authorship belongs to whoever makes the commit.

```text
feat(signup): reject emails with an invalid format

Until now signup accepted any text as an email
("ana@", "ana.com") and those people never received the confirmation.

What changes:
- The form rejects a malformed email and explains why.
- Existing accounts are not affected.

How to test it:
- Sign up with "ana@": the error message appears.
- npm test
```

## Pull requests

- **Title:** the subject of the main commit, with the same format.
- **Complete:** an entire feature or fix, with its code, its tests and its documents. The branch holds as many commits as needed; a pull request is not opened for each step, because when merging with squash each pull request leaves one commit on the main branch and the history should read as a list of finished things.
- **Reviewable in one go:** if the description needs "and also" for something unrelated, they are two.
- **Description** with the project template, [`pull_request_template.md`](../../assets/templates/.github/pull_request_template.md): why, what changes, what does not change, how to test it and risks.

- **The assistant waits for CI and tells the person.** After opening the pull request it waits for the result itself (`gh pr checks <number> --watch`, in the background if the assistant can, or whatever the app offers). If it passes, it tells the person and asks about the merge; if it fails, it says what failed and proposes the fix. It never asks them to come back later or to watch CI.
- **Before the merge:** the CI green and a review. With a team, by another person, and the protected branch asks for one approval; working alone, by another assistant session, and the protected branch asks for zero, because nobody can approve their own changes.

## Merge

- **Only with the person's approval.** The assistant makes the changes locally and shows them; it commits, pushes, opens the pull request and merges when the person asks for it for that change. Asking for a change does not authorize uploading it.
- **They confirm it in a dialog, only for what leaves the computer.** The commit opens no dialog, unless its message cannot be told apart from the rest of the command for certain. `git push` opens one and the merge another, saying what is approved and what it includes. The filter does not interpret phrases. In Codex the rules in `.codex/rules/git.rules` ask for the push, the pull request and the merge; they only recognize simple commands (`git push …`, with no redirections or variables) and only load in a trusted project, when the session starts.
- **The pull request does not ask again** if in the same turn the push was approved, finished and the remote branch ended at the same `HEAD`. For that the assistant pushes with plain `git push` (no `cd`, `git -C` or branch switch in the command) and opens the pull request without waiting for another message, with `gh pr create` alone. Otherwise it asks.
- **One question to upload.** When done, the assistant proposes the commit, the push and the pull request in a single question, naming each one (`Shall I commit, push the branch and open the pull request?`). The approval covers only the actions named and only that change. The merge is asked separately, once the CI passes.
- **Always squash:** each pull request is a complete feature or fix and leaves a single commit on the main branch.
- **The squash message follows the commit format**, not the platform's automatic list.
- **Without the pull request number in the subject.** GitHub appends `(#42)` by default; it is removed by writing the subject when merging (`gh pr merge <número> --squash --subject "<asunto>"`, or editing it on the web before confirming). The pull request is still linked from the commit on GitHub.
- **Never the default text** (`Merge branch 'feat/…'`) on the main branch.
- **The branch is deleted** after the merge.
- **Published history** of the main branch is not rewritten, unless the person asks for it explicitly. Then the assistant warns about what it implies (tags, releases, branch protection), does it and records it in an ADR.

## Versions and releases

- **[SemVer](https://semver.org/):** `MAJOR` if something stops being compatible, `MINOR` if something compatible is added, `PATCH` if it only fixes.
- **On GitHub, [release-please](catalog.md#release-please) makes the release:** when its pull request is merged it creates the `vX.Y.Z` tag, the release with that title and its notes from the CHANGELOG. The version comes from the commits: `fix` bumps `PATCH`, `feat` bumps `MINOR` and `!` bumps `MAJOR`. GitHub does not run CI on pull requests opened by the Actions token, so the release-please one is left without checks. Before asking about its merge, the assistant prepares it: it closes and reopens it (`gh pr close <number>` and `gh pr reopen <number>`), which triggers CI with the person's account, updates it with the main branch if needed and waits for the result. Preparing publishes nothing; the merge is asked separately. It is never merged by bypassing branch protection.
- **Outside GitHub:** annotated tag `vX.Y.Z` (`git tag -a`) and notes copied from that version's section of the CHANGELOG.
- **Before `1.0.0`**, any version may break compatibility, and the notes say so.
- **A release is made when there is something to deliver,** not on every merge. The release-please version pull request is left open accumulating changes and is merged when the set brings something to whoever uses the project: a finished feature, a fix someone is waiting for or the end of a stage. Never in the middle of a piece of work.
- **The person decides.** The assistant proposes releasing and says what would go in; it does not merge the version pull request on its own.
- **While the project is being built and nobody uses it, nothing is released.** The first version, `0.1.0`, comes out when it can already be used; `1.0.0`, when it is stable and someone depends on it.

## Issue labels

GitHub's default ones, in English because they are standard and tools recognize them:

| Label | Purpose |
|---|---|
| `bug` | Something does not work |
| `enhancement` | An improvement or something new |
| `documentation` | Documentation only |
| `good first issue` | Good for someone starting on the project |
| `help wanted` | Someone is needed to do it |
| `question` | A question, not a change |
| `dependencies` | Dependency updates (used by Dependabot) |

If more are needed, they follow the same style: in English, lowercase and short.

## Repository settings on GitHub

What this document asks for is applied in the configuration so it is enforced automatically: squash merge only, protected branch, protection against pushing secrets, actions that create pull requests and private vulnerability reporting. The command for each setting is in [tools.md](tools.md#installation).

## Security

- **Never credentials in the remote URL** (`https://user:token@…`). Use the credential manager or SSH.
- **`.env` and files with secrets:** as [structure.md](structure.md#configuration-and-secrets) says.
