# Recruitment App Extension - Phase 2 Plan & User Stories

> Phase 2 adds the Market Readiness Engine — a points-based scoring system that tiers candidates (Bronze → Platinum, with All-Star overlays), talent personas, candidate career pathways, recruiter watchlists, and knowledge assessments to signal engagement quality.

## Context

**Phase 2 Theme: Market Readiness Engine & Candidate Engagement**

Phase 3 introduces the **Market Readiness Engine** — a gamified, points-based scoring system that measures how fit a candidate is to be placed in the market. The existing Bronze/Silver/Gold tiers are carried forward and powered by this richer, weighted points engine. **Platinum** is added as the new top base tier (5,000+ points). **All-Star** ⭐ is not a base tier — it is a designation that can be earned at *any* base tier by achieving a strong Active Excellence score. A Gold All-Star is a Gold candidate who is actively upskilling and passing knowledge assessments. A Bronze All-Star is the most actively growing person in the entry tier. It rewards hustle and knowledge freshness independently of career depth.

Phase 2 also introduces **Talent Personas**, a **System-Guided Career Pathway**, the **Recruiter Watchlist** (stealth handshake), and the **Active Excellence Matrix** — a secondary performance index that differentiates candidates within the same tier.

**Prerequisites from Phase 1:**
- ✅ Alias system enforced server-side (US 1.3a)
- ✅ Living CV — goals, milestones, proof items, work experience, education, certifications, skills (US 1.1–1.3)
- ✅ Class calculation scheduler (US 1.4) — Phase 2 evolves this into the points engine
- ✅ Job Ads + Interest Expression (US-R1, US-C1) — Watchlist builds on candidate interest signals

**Stories pulled into Phase 2 (blockers):**
- ⬇️ **US 1.11** — Trust Messaging & Onboarding Tutorial
- ⬇️ **US 1.5** — Privacy & Visibility Controls
- ⬇️ **US-C3** — System Issues Vitality-Style Goal Challenges to Candidates

> **Note on US-P7 (Launch to Watchers):** The watchlist reveal is candidate-earned by completing their career pathway. It uses a lightweight time-limited token mechanism and is **not** gated on the Stripe payment flow. The full paid Identity Reveal (US 1.8) is a Phase 3 story.

---

## Market Readiness Tiers (Points Thresholds)

| Tier | Points Range |
|------|-------------|
| Bronze | 0 – 1,499 |
| Silver | 1,500 – 2,900 |
| Gold | 3,000 – 4,999 |
| Platinum | 5,000+ |
| **All-Star** ⭐ | Any base tier + Active Excellence score ≥ threshold (configured by admin) |

> **How to earn All-Star:** All-Star is **not** unlocked by accumulating Market Readiness points. It is earned by accumulating **Active Excellence points** — which come from completing system-issued challenges (US-C3), passing knowledge freshness assessments (US-P8), and completing custom goals. A candidate can be Bronze All-Star if they are actively hustling through challenges, or Platinum All-Star if they are both deeply experienced and actively growing. The base tier reflects *career depth and profile completeness*; the All-Star overlay reflects *active, ongoing growth behaviour*.

> **Migration note:** `Applicant.cachedClass` is extended with `marketReadinessScore: int`, `marketReadinessTier: MarketReadinessTier`, and `isAllStar: boolean`. The `CandidateClassScheduler` is evolved to compute the full points score, map it to the base tier, and then set `isAllStar = true` when the candidate's `activeExcellenceScore` meets the All-Star threshold — **regardless of which base tier they are in**. `ALL_STAR` is not a tier value; it is a flag that overlays the existing base tier badge. A candidate is always presented as e.g. "Gold ⭐" or "Bronze ⭐", never just "All-Star".

---

## Points Scoring Model

### 1. General Profile Completion

| Metric | Points |
|--------|--------|
| Full name, professional headline, location, verified email/phone | 100 |
| Professional headshot photo | 50 |
| Written professional summary / About Me | 50 |
| Salary expectation (value range or % increase target) | 100 |

### 2. Living CV — Career Depth

| Metric | Points |
|--------|--------|
| Big company (recognised employer) | 500 |
| Average tenure < 1 year | 50 |
| Average tenure 1–3 years | 300 |
| Average tenure 4–6 years | 600 |
| Average tenure 7–9 years | 1,000 |
| Average tenure 10+ years | 1,500 |

### 3. Certifications & Skills

| Metric | Points |
|--------|--------|
| Verified certification | 500 |
| Verified skill | 200 |
| Unverified skill | 0 |

### 4. Years of Experience

| Years | Points |
|-------|--------|
| 1–2 | 200 |
| 3–5 | 500 |
| 6–8 | 700 |
| 9–11 | 1,000 |
| 12–17 | 1,500 |
| 18+ | 2,000 |

---

## Active Excellence Matrix (Secondary Score — Path to All-Star)

> This is the **All-Star score**. Candidates accumulate Active Excellence points separately from their base Market Readiness Score. When `activeExcellenceScore >= allStarThreshold` (configured by admin), the candidate earns the All-Star ⭐ overlay on top of whatever base tier they are in. **A candidate at any tier can become All-Star purely by completing challenges and assessments — regardless of career depth.**

> The score does not affect tier thresholds (Bronze/Silver/Gold/Platinum). It serves as a "High-Performer Index" visible on candidate cards — recruiters use it to identify who is actively growing within a tier.

| Metric | Trigger Event | Active Excellence Points |
|--------|--------------|-------------------------|
| Knowledge Freshness | Pass an assessment on a new technology/framework version | +250 |
| Challenge Completion | Complete a system-issued vitality-style challenge (US-C3) | configurable per challenge |
| Custom Goal Completion | Complete a full candidate-created goal | configurable per template |

> **Challenge completions are the primary lever for All-Star.** The vitality-style challenge system (US-C3) is specifically designed to drive Active Excellence accumulation. Every streak challenge, certification challenge, and profile challenge completed moves the candidate closer to the All-Star threshold. Knowledge assessments (US-P8) are the other major driver.

**Knowledge Freshness** is the highest single-event award (+250 pts): the system generates assessments based on new technology releases (e.g. a new Java LTS version, a new AWS certification track) to test whether a candidate is keeping pace with the market.

---

## Talent Personas

Candidates self-select a persona that signals their intent to the system and to recruiters. The persona affects notification frequency, profile visibility defaults, and which features are surfaced.

| Persona | Description | System Behaviour |
|---------|-------------|-----------------|
| **Passive Prospect** | Currently employed and happy; open only to unicorn opportunities | Hidden profile; visible only to verified recruiters or matched companies; low-frequency, highly personalised notifications |
| **Warm Lead** | Preparing to leave; ready to interview in 1–3 months | "Open to Offers" toggle with adjustable timeline; skill-building notifications, salary trend alerts |
| **Active Job Seeker** | Aggressively looking now | Public profile searchable by all recruiters; "Available Immediately" badge; real-time alerts for new job postings |

---

## Phase 2 User Stories

### Epic: Market Readiness Engine

#### US-P1: System Calculates Market Readiness Score & Tier (Engine) ✅

**As a** system  
**I want to** compute a weighted Market Readiness Score for every candidate based on their profile completeness, career depth, certifications, and skills  
**So that** tiers (Bronze/Silver/Gold/Platinum) reflect true market fit rather than just activity level

**Acceptance Criteria:**
- Score is computed by summing all applicable points from the scoring model above
- Unverified skills contribute **0** points to Market Readiness and profile strength signals; only `VERIFIED` skills contribute skill points
- Score and tier persisted on `Applicant` as `marketReadinessScore` and `marketReadinessTier`
- Recalculated weekly (extending the existing `CandidateClassScheduler`) and on demand when a profile section is updated (event-driven — trigger on goal/certification/experience save)
- `CandidateSearchResultDto` returns `marketReadinessTier` + `marketReadinessScore` in place of (or alongside) the old `candidateClass`
- `PublicLivingCvDto` returns the tier and score — no PII
- All existing `CandidateClassBadgeComponent` usages updated to display the new four tiers (Bronze/Silver/Gold/Platinum)

