# Git: naming and writing

> Translation of [git.md](../git.md). The Spanish version is the reference.

This standard defines how branches, commits, pull requests and versions are named and written. It does not install hooks or block anything. If the repository already has its own convention, that one wins.

## Branches

Format: `<type>/<effect-in-a-few-words>`, with a ticket number at the end only if the team uses them (`fix/total-negativo-142`).

- **The type is the same as for commits:** `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`, `build`.
- **The description states the effect**, in 2 to 5 words: what someone will notice when it is done.
- **Lowercase, numbers and hyphens**, without spaces, accents, `ñ` or symbols. Fewer than 50 characters.
- **No names of people, dates or empty words** (`tmp`, `final`, `nuevo`, `cambios`, `wip`).
- **Before touching any file:** every change starts on its own branch, created from the up-to-date main branch. Nobody works directly on the main branch. If the assistant is on it when asked for a change, it proposes the branch name and creates it before editing.
- **Short-lived:** they branch off the main branch and are deleted after the merge.

| Bad | Good |
|---|---|
| `feature/validacion` | `feat/rechazar-correos-invalidos` |
| `rama-ana-2` | `fix/registro-duplicado` |
| `feat/Arreglos_Varios` | `fix/totales-mal-redondeados` |

## Commits

[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `<type>(<scope>): <subject>`.

- **The type and the scope are in English**, because versioning tools read them. The subject and the body are in the team's language.
- **The subject states the effect, not the implementation.** Imperative or infinitive, following the history; no trailing period; fewer than 72 characters.
  - Bad: `feat(signup): validate format before saving`
  - Good: `feat(signup): reject emails with an invalid format`
- **A non-trivial change has a body**: what happened before and whom it affected, what changes from the point of view of whoever uses the system, what does not change if someone might assume it does, and how to verify it. In a `fix`, "How to test it" names the test that reproduces the bug. A typo or a rename only needs the subject.
- **An incompatible change** has `!` after the type (`feat(api)!:`) and a `BREAKING CHANGE:` footer saying what stops working and how to adapt.
- **One commit, one logical unit.** Specific paths are added, never a blind `git add .`. No secret goes in, not even a "test" one.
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
- **Description** with the project template (`.github/pull_request_template.md`):

```markdown
## Why
The problem and whom it affects, without jargon.

## What changes
- Visible effect, described from the point of view of whoever uses the system.

## What does not change
- What someone might assume does change.

## How to test it
1. A real project command.
2. Manual steps with the expected result.

## Risks
Low, medium or high, and why. What to watch after the merge.
```

- **Before the merge:** the CI green and at least one review by another person, or by another assistant session if working alone.

## Merge

- **Only with the person's approval.** The assistant makes the changes locally and shows them; it commits, pushes, opens the pull request and merges when the person asks for it for that change. Asking for a change does not authorize uploading it.
- **One question to upload.** When done, the assistant proposes the commit, the push and the pull request in a single question, naming each one (`Shall I commit, push the branch and open the pull request?`). The approval covers only the actions named and only that change. The merge is asked separately, once the CI passes.
- **Always squash:** each pull request is a complete feature or fix and leaves a single commit on the main branch.
- **The squash message follows the commit format**, not the platform's automatic list.
- **Without the pull request number in the subject.** GitHub appends `(#42)` by default; it is removed by writing the subject when merging (`gh pr merge <número> --squash --subject "<asunto>"`, or editing it on the web before confirming). The pull request is still linked from the commit on GitHub.
- **Never the default text** (`Merge branch 'feat/…'`) on the main branch.
- **The branch is deleted** after the merge.
- **Published history** of the main branch is not rewritten.

## Versions and releases

- **[SemVer](https://semver.org/):** `MAJOR` if something stops being compatible, `MINOR` if something compatible is added, `PATCH` if it only fixes.
- **On GitHub, [release-please](catalog.md#release-please) makes the release:** when its pull request is merged it creates the `vX.Y.Z` tag, the release with that title and its notes from the CHANGELOG. The version comes from the commits: `fix` bumps `PATCH`, `feat` bumps `MINOR` and `!` bumps `MAJOR`. GitHub does not run CI on pull requests opened by the Actions token, so the release-please one is left without checks: whoever maintains the project closes and reopens it (`gh pr close <number>` and `gh pr reopen <number>`), which triggers CI with their account, and updates it with the main branch if needed. It is never merged by bypassing branch protection.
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

What this document asks for, applied in the configuration so it is enforced automatically:

- **Squash merge only** and **delete the branch on merge.**
- **Protected main branch:** pull request required and the CI green before merging.
- **Protection against pushing secrets** (*push protection*), free in public repositories.
- **Actions can create pull requests,** so release-please works.
- **Private vulnerability reporting enabled,** so the button that `SECURITY.md` mentions works.

## Security

- **Never credentials in the remote URL** (`https://user:token@…`). Use the credential manager or SSH.
- **`.env` and files with secrets**, in `.gitignore` from the first commit. A secret that reached a commit is considered exposed and is rotated.
