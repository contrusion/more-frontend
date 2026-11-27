# Production Readiness Checklist

## Document Scope and Source of Truth
- This document is the source of truth for go-live operational readiness, environment strategy, cloud operations, and 12-Factor runtime checks.
- `docs/Tech-Debt.md` remains the source of truth for engineering debt stories, refactor plans, design-pattern guardrails, and implementation sequencing.
- Where topics overlap, this document owns operational acceptance and release gating criteria.

## Multi-agent story workflow
- Story-based execution is the default model for delivery work derived from this document.
- Each readiness item should be converted into a single user story with scope, acceptance criteria, validation, and explicit blockers.
- Implementation sessions should work on one story at a time; broader ML parser or reliability work remains a separate stream unless the story explicitly depends on it.
- Use the working guide in `docs/MULTI_AGENT_WORKFLOW.md` for the handoff format, agent roles, and story template.

## Release Gate Severity Model
- **Blocker**: Must pass before production promotion. A failed blocker stops release.
- **Warning**: May proceed only with explicit risk acceptance including owner, expiry date, and mitigation plan.
- **Informational**: Tracked for continuous improvement and post-release follow-up; does not block release.

Default severity assignment:
- Security, authorization, API contract, data integrity, rollback verification, and critical-path regression checks are **Blockers**.
- Visual polish deltas and non-critical documentation gaps are **Warnings** unless explicitly elevated.
- Informational diagnostics and optional hardening tasks are **Informational** unless explicitly elevated.

## Branding & UI

### Logo & Visual Identity
- [ ] **Update application logo**
  - Current: Placeholder or development logo
  - Required: Professional logo for production deployment
  - Locations to update:
    - Frontend app icon/favicon
    - Login page branding
    - Email templates
    - OAuth consent screen
    - Documentation
  - Formats needed: SVG, PNG (various sizes), ICO (favicon)

## Authentication & User Management

## Feature Access Controls

### Feature-Specific Go-Live Checks (Recent Delivery)

#### Interactions
- [ ] **Email sync processing is idempotent and deduplicated**
  - Re-running sync jobs does not create duplicate interactions, events, or recruiter-candidate links
  - Retry flows are safe after timeout or worker restart

- [ ] **Manual job-spec upload and analysis protect candidate data**
  - Only the owning candidate can upload, read, or remove a spec for an interaction
  - Treat filenames, extensions, MIME types, and document contents as untrusted; enforce the allowlist and verify file signatures/parseability server-side
  - Verify the 10 MB request/file limits at the application and ingress/proxy layers; reject malformed, encrypted, oversized, or unsupported documents before model processing
  - Verify parser resource protections against oversized PDFs, excessive extracted text, and DOCX/archive expansion; confirm upload/parser queues remain bounded under concurrent and repeated requests
  - Define and verify the production malware-scanning policy for uploaded documents; if uploads are not scanned, obtain explicit security risk acceptance and document compensating controls before release
  - Document bytes and parsed text are not persisted or logged; verify multipart temporary-storage location, access permissions, and cleanup behavior in each deployment environment
  - Extracted text sent to the model is treated as untrusted input; model output is schema-validated and grounded, and the model has no authority to execute document instructions or access unrelated data
  - Extracted fields are schema-validated, contact details are redacted, and evidence snippets are grounded or marked for verification
  - Pending analysis is bounded, recoverable, and does not block the interaction page
  - The model request timeout is explicitly configured per environment and verified with representative job specs; local development defaults to 300 seconds
  - Category presentation metadata (group, requirement level, match type) migration `V20261103_100000` is applied; the API resolves these fields for both new and previously stored analyses, including analyses created from older published snapshots
  - Extraction prompt or enabled-category changes are published and the API is restarted before they are expected to affect new analyses; this is separate from the presentation-metadata compatibility behavior above
  - The candidate brief shows facts grouped by category, uses icon-led category labels with regular-weight unboxed values, includes a compact Living-CV-inspired summary rail, and renders accessible profile-match statuses; spec-unverified warnings remain distinct from candidate-match status
  - Candidate profile fit is private and deterministic against Living CV records; corrections, removals, additions, and review confirmation persist in a candidate-scoped overlay and never mutate the extracted analysis
  - Profile match requirements, candidate evidence, and results use a neutral contract in the matching module; typed strategies provide the match variants, while job-spec retains extraction, candidate overlays, and contract adaptation
  - Profile fit is not release-ready until authorization/privacy checks are exercised with candidate and recruiter identities, the new Flyway migration is applied, and the profile source data is verified in the target environment
  - Job-spec skill seeding into recruitment master data is deterministic and duplicate-safe: missing `SKILL`/`LANGUAGE` facts are inserted once (case-insensitive), retries remain idempotent, and source-context logging exists for support triage
  - Test evidence: backend `ProfileMatchingServiceTest` and `JobSpecFitServiceTest` pass (13 tests after clean compilation); combined interactions and admin ML prompt Karma specs pass (249 of 249)

- [ ] **Extraction prompt and category changes are controlled by admins**
  - Only `MO_ADMIN` can read or edit extraction drafts and publish immutable versions
  - Admin navigation separates **Classification → Email Classification** from **Data extraction → Job Spec Extraction**; supported opportunity-email extraction remains a separate extraction task
  - The shared ML prompt registry also includes the **Assessment / Generation** family pages for **Knowledge Freshness**, **Skill Verification**, **Inquiry Email**, **Action Email**, and **Outbound Email** so admin screens are not hardcoded to only extraction flows
  - Classification prompt tabs and status controls are scoped to email classification; extraction instructions, categories, and publish status are scoped to the selected extraction task
  - Generation configuration mirrors the same draft/publish/version lifecycle as extraction and uses the durable prompt registry rather than hardcoded defaults for the five supported generation families
  - Each extraction task exposes **Prompt text**, **Labels**, **Preview**, and **Versions** navigation; previews reflect saved drafts, and restoring a version copies it to the draft without changing the running configuration
  - Published `JOB_SPEC` categories are consistently used by the Ollama schema, parser allowlist, and grounding rules
  - Published `OPPORTUNITY_EMAIL` instructions and enabled fields are used instead of loading a prompt resource at runtime
  - Operators restart API instances after publish; version and restart-pending state are visible to admins
  - Opportunity-email categories remain within the supported response DTO fields until downstream contracts are expanded

