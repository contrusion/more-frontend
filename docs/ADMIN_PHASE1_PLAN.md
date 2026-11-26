# Admin Phase 1 — User Stories & Feature Plan

> Admin Phase 1 gives platform operators full control — user management, content moderation, candidate class oversight, recruiter performance monitoring, ML dataset pipeline tooling, and platform-wide analytics dashboards.

> **Role in focus:** `ADMIN` (`MO_ADMIN` Keycloak role)  
> **Guarded by:** `RoleGuard` on the `/admin` route in `app.routes.ts`  
> **Backend:** `@PreAuthorize("hasRole('ADMIN')")` — all endpoints under `/api/admin/**`  
> **Existing admin entry point:** `AdminComponent` → `/admin/outreach-ml` (ML dataset export, already live)

---

## Context

The platform currently has five user roles: `APPLICANT`, `RECRUITER`, `EMPLOYER`, `HIRING_MANAGER`, and `ADMIN`.  
The admin user is the platform operator — responsible for platform health, user governance, content moderation, ML data pipeline oversight, and analytics dashboards that no other role can access.

The existing admin shell (`AdminComponent`) is already wired with a sidebar card grid and a child `<router-outlet>`, so new admin sections slot in as lazy-loaded child routes.

---

## Epic 1 — User Management

### US-001 · View all platform users (paginated)
**As** an admin  
**I want** to browse a paginated, searchable list of all registered users  
**So that** I can audit who is on the platform and understand the user base at a glance

**Acceptance criteria:**
- Table shows: full name, email, account types (`APPLICANT`, `RECRUITER`, etc.), registration date, premium status
- Filterable by account type and premium flag (mirrors the stubbed `AdminController.listUsers` endpoint)
- Paginated (default 20 per page)
- Search by name or email

**Backend:** `GET /api/admin/users?page=&size=&types=&premium=` (stub exists — needs full implementation)

---

### US-002 · View individual user profile
**As** an admin  
**I want** to click into any user and see their full profile details  
**So that** I can investigate issues, verify identity, or review their data

**Acceptance criteria:**
- Shows all `AppUser` fields: name, email, phone, group, LinkedIn/portfolio URLs, DOB, account types
- For `APPLICANT` users: link to view their Living CV summary (read-only)
- For `RECRUITER` users: shows company association and posted job advertisements count
- Show last login

**Backend:** `GET /api/admin/users/{userId}`

---

### US-003 · Assign / revoke user roles
**As** an admin  
**I want** to add or remove account types from a user  
**So that** I can promote a candidate to recruiter, or revoke access when needed

**Acceptance criteria:**
- Multi-select role checkboxes for all values in `AccountType` enum (`RECRUITER`, `APPLICANT`, `HIRING_MANAGER`, `EMPLOYER`, `ADMIN`)
- Confirmation dialog before saving
- Change is reflected in Keycloak and synced to `user_types` table
- Audit log entry created for the change

**Backend:** `PATCH /api/admin/users/{userId}/roles`

---

### US-004 · Suspend / reactivate a user account
**As** an admin  
**I want** to suspend a user's account  
**So that** I can enforce platform policies without permanently deleting data

**Acceptance criteria:**
- Suspended users receive a 403 on all protected API calls
- Admin UI shows a "Suspended" badge on the user row
- Admin can reactivate with one click
- Suspension reason is recorded (free-text field, required)

**Backend:** `PATCH /api/admin/users/{userId}/status` — uses `AccountStatusInfo` entity (already in domain)

---

## Epic 2 — Recruitment Content Moderation

### US-005 · View all job advertisements (platform-wide)
**As** an admin  
**I want** to see every job advertisement posted on the platform  
**So that** I can identify inappropriate, outdated, or duplicate listings

**Acceptance criteria:**
- Table shows: title, company, recruiter name, job type, experience level, salary range, posted date, status
- Filterable by job type, experience level, and active/inactive status
- Recruiter-scoped view already exists (`GET /api/job-advertisements/{recruiterId}`); admin needs unscoped view

**Backend:** `GET /api/admin/job-advertisements?page=&size=&status=`

---

### US-006 · Remove or flag an inappropriate job advertisement
**As** an admin  
**I want** to take down a job advertisement that violates platform policy  
**So that** candidates are not exposed to fraudulent or harmful listings

**Acceptance criteria:**
- "Flag" action marks the listing for review (visible to recruiter as a warning)
- "Remove" action unpublishes the listing immediately
- Both actions require a reason (dropdown: Fraudulent / Inappropriate content / Duplicate / Other)
- Recruiter receives an in-app notification with the reason