**Backend changes required:**
- `Applicant` entity: add `marketReadinessScore: int`, `marketReadinessTier: MarketReadinessTier` enum, `isAllStar: boolean`; deprecate `cachedClass`
- `MarketReadinessTier` enum: `BRONZE | SILVER | GOLD | PLATINUM` — `ALL_STAR` is not an enum value; it is derived from `activeExcellenceScore >= allStarThreshold` (independent of base tier)
- `MarketReadinessCalculator` service: pure scoring logic (sum all point buckets per candidate)
- `CandidateClassScheduler` extended to call `MarketReadinessCalculator` and persist result
- Event listener on `CandidateGoalUpdatedEvent`, `CertificationSavedEvent`, `WorkExperienceSavedEvent` → trigger partial recalculation
- Flyway migration: add columns to `applicants` table; new `MarketReadinessTier` enum type
- `CandidateSearchResultDto`, `PublicLivingCvDto`, `LivingCvDto` updated

**Frontend changes required:**
- `CandidateClassBadgeComponent` — update to handle `PLATINUM` tier + All-Star overlay (⭐ shown when `isAllStar = true` regardless of base tier badge); new colour palette
- All references to `CandidateClass` enum updated to `MarketReadinessTier`; `ALL_STAR` usages replaced with `isAllStar` flag check

**Phase:** Phase 2  
**Dependencies:** US 1.3 (Living CV data), US-C3 (challenge system — awards points into score engine), US 1.4 (scheduler infrastructure)

---

#### US-P2: Candidate Can View Their Market Readiness Score Breakdown ✅

**As a** candidate  
**I want to** see a detailed breakdown of my Market Readiness Score  
**So that** I understand exactly what is contributing to my tier and what I need to do to level up

**Acceptance Criteria:**
- Score breakdown page shows each scoring category (Profile, Career Depth, Certifications, Skills, Experience) with points earned vs maximum possible
- Progress bar toward next tier threshold
- Actionable "Next Steps" panel: top 3 actions that would gain the most points (e.g. "Add your salary expectation: +100 pts", "Upload your AWS Certification: +500 pts")
- Score updates in near real-time when candidate updates their profile. This is still being reevaluated: a short 30s polling fallback on this page may be kept while backend recalculation remains asynchronous or cross-device updates are still possible, but the final design may instead use a save-triggered refresh, websocket updates, or another event-driven mechanism. This is a pragmatic startup trade-off and should be revisited when the platform scales and the extra polling cost becomes material, and the cost impact must be included in the monetization model for whichever option is chosen.
- "Points History" section: recent events that triggered score changes (e.g. "Certification added — +500 pts")

**Components to Create:**
- `MarketReadinessScoreComponent` (`candidate/market-readiness/market-readiness-score/`) — tier badge, total score, progress bar to next tier
- `ScoreBreakdownComponent` (`candidate/market-readiness/score-breakdown/`) — per-category breakdown with earned vs max
- `NextStepsRecommendationComponent` (`candidate/market-readiness/next-steps/`) — top 3 actionable point gains
- `PointsHistoryComponent` (`candidate/market-readiness/points-history/`) — recent scoring events

**Backend changes required:**
- `GET /api/candidates/me/market-readiness` — full score breakdown by category + points history log
- `MarketReadinessBreakdownDto` — per-category earned/max, total, tier, nextTierThreshold, pointsHistory[]
- `MarketReadinessEvent` table — append-only log of scoring changes (category, delta, triggeredBy, createdAt)
- Flyway migration: `market_readiness_events` table

**Phase:** Phase 2
**Dependencies:** US-P1 (score exists)

---

#### US-P3: Candidate Selects Their Talent Persona ✅

**As a** candidate  
**I want to** set my talent persona (Passive Prospect / Warm Lead / Active Job Seeker)  
**So that** the platform surfaces the right visibility, notifications, and features for my current situation

**Acceptance Criteria:**
- Persona selector shown during onboarding (after tutorial — US 1.11) and editable from Profile Settings
- "Warm Lead" persona shows an additional "Available in X months" slider (1–12 months)
- "Active Job Seeker" automatically enables the "Available Immediately" badge on candidate search results
- "Passive Prospect" sets profile visibility to `VERIFIED_RECRUITERS_ONLY` by default (can be overridden in privacy settings)
- Persona change is logged as an audit event
- Notification frequency is adjusted by persona (system-side — no UI control for this; it is automatic)
- The candidate's selected persona is also shown in the existing user metadata area (the same metadata block that displays the user's type/role context), alongside job title and role, so the current user persona is visible without opening profile settings

**Components to Create:**
- `PersonaSelectorComponent` (`candidate/settings/persona-selector/`) — card-based selector with persona descriptions; timeline slider for Warm Lead
- `AvailabilityBadgeComponent` (`shared/components/availability-badge/`) — "Available Immediately" / "Open to Offers" badge shown on candidate cards

**Components to Update:**
- `CandidateSearchResultDto` / `CandidateSearchComponent` — show `AvailabilityBadgeComponent` where persona is Active or Warm Lead
- `OnboardingTutorialComponent` — add persona selection as step 2
- `UserMetaComponent` / welcome profile metadata block — include the selected `TalentPersona` in the visible metadata summary next to the current user type and role

**Backend changes required:**
- `Applicant` entity: add `talentPersona: TalentPersona` enum, `availableInMonths: int` (nullable)
- `TalentPersona` enum: `PASSIVE_PROSPECT | WARM_LEAD | ACTIVE_JOB_SEEKER`
- `PATCH /api/candidates/me/persona` — update persona + availability timeline
- `CandidateSearchResultDto` — include `talentPersona` and `availableInMonths`
- `UserMetaDto` / profile metadata payload — include `talentPersona` for the dashboard/header display
- Flyway migration

**Phase:** Phase 3  
**Dependencies:** US 1.5 (privacy controls), US 1.11 (onboarding tutorial)

---

### Epic: System-Guided Career Pathway

#### US-P4: Candidate Activates a Career Pathway

**As a** candidate  
**I want to** select a target role and receive a system-generated roadmap of skills, certifications, and experience I need  
**So that** I have a clear, structured path to becoming market-ready for that role

**Acceptance Criteria:**
- Candidate selects a target role (e.g. "Senior Software Engineer", "VP of Marketing") from a searchable list
- Candidate can also access the role-fit modal directly from `/jobs/opportunities` on a job card or opportunity detail view, then run a fit analysis against their current Living CV
- Exact product flow: **view posted role → compare profile → review gap → accept or decline growth plan → only then active queue starts**
- System generates a **career pathway** based on market data for that role:
  - Required skills
  - Common certifications
  - Expected portfolio pieces / proof types
  - Typical experience gaps vs candidate's current Living CV
- Candidate must explicitly accept the pathway before it becomes their active improvement queue; activation is opt-in, never forced
- Candidate can customise the career pathway:
  - Check off items already completed (auto-detected where possible from Living CV)
  - Re-order steps by personal timeline
  - Add custom goals alongside system-generated steps
- Completing goals in the active queue contributes to both **Market Readiness points** and **profile strength**; only valid, verified evidence counts toward these totals
- Activating the career pathway awards **+50 pts**
- career pathway is visible on the candidate's Living CV (public — shows progress % to recruiters)
- Only one active career pathway at a time; previous career pathways archived
- If the candidate declines the recommendation, the role-fit analysis remains available for review but no active improvement queue is created until they opt in

**Components to Create:**
- `PathwaySelectorComponent` (`candidate/career-pathway/career pathway-selector/`) — searchable role picker
- `PathwayRoadmapComponent` (`candidate/career-pathway/career pathway-roadmap/`) — ordered checklist, custom goal slots, progress bar
- `PathwayStepCardComponent` (`candidate/career-pathway/career pathway-step-card/`) — single step: title, type (skill/cert/project), status, proof upload

**Backend changes required:**
- New entity: `CareerPathway (id, targetRole, requiredSkills[], commonCertifications[], expectedProofTypes[], marketData)` — admin/system managed
- New entity: `CandidateCareerPathway (id, candidateId, CareerPathwayId, customSteps[], progressPercentage, activatedAt, completedAt, status)`
- `GET /api/career-pathways?role=<search>` — search available Career Pathways
- `POST /api/candidates/me/career-pathway` — activate a career pathway (awards +50 pts)
- `GET /api/candidates/me/career-pathway` — current active career pathway
- `PATCH /api/candidates/me/career-pathway/steps/{stepId}` — mark step complete / attach proof
- `GET /api/candidates/public/{alias}/living-cv` — include `pathwayProgress` (% complete, target role) in `PublicLivingCvDto`

**Phase:** Phase 2  
**Dependencies:** US-P1 (score engine), US-C3 (challenge system — challenge steps feed as career pathway step templates), US 1.3 (Living CV data for gap detection)