- [ ] **Gmail push notifications are production-safe and monitored**
  - Pub/Sub webhooks validate Google-originated requests and reject spoofed traffic
  - Watch lifecycle renewal is scheduled, monitored, and fails safely without silent mailbox drift
  - Duplicate or retried notifications do not create duplicate interaction syncs

- [ ] **Interaction timeline rendering is resilient to partial data**
  - Missing optional fields do not break timeline/event rendering
  - UI degrades gracefully with clear empty or partial-state messaging

- [ ] **Interaction classification fallback path is verified**
  - If ML classification is unavailable or times out, deterministic fallback behavior is applied
  - Fallback behavior is observable in logs and dashboards
  - Persisted interaction events, ML classification audit entries, and ML review-queue entries now store classification prompt metadata (`prompt_version`, `prompt_persona`) so production triage can tie each decision to the exact taxonomy snapshot/persona that produced it

#### Market Readiness
- [x] **Candidate percentile standing contract is wired in backend and UI shell**
  - Backend now persists and recalculates `tierPercentile` and `activeExcellencePercentile` on the applicant record and exposes both fields in the candidate market-readiness payload
  - Candidate market-readiness page now renders a tier percentile pill and a dedicated "Your Standing" row for base-tier and active-growth percentiles
  - Contextual next-step nudge is shown when the candidate is in the top 10% of the current tier and still below the next tier threshold
  - Verification evidence: focused backend suite passed (`27 SUCCESS`) and focused Angular run passed (`23 SUCCESS`) for market-readiness and home specs

- [x] **Weaknesses & focus areas panel is wired to the live candidate evidence contract**
  - The panel reads from the actual Living CV payload and derives risk items from current skill, goal, certification, work-history, and readiness evidence instead of a stale or dead `/interaction-insights` dependency
  - The summary remains deterministic and empty-state safe when the candidate has no valid weak points
  - Verification evidence: focused Angular regression run passed with `TOTAL: 10 SUCCESS` using the Living CV and market-readiness specs

- [ ] **Score freshness and recalc triggers are explicit**
  - Users can see last updated time for readiness score
  - Recalculation triggers are documented and validated across environments

- [ ] **Score interpretation contract is stable**
  - Breakdown and recommendations align to the same scoring version
  - Each readiness dimension is exposed as an independent score with a clear earned-vs-max representation
  - The weakest domain is surfaced explicitly so candidate growth work can be prioritized by the lowest-performing dimension
  - Persisted score snapshots now retain the total score, per-dimension subscores, and weakest-domain signal so the current readiness state can be audited over time
  - Any scoring model/version change is traceable for support and audit

- [ ] **Polling and refresh behavior is bounded**
  - No app-wide polling side effects from readiness pages
  - Refresh behavior follows the approved strategy and cost guardrails

- [ ] **AI generation foundation is reusable and governed**
  - The shared growth-content generation layer is implemented as a single provider-backed service instead of ad hoc feature prompts
  - Structured responses are validated and logged; invalid output falls back deterministically
  - Candidate guidance, challenge suggestions, pathway sequencing, assessment generation, and outbound email replies all reuse the same contract so the model is not the source of truth for curriculum content
  - Outbound-email generation now includes the reviewable subject/body contract plus `reviewRequired` guardrails so draft guidance is grounded, safe, and clearly marked before sending
  - First downstream integration is active: candidate growth-plan decision guidance now consumes the shared career-pathway generation contract when a manual message is not provided, with deterministic fallback text
  - Market-readiness breakdown now consumes shared generation for role-fit summary and weak-point explanation responses, with deterministic fallback text when generation output is unavailable
  - Career-pathway generation now follows the confirmed template-library model: private candidate pathway -> promoted reusable template -> public library with subscribe/unsubscribe behavior, plus deterministic fallback when generation is unavailable or malformed
  - Admin moderation is implemented for the reusable template library: the pathway-template service exposes review/fetch and status-visibility toggles, allowing MO_ADMIN users to review all templates and activate, deactivate, or hide them before they appear in the public library
  - Market-readiness UI explicitly labels whether guidance is generated live or rendered from deterministic fallback content to preserve trust and reviewability
  - Admin-owned content remains reviewable and publishable; AI-generated advice is explainable and versioned
  - Generation prompt templates persist across restarts through the durable registry layer so published templates and version history survive service restarts instead of resetting to in-memory defaults
  - Shared ML generation service status: the reusable `LocalLlamaGenerationService` contract is implemented and validated against structured JSON payloads, benchmark quality checks, deterministic fallback behavior, and outbound-email subject/body review gating; benchmark validation is now captured in a reusable evaluation harness before downstream feature integration

#### Living CV
- [ ] **Profile save flows are concurrency-safe**
  - Concurrent edits (multi-tab or multi-device) do not silently overwrite newer data
  - Conflict handling or last-write policy is explicit and tested

- [x] **Profile preference contract is exposed and persisted**
  - Candidate profile read/update requests include preferred location, work mode, and salary range from the Applicant record
  - The value object matcher and profile API now use the same underlying profile fields, keeping profile preferences scoped to the candidate profile layer rather than mixed into living-CV evidence or settings

- [ ] **Section completeness and validation are consistent**
  - Required-field rules are consistent between frontend validation and backend validation
  - Validation errors are user-readable and mapped to the correct section

- [ ] **Read and write permissions are role-safe**
  - Candidate self-edit access is verified
  - Non-owner access paths are blocked and audited

#### Job Opportunities
- [ ] **Opportunity ranking and filter contracts are deterministic**
  - Same filter/sort inputs produce stable ordering across repeated requests
  - Pagination and total counts remain consistent while navigating pages

- [ ] **Opportunity lifecycle handling is production-safe**
  - Expired, closed, or withdrawn opportunities are handled consistently in UI and API responses
  - Deep links to unavailable opportunities show a recoverable user path

