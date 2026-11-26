# Tech Debt Register

## Document Scope and Source of Truth
- This document is the source of truth for engineering debt, refactor stories, architecture guardrails, and implementation sequencing.
- `docs/PRODUCTION_READINESS.md` is the source of truth for go-live operational readiness, cloud runtime checks, and production promotion gates.
- `docs/READY_FOR_REFINEMENT.md` is the source of truth for spec-driven development templates and story-level behavior contracts used during refinement.
- Where topics overlap, this document tracks implementation work items and `docs/PRODUCTION_READINESS.md` tracks operational acceptance criteria.

## TD-UI-001: Table Pagination and Responsive Consistency

### Context
Several enterprise list pages were not fully consistent in responsive behavior and pagination strategy.

Affected surfaces:
- /admin/users
- /recruiter/candidates
- /recruiter/job-ads

### Problem
- Dense tables became hard to use on smaller screens.
- Pagination behavior was not consistent across pages.
- Table presentation patterns diverged between admin and recruiter flows.

### Interim Direction Applied
- Aligned header and compact typography treatment across admin and recruiter table pages.
- Removed table-level horizontal scroll presentation.
- Applied fixed-height table viewport approach.
- Introduced or standardized pagination behavior on key list pages.
- Removed Premium indicator from admin table rows (retain detail visibility in user profile view).

### Debt Still Outstanding
1. Standardize on one pagination model for all enterprise tables:
- Preferred long-term model: server-side pagination
- Temporary model used in some flows: client-side pagination

2. Define a shared table responsiveness policy:
- Which columns hide at each breakpoint
- Shared fixed-height tokens by viewport tier
- Shared sticky-header behavior and z-index rules

3. Consolidate repeated table CSS into shared reusable patterns without breaking feature ownership.

4. Add regression coverage for:
- Pagination reset on filter and search changes
- Cross-browser typography consistency (Chrome and Edge)
- Mobile breakpoints for table readability

### Proposed Target State
- Server-side pagination on all high-volume list pages.
- Unified response shape and query contract: page, size, sort, filters.
- Shared UX contract for compact enterprise tables across admin and recruiter modules.

### Suggested Next Work Items
1. Convert recruiter job ads pagination flow to server-driven contract.
2. Extract shared table tokens and breakpoint rules.
3. Add component-level tests for paging, filtering, and responsive state handling.
4. Add a short QA checklist for Chrome and Edge validation on table pages.

### Traceability
Related user story:
- US-ADM-Table-Pagination: Improve admin users table usability on smaller screens.

## TD-UI-002: Reusable Enterprise Table and Header Componentization

### Decision
Yes, we should have a shared table component. It is required for long-term consistency across admin and recruiter list pages and should be implemented before most feature-level UI decomposition stories.

### Context
Table and header patterns are repeated across multiple pages with mostly the same structure and behavior.

Affected surfaces:
- /admin/users
- /recruiter/candidates
- /recruiter/job-ads

### Problem
- Repeated markup and CSS increase maintenance cost.
- Pagination, responsive breakpoints, and status rendering can drift between pages.
- Header behavior and typography can become inconsistent over time.

### Required User Stories
1. US-UI-C1: Reusable Enterprise Data Table Component
- Build a plug-and-play standalone table component driven by typed column config.
- Must support server-side and client-side pagination modes.
- Must support sticky headers, fixed viewport height, loading/empty/error states.
- Must support row actions, row click events, and responsive column priority rules.

2. US-UI-C2: Reusable Sticky Enterprise Page Header Component
- Build a reusable header component for title, subtitle, count/status chip, and action area.
- Must support projected filter/content slot.
- Must support compact and standard variants with shared fluid typography tokens.

3. US-UI-C3: Reusable Pagination Component
- Build shared pagination controls with page, prev/next, disabled edge states, and accessibility labels.

4. US-UI-C4: Shared Table Query Contract Adapter
- Create a shared table-query adapter used by list screens to map UI state to API query shape.
- Must normalize page, size, sort, and filters consistently across admin and recruiter pages.
- Must reset paging when filter/search state changes.

5. US-UI-C5: Column Definition and Visibility Policy
- Define typed column metadata (id, label, sortable, priority, min breakpoint, cell renderer type).
- Enforce one breakpoint-driven hide/show policy for enterprise tables.
- Prevent page-level ad-hoc column hiding rules unless explicitly documented.

6. US-UI-C6: Table A11y and Keyboard Contract
- Ensure reusable table, header, and pagination meet keyboard and screen-reader requirements.
- Include aria-sort semantics, focus order for row actions, and accessible empty/loading/error announcements.

7. US-UI-C7: Table Performance Guardrails
- Add guardrails for large datasets: stable track-by strategy, render budget targets, and change-detection-safe inputs.
- Define when virtual scrolling is allowed and when fixed-height paging is required.

### Additional Reusable Components to Add
- Filter pill group component
- Table state block component (loading/error/empty)
- Status dot component
- Action toolbar component
- Column visibility manager directive (breakpoint-driven)
- Column header sort indicator component
- Reusable row action menu component

### Proposed Delivery Order
1. Reusable pagination component
2. Table state block component
3. Status dot component
4. Sticky page header component
5. Shared table query contract adapter
6. Column visibility policy + directive
7. Enterprise table component
8. Filter pill group
9. Table accessibility and keyboard contract
10. Table performance guardrails

### Acceptance Baseline for Componentization
- No page-specific hardcoded table behavior for pagination or responsive hiding.
- Shared components consumed by admin users, recruiter candidates, and recruiter job-ads pages.
- Cross-browser validation performed in Chrome and Edge.
- Existing UX governance preserved from .github/instructions/ux.instructions.md.
- Shared query adapter used by all enterprise list screens.
- Accessibility checks pass for keyboard-only and screen-reader table navigation.
- Performance checks documented for high-volume datasets.

### Backend Alignment Required (Full-Stack Debt)
Current backend observation for affected surfaces:
- /api/admin/users already returns paged data with filters.
- /api/recruiters/candidates already returns paged data with filters.
- /api/job-advertisements/my-ads currently returns a full list, not a paged contract.

Required backend stories:
1. US-BE-TBL-01: Unified Table Query DTO and Validation
- Introduce a shared backend query contract for list endpoints: page, size, sort field, sort direction, and filter map.
- Enforce page/size bounds and allow-list sort fields per endpoint.
- Return consistent 400 responses for invalid sort/filter input.

2. US-BE-TBL-02: Paged Recruiter Job Ads Endpoint
- Add a paged recruiter job-ads endpoint compatible with enterprise table contract.
- Keep backward compatibility for existing list consumers during migration window.
- Ensure default sort and explicit sort override are both supported.

