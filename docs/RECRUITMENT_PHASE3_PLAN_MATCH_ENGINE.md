# Recruitment App Extension - Phase 3 Plan & User Stories

> Phase 3 completes the platform before monetization — giving recruiters full candidate discovery (Talent Search across all tiers including unclassified), an applicant interest list per job ad, structured company alumni selection, and a personalised/learnable Quick Access experience for all users.

## Context

**Phase 3 Theme: Platform Feature Completion**

Phase 3 completes the core recruiter tooling and platform-wide UX features that make the platform useful at scale — before monetization is switched on. By the end of Phase 3, recruiters can discover any candidate in the registry, track applicant interest per job ad, and navigate the platform efficiently. Candidates see a personalised Quick Access experience.

**Prerequisites from Phase 1 & 2:**
- ✅ Alias system + zero-PII public Living CV (US 1.3a)
- ✅ Candidate Pool recruiter search (US-R3)
- ✅ Job Ads + Interest Expression (US-R1, US-C1)
- ✅ Market Readiness Score + tiers (US-P1 — Phase 2)
- ✅ Home page Quick Access tile grid stable

## Status tracking convention

- **Done** = implemented and verified in code.
- **In progress** = a partial foundation exists but the story is not release-ready.
- **Not started** = no implementation has been completed yet.
- **Enhancement follow-up** = an unresolved design or product decision that is not required to satisfy the story's current acceptance criteria, and should be tracked separately instead of blocking the story.
- The plan below uses the conservative version of this convention so the doc matches actual delivery reality while still separating future refinements from current story completion.

---

## Implementation Order

| Sprint | Stories | Rationale |
|--------|---------|-----------|
| **Sprint 13** | US-R4 (Talent Search), US-R6 (Applicant Interest List) | Recruiter discovery tooling |
| **Sprint 14** | US-R5 (Company Alumni Multi-Select), US-H1 (Dynamic Quick Access) | Job ad enrichment + platform personalisation |
| **Sprint 15** | Polish, integration tests, handover to Monetization phase | Stability |

---

## Phase 3 Stories

### Epic: Recruiter Discovery Tooling

#### US-R4b: Recruiter Sees Talent Persona and Availability in Search Results

**Status:** Not started  
**Enhancement follow-up:** None identified yet; any future design refinements should be tracked separately from the story outcome.
**Implementation status:** No production implementation has been completed yet.

**As a** recruiter  
**I want to** see a candidate's Talent Persona and availability signal in search and candidate cards  
**So that** I can prioritize outreach based on whether someone is actively seeking work, warming up, or effectively passive

**Acceptance Criteria:**
- [ ] Candidate rows and detail modals show a persona badge: Passive Prospect / Warm Lead / Active Job Seeker
- [ ] Active Job Seeker shows an "Available Immediately" indicator; Warm Lead shows "Available in X months"
- [ ] Passive Prospect remains visible only to verified recruiters and is labelled as low-visibility / not immediately available
- [ ] Recruiter filters can sort by persona and availability state, without exposing private candidate data beyond the alias-safe summary
- [ ] Persona is included in the candidate card summary and any recruiter-facing analytics export

**Backend changes required:**
- Extend `CandidateSearchResultDto` to include `talentPersona` and `availableInMonths`
- Filter and sort logic considers talent persona when ranking or prioritising candidate cards

**Phase:** Phase 3  
**Dependencies:** US-P3, US-R4, US 1.3a

---

#### US-R4: Recruiter Can Search the Full Candidate Registry

**Status:** Not started  
**Enhancement follow-up:** Future filtering, ranking, and UX refinements should be tracked as separate follow-up items rather than blocking the story definition.
**Implementation status:** This story is still in planning; no end-to-end candidate registry search flow has been completed.

**As a** recruiter
**I want to** search across all registered candidates by keyword, role, industry, and experience level — including those with no Market Readiness tier yet assigned
**So that** I can discover early-stage talent and fill niche roles beyond the curated Candidate Pool