**Backend:** `PATCH /api/admin/job-advertisements/{id}/status`

---

### US-007 · View all job applications (platform-wide)
**As** an admin  
**I want** to browse all job applications across all recruiters and companies  
**So that** I can monitor application volume, detect abuse, and support dispute resolution

**Acceptance criteria:**
- Shows: applicant name, job title, company, status (`ApplicationStatus` enum), applied date
- Filterable by `ApplicationStatus`: `SUBMITTED`, `REVIEWED`, `SCREENING`, `INTERVIEWING`, `ASSESSMENT`, etc.
- Clicking an application opens a read-only detail view

**Backend:** `GET /api/admin/applications?page=&size=&status=`

---

## Epic 3 — Candidate Quality & Class Oversight

### US-008 · View candidate class distribution
**As** an admin  
**I want** to see a breakdown of how many candidates are in each Market Readiness tier  
**So that** I can monitor platform engagement and the effectiveness of the ranking system

**Acceptance criteria:**
- Summary card shows counts and percentages for each tier: Bronze, Silver, Gold, Platinum, and All-Star overlay count
- Bar/pie chart visualisation
- Trend over time (last 30 / 90 days)
- Drilldown to list of candidates in each tier
- Separate All-Star count card (candidates with `isAllStar = true` across all base tiers)

**Backend:** `GET /api/admin/analytics/candidate-classes`

---

### US-009 · View top-performing candidates (tier leaderboard)
**As** an admin  
**I want** to see which candidates are ranked Gold, Platinum, or All-Star and understand their engagement metrics  
**So that** I can showcase platform success and identify users for case studies

**Acceptance criteria:**
- Filterable by tier: Bronze / Silver / Gold / Platinum / All-Star
- Sortable table: alias, tier, All-Star flag, Market Readiness score, Active Excellence score, total goals, verified proofs, last active
- Export to CSV
- Links to read-only candidate Living CV

**Backend:** `GET /api/admin/candidates/leaderboard?tier=GOLD&allStar=true&page=&size=`

---

### US-010 · View candidates with stale or inactive profiles
**As** an admin  
**I want** to identify candidates who haven't updated their profile in 90+ days  
**So that** I can trigger re-engagement campaigns or clean up zombie accounts

**Acceptance criteria:**
- Filter: no activity in last 30 / 60 / 90 / 180 days
- Bulk action: send re-engagement email notification
- Shows: last login, last CV update, total goals, class

**Backend:** `GET /api/admin/candidates/inactive?daysSince=90`

---

## Epic 4 — Recruiter & Interaction Oversight

### US-011 · View all recruiter interactions platform-wide
**As** an admin  
**I want** to see all recruiter–applicant interactions  
**So that** I can monitor for inappropriate behaviour and ensure platform quality

**Acceptance criteria:**
- Table shows: recruiter, applicant, status (`NEW`, `ACTIVE`, `STALE`, `CLOSED`), initiated date, event count
- Filterable by `InteractionStatus`
- Clicking an interaction opens the full event timeline (read-only)
- External LinkedIn interactions (where recruiter is null) are clearly labelled

**Backend:** `GET /api/admin/interactions?page=&size=&status=`

---

### US-012 · View recruiter performance summary
**As** an admin  
**I want** to see a per-recruiter breakdown of their activity on the platform  
**So that** I can identify high-performing and underperforming recruiters

**Acceptance criteria:**
- Table: recruiter name, company, total interactions, active interactions, stale rate, job ads posted, applications received
- Sortable by any metric
- Exportable to CSV

**Backend:** `GET /api/admin/recruiters/performance`

---

## Epic 5 — ML Review, Governance & Dataset Management

### US-013A · Review low-confidence ML classifications
**As** an admin  
**I want** to view all inbound classifications that were flagged for human review  
**So that** I can confirm, reject, or correct uncertain AI outputs before they affect downstream workflows

**Status:** ✅ Backend and admin dashboard implemented in Phase 1 via the ML monitoring endpoints and the operational dashboard UI.

**Acceptance criteria:**
- Admin queue shows: message ID, source provider, event type, confidence score, company name, job title, created at, current status
- Default filter is `PENDING` items first
- Each row can be approved, rejected, or marked as needing follow-up
- The review action is auditable and linked to the admin user performing it
- The dashboard surfaces summary cards, review decisions, recent audit events, and dataset export controls in the admin experience
- Only structured metadata is shown; raw email body is never loaded in the DB or UI without explicit governance controls

**Backend:** `GET /api/admin/ml/reviews/pending`, `PATCH /api/admin/ml/reviews/{messageId}/decision`