3. US-BE-TBL-03: Standardized Page Response Envelope
- Standardize metadata exposed to frontend across list endpoints (page, size, totalElements, totalPages, sort, content).
- Avoid endpoint-specific response drift that forces frontend adapter branching.

4. US-BE-TBL-04: Filter and Search Normalization
- Align naming and behavior of common query parameters (search, status, type, premium, tier, experienceGroup).
- Document null/blank handling consistently.

5. US-BE-TBL-05: Backend Test Coverage for Table Contracts
- Add controller/service tests for page reset behavior, sorting allow-list, invalid query handling, and filter combinations.
- Add regression tests for users, candidates, and job-ads list endpoints.

## 3. Definition of Done: Enterprise Table Rollout

### Frontend DoD
- Shared enterprise table component is used on admin users, recruiter candidates, and recruiter job-ads list pages.
- Shared pagination component and shared query adapter are used (no page-local pagination logic).
- Shared column metadata/visibility policy is used (no ad-hoc per-page breakpoint rules unless approved).
- Loading, empty, and error states use shared state components.
- Keyboard and screen-reader behavior verified for sort controls, row actions, and pagination.

### Backend DoD
- Users, candidates, and recruiter job-ads endpoints all support unified page/size/sort/filter contract.
- Sort fields are endpoint allow-listed and validated.
- Paged response metadata is consistent across the three endpoints.
- Invalid query inputs return consistent validation errors.

### Test DoD
- Frontend unit tests cover: paging state transitions, sort toggles, filter changes, and empty/error rendering.
- Backend tests cover: query validation, filter combinations, sorting rules, and pagination bounds.
- Cross-browser QA sign-off completed in Chrome and Edge for all three surfaces.

### Rollout DoD by Surface
1. Admin users page
- Uses shared table, shared pagination, shared header, and shared state blocks.
- Connected to unified query adapter and backend contract tests pass.

2. Recruiter candidates page
- Uses shared table contract with tier and experience filters mapped through shared adapter.
- Existing candidate-specific UX remains intact while using common table primitives.

3. Recruiter job-ads page
- Migrated from list endpoint behavior to paged endpoint behavior.
- Uses shared table/pagination with no page-local paging implementation.

## 4. UI Architecture Debt Phase Plan

### Purpose
Track smart and dumb component decomposition work in the same structure used by Phase plan documents, with explicit user stories and a completion matrix.

### Scope reviewed (high-impact component candidates)
- interactions/interactions.component.ts (~1486 lines)
- recruitment/recruiter/candidate-search/candidate-search.component.ts (~915 lines)
- recruitment/recruiter/job-ads/job-ad-form/job-ad-form.component.ts (~679 lines)
- interactions/email-sync/email-sync.component.ts (~595 lines)
- recruitment/candidate/living-cv/living-cv.component.ts (~383 lines)
- shared/components/topbar/topbar.component.ts (~273 lines)
- shared/components/nav-drawer/nav-drawer.component.ts (~276 lines)

### Design rule for decomposition
- Smart components (containers) own orchestration only: route params, service calls, state composition, and error/loading coordination.
- Dumb components (presentational) receive immutable input models and emit typed outputs only.
- Reusable components must live in shared/components only when consumed by more than one feature branch.
- Feature-specific dumb components stay in their feature folders.

### Temporary Budget Exception: Interactions Component Layout

### Context
The interactions page currently exceeds the Angular size budget due to a large, monolithic component stylesheet and mixed responsibilities in the container. The project budget is being temporarily relaxed to allow continued delivery while the UI is decomposed into smaller, focused sections.

### Temporary exception
- Current policy: allow a temporary budget overrun for the interactions page while decomposition work is underway.
- This is a deliberate exception, not a permanent target state.
- The overrun must be removed as part of the component decomposition work tracked in US-TD-UI-01 and related UI debt items.

### Required follow-up actions
1. Split the interactions page into smaller smart/presentational sections.
2. Move modal shells, insight panels, and thread detail sections into dedicated child components.
3. Reduce CSS scope and eliminate oversized page-level declarations.
4. Re-run the Angular build and revert the temporary budget increase once the component footprint is back within target budget.

### Reversion gate
- Once the interactions page has been decomposed according to US-TD-UI-01, the build budget should be restored to the original threshold.
- Budget exceptions must not remain in place after the component splitting is complete.

### 4.1 User Stories

#### US-TD-UI-01: Split Interactions Container into Smart + Presentational Sections
As a frontend engineer
I want the interactions page decomposed into focused child components
So that thread list, insights, timeline, and modals can evolve independently and be tested in isolation

Acceptance Criteria:
- interactions.component.ts keeps orchestration only (data loading, mode switching, action dispatch).
- Presentational components are extracted for: header/filter bar, thread list, candidate insights panel, and modal shells.
- Candidate stage and timeline mapping logic is moved from component methods into feature services or pure utilities with tests.
- No UI behavior regression on candidate mode versus admin mode.

Dependencies: existing interaction services and models

#### US-TD-UI-02: Decompose Recruiter Candidate Search into Reusable Dumb Sections
As a frontend engineer
I want candidate search UI split into reusable presentational blocks
So that modal views and cards can be reused across recruiter flows

Acceptance Criteria:
- Container keeps paging/filter/watch-request orchestration only.
- Presentational components are extracted for: filter header, candidate card list, candidate profile modal sections, and watch-request modal.
- Candidate profile modal tabs are rendered by dumb section components with typed input models.
- Existing behavior for watch requests and CV loading remains unchanged.

Dependencies: CandidateSearchService, LivingCvService

#### US-TD-UI-03: Break Job Ad Form Monolith into Composable Form Sections
As a frontend engineer
I want the job ad form monolith broken into section components
So that form complexity stays maintainable and validation logic can be reused

Acceptance Criteria:
- The container owns form submission lifecycle and API calls only.
- Form sections become dumb components: basic details, compensation, dates/status, skills, benefits, selection criteria, and application details.
- Shared reusable controls are extracted for chip pickers and add/remove chip rows.
- Validation and serialization logic move to dedicated form mapper/helper functions with tests.

Dependencies: JobAdService, job ad model contracts

#### US-TD-UI-04: Extract Email Sync Page Workflow Presenter Components
As a frontend engineer
I want email-sync workflow states split into presentational components
So that OAuth state, sync progress state, and settings state do not drift

Acceptance Criteria:
- Container handles polling timers, service orchestration, and route callback handling.
- Dumb components are extracted for: Gmail connection status card, sync progress card, disconnect confirmation dialog, and settings form shell.
- Local window interaction behavior is wrapped in a small adapter service for easier testing.

Dependencies: EmailSyncService, InteractionService