**Distinction from Candidate Pool (US-R3):**
| | Candidate Pool | Talent Search |
|---|---|---|
| Route | `/recruiter/candidates` | `/search` |
| UX pattern | Browse-first, filter pills | Search-bar-first, results on input |
| Candidate scope | Classified only | All registered, including Unclassified |
| Sort default | Tier descending | Last-updated descending |

**Acceptance Criteria:**
- [ ] Search bar accepts free-text matched against role category, job title, industry
- [ ] Filters: Role Category, Industry, Experience Group (< 5 yrs / 5+ yrs), Tier (All-Star / Platinum / Gold / Silver / Bronze / Unclassified)
- [ ] Results include all candidates with a `publicAlias`, including those where `marketReadinessTier = null`
- [ ] Unclassified candidates display a neutral "Unclassified" badge — no tier colour
- [ ] Paginated (20 per page, last-updated descending by default)
- [ ] "View CV" opens the same Living CV modal used in Candidate Pool (reuse pattern)
- [ ] No PII returned — alias only
- [ ] `TALENT_SEARCH` tile exists in Quick Access for `RECRUITER` role (already stubbed)

**Components to Create:**
- `TalentSearchComponent` (`recruiter/talent-search/talent-search.component.ts`) — search bar + filter bar + results table
- Reuse `CandidateClassBadgeComponent` for tier badges
- Reuse Living CV modal pattern from `CandidateSearchComponent`

**Services to Create / Update:**
- Extend `CandidateSearchService` to accept `keyword`, `roleCategory`, `industry` params; OR create `TalentSearchService` if query shape diverges

**Backend changes required:**
- `GET /api/recruiters/candidates` — add optional `keyword`, `roleCategory`, `industry` query params
- `marketReadinessTier` filter must accept `null`/`UNCLASSIFIED` sentinel
- `CandidateSearchResultDto` — no structural change; `marketReadinessTier` nullable already

**Data Model (frontend):**
```typescript
type TierFilterExtended = MarketReadinessTier | 'UNCLASSIFIED' | null;

interface TalentSearchParams {
  keyword?: string;
  roleCategory?: string;
  industry?: string;
  marketReadinessTier?: TierFilterExtended;
  experienceGroup?: ExperienceGroup;
  page: number;
  size: number;
}
```

**Estimated Endpoints:**
- `GET /api/recruiters/candidates?keyword=java&roleCategory=BACKEND&industry=Fintech&page=0&size=20`
- `GET /api/recruiters/candidates?tierAssigned=false&page=0&size=20`

**Phase:** Phase 3 — Sprint 13
**Dependencies:** US-R3 stable; `CandidateClassBadgeComponent` and Living CV modal reusable; US-P1 (tier field on `CandidateSearchResultDto`)

---

#### US-R6: Recruiter Views Applicants Who Have Shown Interest

**Status:** Not started  
**Enhancement follow-up:** Monetization-specific identity reveal and UX refinements should remain separate follow-up items rather than blocking the base story.
**Implementation status:** No recruiter applicant-interest list or server-side exposure has been completed.

**As a** recruiter who has posted a job advertisement
**I want to** see a list of candidates who have expressed interest in my job ad
**So that** I can review their Living CVs and decide who to advance in the hiring process

**Acceptance Criteria:**
- [ ] Recruiter navigates to a job ad and sees an "Applicants" tab listing candidates with status `APPLIED`
- [ ] Each row shows: alias, tier badge, Market Readiness score, date of interest expressed, "View CV" action
- [ ] Recruiter can filter by tier (Platinum / Gold / Silver / Bronze)
- [ ] "View CV" opens `PublicLivingCv` modal — alias-safe
- [ ] Candidates who have withdrawn interest are excluded
- [ ] "Reveal Identity" button present but disabled with tooltip: *"Identity reveal available in Monetization phase"*
- [ ] Empty state: *"No candidates have shown interest yet. Share your job ad to attract applicants."*