- [ ] **Candidate action flows are observable end-to-end**
  - Apply/save/withdraw actions are traceable with correlation identifiers
  - Failures surface actionable feedback and do not leave ambiguous state

#### Release Evidence Tracker (Feature Delivery)
Use this table to capture owner and proof for non-security feature readiness checks before go-live.

| Feature Check | Owner | Proof Artifact | Status |
|---|---|---|---|
| Interactions sync idempotency and dedup behavior | Frontend platform + backend interactions | Link to integration test run, retry test evidence, and data integrity report | Not Started |
| Manual job-spec upload security, privacy, ownership, and analysis recovery | Backend interactions + candidate experience + security/platform | Link to authorization/IDOR tests, malformed and oversized-file/parser-limit tests, malware-scanning decision or risk acceptance, deployment temp-storage review, privacy/redaction/grounding tests, and upload/polling UI test run | In Progress |
| Candidate job-spec comparison outside interactions (dedicated Jobs page with Living CV entry link) | Frontend candidate experience + backend fit services | Job Spec Fit upload/scan history/reassess and comparison flow evidence is implemented in focused specs: `job-spec-fit.component.spec.ts`, `interactions.component.spec.ts`, `interactions-nav.spec.ts`, and `home.component.spec.ts`; latest focused headless run passed with `TOTAL: 70 SUCCESS` using `npx ng test --watch=false --progress=false --browsers=ChromeHeadless` plus include filters for those four specs. | In Progress |
| Take note candidate reply draft flow (US-I13 slice: dispatcher + review/edit + mailto/copy fallback) | Frontend interactions candidate experience | Implemented in `interactions.component.ts`/`.html` with adapter service `note-action-client.service.ts`; spec coverage added in `interactions.component.spec.ts` for dispatch, supported/unsupported action routing, and copy-draft fallback. | Complete |
| Structured outbound-email generation contract (US-ML17) | Backend ML + frontend interactions | `MlGenerationResult` now carries reviewable `subject`/`body` fields, outbound-email prompt rules require safe professional email output, and the parser rejects invalid payloads with deterministic fallback while keeping `reviewRequired` enforcement. Validation: focused backend ML test passed (`TOTAL: 6 SUCCESS` in `LocalLlamaGenerationServiceTest`). | Complete |
| Career-pathway template governance and public library moderation (US-ML16) | Backend market-readiness + candidate experience + admin governance | The public candidate library is live at `/career-development/pathways`, the template subscription toggle is wired to the real API contract (`PATCH /api/pathway-library/templates/{id}/subscription?subscribed=true`), and the admin moderation APIs remain in place for status/visibility controls. Focused frontend verification passed in the Angular service spec, and the backend template service test suite remains green. | Complete |
| Recruiter job-spec upload to draft job ad form (US-P13) | Frontend recruiter experience + backend job-spec analysis | Implemented in `job-ad-form.component.ts`/`.html` and `job-ad.service.ts`, with the recruiter endpoint in `JobAdvertisementController` using the existing `JobSpecDocumentParser`, `JobSpecGroundingService`, and extraction pipeline. The draft is reviewable/editable before save, and non-job-spec uploads now return a clear `JOB_SPEC_DOCUMENT_ERROR` response instead of a generic failure. Verification evidence: focused backend suite passed (`TOTAL: 12 SUCCESS`) for `JobAdvertisementControllerTest`, `CandidateCvSkillSeedControllerTest`, `CandidateCvSkillSeedingServiceTest`, `SkillModerationControllerTest`, and `CandidateSkillControllerTest`; browser-run release verification remains pending because the local npm task is currently blocked by the PowerShell execution policy in this environment. | In Progress |
| Scanned job-spec skill seeding to skills master data (US-R7) | Backend job-spec analysis + recruitment master-data | Backend now enforces seeded-skill lifecycle governance: new skills are saved as `DRAFT`, admin moderation APIs support accept/reject-delete (`/api/admin/skills/drafts`, `/{skillId}/accept`, `/{skillId}/reject`), and recruiter/candidate catalog APIs expose visible draft+accepted options (`/api/job-advertisements/available-skills`, `/api/candidates/skills/catalog`). Source-path audit: supported for interactions role-fit analysis, candidate standalone/living-CV role-fit scans, recruiter job-ad job-spec upload, and candidate CV upload via `POST /api/candidates/skills/catalog/seed-from-cv` (new backend parsing/seeding path aligned to US-P12). Verification: focused backend tests pass for `CandidateCvSkillSeedingServiceTest`, `CandidateCvSkillSeedControllerTest`, `SkillModerationControllerTest`, `CandidateSkillControllerTest`, and `JobAdvertisementControllerTest` (11 passed, 0 failed via focused run). | In Progress |
| Take note candidate calendar flow (US-I14 slice: `.ics` event generation for interview and assessment slots) | Frontend interactions candidate experience | Deferred from the current v1 scope. The current implementation keeps the flow to user-owned reply drafting and does not add calendar generation or assessment-slot prompts. Any future calendar capability must be behind explicit consent and a provider/security review. | Not Started |
| Admin-managed extraction prompts, categories, and publish/restart behavior | Backend ML + admin experience + operations | Link to role-authorization, configuration validation/publish, schema/grounding parity, and admin UI test evidence | In Progress |
| Interactions timeline resilience on partial data | Frontend feature team (Interactions) | Link to UI regression report and partial-data test evidence | Not Started |
| Interactions ML fallback behavior | Backend outreach/ML + frontend interactions | Link to fallback-path test results and observability screenshots | Not Started |
| Market Readiness score freshness and recalc triggers | Frontend candidate experience + backend scoring | Link to functional tests and last-updated field verification evidence | In Progress |
| Market Readiness percentile standing visibility (US-P11) | Frontend candidate experience + backend scoring | Backend: percentile persistence + scheduled/on-demand recompute and API fields; Frontend: hero percentile pill, standing row, top-10% nudge. Validation: focused backend tests (27 SUCCESS) and Angular specs (23 SUCCESS). | In Progress |
| Candidate skill verification CTA and verified-only scoring gate | Frontend candidate experience + backend scoring | Link to verify-route test, API verification contract, and verified-skill score regression evidence | In Progress |
| Applicant growth-loop bridge: goals queue → practice lane → verification | Frontend candidate experience + market-readiness scoring | Link to active-queue CTA, challenges route, and assessment route evidence | Complete |
| Applicant challenge nudge and challenge-to-tier loop | Frontend candidate experience + market-readiness scoring | Link to applicant home CTA, available challenge list, and points-to-next-tier integration evidence | Complete |
| Candidate home welcome summary (US-I19) with non-blocking career-state signals | Frontend candidate experience | Link to Home panel role-gating tests, loading/empty/error fallback evidence, and readiness + interaction summary integration checks | Complete |
| Market Readiness scoring-version traceability | Backend scoring/ML + product analytics | Link to versioning notes and support/audit trace examples | In Progress |
| Market Readiness polling and refresh guardrails | Frontend platform + SRE | Link to network profile, config evidence, and behavior tests | Not Started |
| Living CV concurrency safety | Frontend candidate experience + backend profile | Link to multi-tab/multi-device conflict tests and expected policy outcome | Not Started |
| Living CV validation consistency (frontend/backend) | Frontend candidate experience + backend profile | Link to API validation tests and UI validation mapping checks | Not Started |
| Living CV role-safe read/write boundaries | Backend security/platform + frontend candidate experience | Link to authorization test matrix and blocked-access evidence | Not Started |
| Job Opportunities deterministic ranking/filtering/pagination | Frontend recruiter/candidate jobs + backend jobs | Link to repeated-query test evidence and pagination consistency report | Not Started |
| Job Opportunities lifecycle handling (expired/closed/withdrawn) | Backend jobs + frontend recruiter/candidate jobs | Link to UI/API behavior tests and deep-link recovery evidence | Not Started |
| Job Opportunities action observability and failure recovery | Frontend jobs + backend jobs + observability/platform | Link to end-to-end traces, logs with correlation ids, and UX error-state checks | Not Started |