#### US-TD-UI-05: Shared Shell UI Contract (Topbar + Nav Drawer)
As a frontend engineer
I want topbar and nav drawer behavior standardized behind shared contracts
So that navigation, breadcrumb, and role-driven menu behavior stay consistent

Acceptance Criteria:
- Breadcrumb logic remains route-data-driven with Home always present.
- Drawer and topbar state transitions are covered by component tests for role-based visibility and navigation behavior.
- Any duplicated menu-rendering patterns are moved into shared nav helper render models.

Dependencies: nav definitions, role guards, route metadata

### 4.2 Additional Tech Debt Observed

#### TD-UI-003: Hardcoded Color Drift in Shared Shell Components
Context:
- Topbar tokenization was improved, but nav drawer still contains hardcoded color values in template/CSS.

Debt:
- Hardcoded colors can diverge from the design token system and from semantic status usage.

Required story:
- US-TD-UI-06: Convert nav drawer styling to theme tokens only (no raw hex in component styles/templates).

#### TD-UI-004: Browser Storage and Window APIs Used Directly in Components
Context:
- Some components access localStorage/sessionStorage/window directly for UI state or popup handling.

Debt:
- Direct browser API usage increases test complexity and makes behavior less portable.

Required story:
- US-TD-UI-07: Introduce small UI state adapter services for storage and popup/window operations.

#### TD-UI-005: Inline Template Monolith in Job Ad Form
Context:
- job-ad-form.component.ts contains a very large inline template and mixed concerns.

Debt:
- Inline monolith templates reduce readability and make section-level ownership difficult.

Required story:
- US-TD-UI-08: Move inline template/styles to dedicated files and split into section components.

#### TD-UI-006: CSS Architecture and Page Shell Drift
Context:
- Feature pages use partially different layout wrappers, utility class naming, and state-block structure.

Debt:
- Inconsistent CSS architecture increases style drift and raises maintenance cost across sibling pages.

Required story:
- US-TD-UI-09: Standardize page-level CSS architecture (shell, layout wrapper, state blocks, naming conventions) across enterprise feature pages.

#### TD-UI-007: Fragile Selector and Override Debt
Context:
- Some styling relies on high-specificity selectors and ad-hoc overrides that are hard to evolve safely.

Debt:
- Fragile selectors and overrides increase regression risk and make component-level ownership unclear.

Required story:
- US-TD-UI-10: Reduce fragile selectors and override patterns; enforce component-scoped styling boundaries and predictable specificity.

#### TD-UI-008: Spacing and Typography Token Parity Gaps
Context:
- Spacing and font-size choices are not fully normalized to shared token scales across all pages.

Debt:
- Ad-hoc spacing and typography values reduce visual consistency and complicate UX tuning.

Required story:
- US-TD-UI-11: Normalize spacing and typography to shared token scales and remove ad-hoc sizing values.

#### TD-UI-009: Motion Token and Reduced-Motion Coverage Gaps
Context:
- Motion timing/easing is not consistently tokenized, and reduced-motion handling is not uniformly validated.

Debt:
- Inconsistent motion behavior reduces UX coherence and can weaken accessibility compliance.

Required story:
- US-TD-UI-12: Standardize motion tokens and ensure `prefers-reduced-motion` coverage across interactive transitions.

#### TD-UI-010: CSS Performance and Bundle Guardrail Gaps
Context:
- CSS growth and duplicated rules are not explicitly governed with measurable budgets.

Debt:
- Unbounded CSS can degrade render performance and increase long-term maintenance overhead.

Required story:
- US-TD-UI-13: Add CSS performance guardrails (size budgets, duplicate-rule checks, critical-path render impact tracking).

#### TD-UI-011: High-Zoom and RTL Resilience Gaps
Context:
- Core enterprise pages are not explicitly tracked for high-zoom and RTL layout resilience.

Debt:
- Missing resilience checks can cause hidden usability/accessibility regressions in real user contexts.

Required story:
- US-TD-UI-14: Add high-zoom (200%) and RTL layout resilience validation for critical enterprise screens.

### 4.3 Completion Matrix Tracker

| Story | Focus | Sprint | Dependencies | Estimated Effort | Status |
|---|---|---|---|---|---|
| US-TD-UI-01 | Interactions smart/dumb decomposition | Unscheduled | InteractionService, existing models | 2 sprints | Backlog |
| US-TD-UI-02 | Recruiter candidate search smart/dumb decomposition | Unscheduled | CandidateSearchService, LivingCvService | 1.5 sprints | Backlog |
| US-TD-UI-03 | Job ad form decomposition and reusable section components | Unscheduled | JobAdService, job-ad DTO contracts | 2 sprints | Backlog |
| US-TD-UI-04 | Email sync workflow decomposition | Unscheduled | EmailSyncService, InteractionService | 1 sprint | Backlog |
| US-TD-UI-05 | Shared shell contract hardening (topbar and nav drawer) | Unscheduled | app.routes breadcrumb metadata, nav models | 1 sprint | In Progress (partially addressed) |
| US-TD-UI-06 | Nav drawer tokenization (remove hardcoded colors) | Unscheduled | styles.css design tokens | 0.5 sprint | Backlog |
| US-TD-UI-07 | Storage/window adapter services for UI components | Unscheduled | Auth and sync feature components | 0.5 sprint | Backlog |
| US-TD-UI-08 | Job ad form inline template extraction and section ownership split | Unscheduled | US-TD-UI-03 | 1 sprint | Backlog |
| US-TD-UI-09 | CSS architecture standardization for enterprise page shells and state blocks | Unscheduled | styles.css tokens, UX page shell standards | 1 sprint | Backlog |
| US-TD-UI-10 | Fragile selector and override reduction across feature components | Unscheduled | existing component CSS audit | 0.5 sprint | Backlog |
| US-TD-UI-11 | Spacing and typography token parity normalization | Unscheduled | styles.css typography and spacing tokens | 0.5 sprint | Backlog |
| US-TD-UI-12 | Motion token standardization and reduced-motion coverage | Unscheduled | UX motion standards, component transition audit | 0.5 sprint | Backlog |
| US-TD-UI-13 | CSS performance guardrails (size, duplication, render impact) | Unscheduled | CI quality checks, build metrics | 1 sprint | Backlog |
| US-TD-UI-14 | High-zoom and RTL resilience validation for critical pages | Unscheduled | QA automation + visual baseline harness | 0.5 sprint | Backlog |

### 4.4 Delivery Notes
- Recommended order: US-TD-UI-06 -> US-TD-UI-05 -> US-TD-UI-04 -> US-TD-UI-02 -> US-TD-UI-03 -> US-TD-UI-01.
- Keep refactors behavior-preserving and verify with focused component tests before broad suite runs.
- When a smart component is reduced, move non-UI business logic to services or pure utilities first, then extract dumb views.
- Prerequisite for list-heavy features: complete US-UI-C1 (Reusable Enterprise Data Table Component) and US-UI-C3 (Reusable Pagination Component) from TD-UI-002 before decomposing recruiter/admin list screens.
- Also treat US-UI-C4 and US-UI-C5 as prerequisites for any new enterprise list page so behavior and responsiveness cannot drift by feature.

