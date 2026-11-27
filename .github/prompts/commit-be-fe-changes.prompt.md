---
description: "Run a combined backend + frontend commit flow with clean staging, generated-file exclusions, staged review, and US-number commit messages."
argument-hint: "Scope and US number, e.g. US-R7 + US-C1 follow-up fixes"
agent: "agent"
---

Prepare combined commits for `more-api` and `more-frontend` for: **$ARGUMENTS**

Decision mode (mandatory):
1. Do not run open-ended discussions.
2. When a decision is needed, present concise options, reasons for each, and one recommended best action.
3. Pause for user decision before executing the branch that depends on that choice.

Execution order:
1. Backend commit flow (run first)
2. Frontend commit flow (run second)

Rules:
- Use non-interactive git commands only.
- Never include generated artifacts, logs, build outputs, test reports, or temporary files.
- Show staged file list before each commit.
- If unrelated changes are detected, stop and present split options with reasons and one recommended best action, then wait for user decision.

Backend staging exclusions:
- `target/**`
- `**/surefire-reports/**`
- `**/jacoco.exec`
- `**/site/jacoco/**`
- `**/*.log`
- `test-output.txt`
- `tmp-*.txt`
- `**/.DS_Store`

Backend staging command pattern:
`git -C more-api add -A -- . ':!target/**' ':!**/surefire-reports/**' ':!**/jacoco.exec' ':!**/site/jacoco/**' ':!**/*.log' ':!test-output.txt' ':!tmp-*.txt' ':!**/.DS_Store'`

Frontend staging exclusions:
- `node_modules/**`
- `dist/**`
- `.angular/**`
- `coverage/**`
- `**/*.log`
- `test-ng.log`
- `tsc-livingcv.log`
- `**/.DS_Store`

Frontend staging command pattern:
`git -C more-frontend add -A -- . ':!node_modules/**' ':!dist/**' ':!.angular/**' ':!coverage/**' ':!**/*.log' ':!test-ng.log' ':!tsc-livingcv.log' ':!**/.DS_Store'`

Commit message format (both repos):
- `feature(US-XXXX): short summary`
- Backend example: `feature(US-R7): seed missing scanned skills with synonym-aware dedupe`
- Frontend example: `feature(US-C1): refine opportunity feed sections and copy`

Before committing each repo:
1. Run `git status --short`
2. Run `git diff --cached --name-only`
3. Confirm staged scope is correct
4. Commit

After both commits:
- Show latest commit in each repo with `git log -1 --oneline`.
Status marker rules (mandatory):
1. Use symbol-first status markers, not checkbox labels, for story/ticket state:
   - `?` for implemented/completed
   - `?` for in progress/deferred/partial
   - `[ ] Not started` for pending acceptance criteria items
2. Do not write status text in this format: `[x] Implemented (...)`.
3. When updating existing acceptance criteria from completed work, prefer `?` phrasing aligned with surrounding document style.