---

### US-013B · Audit the ML classification trail
**As** an admin  
**I want** to inspect the recent classification and review history for model decisions  
**So that** I can detect drift, verify review outcomes, and investigate data quality issues

**Status:** ✅ Backend implemented in Phase 1 with recent audit feed access.

**Acceptance criteria:**
- Audit list includes event type, source provider, confidence, company/job extraction, review flag, status, and timestamps
- Admin can filter by date range, provider, and review-required flag
- List remains bounded and queryable for operational review
- The history supports later Phase 2 model comparison and retraining decisions

**Backend:** `GET /api/admin/ml/audit/recent?limit=`

---

### US-013C · Monitor ML quality and review rate
**As** an admin  
**I want** to see the live ML quality summary for the last period  
**So that** I can understand review volume, confidence distribution, and overall classification health

**Status:** ✅ Backend implemented in Phase 1 and exposed through the admin performance endpoint.

**Acceptance criteria:**
- Dashboard cards show: total predictions, review-required count, review rate, average confidence, accepted/rejected review count
- Event-type breakdown is shown by count
- Summary refreshes from the persisted ML audit and review tables
- Data is suitable for Phase 2 model benchmarking and cross-model comparison

**Backend:** `GET /api/admin/ml/performance`

---

### US-013D · Review model disagreement and retraining candidates
**As** an admin  
**I want** to identify cases where AI classification and human review disagree  
**So that** I can flag the highest-value datasets for model improvement before Phase 2 rollout

**Acceptance criteria:**
- Summary shows disagreement counts versus accepted labels
- Admin can drill into a sample of flagged cases without exposing raw message content
- Disagreement cases are tagged for model feedback and future retraining

**Backend:** `GET /api/admin/ml/disagreements?page=&size=&from=&to=`

---

### US-013 · Export outreach email dataset for ML training (existing feature)
**As** an admin  
**I want** to export labeled recruiter interaction emails as a CSV dataset  
**So that** I can retrain the outreach classification ML model

**Acceptance criteria:**
- Already implemented at `/admin/outreach-ml` via `DatasetExportComponent`
- Export includes: email body, labels, metadata
- Download triggers `IRecruitmentDatasetService`

> **Status:** ✅ Live — `GET /api/email/dataset/export` in `EmailController`

---

### US-014 · View ML dataset export history
**As** an admin  
**I want** to see a log of all previous dataset exports  
**So that** I can track when the model was last retrained and ensure data freshness

**Acceptance criteria:**
- Table: export date, exported by, record count, file size, download link
- Each export is retained for 90 days

**Backend:** `GET /api/admin/ml/export-history`

---

### US-015 · View interaction event label distribution
**As** an admin  
**I want** to see a breakdown of interaction event types and their classified labels  
**So that** I can assess dataset balance before triggering a retraining cycle

**Acceptance criteria:**
- Bar chart: label vs count (e.g. Outreach / Follow-up / Rejection / Offer)
- Unlabelled event count highlighted in amber
- Filter by date range

**Backend:** `GET /api/admin/ml/label-distribution?from=&to=`

---

## Epic 6 — Platform Analytics Dashboard

### US-016 · Platform-wide KPI dashboard (home screen)
**As** an admin  
**I want** to land on a dashboard showing key platform health metrics  
**So that** I have an at-a-glance view of platform activity without navigating to individual sections

**Acceptance criteria:**
- Metrics cards: total users, active this week, new registrations (last 30 days), total job ads, total applications, total interactions
- Each card links to the relevant management section
- Sparkline trend for each metric (last 30 days)

**Backend:** `GET /api/admin/analytics/overview`

---

### US-017 · User registration & login trend report
**As** an admin  
**I want** to see how user registrations and logins trend over time, broken down by account type  
**So that** I can understand platform growth, engagement, and which user type is most active

**Acceptance criteria:**
- Dual-series line chart: registrations per week **and** logins per week for the last 6 months
- Toggle to switch between registration view, login view, or combined view
- Both series colour-coded by account type (Applicant / Recruiter / MO_Admin)
- Login trend shows unique active users (deduplicated per period) vs raw session count
- Date-range picker to adjust the reporting window (default: last 6 months)
- Export to CSV (includes both registrations and login counts)

**Backend:**
- `GET /api/admin/analytics/registrations?from=&to=&groupBy=week`
- `GET /api/admin/analytics/logins?from=&to=&groupBy=week`

---

### US-020 · Admin Views Placement Trends
**As** an admin of the More Opportunities platform  
**I want** to view the number of candidate placements and placement trends over time  
**So that** I can measure platform effectiveness, showcase success to candidates, and provide recruiters with evidence of hiring outcomes