## 5. SonarQube Readiness Backlog (Cross-Stack)

### Why this section exists
Table/component debt is only one part of code quality. A Sonar-oriented sweep shows additional hotspots in both frontend and backend that should be tracked explicitly.

### 5.1 Frontend Findings Worth Prioritizing
1. Debug logging and browser API coupling in auth flow
- Repeated console logging and direct localStorage usage increase noise and security/compliance risk in production paths.
- Evidence: authentication service and login component contain many console logs and localStorage calls.

2. High component complexity beyond current decomposition scope
- Several components remain very large and likely exceed maintainability thresholds.
- Evidence: interactions, candidate search, and job-ad form component sizes.

3. Type safety drift in runtime code
- Runtime any usage in services/components raises maintainability and reliability risk.
- Evidence: interaction service DTO mapping and nav drawer/topbar patterns.

4. Legacy template syntax not fully migrated
- Some templates still use star syntax and should be aligned to Angular control-flow directives for consistency.

### 5.2 Backend Findings Worth Prioritizing
1. Very large service classes (high cognitive complexity risk)
- Several backend classes are likely to fail maintainability thresholds due to size and multi-responsibility implementation.
- Evidence includes EmailProcessorTransactional, LinkedInEmailParser, EmailSyncOrchestrator.

2. Broad exception handling patterns
- Widespread catch Exception patterns can mask root causes and weaken observability/error contracts.

3. Security exposure risk marker in debug endpoint
- Debug controller includes a TODO indicating production risk and should be gated or removed from non-dev deployments.

4. TODO clusters in critical workflow areas
- Operational TODOs remain in OAuth token handling and outreach processing paths; these should be converted into planned stories with clear owner and acceptance criteria.

### 5.3 New Stories to Add to Delivery Pipeline

Frontend quality stories:
1. US-FE-QA-01: Remove production console logging and replace with structured logger abstraction.
2. US-FE-QA-02: Replace runtime any usages in app code with strict DTO/model types.
3. US-FE-QA-03: Introduce browser API adapter service for storage/window usage in shared/auth components.
4. US-FE-QA-04: Complete Angular control-flow migration across feature templates.
5. US-FE-QA-05: Build and enforce automated critical-path UI regression suite (Playwright preferred; Selenium where required by existing infrastructure).
6. US-FE-QA-06: Establish E2E flake governance (thresholds, quarantine workflow, owners, remediation SLA).
7. US-FE-QA-07: Add automated accessibility regression checks for critical flows (keyboard, ARIA semantics, focus order, screen-reader smoke checks).
8. US-FE-QA-08: Add visual regression baselines for critical pages and state transitions.
9. US-FE-QA-09: Establish deterministic E2E test-data and fixture governance (seed/reset/isolation rules).
10. US-FE-QA-10: Govern and version the minimum critical-path test catalog (route, scenario, owner lane, automation status, criticality, evidence link/test ID, and environment coverage for Local/Dev/Int/Pre-prod/Prod) with quarterly review and release sign-off traceability.

Backend quality stories:
1. US-BE-QA-01: Decompose EmailProcessorTransactional into focused orchestration + strategy services.
2. US-BE-QA-02: Replace broad catch Exception blocks with typed exception handling and mapped error contracts.
3. US-BE-QA-03: Remove or environment-gate DebugController endpoints for production safety.
4. US-BE-QA-04: Convert TODO markers in auth/outreach critical paths into explicit backlog stories with tests.
5. US-BE-QA-05: Add API contract regression tests for paged envelopes, filter semantics, and null/blank handling across list endpoints.

Cross-stack release quality stories:
1. US-OPS-QA-01: Add rollback/roll-forward verification drills and release evidence capture in pre-prod.
2. US-OPS-QA-02: Enforce environment-specific release quality gates and criticality thresholds across Local, Dev, Int, Pre-prod, and Prod, with explicit hosting boundary (Local on user machine only; all others cloud-hosted).

### 5.4 Sonar-Focused Definition of Done
- No blocker or critical Sonar issues on changed files.
- New code has zero console logs in production runtime paths.
- New code avoids runtime any in application source (tests excluded where justified).
- New backend endpoints/services avoid catch-all exception handling without typed mapping.
- Quality gate passes for both more-frontend and more-api on branch analysis.

### 5.5 Suggested Execution Order
1. US-BE-QA-03 (debug endpoint hardening)
2. US-FE-QA-01 and US-FE-QA-03 (logging and browser API adapter)
3. US-BE-QA-02 (typed exception handling)
4. US-FE-QA-02 and US-FE-QA-04 (type safety and template consistency)
5. US-FE-QA-05, US-FE-QA-06, US-FE-QA-09, and US-FE-QA-10 (E2E regression automation, flake governance, deterministic test-data rules, and critical-path catalog governance)
6. US-FE-QA-07 and US-FE-QA-08 (a11y and visual regression baselines)
7. US-BE-QA-05 (backend contract regression suite)
8. US-BE-QA-01 and US-BE-QA-04 (service decomposition and TODO retirement)
9. US-OPS-QA-01 and US-OPS-QA-02 (rollback/roll-forward drill evidence and environment-specific criticality gates)

### 5.6 Sprint Plan (Ranked)

#### Sprint 1 (Risk Burn-Down)
Goal: remove the highest security and quality-gate risk first, while preparing foundations for larger refactors.

1. US-BE-QA-03: Debug endpoint hardening
- Owner lane: Backend platform/security
- Priority: P0
- Risk reduced: production data exposure and policy non-compliance
- Test scope:
	- Controller tests confirming endpoint access behavior by environment/profile
	- Security regression checks for unauthorized access paths

2. US-FE-QA-01: Production logging cleanup
- Owner lane: Frontend platform
- Priority: P0
- Risk reduced: noisy logs, potential information leakage, Sonar code smell density
- Test scope:
	- Unit tests for logger abstraction behavior
	- Verify no console log statements in runtime app source

3. US-FE-QA-03: Browser API adapter service
- Owner lane: Frontend platform/auth
- Priority: P0
- Risk reduced: brittle tests and environment coupling for storage/window usage
- Test scope:
	- Adapter service unit tests (storage read/write, missing-window fallback)
	- Component tests proving auth/topbar behavior through adapter mocks