Status values: Not Started, In Progress, Blocked, Complete.

### Evidence Retention Policy
- Minimum retention for release evidence artifacts is 90 days after production deployment.
- Required artifact classes: Playwright/Selenium reports, screenshots/videos/traces, API contract reports, security scan outputs, rollback drill evidence, and release sign-off records.
- Artifacts must be stored in the approved CI artifact store or release evidence repository with immutable references in the release ticket.
- PII must not be present in evidence artifacts; redact before publishing where required.

### Interactions and Events Availability
> The candidate-facing naming item ("Events" and "Interactions" labels) moved to user story US-I18 in `INTERACTIONS_INTELLIGENCE_PHASE_1.md` so it can be tested during normal development.

- US-I18 label rollout is complete in the candidate-facing UI (leads naming across navigation, page headings, and home totals) while keeping admin technical naming unchanged.

- [ ] **Feature-toggle Interactions and Events off for admin in INT/Production**
  - Current: Interactions pages are directly accessible via routes such as `/interactions/events`
  - Required: Interactions and Events pages must remain available to candidates and recruiters, but be disabled for admin users outside local development
  - Environment and role rule:
    - Local: enabled for admin, candidates, and recruiters
    - INT: disabled for admin, enabled for candidates/recruiters
    - Production: disabled for admin, enabled for candidates/recruiters
  - Implementation guidance:
    - Add an environment-driven feature flag (example: `features.interactionsEventsEnabled`)
    - Apply an admin-only access guard on interactions routes using role checks
    - Keep route availability for candidate/recruiter roles
    - Hide admin navigation links for interactions when the feature is disabled
    - If a disabled admin route is hit directly, redirect to an allowed page (for example `/home`) with a non-blocking message
  - Validation:
    - Confirm admin nav drawer does not expose Interactions/Events in INT/Production
    - Confirm admin deep links to `/interactions/events` are blocked in INT/Production
    - Confirm candidate and recruiter access remains available in INT/Production
    - Confirm local environment retains full access for testing

- [ ] **Extract and surface opportunity metadata from recruiter emails**
  - Current: Opportunity context is inconsistent because the UI may rely on recruiter-company metadata or raw preview text rather than the actual client-company and role facts
  - Required: The model should extract and expose email-level opportunity facts that inform candidate guidance and decision making
  - Required fields:
    - company recruiting for
    - position title
    - required skills
    - work location
    - hybrid/remote/office requirement
    - proposed salary
    - visa constraints
    - notice period
    - interview date
    - deal-breaker count and priority blockers
  - Validation:
    - Prefer structured email metadata over raw preview text when both exist
    - Ensure the accordion header uses actual client company when available and falls back to role-only display when not
    - Ensure candidate guidance can read these facts without exposing raw message taxonomy labels

### User Registration
- [ ] **Enable email verification on registration**
  - Current: User profiles may be active immediately after registration
  - Required: Send verification email before activating user profile
  - Impact: Prevents spam accounts and ensures valid email addresses
  - Implementation: Configure email verification in user registration flow
  - User can't login/access system until email is verified

- [ ] **Remove Keycloak default registration link**
  - Current: Keycloak login page may show default "Register" link
  - Required: Remove/hide Keycloak registration link since custom registration form is used
  - Impact: Users should only register through custom form (better UX, data validation)
  - Configuration: Update Keycloak realm settings to disable registration page link
  - Custom registration form: `/register` (Angular frontend)

## ML Email Classification

- [x] **Local Llama intake path is hardened before trusted use**
  - Current local-testing defaults intentionally favor stability over throughput: `more.ml.classification-threads=2` and `more.ml.request-timeout-seconds=180`
  - Timeout, retry, and concurrency guardrails are now part of the production-readiness gate so the ML path is not trusted for intake without bounded runtime behavior
  - Re-benchmark production hardware before increasing concurrency; the current local Ollama setup can time out when several classifications run in parallel
  - Add explicit back-pressure and capacity testing so Gmail sync does not overload the inference service during large inbox scans
  - Revisit request timeout, worker count, and model sizing together; these should be treated as one production tuning exercise, not independent tweaks
  - This is the production-readiness gate for local-path trust; broader accuracy validation remains in the separate rule-based comparison work under US-ML1A

### AI Prompt And Context Engineering Release Gates