---

#### US-P5: career pathway Execution — Points for Milestone Completion

**As a** candidate working through my career pathway  
**I want to** earn points as I complete career pathway milestones  
**So that** my progress is rewarded and my Market Readiness Score reflects my active growth

**Point Triggers (career pathway Execution):**

| Action | Points |
|--------|--------|
| Upload a verified certification / course completion | +100 |
| Pass a system-backed anonymous skill assessment | +150 |
| Add a key project / portfolio piece to the career pathway | +70 |
| Maintain a 3-week career-building streak (log progress weekly) | +40 |

**Acceptance Criteria:**
- Points are awarded automatically when a career pathway step is marked complete with valid proof
- Skill assessment completion triggers +150 pts (assessment must be anonymous and system-backed — see US-P8)
- 3-week streak: system tracks weekly career pathway activity; awards +40 pts on the 3rd consecutive week; resets if a week is missed
- All point events are logged in `MarketReadinessEvent` table
- Score and tier recalculated immediately after each award

**Backend changes required:**
- `PathwayPointsAwardService` — evaluates proof type on step completion, dispatches correct point event
- Streak tracking: `CandidatePathwayStreak (candidateId, lastActivityWeek, currentStreakWeeks)` — updated on each career pathway activity
- Extend `MarketReadinessCalculator` to sum career pathway completion points

**Phase:** Phase 3  
**Dependencies:** US-P4 (career pathway exists), US-P1 (score engine)

---

### Epic: Recruiter Watchlist

#### US-P6: Recruiter Can Watch a Candidate (Stealth Handshake) ✅

**Status (2026-09-26):** Completed for agreed scope.
- Implemented: watch request flow, accept/decline flow, recruiter watchlist visibility, watched-candidate progress snapshots, +40 watch acceptance points, +50 highly-desired milestone bonus, and recruiter-facing progress rendering.
- Deferred by explicit scope decision: 6-month auto-expiry scheduler and recruiter check-in prompt.

**As a** recruiter  
**I want to** add a candidate to my Watchlist when they are not yet ready but show strong potential  
**So that** I can build a warm talent pipeline and be notified when they become market-ready

**Core Value:**
- Solves the "silver medalist" problem — great candidates who need 1–2 more milestones don't get lost
- Candidate stays completely anonymous; recruiter only sees their alias and career pathway progress
- Recruiter can flag specific desired milestones (e.g. "AWS Certification highly desired")

**Watch Triggers (Recruiter Reasons to Watch):**
| Trigger | Description |
|---------|-------------|
| Skill Gap | Candidate lacks a specific cert/skill but has strong core |
| Experience Gap | Needs 1–2 more years or a leadership role |
| Timing Gap | Great candidate but no open budget right now |
| Domain Gap | Needs industry-specific experience |

**Acceptance Criteria:**
- "Watch Candidate" button appears on candidate cards in Talent Search and Candidate Pool (for recruiter role)
- Recruiter selects a watch reason from the trigger list above (required)
- Recruiter can flag up to 3 "Highly Desired" milestones on the candidate's career pathway
- Candidate receives a notification: *"A recruiter has added you to their Watchlist."* (no recruiter identity revealed)
- Candidate can **Accept** or **Decline** the watch request
  - If accepted: recruiter can see the candidate's career pathway progress bar — still no PII
  - If declined: recruiter is removed from the watchlist; candidate blocked from this recruiter's watch for 90 days
- Accepting a watch request awards the candidate **+40 pts**
- Completing a milestone flagged "Highly Desired" by a watching recruiter awards an additional **+50 pts**
- Watch expires after 6 months — recruiter receives a *"Check-in"* prompt at expiry

> **Implementation note (current increment):** request/accept/decline and watchlist visibility are implemented first. The 6-month auto-expiry scheduler and check-in prompt are intentionally deferred to a follow-up increment.

**Components to Create:**
- `WatchCandidateButtonComponent` (`recruiter/components/watch-candidate-button/`) — triggers watch request modal
- `WatchRequestModalComponent` (`recruiter/components/watch-request-modal/`) — trigger reason selector + milestone flag picker
- `WatchlistDashboardComponent` (`recruiter/watchlist/watchlist-dashboard/`) — list of watched candidates with progress bars, expiry dates, "Highly Desired" flag status
- `WatchRequestNotificationComponent` (`candidate/components/watch-request-notification/`) — candidate receives accept/decline prompt
- `WatchlistProgressCardComponent` (`recruiter/watchlist/watchlist-progress-card/`) — alias + tier + career pathway progress bar + desired milestone status

**Backend changes required:**
- New entity: `CandidateWatchRequest (id, recruiterId, candidateAlias, status, triggerReason, desiredMilestones[], createdAt, expiresAt, respondedAt)`
- New entity: `CandidateWatchlistEntry (id, recruiterId, candidateAlias, acceptedAt, expiresAt, desiredMilestones[])`
- `POST /api/recruiters/{id}/watchlist` — create watch request
- `GET /api/recruiters/{id}/watchlist` — recruiter's full watchlist with progress snapshots
- `PATCH /api/candidates/me/watch-requests/{requestId}` — accept or decline
- `GET /api/candidates/me/watch-requests` — pending watch requests for candidate
- `GET /api/recruiters/{id}/watchlist/{alias}/progress` — career pathway progress for a watched candidate (no PII)
- System job: expire watch entries after 6 months; send recruiter check-in notification
- Point award hooks: `WatchAcceptedEvent` → +40 pts; `HighlyDesiredMilestoneCompletedEvent` → +50 bonus pts

**Phase:** Phase 3  
**Dependencies:** US-P4 (career pathway progress visible), US 1.3a (alias system), US 1.8 (reveal workflow — "Launch to Watchers" uses this)

---

#### US-P7: Candidate Launches to Watchers (Stealth Reveal)

**As a** candidate who has completed their Career Pathway  
**I want to** trigger a targeted reveal to only the recruiters on my Watchlist  
**So that** I can surface myself to interested, pre-qualified recruiters at the moment I am ready

**Acceptance Criteria:**
- When a candidate hits 100% career pathway completion (or manually decides they are ready), a **"Launch to Watchers"** button appears on the Career Pathway Roadmap page
- Pressing it:
  1. Sends a high-priority notification to all accepted Watchlist recruiters: *"The talent you are watching is now Market Ready."*
  2. Temporarily lifts the alias veil **only for those specific recruiters** (partial reveal — name + contact unlocked for Watchlist recruiters without going through the standard Stripe reveal flow)
  3. Awards the candidate **+200 pts**
- Candidate can preview who is on their Watchlist before launching (recruiter company names shown, not individual names)
- Candidate can choose to exclude specific recruiters from the launch
- Points are awarded regardless of whether any recruiter responds

**Components to Create / Update:**
- `LaunchToWatchersButtonComponent` (`candidate/career-pathway/launch-to-watchers-button/`) — shown when career pathway ≥ 100%; preview watchlist before confirm
- `WatchlistPreviewModalComponent` (`candidate/career-pathway/watchlist-preview-modal/`) — list of watching companies (not individual recruiter names); exclude toggle per company
- Update `PathwayRoadmapComponent` — show Launch button when complete

**Backend changes required:**
- `POST /api/candidates/me/career-pathway/launch` — triggers notifications to watchlist, creates time-limited reveal tokens for each watching recruiter, awards +200 pts
- `WatchlistRevealToken (id, recruiterId, candidateId, issuedAt, expiresAt)` — time-limited (e.g. 72 hours); recruiter can access full `LivingCvDto` within window
- `GET /api/recruiters/{id}/watchlist/ready-candidates` — list of launched candidates the recruiter can now view
- Notification service: high-priority push + email for "Market Ready" event

**Phase:** Phase 3  
**Dependencies:** US-P6 (Watchlist exists), US-P4 (career pathway complete), US 1.8 (reveal infrastructure)

---

### Shared Foundation: AI Generation Layer for Growth Guidance

#### US-AI1: Reusable AI Generation Layer for Growth Guidance, Challenges and Assessments

**As a** platform
**I want to** generate role-fit advice, challenge suggestions, assessment content, and active guidance from a single reusable AI-content layer
**So that** candidate growth features stay consistent, governable, and reusable across goals, challenges, pathways and freshness assessments instead of each feature building its own prompt logic