4. US-BE-QA-02: Typed exception handling rollout
- Owner lane: Backend domain teams
- Priority: P1
- Risk reduced: hidden failures from catch-all handlers and inconsistent errors
- Test scope:
	- Controller advice tests for mapped exception response contracts
	- Service tests for expected exception propagation

Sprint 1 exit criteria:
- P0 stories complete and merged
- No open blocker/critical Sonar issues on touched files
- Security review sign-off for debug endpoint and auth logging changes

#### Sprint 2 (Maintainability and Standardization)
Goal: reduce cognitive complexity and establish consistent coding standards across both stacks.

1. US-FE-QA-02: Replace runtime any usage
- Owner lane: Frontend feature teams with platform support
- Priority: P1
- Risk reduced: runtime mapping errors and weak refactor safety
- Test scope:
	- Type-check strictness validation on touched areas
	- Unit tests for typed DTO mappers/services

2. US-FE-QA-04: Complete Angular control-flow migration
- Owner lane: Frontend UX/platform
- Priority: P1
- Risk reduced: mixed template paradigms and future maintenance drift
- Test scope:
	- Component template compile checks
	- Targeted behavior tests on migrated templates

3. US-BE-QA-01: Decompose large outreach services
- Owner lane: Backend outreach domain
- Priority: P1
- Risk reduced: high cognitive complexity and low testability
- Test scope:
	- Service-level tests for extracted strategy/orchestrator boundaries
	- Regression tests for sync/classification pipelines

4. US-BE-QA-04: TODO retirement in critical paths
- Owner lane: Backend auth/outreach teams
- Priority: P2
- Risk reduced: unresolved operational gaps in production workflows
- Test scope:
	- Tests for each TODO replacement behavior
	- Documentation update checks for operational runbooks

Sprint 2 exit criteria:
- Complexity reduction on identified hotspot classes/components
- Consistent typed contracts in migrated frontend/backend paths
- Sonar quality gate passes on branch analysis for both projects

### 5.7 Ownership and Tracking Matrix
| Story | Owner Lane | Priority | Sprint Target | Status |
|---|---|---|---|---|
| US-BE-QA-03 | Backend platform/security | P0 | Sprint 1 | Backlog |
| US-FE-QA-01 | Frontend platform | P0 | Sprint 1 | Backlog |
| US-FE-QA-03 | Frontend platform/auth | P0 | Sprint 1 | Backlog |
| US-BE-QA-02 | Backend domain teams | P1 | Sprint 1 | Backlog |
| US-FE-QA-02 | Frontend feature teams | P1 | Sprint 2 | Backlog |
| US-FE-QA-04 | Frontend UX/platform | P1 | Sprint 2 | Backlog |
| US-FE-QA-05 | Frontend platform/QA automation | P1 | Sprint 2 | Backlog |
| US-FE-QA-06 | Frontend platform/QA automation | P1 | Sprint 2 | Backlog |
| US-FE-QA-07 | Frontend UX/platform/QA automation | P1 | Sprint 2 | Backlog |
| US-FE-QA-08 | Frontend UX/platform/QA automation | P2 | Sprint 2 | Backlog |
| US-FE-QA-09 | Frontend platform/QA automation | P1 | Sprint 2 | Backlog |
| US-FE-QA-10 | Frontend platform/QA automation + release management | P1 | Sprint 2 | Backlog |
| US-BE-QA-01 | Backend outreach domain | P1 | Sprint 2 | Backlog |
| US-BE-QA-04 | Backend auth/outreach teams | P2 | Sprint 2 | Backlog |
| US-BE-QA-05 | Backend domain teams | P1 | Sprint 2 | Backlog |
| US-OPS-QA-01 | Platform/SRE + frontend/backend leads | P1 | Sprint 2 | Backlog |
| US-OPS-QA-02 | Platform/SRE + QA automation + release management | P1 | Sprint 2 | Backlog |

## 6. Common Design Pattern Baseline (Frontend, Backend, Flyway)

### Purpose
Define common patterns that new work must follow so implementation quality is consistent before debt retirement is complete.

### 6.1 Frontend Pattern Baseline
1. Smart and dumb component split
- Smart components own orchestration only (routing, API orchestration, state composition).
- Dumb components own rendering and event emission only.

2. Facade service pattern for feature orchestration
- Complex feature flows should expose one feature facade/service to components.
- Components should not coordinate multiple low-level services directly when a stable facade can exist.

3. Adapter pattern for browser APIs
- Access to window/localStorage/sessionStorage should go through adapter services.
- Components should not directly call browser globals except where explicitly approved.

4. Shared table primitives pattern
- Enterprise list pages should compose shared header, table, pagination, and query-adapter primitives.
- Avoid page-local table stacks unless a documented exception exists.

5. Typed mapper pattern at API boundaries
- Map server DTOs into view models in services/adapters.
- Avoid loose runtime typing in components.

### 6.2 Backend Pattern Baseline
1. Thin controller, focused service pattern
- Controllers validate and delegate.
- Services own domain behavior and coordination logic.

2. Strategy pattern for variable processing logic
- Use strategy interfaces for channel/provider-specific logic (for example scan/extraction variants) instead of large conditional blocks.

3. Specification/filter object pattern for list queries
- Normalize filter inputs into explicit query/filter objects.
- Reuse list-query validation and sorting allow-lists.

4. Exception mapping pattern
- Throw typed domain exceptions and map centrally via global exception handler.
- Avoid broad catch-all exception handling in domain services/controllers.

5. Mapper boundary pattern
- Keep entity-to-dto and dto-to-entity conversion in mapper classes.
- Avoid leaking persistence entities to API response contracts.
- Manual field-by-field conversion inside services/controllers is debt and should be replaced with a shared mapper or adapter instead of repeated custom mapping logic.

### 6.3 Flyway Pattern Baseline
1. Expand-contract migration pattern
- Use backward-compatible schema expansion first, then application cutover, then cleanup migration.
- Avoid breaking changes that require synchronized deploy windows where possible.

2. Immutable migration history pattern
- Once merged/shared, migration scripts are immutable.
- Pre-merge local iteration can update latest migration only until stabilized.

3. Naming convention standardization
- One project-wide migration naming standard must be enforced consistently across instructions and CI checks.
- Current naming guidance should be unified to prevent drift.

4. Data migration safety pattern
- Explicitly separate schema changes from heavy data backfill where risk is high.
- Use controlled batches and validation checks for large backfills.

5. Roll-forward only operational pattern
- Prefer corrective forward migrations over script edits or rollback dependence.

### 6.4 New Pattern Governance Stories
1. US-ARCH-PAT-01: Frontend pattern checklist and PR template update
- Add mandatory checklist for smart/dumb split, adapter usage, and shared table primitives.

2. US-ARCH-PAT-02: Backend pattern checklist and PR template update
- Add mandatory checklist for typed exception mapping, strategy usage, and list-query normalization.