Use this section for production gating of AI behavior across Interactions, Recruitment/Job-Spec, Market Readiness, and Living CV. Implementation stories stay in ML phase documents.

- [ ] **Prompt and context version traceability is complete (Blocker)**
  - Every persisted model decision includes prompt version, context-pack version (or equivalent context metadata), model identifier, and timestamp
  - Unknown/review cases preserve raw label output and mapped canonical outcome for forensic triage

- [ ] **Benchmark gates are defined and enforced before promotion (Blocker)**
  - Module-specific gold sets exist for interactions classification, job-spec extraction, market-readiness guidance, and living-cv explanation
  - Release promotion includes a benchmark comparison against the current production baseline; regressions on protected slices block release

- [ ] **Fallback and recovery behavior is verified in production-like tests (Blocker)**
  - Classifier timeout/malformed output paths apply deterministic fallback without data corruption
  - Guidance generation failure paths return safe deterministic text and clearly mark fallback usage
  - Review-required paths remain non-blocking for end-user workflows while preserving auditability

- [ ] **Privacy and retention controls are verified for prompt/context pipelines (Blocker)**
  - Prompt/context payloads sent to model providers exclude unnecessary personal data and secrets
  - Stored data follows retention policy; sensitive raw content is not retained outside approved policy
  - Training/evaluation datasets use approved, governed, and appropriately sanitized records

- [ ] **Operational SLOs and alerting exist for AI-assisted flows (Warning until SLOs are ratified)**
  - Latency/error-rate SLOs are defined per critical AI endpoint and monitored
  - Alerts route to accountable owners with documented runbooks
  - Capacity tests confirm sync and analysis workloads remain stable under expected concurrency

#### AI Release Evidence Tracker

| AI Readiness Check | Owner | Proof Artifact | Status |
|---|---|---|---|
| Prompt/context version traceability for all persisted AI decisions | Backend ML + interactions | Link to DB/API evidence and trace query results for sampled records | Not Started |
| Interactions classifier benchmark and ambiguity-slice regression guard | Backend ML + QA automation | Link to benchmark report, disagreement analysis, and approval note | Not Started |
| Job-spec extraction grounding reliability and unsupported-claim rejection checks | Backend ML + recruiter experience + QA automation | Link to extraction benchmark, grounding-failure report, and redaction test evidence | Not Started |
| Market-readiness guidance consistency with deterministic score and fallback transparency | Backend ML + candidate experience + QA automation | Link to consistency suite, fallback rendering evidence, and API response audit | Not Started |
| Living-cv deterministic-signal integrity with controlled AI narrative | Candidate experience + backend ML | Link to deterministic-vs-generated comparison tests and unsupported-claim rejection report | Not Started |
| AI operational SLO dashboard, alert routes, and incident runbook validation | SRE/observability + backend ML | Link to dashboard snapshots, alert simulation, and runbook drill output | Not Started |

### Password Policies
- [ ] **Review and enforce password complexity requirements**
  - Minimum length, special characters, numbers
  - Password expiration policy (optional)

- [ ] **Implement account lockout after failed login attempts**
  - Suggested: Lock after 5 failed attempts
  - Auto-unlock after 15-30 minutes or admin action

## Email OAuth Integration

### Google OAuth Consent Screen
- [ ] **Move OAuth app from Testing to Production mode**
  - Current: App is in "Testing" mode (limited to test users only)
  - Required: Verify app with Google before publishing to production
  - Impact: Production users can't authorize Gmail access until verified
  - Reference: "Available to any test user with a Google Account. Your app will start in testing mode and will only be available to users you add to the list of test users. Once your app is ready to push to production, you may need to verify your app."
  - Documentation: https://support.google.com/cloud/answer/10311615

### OAuth State Management
- [ ] **Replace in-memory state storage with Redis**
  - Current: `ConcurrentHashMap` in `GmailTokenService` (only works with single instance)
  - Required: Redis/distributed cache for multi-instance deployments
  - Impact: OAuth flow fails in load-balanced environments
  - File: `GmailTokenService.java` (see TODO comment)

### Security Enhancements
- [ ] **Implement rate limiting on OAuth endpoints**
  - Prevent brute force attacks on OAuth flow
  - Suggested: 5 requests per minute per user

- [ ] **Add audit logging for OAuth events**
  - Log OAuth consent, token refresh, revocation
  - Include: userId, action, timestamp, IP address

- [ ] **Consider token revocation list (if needed)**
  - For immediate token invalidation (logout, security breach)
  - Requires Redis or similar distributed store

- Handle scenario when Keycloak is down - what do we say to the user  

### Application Security Baseline (Cross-Feature)
- [ ] **Role-based and object-level authorization verified on sensitive routes and APIs**
  - Validate candidate, recruiter, and admin boundaries for Interactions, Living CV, Market Readiness, and Job Opportunities
  - Verify direct URL/API access cannot read or mutate resources owned by other users (IDOR prevention)

- [ ] **Security headers and browser hardening are enforced**
  - Enable and verify CSP, HSTS, X-Content-Type-Options, and frame-ancestors/X-Frame-Options policy
  - Verify cookies/tokens use secure settings for production transport and storage policy

- [ ] **Input/output protection is validated for user-supplied content**
  - Confirm server-side validation for all write endpoints (length, enum bounds, null handling)
  - Confirm output encoding/sanitization for rendered dynamic content to prevent XSS

- [ ] **PII and sensitive data protection checks are complete**
  - Confirm logs do not include OAuth tokens, auth headers, raw email bodies, or sensitive candidate fields
  - Confirm data-retention and deletion behavior for interactions-derived personal data is documented and tested

- [ ] **Abuse and traffic controls are in place for high-impact endpoints**
  - Apply endpoint-level throttling for sync, apply/save/withdraw, and other mutation-heavy flows
  - Verify lockout/cooldown strategy for repeated unauthorized or malformed requests

- [ ] **Security audit trail and alerting are production-ready**
  - Audit trail includes actor, action, target entity, timestamp, correlation id, and outcome for privileged changes
  - Alerts are configured for auth anomalies, repeated access denials, and elevated error patterns on protected endpoints