**Acceptance Criteria:**
- One reusable generation service abstracts the model provider, prompt registry, response validation and safety policy
- The layer provides structured generation for: challenge recommendations, goal/weak-point explanations, knowledge-freshness assessment generation, career-pathway sequencing, and candidate-fit narrative summaries
- Every generation call is scoped to the candidate's verified profile, role-fit context, and current market-readiness state; no raw recruiter or interaction content is used outside the approved boundary
- Generated content is validated against a schema before it is persisted or presented, with fallback rules when the model is unavailable or returns invalid output
- Admin review is supported for content that is published or surfaced to candidates; the model is a recommendation engine, not the source of truth for the learning curriculum
- The same layer is reused by the challenge system, pathway engine, assessment generator, and candidate growth actions so the product logic stays consistent and easier to govern
- Telemetry tracks prompt type, schema validation outcome, enabled/disabled model path, and fallback behaviour for operational tuning

**Shared model contract:**
- `GenerationRequest` includes `candidateId`, `contextType`, `targetRole`, `skillGaps[]`, `verifiedSignals[]`, `assessmentTopic`, `governanceScope`, `requestedOutputType`
- `GenerationResponse` includes `status`, `explanation`, `recommendations[]`, `contentVersion`, `evidenceRefs[]`, and `fallbackUsed`
- The response is always consumed through the same typed contract regardless of local or remote model provider

**Backend changes required:**
- Shared `AiContentGenerationService` with provider abstraction and prompt registry
- `GrowthContentPromptFactory` for challenge generation, pathway sequencing, assessment generation, and weak-point explanations
- Response schema validation layer and admin audit log for generated content
- Provider config under `more.ai.*` (model, provider, timeout, retries, fallback flags) similar to the interactions extraction pattern
- Reusable generation hooks for: `ChallengeRecommendationRequest`, `CareerPathwayRecommendationRequest`, `KnowledgeAssessmentGenerationRequest`, `WeakPointNarrativeRequest`

**Phase:** Shared foundation
**Dependencies:** US-I12a, US-I12b, US-P1, the verified-skill and living-cv profile data model

**Stories that depend on this foundation:**
- US-C3 — system-issued challenges and challenge recommendations
- Goals / active improvement queue orchestration — role-fit to active work queue handoff
- US-P4 — career pathway generation and sequencing
- US-P8 — knowledge freshness assessment generation and freshness prompts
- US-P9 — admin-managed assessment and pathway content library
- US-I12f / US-I12e — weak-point CTA and role-fit guidance handoff

---

### Epic: Knowledge Freshness & Assessments

#### US-P8: System Generates Knowledge Freshness Assessments

**As a** candidate  
**I want to** take anonymous, system-generated assessments on new technology releases  
**So that** I can demonstrate I am keeping pace with the market and earn Active Excellence points

**Acceptance Criteria:**
- System generates assessments triggered by new technology releases (e.g. new Java LTS, new AWS certification track, new framework version)
- Assessments are **anonymous** — results are not linked to candidate identity externally; they are linked only to the candidate's Living CV internally
- Passing an assessment awards **+250 Active Excellence points** (secondary score, not main Market Readiness Score)
- Assessments are multiple-choice or short-answer; system-graded
- Candidate sees assessment history: topic, date taken, score, points awarded
- Assessments are accessible from a "Stay Current" section on the candidate dashboard
- Admin can create and publish new assessment topics (see Admin Epic)
- Each assessment has a validity window — after X months, a newer assessment on the same topic supersedes the points

**"Did You Know?" micro-questions:**
- In addition to full multi-question assessments, admin can author lightweight single-question **"Did You Know?"** cards
- These are fact-based awareness questions — not pass/fail assessments, but curiosity-spark moments (e.g. *"Did you know? Java 21 virtual threads reduce context-switch overhead by up to 95% vs platform threads. Which JEP introduced them? a) JEP 444 b) JEP 425 c) JEP 321"*)
- Answering correctly awards **+25 Active Excellence points** (small but stackable; wrong answers award 0 — no penalty)
- A new "Did You Know?" card surfaces on the candidate dashboard each week (or when triggered by a relevant technology event)
- Cards are dismissible but dismissed cards do not award points
- Admin marks a question as `type: DID_YOU_KNOW` vs `type: FULL_ASSESSMENT` when authoring — they appear in different UI sections
- "Did You Know?" cards can also be linked to challenge milestones as a lightweight knowledge pulse (completing the card counts as partial milestone progress)
- Candidate streak: answering 4 consecutive weekly "Did You Know?" cards correctly awards a **+100 bonus streak**

**Components to Create:**
- `AssessmentCentreComponent` (`candidate/assessments/assessment-centre/`) — list of available full assessments + "Did You Know?" card stack; "Stay Current" section
- `AssessmentRunnerComponent` (`candidate/assessments/assessment-runner/`) — multi-step question flow, anonymous submission
- `DidYouKnowCardComponent` (`candidate/assessments/did-you-know-card/`) — single-question flip card with fact reveal on answer; stackable in a carousel on the dashboard
- `AssessmentHistoryComponent` (`candidate/assessments/assessment-history/`) — completed assessments + answered DYK cards, scores, Active Excellence points earned

**Backend changes required:**
- New entity: `Assessment (id, topic, technology, version, type [FULL_ASSESSMENT | DID_YOU_KNOW], questions[], passMark, validityMonths, publishedAt, active)`
- New entity: `AssessmentQuestion (id, assessmentId, questionText, funFact, options[], correctAnswer, points)`  ← `funFact` field: the explanation revealed after answering a DYK card
- New entity: `CandidateAssessmentResult (id, candidateId, assessmentId, score, passed, takenAt, excellencePointsAwarded)`
- New entity: `CandidateDYKAnswer (id, candidateId, questionId, answeredCorrectly, answeredAt, pointsAwarded)` — tracks individual DYK card answers + streak calculation
- `GET /api/assessments/did-you-know/current` — this week's unanswered DYK card(s) for the candidate
- `POST /api/assessments/did-you-know/{questionId}/answer` — submit answer; response includes correct answer, funFact, points awarded, streak count
- `GET /api/assessments` — available assessments for candidate
- `POST /api/assessments/{assessmentId}/submit` — submit answers, get result + Active Excellence points
- `GET /api/candidates/me/assessments` — candidate's assessment history
- Active Excellence score updated on pass — stored as `activeExcellenceScore: int` on `Applicant`
- Admin endpoints (see Admin Epic below)

**Phase:** Phase 3  
**Dependencies:** US-P1 (Active Excellence score exists on Applicant), US-AI1 (shared generation layer for assessment content and freshness prompts)

---

### Pathway Architecture: Generic Templates + Candidate-Specific Adaptation

The platform needs two layers of learning guidance:

1. **Generic pathway templates** — reusable role-based learning blueprints, authored and maintained by platform admins or content editors.
2. **Candidate-specific pathways** — personalised versions of those templates, adapted to each candidate's current profile gaps, role-fit weaknesses, skill verification status, and knowledge freshness.

The core principle is that the system should never ask the candidate to start from a blank AI-generated list. The canonical library should be governed, structured, and reviewable; the AI layer should select, rank, and sequence the best next steps from that library based on the candidate's actual state.

#### Generic pathways
Generic pathways are the foundation of the platform curriculum. They are standard roadmaps for common target roles or skill areas, such as:
- Java + Spring Boot engineer pathway
- Frontend React + TypeScript growth path
- Cloud fundamentals pathway
- Product analytics / SQL pathway
- Senior marketing / growth role pathway

These templates should include:
- required skills
- certifications and assessment checkpoints
- proof requirements and portfolio milestones
- prerequisite ordering
- expected time-to-target or milestone pacing

These are ideal for admin-authoring because they are reusable, governable, and easier to validate for quality and trust.

#### Candidate-specific pathways
Candidate-specific pathways are generated from structured candidate data:
- current skills and verified status
- role-fit gaps
- weak points from the job-spec comparison
- knowledge freshness assessment status
- target role and persona
- past career-pathway progress
- existing goals and completed milestones

Example:
- Candidate target role: Senior Backend Engineer
- Current status: Java verified, Kafka missing, cloud knowledge stale
- System recommendation: adapt the backend engineering template and prioritise Kafka + cloud readiness before lower-impact enrichment goals

This is the personal execution layer: the system is not generating a new learning plan from nothing, it is adapting platform-approved content to the candidate's actual gap profile.