3. US-ARCH-PAT-03: Flyway governance standardization
- Unify migration naming convention across instructions and enforce via CI validation.

4. US-ARCH-PAT-04: Architecture decision record pack
- Create ADR notes for table primitives, exception mapping, and migration strategy decisions.

### 6.5 Review Gate (Before Any New Feature Story is Marked Ready)
- Pattern fit confirmed for frontend and backend design.
- List-page changes confirm shared table/query primitives.
- Migration approach follows expand-contract and naming standards.
- Exceptions to pattern baseline are documented with rationale and approval.

### 6.6 SOLID, GRASP, and Abstraction-First Enforcement

Purpose:
- Prevent method bloat and GOD classes by making design-principle checks explicit in planning, implementation, and review.

Mandatory principle checks:
1. SOLID baseline
- Single Responsibility Principle (SRP): classes/components/services own one primary reason to change.
- Open/Closed Principle (OCP): extensions should be introduced via composition, strategy, or polymorphism rather than editing stable core logic.
- Liskov Substitution Principle (LSP): abstractions and implementations remain behaviorally compatible.
- Interface Segregation Principle (ISP): avoid broad interfaces; expose focused contracts per client role.
- Dependency Inversion Principle (DIP): high-level policies depend on interfaces/abstractions, not concrete infrastructure details.

2. GRASP baseline
- Information Expert: place behavior where required information naturally lives.
- Controller: keep controllers/components orchestration-focused; push domain behavior into services/domain helpers.
- Low Coupling: reduce direct feature-to-feature dependencies and hidden side effects.
- High Cohesion: keep related behavior together and split mixed-concern classes.
- Indirection and Protected Variations: introduce stable seams around volatile dependencies.

3. Abstraction-first coding rules
- Favor abstraction boundaries (interfaces, ports, adapters, mappers, strategies) before adding new conditional-heavy logic.
- New integrations (browser APIs, external APIs, persistence edges) must be wrapped in adapter/facade abstractions.
- Large decision trees should be refactored into strategy/specification/policy objects.
- Shared behavior duplication across features should be promoted into reusable abstractions with typed contracts.

3b. GoF patterns where applicable
- Strategy: replace branching-heavy behavior selection in services/components.
- Adapter: isolate external dependencies and browser/runtime APIs behind stable interfaces.
- Facade: provide a focused orchestration surface for complex multi-service workflows.
- Factory Method/Abstract Factory: centralize creation of variant-specific handlers or policies.
- Template Method: enforce consistent processing skeletons while allowing controlled step variation.
- Chain of Responsibility: split sequential rule or handler pipelines into composable, ordered handlers instead of monolithic condition blocks.
- Observer (event-driven updates) and Decorator (cross-cutting behavior) should be preferred over tightly coupled direct calls when they reduce coupling and preserve cohesion.

4. Large method and GOD class thresholds
- Any class/component/service approaching or exceeding agreed maintainability thresholds must be decomposed before feature expansion.
- Any method that combines orchestration, mapping, validation, and side effects should be split into focused units.
- New feature work cannot increase size/complexity hotspots without an explicit decomposition task in the same sprint plan.
- Baseline thresholds to enforce by default (unless a documented exception is approved):
	- Method length: > 60 logical lines is a hotspot and requires decomposition plan or exception.
	- Cognitive complexity: > 15 per method is a hotspot and requires decomposition plan or exception.
	- Frontend component class size: > 500 lines is a hotspot and requires decomposition plan or exception.
	- Backend service class size: > 600 lines is a hotspot and requires decomposition plan or exception.
	- PR guard: no hotspot may increase by more than 10% without a linked decomposition story in the same sprint plan.

Required governance stories:
1. US-ARCH-PAT-05: SOLID and GRASP review checklist enforcement
- Add mandatory PR checklist items for SRP, DIP, low coupling, high cohesion, and abstraction boundaries.

2. US-ARCH-PAT-06: GOD class and large-method hotspot policy
- Define and publish hotspot thresholds and mandatory decomposition workflow for over-threshold classes/methods.

3. US-ARCH-PAT-07: Abstraction-first design review gate
- Require explicit abstraction strategy (interface/adapter/strategy) for volatile dependencies and complex branching logic.

4. US-ARCH-PAT-08: GoF pattern fit-for-purpose checklist
- Add PR checklist enforcement for Strategy/Adapter/Facade/Factory/Template Method/Chain of Responsibility selection where hotspots or volatile variation points exist.
- Require a short rationale when a large conditional or monolithic flow is retained instead of refactored with an applicable GoF pattern.

Review gate additions:
- SOLID and GRASP checks are explicitly reviewed and recorded for changed hotspots.
- Abstraction-first approach is demonstrated for new volatile dependencies and branching-heavy logic.
- GoF pattern selection is reviewed for hotspot changes and large conditional flows.
- Any approved exception includes owner, sunset date, and decomposition follow-up story.

### 6.7 Database Query Pattern Decision Matrix (JPQL vs CTE vs Stored Procedure)

| Option | Best Fit | Use When | Avoid When | Testing and Evidence Requirements |
|---|---|---|---|---|
| JPQL or Specification | Standard CRUD, moderate filtering, entity-centric reads | Query is readable in repository code, pagination/sorting remain simple, and no multi-step in-memory merge is required | Query requires layered pre-filter sets, rank/window semantics, or repeated repository round-trips to assemble one response | Repository tests for filter and sort semantics; API contract tests for page or size or sort behavior |
| Native SQL with CTE | Complex read models and high-volume list endpoints | One endpoint needs staged query logic (base set, enrichment joins, aggregates) or plan tuning that is hard to express in JPQL | Logic is simple enough for JPQL, or endpoint is low-volume with no observed performance risk | EXPLAIN or EXPLAIN ANALYZE baseline attached; index alignment documented; regression tests for result parity against existing contract |
| Stored Procedure | Database-centric batch or set-based workflows only | Profiling confirms material benefit for heavy batch transforms, reconciliation, or controlled maintenance routines | General request or response API reads, fast-changing business rules, or cases where service-layer tests are the primary safeguard | Procedure migration script and versioning in Flyway; integration tests in Int or Pre-prod; runbook owner and rollback or roll-forward plan |

Decision guardrails:
- Default to JPQL or Specification first, then escalate to CTE only when complexity or performance evidence justifies it.
- Stored procedure usage is exception-based and requires explicit approval, ownership, and lifecycle governance.
- Any change of query strategy must keep API response contracts stable for frontend table adapters and release gates.

## 7. Cloud Environment and 12-Factor Readiness Baseline

### Purpose
Track cloud-readiness engineering debt and implementation stories. Operational checklists and production promotion criteria are maintained in `docs/PRODUCTION_READINESS.md` as the source of truth.

