# Multi-agent workflow for this repo

## Status
Partial implementation; not release-ready.

This workflow is intended to keep backlog creation, implementation, and verification separate so stories are small, reviewable, and independently accountable.

## Goals
- Turn readiness checklists into proper user stories
- Keep each story scoped to a single outcome
- Separate product/story work from ML reliability work
- Use a handoff format that another session or agent can execute without ambiguity

## Reusable templates
- Story template: [STORY_TEMPLATE.md](STORY_TEMPLATE.md)
- Status tracker: [STORY_STATUS_MATRIX.md](STORY_STATUS_MATRIX.md)
- Agent handoff: [AGENT_HANDOFF_TEMPLATE.md](AGENT_HANDOFF_TEMPLATE.md)

## Operating model

### 1. Source-of-truth backlog
Use the docs folder as the canonical backlog for all story work.

This means any user story, roadmap item, implementation note, or delivery checklist that belongs to a feature or release lives in [docs](.) as a tracked story or requirement artifact. Production readiness is just one source of work items; it is not the only canonical backlog source.

Do not let implementation sessions edit backlog artifacts ad hoc without updating the story status and acceptance criteria. Stories should be authored in docs, reviewed, then assigned to a single implementation session.

### 2. Story creation rules
Every story must include:
- Unique ID
- User role
- Goal
- Acceptance criteria
- Scope
- Not in scope
- Dependencies
- Validation command
- Owner
- Status

Use ✅ for completed acceptance criteria and completed story status. Pending items must remain clearly marked as pending rather than silently implied.

### 3. Agent roles

#### Story author / backlog agent
Responsible for:
- converting readiness items into user stories
- removing duplicate or cross-cutting items
- splitting large items into smaller stories
- ensuring each story is executable by one agent/session

#### Implementation agent
Responsible for:
- one story only
- reading the story and existing code/contracts
- making minimal changes
- returning changed files, root cause, and validation evidence

#### Verification agent
Responsible for:
- running the smallest relevant verification command
- checking build/test output
- confirming acceptance criteria against the actual evidence

## Story template

```text
Story ID: US-<AREA>-<NN>
Title: <short descriptive title>
Role: <candidate | recruiter | admin | product owner>
Goal: <what the user wants>
Context: <what is currently missing or incorrect>
Scope:
- <in scope item>
- <in scope item>
Not in scope:
- <out of scope item>
Acceptance Criteria:
- [ ] <criterion>
- [ ] <criterion>
- [ ] <criterion>
Dependencies:
- <dependent story or data model>
Validation:
- Command: <exact command>
- Evidence: <what proves it>
Status: Not Started | In Progress | Complete | Blocked
```

## Example story set derived from production readiness

### US-MR-01: Market readiness score freshness
- Role: Candidate
- Goal: understand when the readiness score was last recalculated
- Acceptance criteria:
  - [ ] The UI shows a last-updated timestamp for the score
  - [ ] The timestamp is tied to the current stored score snapshot
  - [ ] Recalculation triggers are documented and consistent with the scoring contract
- Scope: market-readiness scoring contract and front-end display
- Not in scope: ML parser reliability work
- Validation: `npm run build` and focused score-related tests

### US-MR-02: Per-dimension breakdown and weakest-domain signal
- Role: Candidate
- Goal: see the weakest domain and understand where to focus
- Acceptance criteria:
  - [ ] Total score and dimension subscores are persisted together
  - [ ] Weakest domain is surfaced explicitly
  - [ ] The panel matches the domain model and is not recalculated ad hoc every render
- Dependencies: persisted scoring snapshot model
- Validation: backend score tests and UI build

### US-LCV-01: Living CV weakness panel source-of-truth
- Role: Candidate
- Goal: trust the weaknesses panel because it reflects persisted evidence
- Acceptance criteria:
  - [ ] Panel reads from a canonical model, not stale or dead API dependencies
  - [ ] Empty-state handling is safe and deterministic
  - [ ] Duplicate or stale weakness entries are deduplicated
- Scope: source-of-truth model and panel contract
- Not in scope: broader ML comparison work
- Validation: focused Living CV and market-readiness regression specs

### US-ACTION-01: Domain-aware weakness action routing
- Role: Candidate
- Goal: click a weakness action and be taken to the correct product page
- Acceptance criteria:
  - [ ] Skill gaps route to skill or assessment pages
  - [ ] Certification gaps route to certifications
  - [ ] Goal gaps route to goals
  - [ ] Preference gaps route to profile
  - [ ] Unsupported actions are not misrouted to market readiness
- Scope: Living CV action mapping only
- Not in scope: parser or ML model improvements
- Validation: `npm run build` and relevant component tests

### US-FEAT-01: Interactions admin feature gate
- Role: Admin
- Goal: prevent admin access to Interactions/Events in INT and Production while keeping candidate/recruiter access intact
- Acceptance criteria:
  - [ ] Admin route access is blocked in INT/Production
  - [ ] Candidate and recruiter access remains enabled
  - [ ] Local environment retains admin access for testing
- Validation: route-guard tests and environment configuration checks

## Handoff packet for a second session

Use this block when delegating to another agent or session.

```text
Story ID: <ID>
Title: <title>
Goal: <one sentence>
Scope: <what this session can change>
Not in scope: <explicit exclusions>
Acceptance Criteria:
- [ ] <criterion>
- [ ] <criterion>
Constraints:
- Follow repo conventions in docs/Tech-Debt.md
- Do not broaden scope without approval
- Validate with the smallest relevant command
Output required:
- changed files
- root cause
- fix summary
- validation evidence
```

## Example agent prompt

```text
Work on Story US-ACTION-01 only.
Scope: candidate weakness action routing in the Living CV feature.
Do not change unrelated areas.
Use the repo conventions in docs/Tech-Debt.md.
Do not broaden the task into ML parser work.
Acceptance criteria:
- skill gaps route to the correct skill or assessment experience
- certification gaps route to certifications
- goal gaps route to goals
- preference gaps route to profile
- unsupported actions do not fall through to Market Readiness
Validate with the smallest relevant build/test command.
Return: changed files, root cause, fix, and evidence.
```

## Workflow rule

Keep the following separation intact:
- docs backlog = source of truth for all stories and requirements
- Production readiness checklist = one release-gating artifact within that backlog, not the only backlog source
- User stories = execution units
- Agent sessions = narrow delivery slices
- ML reliability / parser comparison = separate track, not mixed into candidate-facing action work

This prevents “looks complete” features from drifting into vague, unowned or cross-cutting work and keeps the repo-wide story model reusable beyond any single checklist.