#### Where AI belongs
AI is most valuable in the recommendation and sequencing layer:
- rank the highest-impact missing skills for the candidate
- decide which generic pathway best matches the target role
- sequence the next most useful milestone based on readiness and urgency
- generate candidate-friendly explanations such as: "You are strong in Java, but your Kafka and cloud gaps are blocking this role"

AI should not be the sole source of truth for the learning curriculum itself. The content library must remain admin-owned and reviewable, with AI used to personalise the route through that content. This keeps the system explainable, governable, and safer for trust-sensitive learning decisions.

#### Operational loop
The full growth loop remains:
- role fit / job-spec analysis identifies the gap
- market readiness analytics shows the impact of the gap
- the candidate's Goals page becomes the active improvement queue
- the candidate completes verification, assessments, or pathway milestones
- the system updates readiness and freshness
- the next plan is regenerated from the updated candidate state

This is the missing product loop: diagnosis → action → proof → outcome. The Goals area is the action layer that turns market insight into a trackable candidate plan.

#### Canonical lifecycle wording (final backlog definition)
**As a** candidate
**I want to** review a posted role, compare it to my current profile, understand the gap, and decide whether to accept a growth plan
**So that** I can improve toward a target role in a structured way without being forced into an active queue before I am ready

**Exact product flow:**
1. View a posted role or uploaded job spec
2. Compare the role requirements to my current profile and Living CV
3. Review the identified gap and the strongest blockers
4. Decide whether to accept or decline the recommended growth plan
5. Only when I accept, the system creates an active improvement queue in the Goals page
6. Complete milestones, verification steps, and assessments
7. The system updates my Market Readiness and profile strength only from valid, verified progress
8. The next recommendation is regenerated from my updated state

**Acceptance criteria for the lifecycle:**
- A role-fit or job-spec analysis is available from both the opportunities page and the standalone job-spec flow.
- Candidate can review the gap without creating an active queue.
- Candidate must explicitly accept the growth plan before it becomes the active improvement queue.
- The Goals page is the single place where the candidate sees what they are currently working on to improve.
- Completed goals contribute to both Market Readiness points and profile strength only when tied to valid, verified evidence.
- Unverified work remains visible as a task but contributes 0 until it is validated.
- The candidate can decline, pause, or revisit the plan without losing the analysis history.

---

### Implementation Epic Map and Recommended Delivery Order

This is the execution-level map for the same system. The stories are connected as a product loop, but they should still be implemented in a sequenced order so the system keeps building from diagnosis to action to proof.

#### Epic 1 — Role-fit diagnosis and gap discovery
- **US-I12a** — upload + structured job-spec extraction
- **US-I12b** — candidate profile fit + correction flow
- **US-I12e** — stand-alone job-spec analysis outside interactions
- **US-I12f** — placeholder improvement-plan CTA from weak point

Purpose: establish the pipeline that tells the candidate what is missing and why.

#### Epic 2 — Candidate growth pathway and execution loop
- **US-P4** — activate a target-role career pathway
- **US-P5** — milestone completion and point rewards
- **US-P7** — launch to watchers when the pathway is complete

Purpose: turn diagnosis into a concrete work plan and reward progression.

#### Epic 3 — Trust, freshness and verification layer
- **US-P8** — knowledge freshness assessments
- **US-P9** — admin-managed pathway and assessment library
- **US-P10** — skill verification via assessment
- **US-P14** — real verify action in /living-cv

> Story note: when the team is tracking the governance/content-subsystem slice of this work, it is referenced as **US-P9*** to signal the admin-owned library and quality controls that feed the candidate pathway engine. The underlying story remains the same: build the content layer that keeps pathways and assessments current, governable, and trustworthy.

Purpose: ensure the candidate's signals are current and trusted before they count toward readiness.

#### Epic 4 — Readiness scoring, visibility and momentum
- **US-P1** — market readiness score + tier engine
- **US-P2** — score breakdown + next steps
- **US-P3** — talent persona
- **US-P6** — recruiter watchlist
- **US-P11** — peer ranking within tier

Purpose: translate completed growth work into visible market signal and motivation.

#### Recommended sprint plan
| Sprint | Focus | Story set | Outcome |
|--------|-------|-----------|---------|
| 1 | Diagnosis and gap discovery | US-I12a, US-I12b, US-I12e | Candidate can understand the gap and the strongest blockers |
| 2 | Action layer | US-P4, US-P5 | Candidate can accept a target-role plan and work through it as an active queue |
| 3 | Trust and verification | US-P8, US-P9, US-P10, US-P14 | Progress counts only when valid, fresh, and verified |
| 4 | Readiness and visibility | US-P1, US-P2, US-P11 | Candidate sees the score, the next steps, and their standing |
| 5 | Engagement and network effects | US-P3, US-P6, US-P7 | Candidate can express availability and recruiter's watchlist can respond to progress |

**Implementation sequencing rule:**
- Diagnosis must come before action.
- Action must come before score legitimacy.
- Verification must come before readiness counts.
- Visibility and recruiter features are layered last because they depend on the candidate already having a trusted improvement loop.

#### Goals page acceptance criteria: active improvement queue
**As a** candidate
**I want to** see my currently active improvement goals in one place, with clear next actions and proof status
**So that** I can understand what I am working on, what matters most, and how my effort contributes to readiness and profile strength

**Acceptance Criteria:**
- ✅ The Goals page is the canonical home for the candidate's current active improvement queue.
- ✅ The page shows only the current active growth plan and its outstanding milestones; older plans remain archived.
- ✅ Each goal includes: title, category, reason it matters, due date or cadence, status, and proof requirement.
- ✅ The candidate can see whether each goal is: not started, in progress, awaiting validation, or complete.
- ✅ Completing a goal feeds both Market Readiness points and profile strength only when the evidence is valid and verified.
- ✅ Unverified progress remains visible but contributes 0 until validation is complete.
- ✅ The candidate can accept or decline the plan from the role-fit flow; accepting creates the active queue, declining does not.
- ✅ The page includes a clear next-step recommendation on which item to complete next based on role gap, skill freshness, and verification status.
- ✅ Candidate can re-order or customise a goal list without leaving the active improvement queue model.
- ✅ The page supports the “diagnosis → action → proof → outcome” loop by pairing each task with evidence and score impact.

**Primary design intent:**
The Goals page is not a generic to-do list; it is the operational action layer of the candidate growth loop. It exists only after the candidate has reviewed the diagnosis and chosen to accept the plan.

#### Implementation tickets (sprint-ready backlog)

**Sprint 1 — Diagnosis and gap discovery**
- IT-01: Candidate spec upload + extraction foundation for manual upload and/or pasted text (US-I12a / US-I12e basis)
- IT-02: Compare candidate profile against role requirements and generate the blocker summary (US-I12b)
- IT-03: Stand-alone analysis flow from the candidate dashboard / opportunities route with saved history and weak-point ranking (US-I12e)
- IT-04: Weak-point CTA to the role-fit diagnosis and growth-plan decision point (US-I12f)

**Sprint 2 — Action layer**
- IT-05: Role selection + target-role pathway generation (US-P4)
- IT-06: Accept / decline pathway decision and active improvement queue creation (US-P4)
  - Product decision gate: the candidate reviews the gap, then explicitly accepts or declines the recommended pathway before any active queue is created.
  - If accepted: create the active `Goals` queue and write the first milestone snapshot from the selected role pathway.
  - If declined: keep the analysis history and allow a later opt-in without forcing goals onto the candidate.
- IT-07: Goals page active queue: status, ordering, custom goals, and proof requirement tracking (US-P4)
- IT-08: Milestone completion, point awards, and streak logic (US-P5)

**Sprint 2 implementation detail — accept/decline pathway gate**
- `RoleFitReviewState`: `NEW`, `GAP_REVIEWED`, `PLAN_OFFERED`, `ACCEPTED`, `DECLINED`, `PAUSED`, `ARCHIVED`
- Candidate can enter from either `/jobs/opportunities` or the standalone job-spec analysis flow.
- Decision state is persisted as a candidate-level recommendation record, not as a hard-started queue.
- On `ACCEPTED`: create the first active pathway snapshot, mark the corresponding goals list as active, and route the candidate to the Goals page.
- On `DECLINED`: keep the recommendation/analysis visible in history; no active items are created and no progress score is awarded yet.
- On `PAUSED`: preserve the analysis but keep the active queue closed, allowing re-entry later without losing the original role-fit rationale.
- The candidate must explicitly confirm a role plan before their Goals page changes from passive history to active current work.