### 7.1 Current Gaps to Track
1. Environment contract documentation gap
- Missing single, shared contract of required env vars and defaults across frontend and backend.

2. Config and secrets hardening gap
- Need explicit policy and validation for secret/config sourcing per environment.

3. Health/readiness observability gap
- Need consistent liveness/readiness and startup diagnostics strategy.

4. Release pipeline parity gap
- Need explicit promotion and artifact immutability checks across environments.

### 7.2 New Cloud Governance Stories
1. US-CLOUD-01: Environment contract registry
- Create and maintain environment variable contract for frontend and backend (name, purpose, required, default, sensitivity).

2. US-CLOUD-02: Config and secret governance
- Enforce secret/config sourcing strategy for all environments with validation in pipeline.

3. US-CLOUD-03: Build, Release, and Run separation checks
- Add CI/CD gates to confirm immutable artifact promotion and environment-specific release metadata only.

4. US-CLOUD-04: Health/readiness and graceful shutdown baseline
- Standardize liveness/readiness/startup/termination behavior and verification tests.

5. US-CLOUD-05: Logging and observability baseline
- Standardize structured logging correlation fields and environment diagnostics for cloud runtime.

6. US-CLOUD-06: 12-Factor compliance checklist in PR workflow
- Add mandatory checklist to PR template and release gate review.

### 7.3 Cross-Document Governance Rule
- `docs/PRODUCTION_READINESS.md` owns operational readiness checklists, promotion gates, and full 12-Factor runtime acceptance criteria.
- This document owns implementation debt stories, sequencing, and engineering design changes needed to satisfy those operational criteria.
- Release gate severity mapping (blocker/warning/informational), evidence retention policy, change-type test matrix, and sign-off workflow are maintained in `docs/PRODUCTION_READINESS.md` and must be updated alongside relevant quality-story execution.

## 8. Additional Strategic Technical Debt Backlog (Cross-Stack)

### 8.1 API Evolution and Compatibility Policy Gap
Context:
- API contract evolution is not consistently governed with explicit compatibility windows.

Debt:
- Contract drift can break frontend flows and external integrations during iterative delivery.

Required story:
- US-ARCH-API-01: Define API versioning and deprecation policy with compatibility windows, migration notices, and contract verification gates.

### 8.2 Query and Index Performance Debt on List Endpoints
Context:
- High-volume list endpoints rely on growing filter/sort combinations without explicit index and query-plan governance.

Debt:
- Latency and database load can degrade without proactive query and indexing controls.

Required story:
- US-BE-PERF-01: Establish list-query performance baseline (p95 targets), index audit process, and query-plan regression checks.

### 8.3 Async Reliability and Replayability Gaps
Context:
- Sync and orchestration flows involve retries and external dependencies that need stronger reliability patterns.

Debt:
- Missing standardized idempotency/replay controls increases duplicate processing and recovery risk.

Required story:
- US-BE-ASYNC-01: Standardize async reliability controls (idempotency keys, retry policy, dead-letter handling, and replay tooling).

### 8.4 ML Governance and Drift Monitoring Gap
Context:
- ML-assisted behavior is present, but ongoing model governance and drift controls are not fully codified.

Debt:
- Model quality can degrade silently without formal monitoring, rollback strategy, and evaluation cadence.

Required story:
- US-ML-GOV-01: Add ML governance baseline (quality SLOs, drift detection, retraining cadence, and rollback strategy across Dev/Int/Pre-prod).

### 8.5 Data Quality Guardrail Gap
Context:
- Inbound and transformed data quality checks are not tracked as first-class release quality controls.

Debt:
- Low-quality source data can produce unstable UX outcomes and brittle downstream behavior.

Required story:
- US-DATA-QA-01: Implement data quality guardrails (schema checks, field-level validation, and quality dashboards/alerts).

### 8.6 Secret Rotation and Operational Security Hardening Gap
Context:
- Secret and key rotation cadence plus break-glass drills are not explicitly tracked as planned debt work.

Debt:
- Weak rotation governance increases long-lived credential risk and incident response complexity.

Required story:
- US-SEC-OPS-01: Define secret/key rotation policy, automated expiry checks, and break-glass runbook verification.

### 8.7 Role-Permission Matrix Automation Gap
Context:
- Authorization checks exist, but full role-resource matrix coverage is not yet consistently automated.

Debt:
- Permission regressions may escape without a complete, executable authorization matrix.

Required story:
- US-SEC-AUTH-01: Build automated role-permission matrix regression suite for candidate/recruiter/admin access paths.

### 8.8 SLO and Error-Budget Governance Gap
Context:
- Reliability and release pressure are not yet tied to explicit SLO/error-budget governance.

Debt:
- Delivery decisions can drift without measurable reliability guardrails and breach policies.

Required story:
- US-OPS-SLO-01: Define service SLOs, alerting thresholds, and error-budget-based release governance.

### 8.9 Cloud Cost and Capacity Governance Gap
Context:
- Environment cost and scaling controls are not formalized as maintainable governance assets.

Debt:
- Spend and capacity risk can grow unnoticed across Dev/Int/Pre-prod/Prod.

Required story:
- US-OPS-COST-01: Establish cloud cost/capacity guardrails (budget alerts, scaling thresholds, and environment-specific limits).

### 8.10 Backup, Restore, and DR Validation Gap
Context:
- Backup and restore capability is not fully validated through recurring drills with explicit objectives.

Debt:
- Recovery confidence remains unproven without periodic restore and disaster recovery verification.

Required story:
- US-OPS-DR-01: Implement recurring backup/restore and disaster-recovery drills with RPO/RTO evidence.

### 8.11 Frontend Build and Runtime Budget Governance Gap
Context:
- Frontend bundle and route-level performance limits are not explicitly enforced in CI quality gates.

Debt:
- Performance regressions can accumulate and reduce UX responsiveness.

Required story:
- US-FE-PERF-01: Add frontend build/runtime budgets (bundle size, route performance, and CI fail thresholds).

### 8.12 Dependency Supply-Chain Hardening Gap
Context:
- Dependency tracking and artifact integrity controls are not fully represented as enforceable debt work.

Debt:
- Supply-chain risk remains elevated without SBOM and artifact provenance controls.

Required story:
- US-SEC-SUPPLY-01: Add supply-chain hardening controls (SBOM generation, signed artifacts, vulnerability SLA by severity).

### 8.12a Query Composition Debt (CTE-First for Complex Read Models)
Context:
- Some backend read flows currently require multi-step repository calls and in-memory merge logic for list hydration.

Debt:
- Multi-query assembly increases drift risk, complicates pagination/filter contracts, and makes query-plan tuning harder as filters/joins grow.

