# CI of EcoRelay

This sheet records what CI checks and why. The workflows are its translation. If you change one, change the other in the same PR.

1. **What it is:** public (github.com/josortmel/EcoRelay, open source under PolyForm Noncommercial), so it gets full CI with `main` protected. Others install it, so a red `main` is a broken release.

2. **Languages and tools** (pinned versions, configuration in the repo):
    - TypeScript on Bun:
        - Tests: `bun test`. The CI step requires bun's `Ran N tests` summary and `MIN_TESTS` = 850, because a run cut short can still exit 0 (it did for five months).
        - Lint: eslint (`eslint.config.ts`).
        - Format: prettier (`.prettierrc`).
        - Types: `tsc --noEmit`.
    - Each check runs even if another one fails, but only if the install worked.
    - Not used yet, written down so it is a decision and not an oversight:
        - Dead code: no tool yet.
        - Coverage: not measured.

3. **What is promised and what is tested:**
    - Promised: Bun >= 1.3.12 (`engines.bun` in `package.json` and the README).
    - Tested: Bun 1.3.12 (`bun-version` in `ci.yml`). `src/engines.test.ts` fails if the two drift apart.
    - Runner: `ubuntu-24.04`, pinned and never `-latest`.
    - **Gap:** EcoRelay is used on Windows and macOS, but CI only runs Linux. Windows-only behaviour (named pipes, excluded port ranges, the Codex launcher `.cmd`) is tested only at home.

4. **What it touches outside its folder:**
    - The user's home: `~/.eco-relay` (mailboxes, groups, the hub lock and token, and `bridge.json` with its secret), plus `~/.cache/ecorelay`.
    - The live hub of the machine, through its port, token, socket and peer id.
    - How the tests isolate it: `src/test-preload.ts` (loaded by `bunfig.toml`) gives every run a throwaway home and drops relay settings inherited from a live session. Spawned daemons inherit the same environment.
    - Isolation is watched by `src/test-preload.test.ts`: "tests run with a throwaway home directory" and "relay settings of a live session do not leak into tests".

5. **Source and copy:** this repo is the source; nothing is exported from elsewhere. The plugin cache that Claude Code runs is installed from here (`scripts/install.sh`).

6. **Version and releases:**
    - The version lives in `package.json` and is repeated in 9 places. `src/version.test.ts` checks that they all match and that `CHANGELOG.md` has a section for it. `scripts/bump-version.ts` changes all of them at once.
    - Releases are created by CI: the `release` job, on push to `main`, when the `package.json` version has no tag yet, uses the CHANGELOG section as the notes. Nothing is attached.

7. **Protection and hooks:**
    - Required checks on `main`: `check` and `gitleaks`. Strict: the branch must be up to date. Admins are included, and force pushes are off.
    - Commit hook (husky): lint-staged (prettier and eslint on the staged files) plus the typecheck, in a few seconds. The full suite is the CI's job.
    - Push hook: the home privacy gate.
    - The repo is in `REPOS` of the home `subir_a_github.py` hook, so pushes go through a branch and a PR, and CI is waited for.

8. **Flaky tests:**
    - Re-running new or changed tests under CPU load is not done yet (#1465).
    - No randomized-order run: the suite already runs in a single process.

9. **Left out of CI:**
    - Real Claude Code, Codex, Cursor, OpenCode and Antigravity sessions. They are not on the runner, so CI uses the adapters against a test hub; the real ones are betatested at home after a release.
    - The installers (`scripts/install.sh`, `install-opencode-plugin.sh`). They write to the user's real config, so they are run by hand on install.
    - Windows (see 3).

10. **Who sees a red:**
    - On a PR: whoever pushed, through `esperar_ci.sh` and the hook. They fix it in the same branch before moving on.
    - On `main` after a merge: whoever merged. The hook waits for it too, because the release runs there.
    - Scheduled runs: none. Do not add one without saying who reads its result (CI/CD manual, step 10).

11. **Secrets:**
    - `gitleaks` v8.28.0 (docker) over the full history (`fetch-depth: 0`) on every push and PR (`.github/workflows/gitleaks.yml`).
    - Reviewed false positives go in `.gitleaksignore` by exact fingerprint, never by turning a rule off.
    - The home privacy gate runs on every push.
    - Test data shaped like a secret is built in pieces.
    - A real secret found in history is rotated first and only then listed: the May token of the internet relay server, rotated on 4-Dec-2026.
