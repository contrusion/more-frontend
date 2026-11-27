---
description: "Prepare a clean frontend commit by staging only intended UI/docs changes and excluding generated artifacts, logs, build outputs, and temp files."
argument-hint: "Commit scope and US number, e.g. US-C1: opportunity feed status copy updates"
agent: "agent"
---

Prepare a frontend commit in `more-frontend` for: **$ARGUMENTS**

Decision mode (mandatory):
1. Do not run open-ended discussions.
2. When a decision is needed, present concise options, reasons for each, and one recommended best action.
3. Pause for user decision before executing the branch that depends on that choice.

Workflow:
1. Show current frontend working tree summary.
2. Stage only intended frontend changes while excluding generated artifacts and temporary files.
3. Show staged file list for review.
4. Propose a commit message using the required US-number format.
5. Commit only after review confirmation.

Mandatory exclusions when staging:
- `node_modules/**`
- `dist/**`
- `.angular/**`
- `coverage/**`
- `**/*.log`
- `test-ng.log`
- `tsc-livingcv.log`
- `**/.DS_Store`

Use non-interactive git commands only.

Suggested staging command pattern:
`git add -A -- . ':!node_modules/**' ':!dist/**' ':!.angular/**' ':!coverage/**' ':!**/*.log' ':!test-ng.log' ':!tsc-livingcv.log' ':!**/.DS_Store'`

Commit message rule:
- Use format: `feature(US-XXXX): short frontend summary`
- Example: `feature(US-C1): align opportunity-feed copy and eligibility sections`

If unrelated frontend files are detected, stop and present split options with reasons and one recommended best action, then wait for user decision before committing.
Status marker rules (mandatory):
1. Use symbol-first status markers, not checkbox labels, for story/ticket state:
   - `?` for implemented/completed
   - `?` for in progress/deferred/partial
   - `[ ] Not started` for pending acceptance criteria items
2. Do not write status text in this format: `[x] Implemented (...)`.
3. When updating existing acceptance criteria from completed work, prefer `?` phrasing aligned with surrounding document style.