**Sprint 3 — Trust, verification and content library**
- IT-09: Knowledge freshness assessments and assessment library basics (US-P8)
- IT-10: Admin-managed career pathway and assessment content library (US-P9)
- IT-11: Skill verification flow and cooldown logic for unverified skills (US-P10)
- IT-12: Real verify action in /living-cv wired to assessment flow and score recalculation (US-P14)

**Sprint 4 — Readiness and visibility**
- IT-13: Market Readiness score engine and category weighting (US-P1)
- IT-14: Score breakdown, next steps, and points history (US-P2)
- IT-15: Candidate peer percentile within tier and standing summary (US-P11)

**Sprint 5 — Growth network / engagement**
- IT-16: Talent persona and availability visibility toggles (US-P3)
- IT-17: Watchlist flow and progress visibility for recruiters (US-P6)
- IT-18: Launch-to-watchers reveal and notification flow (US-P7)
- IT-19: Recruiter job-spec upload and auto-draft form population (US-P13)

#### Backlog-ready candidate role-gap story: target role is above current fit, but the candidate wants to grow into it

**As a** candidate
**I want to** review a target role spec that I do not currently qualify for and see a guided plan for how to become fit for it
**So that** I can understand the gap, work toward the missing skills and experience, and track my growth toward that role over time

**Scenario:**
- A candidate is a junior developer who sees a senior backend role spec.
- The role-match analysis shows that they are currently below the required skill and experience threshold.
- The system identifies the main blockers (for example Kafka, distributed systems, cloud readiness, system design depth, leadership evidence) and explains why they are not yet a fit.
- The candidate can then activate a target-role growth roadmap and follow that roadmap until they become eligible.

**Acceptance Criteria:**
- Candidate can upload or analyse a job spec outside an interaction thread (see **US-I12e**) and receive a fit verdict tied to their current profile.
- Candidate can also open the same role-fit modal from `/jobs/opportunities` when they want to check whether a posted role matches their current profile.
- Exact product flow: **view posted role → compare profile → review gap → accept or decline growth plan → only then active queue starts**
- The system highlights the strongest blockers and the most valuable next improvements, rather than only showing a generic score.
- The candidate can convert that gap analysis into a role-specific growth plan by activating a career pathway (see **US-P4**) only after they explicitly accept the recommendation; the pathway is not forced.
- The pathway is tailored to the target role and candidate's current profile gaps, with personalised steps for skills, certifications, projects and experience milestones.
- The candidate can choose to keep the analysis as a reference without creating an active improvement queue, and can revisit it later.
- Candidate can complete milestones in the pathway and earn progression points as they close the gap (see **US-P5**).
- Completing goals in the active queue contributes to both **Market Readiness points** and **profile strength**; unverified or unvalidated progress does not count toward either.
- Skills and evidence that are not yet verified do not count toward the candidate's readiness until they are validated (see **US-P8**, **US-P10**, **US-P14**).
- The candidate can revisit the role fit and see whether their readiness is improving over time as they complete pathway steps and assessments.

**Primary story mapping:**
- **US-I12e** — diagnose the gap
- **US-P4** — turn the gap into a role-specific growth roadmap
- **US-P5** — progress and milestone rewards while closing the gap
- **US-P8 / US-P10 / US-P14** — knowledge freshness and verification when the candidate needs trusted proof

**Implementation note:**
This is the canonical candidate growth flow for a role they do not currently qualify for, and it should be treated as the end-to-end user journey behind the pathway engine rather than as a separate disconnected feature.

---

### Epic: Admin — Market Readiness Tooling

#### US-P9: Admin Manages Career Pathways & Assessments

**As a** platform admin  
**I want to** create and manage Career Pathways and Knowledge Freshness Assessments  
**So that** the system-generated content stays current with market demands

**Acceptance Criteria (career pathways):**
- Admin can create a new `CareerPathway` with: target role name, required skills, common certifications, expected proof types, market data notes
- Admin can edit, deactivate, or archive career pathways
- Deactivated career pathways no longer appear in the selector but existing candidate career pathways remain active until completed

**Acceptance Criteria (Assessments):**
- Admin can create a new `Assessment` with: topic, technology, version, pass mark, validity months, questions (with correct answers)
- Admin can publish/unpublish an assessment
- Admin can view aggregate pass rates per assessment

**Components to Create (Admin feature):**
- `PathwayManagementComponent` (`admin/career-pathways/`) — CRUD for Career Pathways
- `AssessmentManagementComponent` (`admin/assessment-management/`) — CRUD for assessments + pass-rate analytics

**Backend changes required:**
- `GET /api/admin/career-pathways` — full list including inactive
- `POST /api/admin/career-pathways` — create Career Pathway
- `PATCH /api/admin/career-pathways/{id}` — edit / deactivate
- `GET /api/admin/assessments` — full list including unpublished
- `POST /api/admin/assessments` — create assessment
- `PATCH /api/admin/assessments/{id}` — publish / edit / deactivate
- `GET /api/admin/assessments/{id}/stats` — pass rate, submission count

**Phase:** Phase 3  
**Dependencies:** US-P4 (career pathway model), US-P8 (Assessment model), US-AI1 (shared generation layer and governance hooks)

---

#### US-P10: Candidate Can Verify a Skill via In-Platform Assessment

**As a** candidate  
**I want to** take a short, system-graded assessment when I add a new skill to my Living CV  
**So that** the skill is marked as verified, worth 200 pts in my Market Readiness Score instead of 0 pts, and recruiters can trust it is genuine

**Acceptance Criteria:**
- ✅ When a candidate adds a skill to their Living CV, an optional **"Verify this skill"** prompt is shown immediately after saving
- ✅ The candidate can dismiss the prompt and verify later from the Skills section (each unverified skill shows a **"Take Verification Test"** action)
- ✅ The verification test is a short, skill-specific assessment (5–10 questions, multiple-choice; sourced from the `Assessment` library with `type: SKILL_VERIFICATION`)
- ✅ On passing (`score >= passMark`): the skill's `verificationStatus` is set to `VERIFIED`, `verifiedAt` is recorded, and the Market Readiness Score is recalculated — the skill contributes 200 pts instead of 0 pts
- ✅ On failing: the skill remains `UNVERIFIED`; the candidate may retake after a configurable cooldown (default: 24 hours)
- ✅ A `SkillVerifiedEvent` is published → triggers a partial Market Readiness Score recalculation (same event-driven hook as `CertificationSavedEvent`)
- ✅ The Skills section of the Living CV displays a **✓ Verified** badge on verified skills; unverified skills show a faint **"Unverified"** label with the "Verify" CTA
- ✅ Assessment results are **not exposed externally** — recruiters see the ✓ badge only; the underlying score and pass mark are internal
- ✅ Admin can create and manage `SKILL_VERIFICATION` assessments per skill tag in the existing `AssessmentManagementComponent` (US-P9 admin scope extended)

**Components to Create:**
- `SkillVerificationPromptComponent` (`candidate/skills/skill-verification-prompt/`) — post-save inline prompt offering to start the verification test immediately
- `SkillVerificationBadgeComponent` (`shared/components/skill-verification-badge/`) — ✓ Verified / Unverified label shown on skill chips across the Living CV and candidate cards

**Components to Update:**
- `SkillsComponent` — show `SkillVerificationBadgeComponent` per skill; add "Take Verification Test" action on unverified skills
- `AssessmentRunnerComponent` (US-P8) — reuse for skill verification flow; pass `assessmentType: SKILL_VERIFICATION` and `skillId` as context
- `AssessmentManagementComponent` (US-P9) — extend to support `type: SKILL_VERIFICATION` with a `linkedSkillTag` field

**Backend changes required:**
- `CandidateSkill` entity: add `verificationStatus: SkillVerificationStatus` enum (`UNVERIFIED | VERIFIED`), `verifiedAt: Instant` (nullable), `verificationAssessmentId: Long` (nullable)
- `SkillVerificationStatus` enum: `UNVERIFIED | VERIFIED`
- `Assessment` entity: extend `type` enum to include `SKILL_VERIFICATION`; add `linkedSkillTag: String` (nullable) — maps an assessment to a specific skill
- `GET /api/assessments/skill-verification?skill={skillTag}` — fetch the active verification assessment for a given skill (returns 404 if none published yet; skill remains perpetually unverifiable until admin authors one)
- `POST /api/assessments/{assessmentId}/submit` — existing endpoint; when `type = SKILL_VERIFICATION` and result is pass, sets `verificationStatus = VERIFIED` on the candidate's matching `CandidateSkill` and publishes `SkillVerifiedEvent`
- `SkillVerifiedEvent` → `MarketReadinessCalculator` partial recalculation (re-scores the Skills category only)
- Cooldown enforcement: `CandidateSkillVerificationAttempt (id, candidateId, skillId, attemptedAt, passed)` — checked before allowing a retake
- Flyway migration: add `verification_status`, `verified_at`, `verification_assessment_id` to `candidate_skills`; new `candidate_skill_verification_attempts` table