**Acceptance criteria:**
- Admin dashboard includes a **Placement Trends** section
- Metrics displayed:
  - Total placements (all-time, monthly, quarterly)
  - Placements by tier (Bronze, Silver, Gold, All-Star)
  - Placements by domain (Finance, Health, Automotive, etc.)
  - Placements by company alumni (e.g., ex-Microsoft, ex-Standard Bank)
- Visualisations:
  - Line chart for placement trends over time
  - Bar chart for placements by tier and by domain
- Export option: CSV or PDF for reporting
- Data refresh: near real-time or daily batch

**Backend:** `GET /api/admin/analytics/placements?from=&to=&groupBy=month`

---

## Epic 7 — System Configuration

### US-018 · Manage Market Readiness tier thresholds & All-Star threshold
**As** an admin  
**I want** to configure the points thresholds that determine Bronze / Silver / Gold / Platinum tiers and the Active Excellence score required for the All-Star designation  
**So that** I can tune the ranking system as the platform matures

**Acceptance criteria:**
- Four editable numeric fields for tier minimum scores: Bronze (floor), Silver, Gold, Platinum
- One editable field: **All-Star Active Excellence threshold** — the `activeExcellenceScore` a candidate must reach to receive the All-Star ⭐ overlay at any base tier
- Preview shows how the current candidate base would redistribute under new thresholds (count per tier before/after)
- Preview shows how many candidates would gain or lose All-Star status under new Active Excellence threshold
- Confirmation before saving; change is logged as an admin audit event

**Backend:** `GET/PUT /api/admin/config/class-thresholds` — extend response to include `allStarThreshold`

---

---

## Epic 8 — Market Readiness Engine Administration

> These stories are unlocked when Phase 2 (Market Readiness Engine) is deployed. They give admin operators control over the content and configuration that drives candidate scoring and engagement.
>
> **Growth-loop refinement:** these admin stories do not operate as isolated features. Together they form the candidate growth loop: knowledge freshness and skill verification create trusted, current evidence; market-readiness analytics diagnose weak points; the career pathway library turns those gaps into role-based progression; and the candidate-facing launch CTA turns diagnosis into action. This is the complete value chain for candidate development, not a set of unrelated admin tools.

### US-A21 · Create & Manage Knowledge Assessment Bank
**As** an admin  
**I want** to create and publish a governed assessment bank for knowledge freshness and skill verification  
**So that** candidates receive randomized, versioned assessments that remain current, auditable, and fair without sharing answers

**Acceptance criteria:**
- Admin can create assessment templates by skill, topic, technology version, difficulty, and assessment type
- Templates are stored in a shared assessment bank, not in candidate-specific records
- Templates support both `FULL_ASSESSMENT` and `DID_YOU_KNOW` flows
- Candidate attempts are generated as randomized assessment instances from the bank; question order and option order are shuffled per candidate attempt
- The answer key and scoring remain server-side; the client never receives the full answer set
- Assessment status: Draft / Published / Retired — only Published templates are available to candidates
- Publishing a `FULL_ASSESSMENT` triggers a freshness or verification flow for the relevant candidate skill area; publishing a `DID_YOU_KNOW` card queues it for the next card rotation
- Retiring a template marks existing results as historical without deleting the evidence trail
- Admin can preview a template before publishing, including the flip-card UX for DYK cards
- Table of all templates with: topic, technology, version, type, published date, total attempts, pass rate / answer rate + correct %

**Components to Create:**
- `AssessmentManagementComponent` (`admin/assessments/`) — list with status filter; create/edit/retire actions
- `AssessmentEditorComponent` (`admin/assessments/editor/`) — form for topic, questions, pass mark, validity, and assessment type

**Backend:** `GET/POST /api/admin/assessments`, `PUT /api/admin/assessments/{id}`, `PATCH /api/admin/assessments/{id}/status`, `POST /api/admin/assessments/templates/{id}/publish`

**Phase dependency:** Phase 2 (US-P8)

**Refinement note:** This story is the content-authoring and governance layer for the growth loop. It must support both knowledge freshness and skill-verification-backed learning paths by using a shared assessment bank and randomized per-candidate instances. It depends on the shared AI-generation foundation (`US-AI1`) so assessment variants are generated from the same governed, auditable service rather than via ad hoc prompt logic in feature-specific code.

---

### US-A22 · Manage Career Pathway Templates
**As** an admin  
**I want** to create and maintain a shared library of career pathway templates that candidates adapt to their profile  
**So that** candidates follow market-aligned, role-based roadmaps that reflect their current skills, gaps, and verified evidence