**Components to Create:**
- `ApplicantInterestListComponent` (`recruiter/job-ads/applicant-interest-list/`) — table with alias, tier badge, score, date, View CV
- `ApplicantInterestFilterComponent` (`recruiter/job-ads/applicant-interest-list/applicant-interest-filter/`) — tier filter chips

**Components to Update:**
- `JobAdsListComponent` — add navigation to applicant list per ad

**Services to Create:**
- `ApplicantInterestService` (`recruiter/services/applicant-interest.service.ts`) — `getInterestedCandidates(jobAdId, tierFilter, page)`

**Estimated Endpoints:**
- `GET /api/recruiters/{id}/job-ads/{jobAdId}/interested-candidates?marketReadinessTier=GOLD&page=0&size=20`
- `DELETE /api/candidates/{id}/interests/{interestId}` — candidate withdraws interest

**Phase:** Phase 3 — Sprint 13
**Dependencies:** US-R1 (job ad exists), US-C1 (interest expression), US 1.3a (alias system), US-P1 (tier on DTO)

---

#### US-R5: Job Ad — Company Alumni Multi-Select from Companies Table

**Status:** Not started  
**Enhancement follow-up:** Enterprise refinements to company matching, fallback flows, and background enrichment can be tracked separately from the core story delivery.
**Implementation status:** No company-alumni multi-select flow or backend join model is complete yet.

**As a** recruiter creating or editing a job advertisement
**I want to** select preferred company alumni from a searchable list of known companies
**So that** selection is consistent, avoids typos, and links to real company records

**Acceptance Criteria:**
- [ ] "Company Alumni" field replaced with a PrimeNG `p-multiselect` or `p-autoComplete` backed by `GET /api/companies?search=<term>`
- [ ] If a company is not found, recruiter can enter a **website URL** as fallback — platform enqueues a background job to look up / create the company record
- [ ] Selected companies stored as `company_id` references (not free-text strings)
- [ ] At most 10 company alumni per job ad — backend enforces with a validation error
- [ ] Existing free-text `companyAlumni` field deprecated and removed from `JobAdvertisementCreateRequest` / `JobAdvertisementUpdateRequest`

**Components to Update:**
- `JobAdFormComponent` — replace free-text chip input with `p-multiselect`; add "Not found? Enter website URL" fallback

**Backend changes required:**
- New endpoint: `GET /api/companies?search=<term>&size=20` — returns `{ id, name, logoUrl }`
- New join table: `job_advertisement_company_alumni (job_advertisement_id, company_id)` — Flyway migration
- `JobAdvertisementDto` gains `companyAlumni: { id: string; name: string; logoUrl: string }[]`
- `POST /api/companies/from-url` — background job to create company from URL (async, `202 Accepted`)

**Phase:** Phase 3 — Sprint 14
**Dependencies:** US-R1 (job ad form stable), Companies table queryable via API

---

#### US-R7: Recruiter Drafts Selection Criteria from an Uploaded Job Spec (Backlog)

**Status:** Not started  
**Enhancement follow-up:** Any design choices around weighting, vocabulary mapping, and recruiter override policy remain follow-up decisions rather than blockers for the first draft flow.
**Implementation status:** This remains backlog-only; the job-spec analysis pipeline is shared infrastructure, but this recruiter-facing flow is not complete.

**As a** recruiter creating a job advertisement
**I want to** upload a job specification document and receive draft selection criteria
**So that** I spend less time configuring the job ad by hand