- [ ] **Dependency and vulnerability gates are enforced before release**
  - Frontend and backend dependency scans complete with no open critical vulnerabilities
  - Exceptions require documented risk acceptance and expiry date

#### Security Evidence Tracker (Release Sign-Off)
Use this table to capture owner and proof for each security gate before go-live.

| Security Check | Owner | Proof Artifact | Status |
|---|---|---|---|
| Role and object-level authorization (RBAC + IDOR prevention) | Backend security/platform + frontend platform | Link to test evidence, access-control test report, or API authorization matrix | Not Started |
| Security headers and browser hardening (CSP, HSTS, content-type, frame policy) | Frontend platform + SRE/security | Link to security header scan output and environment config evidence | Not Started |
| Input validation and output sanitization (XSS prevention) | Backend domain teams + frontend platform | Link to validation test cases, sanitizer checks, and security test results | Not Started |
| PII and sensitive data protection in logs and payloads | Security/platform + backend + frontend leads | Link to log review checklist and redaction verification report | Not Started |
| Abuse controls and endpoint throttling for high-impact flows | Backend platform + SRE | Link to rate-limit config and load/abuse test evidence | Not Started |
| Audit trail completeness and security alerting | Security/platform + observability/SRE | Link to audit event samples, SIEM/alert rules, and runbook | Not Started |
| Dependency vulnerability gate (frontend and backend) | Frontend platform + backend platform/security | Link to dependency scan reports and approved exceptions register | Not Started |

Status values: Not Started, In Progress, Blocked, Complete.

### Encryption Key Management
- [ ] **Implement annual encryption key rotation**
  - Schedule: Rotate every 12 months (industry standard for OAuth tokens)
  - Next rotation: February 7, 2027
  - Document rotation procedure (dual-key decryption strategy)

- [ ] **Store encryption key in secrets manager**
  - Current: Environment variable (acceptable for development)
  - Required: AWS Secrets Manager / Azure Key Vault / HashiCorp Vault
  - Never commit key to version control

- [ ] **Set up key rotation alerting**
  - Alert 30 days before rotation due date
  - Alert on key access anomalies
  - Log all key retrieval events

- [ ] **Document key rotation procedure**
  - Option 1: Simple rotation (requires user re-authorization)
  - Option 2: Dual-key decryption (transparent migration)
  - Option 3: Cloud KMS with automatic rotation

- [ ] **Incident response plan for key compromise**
  - Immediate key rotation procedure
  - OAuth token revocation for all users
  - User notification requirements (GDPR compliance)
  - Forensic audit procedures

### Infrastructure
- [ ] **Configure HTTPS for OAuth redirect URIs**
  - Current: `http://localhost:8081` (development only)
  - Required: `https://yourdomain.com` for production
  - Update: Google Cloud Console redirect URI configuration

- [ ] **Set environment variables in production**
  - `GOOGLE_CLIENT_ID`
  - `GOOGLE_CLIENT_SECRET`
  - `EMAIL_TOKEN_ENCRYPTION_KEY`
  - Use secrets manager (e.g., AWS Secrets Manager, Azure Key Vault)

- [ ] **Configure token expiration appropriately**
  - Review Keycloak access token lifetime (current: typically 5-15 min)
  - Ensure refresh token rotation is enabled

### Monitoring & Alerting
- [ ] **Set up monitoring for OAuth failures**
  - Track failed token exchanges
  - Alert on high error rates

- [ ] **Monitor token refresh failures**
  - Alert when refresh tokens expire (user needs to re-authorize)

### Application Refresh Strategy
- [ ] **Document the refresh strategy for score-based pages**
  - Current status: the final strategy is still under review and should not be treated as a fixed default yet
  - Rationale: background polling adds unnecessary network traffic, increases AWS egress cost, and should be kept minimal if used at all
  - Temporary fallback: a narrow 30s polling refresh may remain acceptable only on the market-readiness page while asynchronous recalculation or cross-device updates are still possible
  - Future redesign: evaluate a save-triggered refresh, websocket/event-stream updates, or server-published cache invalidation once the product reaches higher scale
  - Scope note: any polling should remain local to the page that needs near-real-time feedback, not a blanket app-wide polling strategy
  - Maybe we can just update on load, then provide a last updated date and time (or maybe have a refresh button)

### Compliance
- [ ] **Review data retention policies**
  - Encrypted OAuth tokens stored indefinitely
  - Consider auto-deletion after X days of inactivity

- [ ] **GDPR compliance review**
  - Right to deletion: Ensure revoke endpoint deletes all user OAuth data
  - Data portability: Consider export functionality

### Testing
- [ ] **Load test OAuth flow**
  - Concurrent authorization attempts
  - Token refresh under load

- [ ] **Automated API contract regression suite is enforced**
  - Validate frontend/backend contract compatibility for critical list and detail endpoints
  - Include paged envelope shape, filter semantics, and null/blank handling behaviors

- [ ] **Automated UI regression suite is enforced for release candidates**
  - Required baseline: critical user journeys for Interactions, Market Readiness, Living CV, and Job Opportunities
  - Preferred framework: Playwright
  - Selenium is acceptable where existing enterprise/browser-grid infrastructure requires it
  - CI must run suite on pull request and release candidate branches