**Acceptance criteria:**
- Admin can create a reusable career pathway template: target role name, required skills[], common certifications[], expected proof types[], and market context summary
- Career pathway templates can be reordered, edited, or retired without deleting existing candidate-specific pathway state
- Template status: Draft / Active / Deprecated — candidates cannot activate Deprecated templates; existing activations are unaffected
- Candidate pathways are generated as adaptations of the shared template using their actual profile data, skill verification, and freshness status
- Admin can view adoption stats per template: total activations, average progress %, completion rate
- Template changes do not retroactively alter a candidate's active pathway steps — only new activations use updated content
- The shared template library is the canonical source of truth; candidate pathways are adaptive instances, not duplicate static copies

**Components to Create:**
- `PathwayLibraryComponent` (`admin/career-pathways/`) — list with adoption stats
- `PathwayEditorComponent` (`admin/career-pathways/editor/`) — steps editor with drag-to-reorder

**Backend:** `GET/POST /api/admin/career-pathways`, `PUT /api/admin/career-pathways/{id}`, `PATCH /api/admin/career-pathways/{id}/status`, `GET /api/admin/career-pathways/{id}/stats`

**Phase dependency:** Phase 2 (US-P4)

**Refinement note:** This is the routing layer of the growth loop: it should use verified skills, knowledge freshness status, and career-path progress to adapt a shared template into the highest-value next learning moves, not just display static metrics or duplicate candidate-specific copies.

---

### US-A23 · Market Readiness & Talent Persona Analytics
**As** an admin  
**I want** to see a breakdown of candidate Market Readiness tiers, All-Star counts, Talent Persona distribution, and Active Excellence score spread  
**So that** I can assess platform engagement depth and the effectiveness of the points engine

**Acceptance criteria:**
- **Tier Distribution** panel: counts + % for Bronze / Silver / Gold / Platinum; All-Star overlay count and % within each tier
- **Talent Persona** panel: Passive Prospect / Warm Lead / Active Job Seeker counts and trend over last 90 days
- **Active Excellence** histogram: distribution of Active Excellence scores across all candidates
- **Assessment Engagement**: total assessments taken (last 30 days), pass rate, top 5 most-taken assessments
- **Career Pathway Adoption**: total active career pathways, average completion %, career pathways completed (last 30 days)
- All panels support date-range filtering and CSV export

**Backend:**
- `GET /api/admin/analytics/market-readiness` — tier + All-Star distribution
- `GET /api/admin/analytics/personas` — persona distribution + trend
- `GET /api/admin/analytics/personas/availability` — Warm Lead / Active Job Seeker availability breakout by months to availability and urgency
- `GET /api/admin/analytics/active-excellence` — score histogram
- `GET /api/admin/analytics/assessments` — assessment engagement
- `GET /api/admin/analytics/career-pathways` — Career Pathway Adoption

**Admin meaning:**
- Talent Persona is not an admin-controlled field; it is a candidate-side market signal reflecting intent and openness.
- Admin reporting should treat it as an operational insight: how much of the pool is passive, warming, or actively available, and how that shifts over time.
- This is used to monitor platform health, recruitment funnel quality, and candidate urgency without conflating persona with user roles or Keycloak permissions.

**Phase dependency:** Phase 2 (US-P1, US-P3, US-P8)

**Refinement note:** This analytics story is the diagnosis layer for the full growth loop. It should explicitly incorporate verified-skill coverage, assessment freshness, and career-path gap analysis so that weak points and suggested learning actions are prioritised by impact, not only by raw score.

---

## Epic 9 — Platform Data Management

> These stories are unlocked when Phase 3 (Platform Feature Completion) is deployed.

### US-A24 · Manage Company Registry
**As** an admin  
**I want** to review, approve, and merge company records created by the background URL-lookup job  
**So that** the companies table remains clean and free of duplicates before being used in job ad alumni selection

**Acceptance criteria:**
- Table shows all companies with status: `VERIFIED` / `PENDING_REVIEW` / `REJECTED`
- Pending companies (created via `POST /api/companies/from-url`) appear in a review queue
- Admin can: Approve (sets status to `VERIFIED`), Reject (removes from job ad selection), or Merge into an existing verified company
- Edit company name and logo URL before approving
- Merged companies redirect any existing `job_advertisement_company_alumni` references to the canonical record
- Only `VERIFIED` companies appear in the `p-multiselect` on the recruiter job ad form