Required story:
- US-BE-DBQ-01: Introduce a CTE-first query pattern for complex, high-volume read models (recruiter job-ads and similar list endpoints), including EXPLAIN plan baselines and index alignment.

### 8.12b Stored Procedure Governance Gap (Use by Exception)
Context:
- Stored procedures are not currently governed by an explicit policy for when they are acceptable versus service-layer orchestration.

Debt:
- Without policy, procedure usage can become inconsistent, harder to test, and difficult to version safely across Flyway migrations.

Required story:
- US-BE-DBQ-02: Define stored-procedure decision criteria (batch/set-based hotspots only), testing standards, Flyway versioning conventions, and operational ownership.

### 8.12c Manual Mapping Anti-Pattern in Service Layers
Context:
- Some backend classes still perform ad-hoc field-by-field conversion instead of delegating to a dedicated mapper or adapter.

Debt:
- Repeated manual mapping increases drift between DTOs and entities, makes refactors brittle, and creates inconsistent contracts across services.

Required story:
- US-BE-MAP-01: Standardize mapper usage for entity/DTO conversion, replace manual conversion code paths, and add regression tests to lock the contract boundaries.

### 8.13 Strategic Debt Tracker
| Story | Focus | Owner Lane | Priority | Sprint | Dependencies | Estimated Effort | Status |
|---|---|---|---|---|---|---|---|
| US-ARCH-API-01 | API versioning and compatibility governance | Backend platform + frontend platform | P1 | Unscheduled | API contract tests, release communication process | 1 sprint | Backlog |
| US-BE-PERF-01 | Query/index performance baseline and regression checks | Backend platform/data | P1 | Unscheduled | DB observability, query plan tooling | 1 sprint | Backlog |
| US-BE-DBQ-01 | CTE-first query composition for complex read models | Backend platform/data | P1 | Unscheduled | list endpoint contract tests, EXPLAIN plan baselines, index review | 1 sprint | Backlog |
| US-BE-DBQ-02 | Stored procedure governance and usage policy | Backend platform/architecture | P2 | Unscheduled | Flyway governance, testing standards, runbook ownership | 0.5 sprint | Backlog |
| US-BE-MAP-01 | Mapper standardization and removal of manual conversion debt | Backend platform/domain teams | P1 | Unscheduled | mapper adoption, DTO contract tests, service refactor coverage | 0.5 sprint | Backlog |
| US-BE-ASYNC-01 | Async reliability and replayability hardening | Backend outreach/platform | P1 | Unscheduled | messaging/sync workflows, idempotency strategy | 1 sprint | Backlog |
| US-ML-GOV-01 | ML governance and drift monitoring baseline | ML/analytics + backend outreach | P1 | Unscheduled | ML metrics pipeline, model evaluation datasets | 1 sprint | Backlog |
| US-DATA-QA-01 | Data quality guardrails and alerting | Data platform + backend domain teams | P1 | Unscheduled | data validation framework, monitoring dashboard | 1 sprint | Backlog |
| US-SEC-OPS-01 | Secret rotation and break-glass verification | Security/platform + SRE | P0 | Unscheduled | secret manager integration, incident runbooks | 0.5 sprint | Backlog |
| US-SEC-AUTH-01 | Role-permission matrix automation | Security/platform + QA automation | P0 | Unscheduled | authorization matrix definitions, test harness | 1 sprint | Backlog |
| US-OPS-SLO-01 | SLO and error-budget governance | SRE/platform + engineering leads | P1 | Unscheduled | observability platform, release governance | 0.5 sprint | Backlog |
| US-OPS-COST-01 | Cloud cost and capacity guardrails | Platform/SRE + FinOps | P2 | Unscheduled | cloud telemetry, budget policy | 0.5 sprint | Backlog |
| US-OPS-DR-01 | Backup/restore and DR drill automation | Platform/SRE + backend leads | P1 | Unscheduled | backup tooling, pre-prod rehearsal environment | 1 sprint | Backlog |
| US-FE-PERF-01 | Frontend bundle/runtime performance budgets | Frontend platform | P1 | Unscheduled | build metrics, route performance telemetry | 0.5 sprint | Backlog |
| US-SEC-SUPPLY-01 | Dependency supply-chain hardening | Security/platform + DevEx | P0 | Unscheduled | SBOM tooling, artifact signing pipeline | 0.5 sprint | Backlog |

### 8.14 Suggested Strategic Execution Order
1. US-SEC-OPS-01 and US-SEC-SUPPLY-01 (credential and supply-chain risk reduction)
2. US-SEC-AUTH-01 and US-ARCH-API-01 (authorization and contract safety)
3. US-BE-PERF-01, US-BE-DBQ-01, and US-FE-PERF-01 (performance and query-shape guardrails)
4. US-BE-ASYNC-01 and US-DATA-QA-01 (reliability and data quality hardening)
5. US-OPS-SLO-01 and US-OPS-DR-01 (operability and recovery confidence)
6. US-ML-GOV-01 and US-OPS-COST-01 (ML governance and cloud spend governance)
7. US-BE-DBQ-02 (stored-procedure governance hardening and exception policy)

### 8.15 Acceptance Criteria Template (For Strategic Stories)
- Define measurable success threshold (for example latency, error rate, or coverage target).
- Add automated validation in CI or scheduled environment checks (Dev, Int, Pre-prod at minimum where applicable).
- Attach evidence artifact and owner sign-off in release records.

### 8.16 Mapping to Operational Release Gates
- US-ARCH-API-01 -> API contract regression and release sign-off inputs in `docs/PRODUCTION_READINESS.md`.
- US-BE-PERF-01, US-BE-DBQ-01, and US-FE-PERF-01 -> regression quality thresholds and release gate performance evidence.
- US-SEC-OPS-01, US-SEC-AUTH-01, and US-SEC-SUPPLY-01 -> security checks and security evidence tracker.
- US-BE-ASYNC-01 and US-DATA-QA-01 -> critical-path reliability and data integrity evidence.
- US-OPS-SLO-01 and US-OPS-DR-01 -> observability baseline and rollback/roll-forward drill evidence.
- US-BE-DBQ-02 -> Flyway governance evidence and operational exception approvals for any procedure-based rollout.

### 8.17 Defer and Exception Policy (Strategic Debt)
- Any deferred strategic item requires owner, defer reason, target review date, and risk statement.
- Defer windows longer than one release cycle require leadership approval and mitigation notes.
- Deferred P0 items must be reviewed every release candidate and cannot auto-rollover without explicit approval.

### 8.18 Review Cadence
- Review Section 8 tracker at least once per sprint planning cycle.
- Reconfirm priority/owner for all P0/P1 stories at each release-candidate cut.
- Update dependencies and estimated effort when scope materially changes.