### Minimum Critical-Path Test List
| Route | Scenario | Owner Lane | Automation Status | Release Criticality | Evidence Link/Test ID | Environment Coverage |
|---|---|---|---|---|---|---|
| /interactions/events | Candidate and recruiter event timeline renders correctly with expected ordering and status states | Frontend interactions + QA automation | Planned (Playwright) | P0 | TBD | Local, Dev, Int, Pre-prod, Prod |
| /interactions/email-sync | Connect, sync trigger, partial-failure recovery, and disconnect flow behaves as expected | Frontend interactions + backend outreach + QA automation | Planned (Playwright) | P0 | TBD | Local, Dev, Int, Pre-prod, Prod |
| /recruitment/candidate/market-readiness | Score summary renders with expected data freshness and refresh behavior | Frontend candidate experience + backend scoring + QA automation | Planned (Playwright) | P1 | TBD | Local, Dev, Int, Pre-prod |
| /recruitment/candidate/living-cv | Edit/save validation and section-state transitions behave consistently across reloads | Frontend candidate experience + backend profile + QA automation | Planned (Playwright) | P0 | TBD | Local, Dev, Int, Pre-prod, Prod |
| /recruiter/job-ads | List/filter/sort/pagination behavior remains deterministic under repeated query changes | Frontend recruiter jobs + backend jobs + QA automation | Planned (Playwright) | P0 | TBD | Local, Dev, Int, Pre-prod, Prod |
| /recruiter/candidates | Candidate list filter and paging behavior resets correctly on search/filter changes | Frontend recruiter search + backend candidates + QA automation | Planned (Playwright) | P1 | TBD | Local, Dev, Int, Pre-prod |
| /admin/users | Admin user list query, sort, and pagination behavior follows enterprise table contract | Frontend admin + backend admin/users + QA automation | Planned (Playwright or Selenium) | P0 | TBD | Local, Dev, Int, Pre-prod, Prod |

Environment coverage legend:
- `Prod` in this table means smoke-only validation of approved non-destructive journeys, not full regression execution in production.

Criticality scale:
- P0: release-blocking journey; failures must be resolved before production promotion.
- P1: important regression path; unresolved failures require explicit warning-level risk acceptance.

Environment execution baseline:
- Local: only environment running on a developer/user machine; used for fast smoke on changed routes before merge.
- Dev: cloud-hosted continuous integration environment for branch validation and nightly stability runs.
- Int: cloud-hosted integration/QA environment for full regression and contract checks.
- Pre-prod: cloud-hosted release-candidate verification environment mirroring production configuration.
- Prod: cloud-hosted production environment; post-deploy smoke only for approved non-destructive journeys.

### Critical-Path Catalog Freshness SLA
- The critical-path test table must be reviewed and updated at least once every 30 days and on every release candidate cut.
- Every P0 row must contain a resolvable Evidence Link/Test ID before production sign-off.
- Any route added or materially changed in a release must be assessed and either added to this table or explicitly marked out of scope with rationale.

- [ ] **Cross-browser regression coverage is automated**
  - Run automated regression against Chrome and Edge at minimum
  - Capture and retain run artifacts (videos/screenshots/traces) for failed scenarios

- [ ] **Flaky-test governance is in place for E2E automation**
  - Define flake threshold, quarantine policy, owner, and remediation SLA
  - Release sign-off requires no unresolved critical-path flaky tests

- [ ] **Automated accessibility regression checks are enforced**
  - Critical-path pages pass keyboard navigation, focus-order, and ARIA state checks
  - Screen-reader smoke checks are captured for high-impact user journeys

- [ ] **Visual regression baselines are enforced on critical pages**
  - Baselines include Interactions, Market Readiness, Living CV, and Job Opportunities
  - Failed visual diffs require explicit triage and approval before release

- [ ] **Deterministic E2E test-data governance is enforced**
  - Seed/reset/isolation rules are documented and automated
  - Test runs are reproducible across CI and pre-prod environments
  - Test fixtures use synthetic or anonymized data only; no real candidate or recruiter PII in automation datasets

- [ ] **Rollback/roll-forward verification drill is executed before production promotion**
  - Pre-prod drill validates deployment reversal and forward recovery paths
  - Evidence is captured in release artifacts and sign-off notes

### Regression Quality Thresholds
- Automated E2E flake rate threshold: <= 2% on critical-path suites over the last 10 CI runs.
- Visual regression false-positive threshold: <= 5% after baseline stabilization window.
- Critical-path regression runtime budget: <= 25 minutes per PR validation run.
- API contract regression threshold: 0 critical contract failures for changed endpoints.
- Accessibility critical violations threshold: 0 critical violations on designated critical-path pages.

### Pass-Rate Gate by Criticality and Environment
- P0 in Int and Pre-prod: 100% pass required.
- P0 in Prod smoke: 100% pass required for designated post-deploy smoke journeys.
- P1 in Int and Pre-prod: >= 95% pass required, otherwise warning-level risk acceptance is mandatory.
- Local and Dev failures block merge when they affect changed P0 routes.

### Change-Type Test Matrix
- **Low-risk cosmetic UI changes**:
  - Required: targeted unit/component tests, targeted visual regression checks.
  - Optional with lead approval: full critical-path E2E rerun.
- **Feature behavior changes (UI + API read paths)**:
  - Required: critical-path E2E for impacted flows, API contract regression for impacted endpoints, accessibility checks for impacted pages.
- **Security/auth/authorization changes**:
  - Required: full critical-path E2E, authorization regression suite, security checks, and audit evidence updates.
- **Data-write/workflow state changes**:
  - Required: full impacted-flow E2E, deterministic fixture validation, and rollback/roll-forward verification evidence.

- [ ] **Security penetration testing**
  - Test OAuth state parameter CSRF protection
  - Verify encryption at rest
  - Test expired token rejection

### Documentation
- [ ] **Create user-facing OAuth consent documentation**
  - Explain what permissions are requested and why
  - Privacy policy for email access

- [ ] **Document OAuth troubleshooting**
  - Common errors and solutions
  - How to revoke and re-authorize

## Data Integrity & Linking (Phase 4)

### External Recruiter Registration Handling
- [ ] **Implement recruiter linking when external recruiter registers**
  - Current: External LinkedIn recruiters stored with `recruiter_id = NULL` and `externalRecruiterEmail`
  - Scenario: External recruiter (e.g., john.recruiter@company.com) has interactions imported from LinkedIn emails
  - Problem: If they later register in the system, their existing interactions remain unlinked
  - Required: Automatic or manual process to link past interactions to new recruiter account
  
- [ ] **Build recruiter matching algorithm**
  - Match by email address: `externalRecruiterEmail = recruiter.email`
  - Update all matching interactions: Set `recruiter_id`, optionally clear `externalRecruiterEmail`
  - Trigger: On recruiter registration completion or admin-initiated batch job
  
- [ ] **Create batch job for historical data migration**
  - Find all interactions with `recruiter_id = NULL` AND `externalRecruiterEmail IS NOT NULL`
  - Match against registered recruiters by email
  - Update interactions and log changes for audit
  