**Components to Create:**
- `CompanyRegistryComponent` (`admin/companies/`) — list with status filter; approve / reject / merge actions
- `CompanyMergeModalComponent` (`admin/companies/merge-modal/`) — search existing verified companies; confirm merge target

**Backend:**
- `GET /api/admin/companies?status=PENDING_REVIEW` — review queue
- `PATCH /api/admin/companies/{id}/status` — approve or reject
- `POST /api/admin/companies/{id}/merge` — merge into target `{ targetCompanyId }`

**Phase dependency:** Phase 3 (US-R5)

---

### US-A25 · Watchlist Moderation & Abuse Detection
**As** an admin  
**I want** to monitor recruiter watchlist activity and detect abnormal watch patterns  
**So that** I can prevent abuse of the stealth handshake feature and protect candidate experience

**Acceptance criteria:**
- Dashboard shows: total active watchlist entries, new entries (last 7 days), expired entries, decline rate per recruiter
- **Abuse flag**: recruiters with > 50 active watch entries, or a decline rate > 40%, are automatically surfaced in an alerts panel
- Admin can view a recruiter's full watchlist (alias-only — no candidate PII)
- Admin can force-expire specific watchlist entries with a reason (logged)
- Admin can place a recruiter on a watchlist restriction (max entries capped, or feature disabled)

**Backend:**
- `GET /api/admin/watchlist/overview` — totals and abuse-flagged recruiters
- `GET /api/admin/watchlist/recruiters/{id}` — full watchlist for a specific recruiter
- `DELETE /api/admin/watchlist/entries/{entryId}` — force-expire with reason
- `PATCH /api/admin/recruiters/{id}/watchlist-restriction` — restrict or unrestrict

**Phase dependency:** Phase 3 (US-P6)

---

### ✅ US-A26 · Manage Peer Differentiation Challenge Library (US-C3) AI Elligible (future)
**As** an admin  
**I want** to author and manage the library of vitality-style peer differentiation challenges that the system issues to candidates  
**So that** candidates within each tier have structured, time-boxed growth challenges with built-in milestones and assessments that help them stand out among their peers

> **Distinction from US-A22 (Career Pathways):** Career Pathways (US-A22) are aspirational — they map the gap between a candidate’s current state and a *target role* (e.g. “I want to be a Tech Lead”). Peer Differentiation Challenges (this story) are lateral — they help a candidate stand out *within their current tier* through short, structured sprints. Example: “Master SOLID Principles in 2 weeks — Week 1: SRP + OCP, Week 2: Liskov + ISP + DIP” with an assessment at the end.

**Acceptance criteria:**

*Challenge authoring:*
- Admin creates a challenge with: title, description, category (`ACTIVITY` / `PROFILE` / `CERTIFICATION` / `SKILL_SPRINT` / `ASSESSMENT`), duration (days), `trackingType` (`AUTO` / `PROOF_REQUIRED`), `triggerEvent` (for auto-enrol), `completionCriteria` (JSON), `rewardPoints`, `allStarPoints` (Active Excellence points awarded on completion), `active`
- For `SKILL_SPRINT` challenges, admin defines **structured milestone steps**: each step has a title, target week/day, description, and an optional linked assessment
- Each milestone step can have an associated `Assessment` (from US-A21) — passing the assessment auto-completes the milestone
- Admin can preview the candidate-facing challenge card before publishing
- Challenge status: `DRAFT` / `ACTIVE` / `RETIRED` — only `ACTIVE` challenges are issued to candidates

*Milestone step editor:*
- Admin adds ordered steps to a challenge (e.g. Week 1: SRP, Week 2: Liskov...)
- Each step: title, description, `dueOffsetDays` (days from enrolment), `linkedAssessmentId` (optional), `requiresProof` (boolean)
- Steps are reorderable; minimum 1 step required to publish
- Challenge timeline preview shows all steps plotted on a mini calendar

*Assessment linking:*
- Admin can attach an existing assessment (from US-A21) to any step as the completion gate
- Passing the linked assessment awards both the step completion and the assessment’s Active Excellence points
- If no assessment is linked, step is completed by proof upload or auto-detection

*Lifecycle management:*
- Retiring a challenge: existing `IN_PROGRESS` enrolments run to natural completion; no new enrolments
- Admin can view adoption stats: total enrolments, completion rate, average time to complete, drop-off step (which step most candidates abandon)
- Admin can clone a challenge as a starting point for a new one