**Phase:** Phase 3  
**Dependencies:** US-P1 (score engine — SkillVerifiedEvent triggers recalculation), US-P8 (Assessment entity and AssessmentRunner reused), US-P9 (admin assessment management extended)

---

#### US-P11: Candidate Can See Their Peer Ranking Within Their Tier

**As a** candidate  
**I want to** see where I stand relative to other candidates in my tier  
**So that** I understand how competitive my profile is and am motivated to improve

> **Privacy note:** Ranking is shown as an **anonymous percentile** only (e.g. *"You are in the top 18% of Silver candidates"*). No other candidate's identity, alias, or score is ever exposed. This is a self-service signal, not a leaderboard. The admin leaderboard (US-009 in Admin Phase 1) is a separate, admin-only view.

**Acceptance Criteria:**
- Candidate sees their **percentile rank within their current base tier** (e.g. "Top 18% of Silver candidates") on their Market Readiness Score page (US-P2)
- A secondary percentile is shown for **Active Excellence score within their tier** (e.g. "Top 5% of Silver candidates by active growth") — highlights All-Star proximity
- Percentile is calculated as: `(candidates in same tier with lower score / total candidates in same tier) * 100`, rounded to the nearest whole number
- Shown as a motivational label, not a raw number: e.g. *"Top 18%"*, *"Top 50%"*, *"Bottom 25%"* — the exact phrasing is configurable per tier by admin
- A contextual nudge is shown when the candidate is close to moving tier (e.g. *"You need 340 more points to reach Gold — only 8% of Silver candidates are this close"*)
- Percentile is recalculated on the same schedule as the Market Readiness Score (weekly batch + on-demand after profile updates)
- Percentile is **not** shown on the public Living CV or to recruiters — it is a private, candidate-only signal

**Components to Update:**
- `MarketReadinessScoreComponent` (US-P2) — add percentile pill below the tier badge (e.g. "Top 18% of Silver")
- `ScoreBreakdownComponent` (US-P2) — add a "Your Standing" row showing base tier percentile + Active Excellence percentile side by side
- `NextStepsRecommendationComponent` (US-P2) — contextual nudge when candidate is in top 10% of their tier (close to next threshold)

**Backend changes required:**
- `GET /api/candidates/me/market-readiness` — extend `MarketReadinessBreakdownDto` with `tierPercentile: int` and `activeExcellencePercentile: int`
- `CandidateRankingService` — computes percentile for a given candidate against all candidates in the same `marketReadinessTier`; runs as part of the weekly `CandidateClassScheduler` pass and on-demand via `MarketReadinessRecalculatedEvent`
- Percentiles cached on `Applicant` as `tierPercentile: int` and `activeExcellencePercentile: int` (updated alongside score)
- Flyway migration: add `tier_percentile`, `active_excellence_percentile` columns to `applicants`

**Phase:** Phase 3  
**Dependencies:** US-P1 (score and tier exist), US-P2 (score breakdown page exists to surface the percentile)

---

### Epic: Profile and Job-Ad Draft Acceleration

#### US-P12: Candidate Uploads a CV for Profile Drafting and Reuse

**As a** candidate  
**I want to** upload my CV once and reuse it across profile and application flows  
**So that** I can set up my profile faster and avoid re-entering the same information repeatedly

**Acceptance Criteria:**
- Candidate can upload CV files (PDF, DOCX) from the candidate profile area
- The system extracts a draft profile from the CV (skills, work experience, education, certifications, headline/summary where available) and shows it as editable suggestions before save
- Candidate must explicitly review and confirm extracted values before they are written to Living CV fields
- Skills extracted from CV are created in `/living-cv` with `verificationStatus = UNVERIFIED` by default
- Each unverified skill shown in `/living-cv` includes a **"Verify"** action button (UI action only in this story; no verification logic required here)
- Unverified skills from CV contribute **0** points to Market Readiness and profile strength until verified
- Candidate can replace an existing CV upload; latest upload is marked active and previous uploads remain versioned or archived per retention policy
- Upload flow includes clear handling for unsupported files, oversized files, unreadable files, and extraction failures
- The CV upload can be reused in downstream candidate flows that need CV context (for example quick apply / recruiter response workflows), without requiring re-upload each time

**Backend changes required:**
- Candidate CV document model (owner-scoped), with upload metadata, status, and active version marker
- CV parsing and extraction pipeline (safe parse + validation + redaction + structured extraction)
- Candidate skill persistence from CV extraction sets `verificationStatus` default to `UNVERIFIED`
- Candidate-scoped endpoints:
  - `POST /api/candidates/me/cv`
  - `GET /api/candidates/me/cv`
  - `DELETE /api/candidates/me/cv/{id}` (or deactivate/archive)
  - `GET /api/candidates/me/cv/{id}/draft` (structured editable draft)
- Ownership and role checks to ensure only the owning candidate can access their CV assets

**Frontend changes required:**
- Candidate CV upload panel in profile/career area
- Draft-review UI for extracted fields with accept/edit/skip controls before persistence
- `/living-cv` skills list shows verification state and a **"Verify"** action button for unverified skills (placeholder action in this story)
- Replace/remove actions and status states (uploading, parsing, failed, ready)

**Phase:** Phase 2 (proposed)  
**Dependencies:** US 1.1–1.3 (Living CV), US-P1 (scoring recalculation hooks if accepted values update profile)

**Scope status note:**
- In US-P12, the `/living-cv` **"Verify"** action is intentionally a UI placeholder only (no execution logic, no test launch, no status mutation).

---

#### US-P13: Recruiter Uploads a Job Spec to Auto-Populate Job Ad Draft

**As a** recruiter  
**I want to** upload a job spec and get an auto-populated job ad draft form  
**So that** I can create high-quality job ads faster with less manual data entry

**Acceptance Criteria:**
- Recruiter can upload a job spec (PDF, DOCX, TXT) on the job ad creation form
- System returns a draft population of supported job ad fields, including at minimum: role title, seniority, required skills, preferred skills, certifications, minimum years of experience, location/work mode, and compensation range when present
- Auto-populated values are clearly marked as suggestions and remain fully editable by recruiter before save/publish
- Recruiter can see extraction confidence or validation hints per populated field (for example missing evidence or low-confidence fields)
- Job ad is never auto-published; recruiter confirmation is required
- Upload supports clear failure states for unsupported/oversized/unreadable documents

**Backend changes required:**
- Recruiter-scoped job-spec upload endpoint for job-ad drafting
- Structured extraction-to-job-ad mapping service (job-ad schema aligned)
- Draft response contract containing extracted values + confidence/evidence metadata
- Audit event for draft generation actions on recruiter job ads

**Frontend changes required:**
- Upload control on recruiter job-ad create/edit flow
- Auto-population merge UI with per-field review before commit
- Inline field-level indicators for extracted vs manual values

**Planning note:**
- This story aligns with the existing Phase 3 backlog item **US-R7** in `RECRUITMENT_PHASE3_PLAN_MATCH_ENGINE.md`.
- If approved, this Phase 2 story becomes the execution target and US-R7 should be treated as covered by this implementation to avoid duplicate delivery planning.

**Phase:** Phase 2 (proposed)  
**Dependencies:** US-R1 (job ad creation), US-I12a (document extraction foundation)

---

#### US-P14: Candidate Executes Verify Action for Unverified Skills in /living-cv

**As a** candidate  
**I want to** click **"Verify"** on an unverified skill in `/living-cv` and complete the verification flow  
**So that** the skill can become verified and start contributing to Market Readiness and profile strength