- [ ] **Add admin UI for manual recruiter linking**
  - View unlinked interactions grouped by `externalRecruiterEmail`
  - Manual link/merge functionality for recruiters with multiple emails
  - Undo capability in case of incorrect linking
  
- [ ] **Consider notification system**
  - Notify applicants when external recruiter registers and links to their interactions
  - "John Doe from TechCorp has joined the platform - view their verified profile"
  
- [ ] **Data migration strategy**
  - Decision: Keep `externalRecruiterEmail` after linking (for audit) OR clear it (clean data)
  - Add `linked_at` timestamp to track when external recruiter was linked
  - Log all linking operations for compliance and debugging

### Database Constraints
- [ ] **Verify nullable `recruiter_id` field**
  - Confirmed: V2__Add_Tables.sql already has `recruiter_id VARCHAR(36) REFERENCES recruiters(id)` (nullable)
  - No migration needed for schema

## Cloud Environment and 12-Factor Operational Readiness (Source of Truth)

### Environment Strategy
- [ ] **Target environment model is defined and published**
  - Local, Dev, Int, Pre-prod, Prod

- [ ] **Environment hosting boundary is explicit and enforced**
  - Local runs only on developer/user machines
  - Dev, Int, Pre-prod, and Prod are cloud-hosted environments

- [ ] **Environment parity policy is enforced**
  - Runtime behavior differences between environments are documented and approved
  - Runtime versions and dependency stacks are aligned across non-prod and prod

- [ ] **Config is fully externalized per environment**
  - No hardcoded hostnames, tenant identifiers, or secrets in application source
  - Environment configuration contract is documented and versioned

- [ ] **Artifact promotion model is immutable**
  - Same build artifact is promoted through environments
  - No environment-specific rebuilds after CI build

- [ ] **Safe rollout controls are in place**
  - Feature flags, controlled exposure, rollback/roll-forward playbook verified

### 12-Factor Runtime Checklist
- [ ] **Codebase**
  - One source of truth per deployable service

- [ ] **Dependencies**
  - Dependencies are explicitly declared and isolated

- [ ] **Config**
  - Config is managed via environment variables and/or managed config/secrets stores

- [ ] **Backing services**
  - Databases/queues/external APIs are treated as attached resources through config

- [ ] **Build, release, run**
  - Build, release, and run are separate stages in CI/CD

- [ ] **Processes**
  - Services are stateless where expected; no runtime local state assumptions

- [ ] **Port binding**
  - Services bind via configured runtime port/environment

- [ ] **Concurrency**
  - Scale strategy uses process/instance scaling rather than in-process coupling

- [ ] **Disposability**
  - Startup/shutdown times and graceful termination behavior are validated

- [ ] **Dev/prod parity**
  - Tooling/runtime parity checks are included in release checklist

- [ ] **Logs**
  - Logs are treated as event streams with structured fields and correlation identifiers

- [ ] **Admin processes**
  - One-off admin tasks are documented as managed, versioned operational processes

### Observability and Health Baseline
- [ ] **Health/readiness/startup coverage is standardized**
  - Liveness, readiness, and startup checks are defined and tested

- [ ] **Graceful shutdown is verified**
  - In-flight request handling and termination behavior validated

- [ ] **Cloud diagnostics baseline is in place**
  - Error signal quality, trace/log correlation, and alerting thresholds documented

### Consolidated Production Promotion Gate
- [ ] **Environment contract validated for target release**
- [ ] **No secrets present in code, config files, or client bundles**
- [ ] **Immutable artifact promoted unchanged between environments**
- [ ] **Health/readiness and graceful termination checks passed**
- [ ] **Observability baseline validated in pre-prod**
- [ ] **12-Factor runtime checklist complete for changed services/components**
- [ ] **Critical-path automated UI regression suite passed (Playwright/Selenium per approved standard)**
- [ ] **Automated API contract regression suite passed for changed endpoints**
- [ ] **Automated accessibility and visual regression checks passed for critical pages**
- [ ] **Deterministic test-data governance validated for release test runs**
- [ ] **Rollback/roll-forward verification drill evidence attached to release sign-off**

### Release Sign-Off Workflow
- Required sign-off roles:
  - Frontend lead
  - Backend lead
  - QA automation lead
  - Security/platform representative
  - SRE/release manager
- Required sign-off inputs:
  - Links to feature and security evidence tracker rows
  - CI run IDs for regression, contract, accessibility, and visual checks
  - Query strategy decision record (JPQL/Specification, CTE, or stored procedure) with evidence link for changed high-volume endpoints
  - Rollback/roll-forward drill evidence
  - Any warning-level risk acceptance records (owner, expiry, mitigation)

### Strategic Debt Coverage (Section 8)
- [ ] **Strategic P0 debt items are either completed or formally deferred before release**
  - Scope: `US-SEC-OPS-01`, `US-SEC-AUTH-01`, `US-SEC-SUPPLY-01` from `docs/Tech-Debt.md` Section 8
  - Deferred items must satisfy the strategic defer policy (owner, reason, target review date, explicit risk statement)

- [ ] **Strategic P1 debt status is explicitly reviewed at release-candidate cut**
  - Confirm current status and evidence links for `US-ARCH-API-01`, `US-BE-PERF-01`, `US-BE-ASYNC-01`, `US-ML-GOV-01`, `US-DATA-QA-01`, `US-OPS-SLO-01`, `US-OPS-DR-01`, and `US-FE-PERF-01`
  - Capture any accepted risk with owner and expiry date

- [ ] **Strategic debt-to-gate mapping is validated in sign-off notes**
  - Contract/API checks mapped to API compatibility debt
  - Security evidence mapped to security and supply-chain debt
  - Reliability/observability evidence mapped to SLO, DR, and async reliability debt
  - Performance evidence mapped to backend/frontend performance debt

### Cross-Reference to Delivery Stories
- Implementation and sequencing for cloud-governance work remain tracked in `docs/Tech-Debt.md` under `US-CLOUD-*` stories.
- Strategic cross-stack debt implementation, ownership, priority, and defer policy are tracked in `docs/Tech-Debt.md` Section 8.