*Challenge rewards (beyond points):*
- Each challenge can have one or more **tangible rewards** triggered on completion (or on hitting a defined milestone threshold)
- Admin configures rewards from a set of reward types. Examples:
  - `SKIP_QUEUE_INTERVIEW_INVITE` — candidate who completes the challenge receives an automatic, skip-the-queue invitation to a final-stage interview with a participating recruiter. *("Anyone who completes this challenge gets a direct final-interview invite — no phone screen, no waiting.")*
  - `VISIBILITY_BOOST` — candidate's profile is surfaced at the top of recruiter search results for a configurable number of days (e.g. 14 days). Recruiters see a "Actively Upskilling" badge on the result card.
  - `RECRUITER_ALERT` — all recruiters who have this candidate on their watchlist receive a push notification: *"[Alias] just completed the SOLID Principles Sprint — they're in motion."*
  - `TALENT_SPOTLIGHT` — candidate is featured in the platform's weekly "Rising Talent" digest sent to subscribed recruiters
  - `FAST_TRACK_UNLOCK` — completing this challenge unlocks access to the next advanced challenge (otherwise locked for candidates who haven't proven the prerequisite)
  - `BADGE_ON_CV` — a verified completion badge is permanently displayed on the candidate's Living CV and visible to all recruiters (e.g. "SOLID Principles Sprint — Verified Completer")
  - `PLATFORM_RECOGNITION` — candidate appears in a "This Week's Challenge Champions" panel on the public-facing talent showcase page
- Admin sets: `rewardType`, `rewardLabel` (custom display text), `triggerOn` (`CHALLENGE_COMPLETE` / `MILESTONE_N_COMPLETE`), and any type-specific config (e.g. `boostDays: 14` for VISIBILITY_BOOST)
- Multiple rewards can be stacked on a single challenge (e.g. complete the sprint → BADGE_ON_CV + VISIBILITY_BOOST for 7 days)
- Rewards are shown to the candidate **before** they accept a challenge — the reward is part of the motivation to enrol

**Components to Create:**
- `ChallengeLibraryComponent` (`admin/challenges/`) — list with status filter, adoption stats column, create/clone/retire actions
- `ChallengeEditorComponent` (`admin/challenges/editor/`) — challenge metadata form + milestone step list (drag-to-reorder, add/remove steps, link assessment per step)
- `ChallengeTimelinePreviewComponent` (`admin/challenges/editor/timeline-preview/`) — visual timeline of steps plotted over the challenge duration

**Backend:**
- `GET /api/admin/challenges` — full challenge library including drafts
- `POST /api/admin/challenges` — create challenge with milestone steps
- `PUT /api/admin/challenges/{id}` — update challenge + steps (replaces step list)
- `PATCH /api/admin/challenges/{id}/status` — publish (DRAFT → ACTIVE) or retire
- `POST /api/admin/challenges/{id}/clone` — duplicate as new draft
- `GET /api/admin/challenges/{id}/stats` — enrolment count, completion rate, per-step drop-off

**Phase dependency:** Phase 2 (US-C3)
**As** an admin  
**I want** to toggle platform features on or off without a deployment  
**So that** I can safely roll out new features to subsets of users

**Acceptance criteria:**
- List of all registered flags with their current state (enabled / disabled)
- Toggle control with confirmation dialog
- Optional: scope flag to specific account types or user groups

**Backend:** `GET /api/admin/config/feature-flags`, `PATCH /api/admin/config/feature-flags/{key}`

---

## Routing Plan (Angular)

All admin child routes are lazy-loaded under the existing `/admin` parent:

```
/admin                        → AdminComponent (dashboard overview — US-016)
/admin/users                  → UserListComponent (US-001)
/admin/users/:id              → UserDetailComponent (US-002, US-003, US-004)
/admin/job-ads                → JobAdModerationComponent (US-005, US-006)
/admin/applications           → ApplicationsOversightComponent (US-007)
/admin/candidates/classes     → CandidateClassDashboardComponent (US-008, US-009)
/admin/candidates/inactive    → InactiveCandidatesComponent (US-010)
/admin/interactions           → InteractionOversightComponent (US-011)
/admin/recruiters             → RecruiterPerformanceComponent (US-012)
/admin/outreach-ml            → DatasetExportComponent (US-013) ← exists
/admin/ml/history             → MlExportHistoryComponent (US-014, US-015)
/admin/analytics/placements   → PlacementTrendsComponent (US-020)
/admin/config/classes         → ClassThresholdConfigComponent (US-018)
/admin/config/flags           → FeatureFlagsComponent (US-019)
/admin/assessments            → AssessmentManagementComponent (US-A21)
/admin/assessments/:id/edit   → AssessmentEditorComponent (US-A21)
/admin/career-pathways             → PathwayLibraryComponent (US-A22)
/admin/career-pathways/:id/edit    → PathwayEditorComponent (US-A22)
/admin/analytics/market-readiness → MarketReadinessAnalyticsComponent (US-A23)
/admin/companies              → CompanyRegistryComponent (US-A24)
/admin/watchlist              → WatchlistModerationComponent (US-A25)
/admin/challenges             → ChallengeLibraryComponent (US-A26)
/admin/challenges/:id/edit    → ChallengeEditorComponent (US-A26)
/admin/team-templates         → TeamTemplateLibraryComponent (US-A27)
/admin/team-templates/:id/edit → TeamTemplateEditorComponent (US-A27)
```

---

## Priority Matrix

| Story | Value | Effort | Priority |
|-------|-------|--------|----------|
| US-001 User list | High | Low | ✅ Done |
| US-002 User profile | High | Low | ✅ Done |
| US-016 KPI dashboard | High | Medium | ✅ Done |
| US-004 Suspend account | High | Low | ✅ Done |
| US-013A Review low-confidence ML classifications | High | Medium | 🔴 P1 |
| US-013B Audit ML classification trail | High | Medium | 🔴 P1 |
| US-013C Monitor ML quality and review rate | High | Medium | 🔴 P1 |
| US-013D Review model disagreement and retraining candidates | High | Medium | 🔴 P1 |
| US-003 Assign roles | High | Medium | 🔴 P1 |
| US-020 Placement trends | High | Medium | 🔴 P1 |
| US-005 View all job ads | Medium | Low | 🟡 P2 |
| US-006 Remove job ad | Medium | Low | 🟡 P2 |
| US-008 Class distribution | Medium | Medium | 🟡 P2 |
| US-011 Interaction oversight | Medium | Medium | 🟡 P2 |
| US-007 Applications overview | Medium | Medium | 🟡 P2 |
| US-013 ML export | — | — | ✅ Done |
| US-014/015 ML history | Medium | Medium | 🟡 P2 |
| US-009 Leaderboard | Low | Low | 🟢 P3 |
| US-010 Inactive candidates | Low | Medium | 🟢 P3 |
| US-012 Recruiter performance | Low | Medium | 🟢 P3 |
| US-017 Registration & login trends | Low | Medium | 🟢 P3 |
| US-018 Class thresholds | Low | High | 🟢 P3 |
| US-019 Feature flags | Low | High | 🟢 P3 |
| US-A21 Knowledge assessment authoring | High | Medium | 🔴 P1 (Phase 2 unlock) |
| US-A22 Career Pathway library | High | Medium | 🔴 P1 (Phase 2 unlock) |
| US-A23 Market Readiness analytics | High | Medium | 🔴 P1 (Phase 2 unlock) |
| US-A24 Company Registry management | Medium | Low | 🟡 P2 (Phase 3 unlock) |
| US-A25 Watchlist moderation | Medium | Low | 🟡 P2 (Phase 3 unlock) |
| ✅ US-A26 Peer Differentiation Challenge library | High | Medium | ✅ Done |
| US-A27 Team Template Library | Medium | Low | 🟡 P2 (Phase 4 unlock) |





Admin Hamburger Menu Structure
1. Account Management
Manage Recruiter Accounts

View, approve, suspend, or delete recruiter profiles.

Manage Candidate Accounts

View, verify, or deactivate candidate profiles.

Role Assignment

Assign admin, recruiter, or candidate roles.

Access Logs

View login history and account activity.

2. Platform Operations
Goal Library Management

Add/edit built‑in goals, adjust weights, retire outdated goals.

Class System Configuration

Modify tier thresholds (Bronze, Silver, Gold, All‑Star).

Proof Validation Rules

Define acceptable proof types per goal.

Placement Trends Dashboard

View placement metrics and trends (monthly, quarterly, by tier/domain).

3. Technical & System Settings
Audit Logs

Track admin actions for compliance.

System Health

Monitor API uptime, database status, and error logs.

Data Sync & Backup

Trigger manual syncs or backups.

Feature Flags

Enable/disable experimental features.

4. Communication & Content
Announcements

Post updates or alerts visible to recruiters/candidates.

Feedback Review

View and respond to user feedback.

Help Articles

Manage platform documentation and FAQs.

🧩 UI Implementation Tips (Angular + PrimeNG)
Use PrimeNG PanelMenu (p-panelMenu) for collapsible sections.

Group items under submenus with icons (e.g., pi pi-users for accounts, pi pi-cog for system).

Add role-based visibility so only super‑admins see technical tools.

Consider lazy loading for heavy dashboards like placement trends.