**Acceptance Criteria:**
- [ ] The recruiter uploads a job spec (PDF, DOCX, TXT) on the job ad form and receives a draft of the structured fields the form already supports (required and preferred skills, certifications, minimum years of experience, seniority, industry, location)
- [ ] The draft is never published automatically: the recruiter reviews, edits and saves it through the existing form validation
- [ ] The document and its text are not stored; only derived data (the structured draft and short evidence snippets) and the fields the recruiter saves on the job ad are kept
- [ ] A document that is not a job spec is rejected with a clear message
- [ ] Extraction reuses the shared job spec analysis pipeline (safe parse, redaction, extraction, validation, grounding) built in US-I12a; this story adds a recruiter-scoped entry point and the form integration, not a second pipeline
- [ ] The upload is analysed once as a job-ad-scoped spec (`scope_type` `JOB_AD`, origin `JOB_AD` or `RECRUITER_UPLOAD`, see the shared design in US-I12 in `INTERACTIONS_INTELLIGENCE_PHASE_1.md`) and is shared by every candidate who interacts with that ad, so it is never re-analysed per candidate. A repeated upload of the same file (idempotency key or content hash) returns the existing result
- [ ] A job-ad spec has the highest authority when a candidate's fit is computed (job ad, then recruiter-origin, then candidate upload). Candidates never edit it; their corrections are a private overlay (US-I12b)
- [ ] Only the recruiter who owns the job ad can upload to it

**Open questions (status: follow-up / pending decision):**
- [ ] Follow-up: Does extracted skill vocabulary map to the controlled vocabularies used by the job ad form (US-R1), and what happens to skills that do not match?
- [ ] Follow-up: Should weighting of criteria for the match engine be suggested here or stay with US-R2?
- [ ] Follow-up: Once the recruiter saves the job ad, are the saved fields or the analysed spec the one candidates are compared against? (Proposed: the saved, recruiter-reviewed fields, with the analysis kept as the draft they started from.)

**Required implementation follow-up (status: implementation follow-up):**
- [ ] Implementation follow-up: Confirm the exact mapping between extracted vocabulary and the controlled recruiter form vocabulary.
- [ ] Implementation follow-up: Confirm the source-of-truth precedence between saved recruiter-reviewed fields and the draft analysis output.
- [ ] Implementation follow-up: Capture any fine-grained UX or data-model decisions as separate backlog items, not as blockers to the story's base behaviour.

**Phase:** Phase 3 backlog, unscheduled
**Dependencies:** US-R1, US-R2, US-I12a (shared analysis pipeline)

---

### Epic: Platform Personalisation

#### US-H1: Dynamic & Personalised Quick Access

**Status:** Not started  
**Enhancement follow-up:** Learning thresholds, drag-and-drop refinements, and future behavioural tuning should be tracked as enhancement work rather than story blockers.
**Implementation status:** No user navigation or quick-access personalization flow is complete yet.

**As a** user of the More platform (any role)
**I want** the Quick Access section to adapt to how I actually use the app, and to let me customise it myself
**So that** the features I reach most are always one click away

**Acceptance Criteria:**

*Learning mode:*
- [ ] Every navigation via Quick Access tile or sidebar records a `UserNavigationEvent` (route + timestamp + userId) server-side
- [ ] After 10+ events, platform computes "top 5 most visited" and reorders Quick Access tiles accordingly
- [ ] Recalculation: on login + after every 5th navigation event (debounced)

*Customisation mode:*
- [ ] "Customise" button (pencil icon) in Quick Access header opens edit mode
- [ ] Tiles become draggable (Angular CDK `DragDropModule`); user can reorder, pin, or hide any tile
- [ ] Pinned tiles always appear first, immune to learning algorithm
- [ ] Hidden tiles appear as greyed-out cards in edit mode with a "Show" toggle
- [ ] "Reset to defaults" reverts manual customisation and learned order

*Role awareness:*
- [ ] Available tile set filtered by role — personalisation only affects order/visibility within the allowed set
- [ ] New tiles from role change appear at the bottom (unranked) until promoted

*Persistence:*
- [ ] Stored server-side — survives device changes
- [ ] Not stored in `localStorage` or `sessionStorage`

**Components to Create / Update:**
- `QuickAccessSectionComponent` (`home/components/quick-access-section/`) — replaces static tile grid in `HomeComponent`
- `TileCustomiseModalComponent` (`home/components/tile-customise-modal/`) — draggable list, visibility toggles, "Reset" button
- `QuickAccessService` (`shared/services/quick-access.service.ts`) — `getConfig()`, `saveConfig(config)`, `recordNavigationEvent(tileId)`, `resetConfig()`