**Acceptance Criteria:**
- ✅ Clicking **"Verify"** on an unverified skill in `/living-cv` opens the skill verification flow (assessment runner integration)
- ✅ The verify action is available only for skills with `verificationStatus = UNVERIFIED`
- ✅ On successful pass (`score >= passMark`), skill status changes to `VERIFIED` and the UI updates immediately
- ✅ On pass, the skills category is rescored and the verified skill contributes points; unverified skills remain 0
- ✅ On fail, the skill remains `UNVERIFIED` and the candidate sees retry guidance according to cooldown policy
- ✅ The verify action is idempotent for already-verified skills (no duplicate verification side effects)
- ✅ Candidate receives clear status feedback for start, in-progress, success, and fail states

**Backend changes required:**
- Wire `/living-cv` verify action to the existing skill verification path (`SKILL_VERIFICATION` assessments)
- Ensure pass/fail result handling updates `CandidateSkill.verificationStatus` correctly
- Publish and handle `SkillVerifiedEvent` to trigger partial Market Readiness recalculation (skills category)
- Enforce cooldown/retake rules through `CandidateSkillVerificationAttempt`

**Frontend changes required:**
- Replace US-P12 verify placeholder handler with real action wiring in `/living-cv`
- Route candidate into `AssessmentRunnerComponent` with skill context
- Refresh skill chip state and score indicators after completion
- Show guard state for verified skills (no verify CTA once verified)

**Phase:** Phase 3 (proposed)  
**Dependencies:** US-P10 (verification model and assessment contracts), US-P12 (placeholder verify UI exists), US-P1 (score recalculation and weighting)

---

## Completion Matrix Tracker

| Story | Focus | Sprint | Dependencies | Estimated Effort | Status |
|-------|-------|--------|--------------|------------------|--------|
| **US 1.11** | Trust messaging & onboarding tutorial | 6 | US 1.3a, US 1.2 | 0.5 sprint | Planned |
| **US 1.5** | Privacy / visibility toggles | 6 | US 1.3, US 1.2, US 1.3a | 1 sprint | Planned |
| **US-AI1** | Reusable AI generation layer for growth guidance, challenges and assessments | Shared foundation | US-I12a, US-I12b, US-P1 | 1 sprint | Planned |
| **US-C3** | System Issues Vitality-Style Goal Challenges to Candidates | 7 | US 1.3, US 1.4, US-C2, US-AI1 | 1.5 sprints | ✅ Done |
| **US-P1** | Market Readiness Score & Tier engine | 8 | US 1.4, US-C3 | 2 sprints | ✅ Done |
| **US-P2** | Candidate score breakdown + next steps | 8 | US-P1 | 1 sprint | ✅ Done |
| **US-P3** | Talent Personas (Passive/Warm/Active) | 9 | US 1.5, US 1.11 | 1 sprint | ✅ Done |
| **US-P4** | System-Guided Career Pathway activation | 10 | US-P1, US-C3, US-AI1 | 2 sprints | In progress — accept/decline gate and active queue state are now part of the live flow; route + nav parity remains required for future additions |
| **US-P5** | career pathway execution points + streak | 10 | US-P4, US-P1 | 0.5 sprint | Planned |
| **US-P6** | Recruiter Watchlist (stealth handshake) | 11 | US-P4, US 1.3a | 2 sprints | ✅ Done (scope complete, expiry/check-in deferred) |
| **US-P7** | Launch to Watchers (watchlist token reveal) | 11 | US-P6, US-P4 | 1 sprint | Planned |
| **US-P8** | Knowledge Freshness Assessments | 12 | US-P1, US-AI1 | 2 sprints | Planned |
| **US-P9*** | Admin: career pathway & assessment management (governance / content library) | 12 | US-P4, US-P8, US-AI1 | 1 sprint | Planned |
| **US-P10** | Candidate skill verification via in-platform test | 12 | US-P1, US-P8, US-P9 | 1 sprint | ✅ Done — verified-only scoring rule and skill verification persistence are implemented; the full assessment runner remains a separate follow-up story |
| **US-P11** | Candidate peer percentile ranking within tier | 12 | US-P1, US-P2 | 0.5 sprint | Planned |
| **US-P12** | Candidate CV upload for profile drafting and reuse | 13 | US 1.1–1.3, US-P1 | 1 sprint | ✅ UI scope only (Verify is placeholder, no execution logic) |
| **US-P13** | Recruiter job-spec upload to auto-populate job ad draft form (aligned with US-R7) | 13 | US-R1, US-I12a | 1 sprint | ✅ Done — upload, extraction mapping, and editable draft prefill are implemented in code; release verification and final acceptance hardening remain as a follow-up check |
| **US-P14** | Candidate executes /living-cv Verify action with real assessment flow | 14 | US-P10, US-P12, US-P1 | 1 sprint | ✅ Done — route, CTA, verification result handling, and verified-only scoring behaviour are in place |
| **US-I12e** | Stand-alone job-spec analysis outside interactions | Unscheduled | US-I12a, US-I12b, US-P4, US-P5 | 1 sprint | ✅ Done — role-fit diagnosis, accept/decline gate, and active queue state are live in the candidate loop |
| **US-I12f** | Weak-point improvement CTA from the analysis results | Unscheduled | US-I12e, US-P4 | 0.5 sprint | ✅ Done — opt-in queue creation and re-entry to diagnosis are active, with route/nav parity preserved |

**Tracker note:**
- “Planned” means backlog-ready and ready for implementation in the next sprint sequence.
- “In progress” includes the diagnosis-first route from the opportunities page into the role-fit assessment; the active improvement queue remains gated behind explicit candidate acceptance.
- The current implementation now persists the explicit accept/decline decision and prevents a forced queue from being created after a decision has been recorded.
- Any future route addition must be mirrored in both the left navigation drawer and the recruitment rail so the feature remains discoverable and consistent with the app navigation model.
- “In progress” means the design and product flow are approved and the team is implementing the foundation.
- “Done” reflects the accepted scope completed in the current product plan; any deferred follow-up remains explicitly called out as a separate item.

---

## New Backend Entities Summary (Phase 3)

| Entity | Story | Key Fields |
|--------|-------|-----------|
| `MarketReadinessEvent` | US-P1/P2 | candidateId, category, delta, triggeredBy, createdAt |
| `CareerPathway` | US-P4 | id, targetRole, requiredSkills[], commonCertifications[], expectedProofTypes[] |
| `CandidateCareerPathway` | US-P4 | id, candidateId, CareerPathwayId, customSteps[], progressPercentage, status |
| `CandidatePathwayStreak` | US-P5 | candidateId, lastActivityWeek, currentStreakWeeks |
| `CandidateWatchRequest` | US-P6 | recruiterId, candidateAlias, status, triggerReason, desiredMilestones[], expiresAt |
| `CandidateWatchlistEntry` | US-P6 | recruiterId, candidateAlias, acceptedAt, expiresAt, desiredMilestones[] |
| `WatchlistRevealToken` | US-P7 | recruiterId, candidateId, issuedAt, expiresAt |
| `Assessment` | US-P8 | topic, technology, version, questions[], passMark, validityMonths |
| `AssessmentQuestion` | US-P8 | assessmentId, questionText, options[], correctAnswer, points |
| `CandidateAssessmentResult` | US-P8 | candidateId, assessmentId, score, passed, takenAt, excellencePointsAwarded |
| `CandidateSkillVerificationAttempt` | US-P10 | candidateId, skillId, attemptedAt, passed |

---

## New Flyway Migrations (Phase 3)

| Migration | Description |
|-----------|-------------|
| `V18__Market_Readiness_Score.sql` | Add `market_readiness_score`, `market_readiness_tier`, `is_all_star`, `active_excellence_score`, `talent_persona`, `available_in_months` to `applicants` |
| `V19__Market_Readiness_Events.sql` | `market_readiness_events` table |
| `V20__Career_Pathways.sql` | `career_pathways`, `candidate_career_pathways`, `candidate_pathway_steps` tables |
| `V21__Pathway_Streak.sql` | `candidate_pathway_streaks` table |
| `V22__Watchlist.sql` | `candidate_watch_requests`, `candidate_watchlist_entries`, `watchlist_reveal_tokens` tables |
| `V23__Assessments.sql` | `assessments`, `assessment_questions`, `candidate_assessment_results` tables |
| `V24__Skill_Verification.sql` | Add `verification_status`, `verified_at`, `verification_assessment_id` to `candidate_skills`; new `candidate_skill_verification_attempts` table |
| `V25__Tier_Percentile.sql` | Add `tier_percentile`, `active_excellence_percentile` columns to `applicants` |