**Backend changes required:**
- New entity: `UserNavigationEvent (id, userId, tileId, visitedAt)` — append-only; 90-day retention
- New entity: `UserQuickAccessConfig (userId, tileId, pinned, hidden, manualOrder)`
- Flyway migration: `V17__Add_Navigation_Events.sql`
- `POST /api/users/me/navigation-events` — record a navigation event (called silently)
- `GET /api/users/me/quick-access` — returns ordered tile list (manual pins → learned order → defaults)
- `PUT /api/users/me/quick-access` — save full custom configuration
- `DELETE /api/users/me/quick-access` — reset to defaults

**Data Model:**
```typescript
QuickAccessTile {
  tileId: string
  title: string
  route: string
  pinned: boolean
  hidden: boolean
  manualOrder?: number
  visitCount: number
  learnedRank: number
}
```

---

## Phase 3 Tracking Matrix

| Story | Status | Enhancement follow-up | Notes |
|-------|--------|----------------------|-------|
| US-R4b | Not started | Future persona model and availability tuning | Persona and availability signals not implemented |
| US-R4 | Not started | Filtering, ranking, and UX refinements | Full registry search & unclassified handling not complete |
| US-R6 | Not started | Monetization identity reveal follow-up | Applicant interest list not complete |
| US-R5 | Not started | Company matching and background enrichment follow-up | Company alumni multi-select not complete |
| US-R7 | Not started | Weighting, vocabulary mapping, recruiter override decisions | Shared analysis pipeline exists; recruiter flow not complete |
| US-H1 | Not started | Learning thresholds and behavioural tuning | Quick Access personalization not complete |

This matrix reflects the current implementation evidence and intentionally separates unresolved design decisions from story completion status.


**Phase:** Phase 3 — Sprint 14
**Dependencies:** `HomeComponent` static tile grid stable

---

## Story Breakdown Summary — Phase 3

| Story | Focus | Sprint | Dependencies | Estimated Effort |
|-------|-------|--------|--------------|-----------------|
| **US-R4** | Talent Search — full registry browse | 13 | US-R3, US-P1 | 1 sprint |
| **US-R6** | Recruiter views interested applicants | 13 | US-R1, US-C1, US 1.3a | 0.5 sprint |
| **US-R5** | Company Alumni multi-select | 14 | US-R1, Companies API | 1 sprint |
| **US-H1** | Dynamic & Personalised Quick Access | 14 | Home page stable | 1.5 sprints |
| **US-R7** | Recruiter drafts selection criteria from an uploaded job spec (job-ad-scoped, shared analysis) | Unscheduled | US-R1, US-R2, US-I12a | TBD |

---

## New File Structure (Phase 3)

```
src/app/functional-features/recruitment/
└── recruiter/
    ├── talent-search/
    │   └── talent-search.component.ts             # US-R4
    ├── job-ads/
    │   └── applicant-interest-list/               # US-R6
    │       └── applicant-interest-filter/
    └── services/
        └── applicant-interest.service.ts          # US-R6

src/app/functional-features/home/
└── components/
    ├── quick-access-section/                       # US-H1
    └── tile-customise-modal/                       # US-H1

src/app/shared/
└── services/
    └── quick-access.service.ts                    # US-H1
```

---

## Flyway Migrations (Phase 3)

| Migration | Description | Story |
|-----------|-------------|-------|
| `V16__Add_Job_Ad_Company_Alumni.sql` | `job_advertisement_company_alumni` join table; drop free-text column | US-R5 |
| `V17__Add_Navigation_Events.sql` | `user_navigation_events`, `user_quick_access_configs` | US-H1 |

---

## Next: Monetization

See [MONITIZATION.md](MONITIZATION.md) for the Identity Reveal workflow, Stripe subscriptions, Company portal, and Compliance stories (US 1.8, US 1.9, US 1.10).
