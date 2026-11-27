# ML Phase 1: Llama First, Inhouse Later

## Purpose

This document defines the initial ML strategy for the More project.

The ML work must live in a dedicated ML package and not inside the outreach package. The outreach package is responsible for business workflows, while the ML package is responsible for model training, inference, evaluation, and model lifecycle concerns.

## Context

**Phase 1 Theme: Llama-First Validation & ML Boundary Setup**

Phase 1 proves the AI-assisted interactions flow with Llama before the inhouse model exists. The goal is to validate model input/output contracts, confidence handling, and review flows while keeping the ML implementation separate from outreach.

Gmail will be used as the first implementation and validation provider, but the architecture must be designed as a pluggable inbound-email strategy so other mail providers can be added later without changing the ML contract or outreach workflow.

This phase establishes the foundation that Phase 2 will build on:
- a separate ML package boundary
- strict structured output
- deterministic comparison against the current rule-based parser
- a review queue for uncertain predictions
- local developer execution with Llama
- an inbound-source abstraction that works beyond Gmail

## Phase Dependencies

**Prerequisites for this phase:**
- Outreach parsing and interaction workflows remain intact
- Rule-based parsing continues as the baseline comparator
- ML code is implemented outside outreach
- Gmail is the first provider used to validate the flow, but the design remains source-agnostic

**What Phase 1 unlocks:**
- Llama output capture and validation
- a stable input/output contract for model work
- labeled disagreement data for the inhouse model phase
- a production-grade path for human review and fallback
- a reusable inbound-email adapter strategy for other providers later

## Migration Note

The output of Phase 1 becomes the contract for Phase 2. If the Phase 1 structured response changes, the inhouse model work must stay aligned with the same schema and confidence semantics so the evaluation path remains comparable.

## Progress Snapshot

Status as of the current phase checkpoint:

- Completed: ML boundary is separated from outreach and sits in its own package
- Completed: Gmail inbound adapter and normalized inbound email contract are in place
- Completed: Llama-based classification service is implemented with deterministic fallback behavior; Ollama 0.35.1 with `llama3.1` is now installed on the dev machine and one sample recruiter email has been run through it (valid JSON, ~12s on CPU)
- Completed: outreach intake consumes the ML result contract instead of embedding source-specific logic
- Completed: structured extraction regression for company and job title has been fixed and validated (against the deterministic fallback only; not yet validated against live Llama output)
- Completed: confidence scores are produced and low-confidence outputs are routed to manual review instead of auto-processing
- Completed: multi-intent emails are supported. The classifier returns a primary `eventType` plus `additionalEventTypes` (e.g. `CV_REQUEST` + `INTERVIEW_INVITE`); the values are persisted on the audit and review queue tables (Flyway `V20261003_200000__add_ml_additional_event_types.sql`, comma-separated column) and the outreach flow creates one `InteractionEvent` per valid, distinct additional type (unknown values are ignored). The single deduplication fingerprint stays attached to the primary event
- Open finding: live `llama3.1` does not reliably follow the prompt's priority rule (`CV_REQUEST, INTERVIEW_INVITE, FOLLOW_UP, REPLY, OUTREACH`); for a CV + call request email it returned `OUTREACH` with only `CV_REQUEST` additional. Next step is to enforce the priority order in code and measure on a labelled sample
- Completed: a review queue service captures pending low-confidence classification items for manual review
- Completed: structured ML audit logging records classification decisions and confidence signals for later review
- Completed: admin ML monitoring endpoints expose evaluation summaries, pending review items, and the recent audit feed
- Completed: the admin dashboard surfaces performance cards, manual review queue actions, recent audit feed, and dataset export controls for trust and governance
- Completed: the reusable generation foundation is implemented as a shared Llama-backed service with typed request/result contracts, structured JSON parsing, and deterministic fallback behavior for invalid output or ML-disabled states
- Completed: the generation template registry and admin prompt endpoint are live, and the generation service resolves the current prompt from the registry before invoking Llama
- Completed: generation quality benchmark validation is in place for structured output prompts, including pass/fail thresholds, confidence checks, and deterministic fallback gating before downstream consumer integration
- Completed: first downstream generation consumer is wired in market-readiness; growth-plan decision saves now generate pathway guidance from the shared contract when no manual message is supplied, with deterministic fallback
- Completed: market-readiness breakdown now requests shared generation for role-fit summary and weak-point explanation with deterministic fallback text when generation is unavailable
- Completed: market-readiness API and UI now expose whether guidance is generated live or rendered from deterministic fallback content to keep candidate guidance explainable and auditable
- In progress: Phase 2 model comparison and inhouse retraining handoff
- Completed: simplified sync flow (fetch -> normalise -> dedupe -> Llama -> create interaction or reject). The legacy parser, review queue, audit, sent-mail and auto-enrich steps are commented out. Gmail is queried inbox-only, excluding Promotions/Social/Forums, up to 500 messages per run, and after a clean run only mail newer than `user_email_settings.last_scan_completed_at` is fetched (Flyway `V20261004_170000`)
- Completed: Llama decides `recruiterRelevant` (fail-closed). A sender Llama rejected is skipped for the rest of the same sync run (in-memory, garbage collected afterwards; nothing stored)
- Completed: interaction persistence is fire-and-forget. Classification runs outside any transaction; each accepted email is saved by a single-thread executor created per sync run, and the sync waits for those saves before deciding the scan watermark so a failed save does not advance it
- Completed: one `InteractionEvent` per email (the earlier one-row-per-additional-intent behaviour is replaced; extra intents are recorded in the event notes as `Also: ...`). Events now store `thread_id`, `gmail_message_id`, `subject` and `message_body` (Flyway `V20261004_190000`)
- Completed: `GET /api/interactions/{interactionId}/threads/{threadId}` reads the full Gmail thread live (recruiter messages and the candidate's replies, not stored) and the interactions page shows it in a PrimeNG timeline
- Completed: live timeline safety hardening under `US-ML10` now treats unsynced thread messages as provisional (`PENDING_CLASSIFICATION`) until sync persists the final `eventType` and `additionalEventTypes`; the UI displays this provisional state as "Queued for classification"
- Completed: thread-first sync. The inbox scan finds the seed messages (oldest first, so an opening email creates its thread before its replies are judged). A second pass (`TrackedThreadMessageFetcher`) then downloads every Gmail thread that already owns an interaction (including threads created in the same run), drops the messages already stored, and sends the rest through the same pipeline in oldest-first order. This is how the user's own replies and later answers from the recruiter or a colleague are ingested, with no separate `in:sent` search, search window or result cap. Threads with no stored event are never fetched. A thread that no longer exists in Gmail is skipped; any other fetch failure is reported in the sync errors and retried on the next sync. Sent mail never creates an interaction: if no interaction owns the thread it is dropped. Messages are stored with `sent_by_user = true` for the user's own mail (Flyway `V20261007_090000`), which the UI uses for direction. Messages not stored yet use internal marker `PENDING_CLASSIFICATION` and are shown as "Queued for classification" in the timeline; unresolved provisional cases are shown as "Not Classified". The old read-time keyword labels are removed
- Completed: inside a tracked thread the model also receives the previous message of the thread (what it labelled and who wrote it) and an "Author: the CANDIDATE" line for the user's own mail, so a short confirmation is read as an answer (`ACKNOWLEDGEMENT`) and not as a new request
- Policy: the classifier prompt currently has no few-shot examples. Any example added later must be invented, never copied or paraphrased from a real mailbox, and evaluation must use a labelled set that was not used to write prompts or rules
- Completed: messages in a thread that is already tracked are trusted as part of the conversation: they skip the "recruiter relevant" and keyword gates and never blacklist the sender, so short follow-ups are no longer rejected. A sanity-check failure no longer blacklists the sender either
- Completed: new categories `INTEREST_CHECK` (they ask whether you are interested) and `ACKNOWLEDGEMENT` (receipt confirmed, e.g. "thanks for sending your CV"). `REPLY` is no longer offered to the model (legacy rows keep it); the fallback in a known thread is `FOLLOW_UP` for inbound mail and `ACKNOWLEDGEMENT` for the user's own mail
- Completed: code-side label checks after the model answers: `CV_REQUEST` needs a CV/resume mention in the newest message (quoted history is ignored); inbound mail cannot be `INTERESTED`/`NOT_INTERESTED` (mapped to `INTEREST_CHECK`/`REJECTION`); an interest question phrase adds `INTEREST_CHECK`; the user's own mail cannot be `INTEREST_CHECK`
- Completed: job spec categories are `JOB_SPEC_TO_BE_SENT` (recruiter will send the spec if needed; not in the email) and `JOB_SPEC_ATTACHED` (spec already sent, attached or written out). They replace `JOB_SPEC_OFFERED`/`JOB_SPEC_SHARED`, whose names the model treated as synonyms; Flyway `V20261006_160000` migrates stored values. Interest semantics are stricter so recruiter prompts like "if you're interested" are not labelled as candidate interest
- Completed: recruiter-company base seeding is fire-and-forget. For recruiter-relevant emails, sender domains are processed asynchronously and passed through `CompanyService` normalization/creation rules to grow the company base without blocking sync
- Completed: `EMAIL_DOMAIN` scan strategy skeleton is active for new user defaults. It first queries Gmail using known recruiter-company domains, then fills remaining slots with the baseline inbox query
- Completed: `SPECIFIC_EMAIL_ADDRESS` scan strategy is implemented as a selectable first-class option for focused testing. The user can configure one or more sender email addresses from the frontend settings, and the strategy applies the same inbox/category/date watermark rules as other strategies
- Policy change to confirm: full body text of recruiter-relevant emails is now stored on the event so it can feed inhouse model training; rejected emails are never stored. This supersedes the "no original email body" line in the policy below
- Completed (`US-ML11`, backend + admin UI): the classification prompt and the event label taxonomy are master data in the database (Flyway `V20261020_130000__add_ml_prompt_taxonomy_master_data.sql`, seeded from `local-llama-email-classification-prompt.txt`, which stays unchanged as reference). Admins edit and publish the classification draft at `/admin/ml/classification/email`; the previous `/admin/ml-prompt` route redirects there. The classifier loads the latest published version once at startup (a restart is needed for a published version to take effect; an invalid stored version stops startup). Labels the model returns that are not in the published list become `UNKNOWN`, are kept for 90 days in `ml_unknown_classification` and are reviewed in the admin UI (`/admin/ml-unknown-review`). See `US-ML11` below
- Completed: extraction prompt/category administration is separate from the classifier taxonomy (`JOB_SPEC` and `OPPORTUNITY_EMAIL`) and from the classification editor. Admin navigation groups it under **Data extraction**, with task-specific pages at `/admin/ml/extraction/job-spec` and `/admin/ml/extraction/opportunity-email`; classification appears separately under **Classification → Email Classification**. Each extraction page has top-level **Prompt text**, **Labels**, **Preview**, and **Versions** tabs. Admins edit drafts, preview the saved draft, inspect immutable version history, view a version, and restore it into the draft before publishing. The job-spec schema, parser, and grounding all use the same startup-loaded category snapshot, and analysis reuse includes its prompt/schema version. Opportunity-email extraction uses its database-seeded admin prompt, enabled supported fields, descriptions, and generated output schema; it no longer reads its prompt from a classpath file at runtime. Published versions require an API restart. New opportunity-email output fields still require DTO and downstream consumer changes.

The work is now split into two clear streams:
1. Core ML extraction boundary (done and validated)
2. Confidence, review, audit, and admin monitoring layer (execution gating, queueing, audit logging, and operational visibility are live; Phase 2 model comparison remains the follow-on work)

Planning split for production-standard execution:
3. Production-readiness gates (SLOs, QA release evidence, go-live blockers, and sign-off checks) are tracked in `docs/PRODUCTION_READINESS.md` and should not be duplicated as implementation stories in ML phase documents

## Privacy And Ingestion Policy

- Default lookback window: the system scans only the last 6 months of mailbox activity unless the user explicitly provides a recruiter email address or domain.
- Older emails are not scanned by default; they require a targeted search for a known recruiter or company sender.
- Raw email content is never treated as the durable record. The system stores only safe, structured metadata and a paraphrased summary of the email intent.
- Persisted fields should include sender, company, recruiter intent, timestamps, confidence score, and a paraphrased summary, not the original email body.
- User consent is required before inbox scanning begins, and the user must be able to disable or revoke access at any time.
- A staged ingestion flow should be used: metadata filtering first, recruiter-likelihood classification second, and full parsing only for likely recruiter emails.
- If the system cannot determine that an email is recruiter-related, it should not ingest or retain the message content.
- User-provided recruiter addresses and labels become part of the feedback loop and can improve future classification accuracy without expanding retention.

## Implementation Order

| Step | Focus | Status |
|------|-------|--------|
| 1 | Define the ML package boundary and adapter contract | Completed |
| 2 | Run Llama locally and validate structured output | Completed with benchmark validation covering structured prompts, pass thresholds, fallback checks, and the local-timeout/hardening gate |
| 3 | Compare Llama against the rule-based parser | In progress (first disagreement observed: Llama `OUTREACH` vs fallback `CV_REQUEST` on a CV-request email); this is tracked separately in US-ML1A |
| 4 | Capture confidence scores and low-confidence review items | Completed |
| 5 | Store disagreement data and audit records for future retraining | In progress |
| 6 | Confirm the Phase 2 handoff data is being collected | Planned |

Note: the low-confidence review queue is now wired into the intake flow and stores pending items for manual triage.

## Architecture Rule

- Do not place ML implementation in the outreach code package.
- Keep outreach focused on interaction tracking and recruiter workflow logic.
- Put ML-specific services, model adapters, training code, evaluation code, and inference orchestration in a separate top-level code package such as `ml`.
- Treat the ML package as the system boundary for all model-related concerns.
- Outreach must consume ML through an interface or adapter, not by embedding model logic directly.
- The first validation provider is Gmail, but inbound email sources must be implemented through a provider-agnostic adapter strategy so other email servers can be added later.

## Phase Strategy

### Phase 1: Llama First

Goal:
- Validate the full AI-assisted flow using Llama before introducing the inhouse model.

Why:
- Llama gives us a production-realistic baseline quickly.
- It lets us prove the user experience, extraction quality, and routing logic before investing in custom training.
- It gives us real labeled behavior to compare against later.

Phase 1 scope:
- Local developer testing with Llama.
- Structured extraction from LinkedIn and recruitment messages.
- Event classification.
- Company and job title extraction.
- Confidence scoring.
- Human review for low-confidence cases.
- Logging and evaluation of model outputs.

| Scope item | User story | Status |
|------------|------------|--------|
| Local developer testing with Llama | US-ML1: Developer Can Run Llama Locally | ✅ |
| Structured extraction from Gmail and other inbound recruitment messages | US-ML2: Model Extracts Structured Recruitment Fields | ☐ |
| Event classification | US-ML3: Model Classifies Events | ☐ |
| Company and job title extraction | US-ML4: Model Extracts Company And Job Title | ☐ |
| Confidence scoring | US-ML5: Model Produces Confidence Scores | ✅ |
| Human review for low-confidence cases | US-ML6: Low-Confidence Output Is Flagged For Review | ✅ |
| Logging and evaluation of model outputs | US-ML7: Model Outputs Are Logged And Evaluated | ✅ |
| Sync-safe live timeline classification | US-ML10: Live Messages Are Marked Pending Until Sync Classification | ✅ |
| Prompt and event taxonomy as admin-managed master data | US-ML11: Canonical Event Taxonomy Is Managed As Master Data | ✅ |

Note: classification audit logging and evaluation summaries are now active in the ML layer for operational review and Phase 2 handoff preparation. US-ML16 is complete, and the public pathway library is now part of the candidate experience rather than remaining a backend-only milestone.


## User Stories

### Epic: Llama First Validation

#### US-ML1: Developer Can Run Llama Locally

Status: ✅

**As a** developer  
**I want to** run Llama locally  
**So that** I can test the AI flow without waiting for production infrastructure

**Notes:**
- Gmail is the first provider used to validate the flow.
- The implementation must be built with a provider-agnostic inbound-email strategy so other mailbox providers can be added later.
- The local request timeout and reliability hardening are now treated as a production-readiness gate, not a blocker to the basic local developer story itself.

**Acceptance Criteria:**
- ✅ Llama can be started in a local dev environment
- ✅ A sample message can be sent through the model and returns structured output
- ✅ The adapter contract is designed to accept more than one inbound email provider
- ✅ The local Llama path is hardened for safe local use and its timeout/concurrency behavior is tracked in production readiness before broader intake trust

**Production readiness gate:**
- The local Llama path must still carry a configured request timeout, bounded concurrency, and retry/fallback safety before it is trusted for production intake. That gate sits in the production-readiness checklist rather than in the core local run story itself.

#### US-ML1A: Broader Comparison Against The Rule-Based Parser

Status: ☐

**As a** developer  
**I want to** compare Llama output against the current rule-based parser across a broader sample set  
**So that** I can validate quality, spot disagreements, and decide whether the model is ready for broader intake use

**Acceptance Criteria:**
- ☐ A representative sample set is selected for comparison against the current rule-based parser
- ☐ The comparison records agreement and disagreement cases for each email
- ☐ High-impact mismatches are reviewed and classified as expected model behavior, parser drift, or prompt/contract issues
- ☐ A representative comparison against the rule-based parser confirms that the classification quality is acceptable for broader intake trust
- ☐ A representative comparison against the rule-based parser confirms that extraction quality is acceptable for broader intake trust
- ☐ The comparison result is used to decide whether the live Llama path is safe to trust for broader intake

#### US-ML2: Model Extracts Structured Recruitment Fields

Status: ☐

**As a** recruiter user  
**I want to** receive structured extraction from inbound recruitment messages  
**So that** the model returns consistent fields for downstream processing

**Acceptance Criteria:**
- Gmail and other inbound recruitment messages produce structured extraction output
- Core fields such as company, job title, and event type are returned in a predictable shape
- Extraction output can be consumed by the rest of the interactions flow without manual cleanup
- The normalized contract is independent of the source provider

#### US-ML3: Model Classifies Events

Status: ✅

**As a** recruiter user  
**I want to** classify interaction events automatically  
**So that** replies, interview invites, CV requests, and outreach are handled consistently

**Notes:**
- This story covers the implemented classification path and the safety rules around it.
- Broader validation against the rule-based parser remains a separate gate under US-ML1A before we trust the model more broadly for intake decisions.

**Acceptance Criteria:**
- ✅ The model returns a clear event classification for supported interaction types
- ✅ Event classification is consistent across repeated inputs within the implemented flow and taxonomy rules
- ✅ Uncertain classifications are flagged rather than forced into the wrong category
- ✅ Primary and additional event types are persisted in the expected structure and used by the interaction pipeline
- ✅ Label validation rules reject unsupported or unsafe outputs and route them to review/unknown handling

#### US-ML4: Model Extracts Company And Job Title

Status: ✅

**As a** recruiter user  
**I want to** extract the company name and job title from the message  
**So that** the interaction can be attached to the correct employer and role

**Notes:**
- This story covers the implemented extraction path and the guardrails around it.
- Broader validation against the rule-based parser remains a separate gate under US-ML1A before we trust the model more broadly for intake decisions.

**Acceptance Criteria:**
- ✅ Company extraction works for LinkedIn and direct recruiter messages
- ✅ Job title extraction works when the title is present in the message
- ✅ Missing company or job title values are left blank rather than guessed
- ✅ Extracted values are consumed by the downstream interaction/company flow without manual cleanup in the implemented path

#### US-ML5: Model Produces Confidence Scores

Status: ✅

**As a** product owner  
**I want to** score model confidence for each prediction  
**So that** low-trust outputs can be handled safely

**Notes:**
- This story covers the implemented confidence-scoring path and the review gate that consumes it.
- Broader validation of model quality against the rule-based parser remains a separate gate under US-ML1A before we trust the model more broadly for intake decisions.

**Acceptance Criteria:**
- ✅ Every prediction includes a confidence score
- ✅ Confidence scoring is available for extraction and classification outputs
- ✅ Confidence values can be used by downstream review logic
- ✅ Low-confidence outputs are routed to manual review rather than auto-acceptance in the implemented path

#### US-ML6: Low-Confidence Output Is Flagged For Review

Status: ✅

**As an** admin  
**I want to** review low-confidence outputs before they are accepted  
**So that** incorrect automation does not affect production data

**Acceptance Criteria:**
- Low-confidence results do not auto-apply without review
- Reviewable items are stored separately from accepted labels
- The review queue can be used later for retraining

#### US-ML7: Model Outputs Are Logged And Evaluated

Status: ✅

**As a** developer  
**I want to** log and evaluate model outputs  
**So that** we can compare results over time and prepare the next phase

**Acceptance Criteria:**
- Prediction and review events are logged for later analysis
- Evaluation results can be reviewed over time
- Disagreement cases are stored for future retraining and Phase 2 handoff

#### US-ML8: Label-Based Mailbox Scanning Strategy

Status: ☐

**As a** recruiter user  
**I want to** scan only messages from a configured mailbox label  
**So that** I can limit ingestion to known recruitment folders

**Acceptance Criteria:**
- A scan strategy can be set to label-based selection
- A label name can be saved in user settings
- The sync pipeline uses only messages matching the configured label when this strategy is implemented

#### US-ML9: Sender-Targeted Mailbox Scanning Strategies

Status: ✅

**As a** recruiter user  
**I want to** scan messages by specific sender email or sender domain  
**So that** I can target ingestion to known recruiter sources

**Notes:**
- This story covers the implemented sender-targeted scan path.
- Broader validation against the rule-based parser remains a separate gate under US-ML1A before we trust the model more broadly for intake decisions.

**Acceptance Criteria:**
- ✅ A scan strategy can be set to specific sender email or sender domain
- ✅ Sender email/domain values can be saved in user settings
- ✅ The sync pipeline uses only messages matching the selected sender criteria when this strategy is enabled
- ✅ The strategy applies the same inbox/date/watermark handling as the other sync strategies in the implemented path

#### US-ML10: Live Messages Are Marked Pending Until Sync Classification

Status: ✅

**As a** recruiter user  
**I want to** see new Gmail thread messages immediately but marked as pending until sync persists classification  
**So that** automation and UI decisions are not made from unsafe fallback labels

**Acceptance Criteria:**
- Live thread messages that are not yet persisted by the sync workflow carry internal marker `PENDING_CLASSIFICATION` and are shown as "Queued for classification"
- The timeline distinguishes persisted classifications from provisional live messages
- Synthetic fallback labels (for example forcing `REPLY` or `OUTREACH`) are not used for unsynced messages
- Automation that depends on intent labels runs only on persisted sync classifications, not provisional live labels
- Once sync persists the message classification, the provisional label is replaced by the persisted `eventType` and `additionalEventTypes`; unresolved provisional cases in the thread view are shown as "Not Classified"

#### US-ML11: Canonical Event Taxonomy Is Managed As Master Data

Status: ✅

**As a** product owner or admin  
**I want to** define the allowed ML event labels in application settings and store them as master data  
**So that** the prompt, validation rules, and downstream parsing logic all derive from the same source of truth and do not drift as labels evolve

**Notes:**
- The canonical labels must be owned by the application, not copied into multiple hard-coded `Set.of(...)` lists or scattered `if/else` compatibility blocks.
- Admin-defined labels should include the canonical event name, optional legacy aliases, and any UI-facing display text needed for settings and debugging.
- The runtime should load the master taxonomy once at startup into an application-scoped catalog, then share it with the prompt builder, the parser, and any validation or normalization logic.
- The prompt must be assembled from the current master data rather than a separate hand-maintained prompt copy.
- This design is intended to eliminate silent drift when a label is renamed, retired, or replaced by a new canonical value.

**Acceptance Criteria:**
- An admin can view and edit the allowed event labels from the settings UI
- The label catalog is persisted in the database and loaded into the application at startup
- The application exposes a single, shared taxonomy registry for canonical labels and alias mappings
- Prompt generation, model validation, and runtime parsing all read from that registry instead of private hard-coded lists
- New or retired labels can be added or removed without changing multiple code paths in unrelated classes
- Unknown labels are rejected explicitly and surfaced for admin review rather than silently accepted into the pipeline
- System behavior remains stable even when the prompt or classification schema changes over time

**Implementation (as built):**

- Tables: `ml_prompt_section`, `ml_prompt_item` (rules and field specs), `ml_label_group`, `ml_event_label` (+ `ml_event_label_alias`) hold the editable **draft**; `ml_prompt_version` holds immutable published versions (snapshot JSON, rendered prompt, SHA-256 hash); `ml_unknown_classification` holds unrecognised results.
- The seed reproduces `local-llama-email-classification-prompt.txt` (7 sections, 6 label groups, 40 labels; label priority = position in the hierarchy list). `MlPromptSeedMigrationTest` renders the seeded data and compares it with the `.txt` (whitespace-insensitive). The `.txt` itself is never read at runtime.
- Text may reference labels with `{{label:NAME}}` tokens; publish fails if a token names a missing or inactive label, if a label has no group or definition, or if names/aliases collide.
- Flow: admin edits draft -> **Publish** validates, renders the prompt and stores version _n_ -> `MlTaxonomyCatalog` loads the latest version once at startup (seeding v1 from the draft if none exists) -> `LocalLlamaEmailClassificationService` uses `catalog.current().prompt()` and `catalog.current().resolve(raw)`. Changes take effect only after a restart; the admin UI shows the running version, the latest published version, "Restart pending" and "Unpublished changes". Older versions can be viewed and copied back into the draft.
- Matching is case-, space- and hyphen-insensitive and accepts active labels and their aliases only. Seeded aliases: `CV_SUBMISSION`, `CV_SUBMITED` -> `CV_SUBMITTED`; `INTERVIEW_ACCEPTED` -> `INTERVIEW_TIME_ACCEPTED`; `JOB_SPEC_SHARED` -> `JOB_SPEC_WRITTEN_IN_MAIL_TEXT`. The name remaps that used to live in `EmailProcessorTransactional` (for example `INTERVIEW_INVITE` -> `INTERVIEW_REQUEST`) were removed; the prompt file is the source of truth.
- `UNKNOWN` is not offered to the model. When the primary label cannot be resolved the event type becomes `UNKNOWN` and `reviewRequired` is set; unresolved additional labels are dropped. Either case is recorded (message text, raw labels, model reason, cause) in `ml_unknown_classification`, deduplicated by message id and deleted automatically after `more.ml.unknown-retention-days` (default 90; purge cron `more.ml.unknown-purge-cron`).
- Unknown capture is asynchronous and best-effort. The classifier only attaches an `UnknownClassificationCapture` to its result; `EmailProcessorTransactional` publishes `UnknownClassificationDetected` (capture + saved interaction event id) and `UnknownClassificationRecorder` handles it `AFTER_COMMIT` on a bounded single-thread executor (the same pattern as `OpportunityExtractionDispatcher`). Only emails that were actually saved are recorded, and each review item links to its interaction event (`interaction_event_id`, part of the `ml_unknown_classification` table in `V20261020_130000`). If the queue is full or recording fails the item is logged and dropped; the classification and the email save are never affected. Losing the odd item is accepted because the data only feeds model improvement.
- Feedback loop for admins: `GET /api/v1/admin/ml/unknown-classifications/summary` returns the unreviewed count. It drives a badge on the admin navigation "Review" item and a banner on the Email Classification page linking to the review list.
- API (role `MO_ADMIN`): `/api/v1/admin/ml/prompt` (draft, status, preview, sections, items, groups, labels, hierarchy, publish, versions, restore-to-draft) and `/api/v1/admin/ml/unknown-classifications` (list by status, change status).
- Admin UI: `Classification → Email Classification` (`/admin/ml/classification/email`: prompt text, labels by group and by hierarchy, preview, versions); `Data extraction` (`/admin/ml/extraction/job-spec` and `/admin/ml/extraction/opportunity-email`: task-specific instructions, categories, drafts and versions); and `Review` (`/admin/ml-unknown-review`: filter by status, message text, raw labels, reason, retention countdown, mark reviewed/dismiss/reopen). The frontend `EventType` enum has `UNKNOWN`, displayed as "Not Classified".
- Adding a label also needs a matching constant in `InteractionEventType` (the enum stays the persisted type) and a deploy; renaming, regrouping, re-ordering, re-wording and retiring labels are admin-only changes. The admin UI tells the admin early: each label response carries `codeSupported`, the Labels tab shows a "Needs code change" tag and a banner while the draft contains such labels, and publish fails with "Label 'X' has no matching event type in the application; a new label needs a code change". The client-facing text deliberately does not name the internal enum (`InteractionEventType`); the validator logs it at WARN server-side. Removing this dependency is tracked in Phase 2 as US-ML26.
- The published prompt is currently written from the candidate's point of view and there is one prompt for all users. A separate recruiter-side prompt (and hybrid mailboxes) is covered by US 1.4a in `RECRUITMENT_PHASE1_PLAN_FOUNDATION.md`, which now describes how it builds on this master data: shared labels, a persona dimension on prompt versions, one catalog snapshot per persona.
- This should be included: local-llama-opportunity-extraction-prompt.txt? missed ? I think we missed it. should we actually have dealBreakers in the prompt? what about disagreement, misalignment?? Let's discuss"(Pending)
- 
#### US-ML12: Reusable Generation Layer For Challenge, Assessment And Growth Guidance

Status: ✅

**As a** product and ML team  
**I want to** build a reusable generation abstraction for growth guidance content  
**So that** candidate-facing features can request structured summaries, challenge recommendations, and assessment content without duplicating prompt or provider logic

**Notes:**
- This is the shared ML foundation that downstream product stories depend on.
- Generation is distinct from extraction and classification: the model consumes trusted structured data and returns governed content with validation and fallback paths.
- The same service contract should support challenge generation, assessment prompts, weak-point explanations, and email drafts.

**Acceptance Criteria:**
- A single ML generation service contract supports provider selection, prompt assembly, structured output, and error handling
- The contract accepts typed inputs from candidate, skill, assessment, and job data rather than raw freeform text only
- Outputs are versioned, traceable, and audited with a request/response record for review
- The generation flow can be reused across multiple product features without feature-specific prompt code
- Failed generation calls fall back to deterministic content or a safe empty-state response without blocking the workflow

#### US-ML13: Prompt Registry And Admin-Published Generation Templates

Status: ✅

**As an** admin or product owner  
**I want to** manage generation prompts and templates through a central registry  
**So that** generation behavior is governed, versioned, and publishable without hard-coded prompt strings in multiple services

**Acceptance Criteria:**
- ✅ Prompt templates for generation are stored in application-managed registry data rather than scattered classpath or service-local strings
- ✅ Each template has a stable version, approval state, and metadata describing intended use (challenge, summary, pathway, email, assessment)
- ✅ Admins can preview, publish, and roll back generation templates without changing downstream code paths
- ✅ Prompt variants can be scoped by persona or use case without breaking the shared contract
- ✅ The registry is separate from extraction and classification prompt management but reuses the same governance and validation principles

#### US-ML14: Validation, Schema Checks, And Fallback Handling

Status: ✅

**As a** system owner  
**I want to** validate generated output before it is shown to users or persisted  
**So that** the app only uses safe, structured, and internally consistent guidance content

**Acceptance Criteria:**
- ✅ Every generation response is schema-validated before being accepted
- ✅ Invalid or incomplete responses are rejected, logged, and routed to a fallback or human review path
- ✅ Fallback content is deterministic and safe when the model is unavailable, returns malformed JSON, or produces unsupported values
- ✅ Confidence or quality signals are captured alongside generated content for troubleshooting and governance
- ✅ Product features can safely depend on the generation contract without catching malformed model output in each UI flow

#### US-ML15: Generation For Role-Fit Summaries And Weak-Point Explanations

Status: ✅

**As a** candidate  
**I want to** see a role-fit summary and an explanation of my weak points  
**So that** I understand my current readiness and the highest-value improvement areas

**Acceptance Criteria:**
- ✅ The generated summary is grounded in verified skills, assessment data, and role-fit signals only
- ✅ Weak-point explanations are framed as guidance, not as fabricated claims or unsupported assertions
- ✅ The output can be rendered in a compact candidate-facing format without exposing raw model prompts or internal metadata
- ✅ The workflow supports a safe fallback when generation is unavailable or returns low-confidence content
- ✅ Generated summaries are reviewable and auditable for future tuning and trust improvements

#### US-ML16: Reusable Career-Pathway Templates And Personalized Sequencing

**Status:** ✅

**As a** candidate or product owner  
**I want to** turn a personalized pathway into a reusable template that others can opt into  
**So that** my own development plan is tailored to my profile while the strongest pathway patterns can be shared back into a governed library for broader reuse

**Notes:**
- The implementation model is now: private candidate pathway -> reviewed and validated generalizable pathway -> public template library -> candidate subscribe/unsubscribe.
- The candidate pathway remains personal and private until it is explicitly promoted.
- The public template library is not a duplicate of a candidate profile; it is a reusable guidance pattern built from validated candidate progress and evidence.
- Candidates can subscribe to a template to adopt it, or unsubscribe later without mutating the original template or losing their personal route.
- The work now focuses on conversion from candidate-specific plan to reusable template, then consumer adoption through subscription management.

**Acceptance Criteria:**
- A candidate-specific pathway is generated from verified strengths, missing skills, current goals, and challenge progress
- The personalized pathway remains private to the candidate until it is intentionally promoted to a reusable public template
- A promoted pathway becomes a reusable template with validation, source provenance, status flags, and traceability back to the original candidate evidence
- The template library supports subscribe/unsubscribe behavior so candidates can opt in or out without altering the shared template itself
- Template adoption remains governed by deterministic validation and fallback behavior when generation is unavailable or malformed
- A subscribed template can still feed sequencing and assessment guidance in a candidate-specific flow without breaking the shared library model
- Promoted content stays explainable and reviewable so it can be governed, improved, and reused with confidence

#### US-ML17: Generation For Draft Email Replies And Outbound Candidate Guidance

Status: ✅

**As a** candidate or recruiter  
**I want to** generate draft email replies and outbound guidance from trusted context  
**So that** I can respond faster without losing tone, accuracy, or approval control

**Acceptance Criteria:**
- ✅ Generated replies are created from structured context and approved content blocks, not from raw mailbox text alone
- ✅ Drafts are clearly labelled as generated and can be reviewed before sending
- ✅ Candidate-facing email guidance reflects safe, truthful, and role-appropriate advice
- ✅ Unsafe or unsupported content is rejected before it reaches the user
- ✅ Generation failures degrade to a neutral template rather than producing misleading or fabricated communication

**Current implementation note:** the shared ML generation contract now supports a reviewable outbound-email payload (`headline`, `summary`, `subject`, `body`, `bullets`, `confidence`, `reviewRequired`) and rejects invalid or incomplete outbound-email output through the deterministic fallback path. The frontend draft flow remains the user-facing review/edit surface, but the backend contract behind it is now complete and validated.

#### US-ML18: Async Generation Review Workflow

Status: Planned as a separate ticket (not part of the current generation-config story)

**As a** candidate, recruiter, or admin user  
**I want to** submit a generation request and receive a draft through an async lifecycle with review, feedback, and approval controls  
**So that** generation can remain fast, auditable, and safe without blocking the user on slow model execution

**Notes:**
- This is a new user story that sits after the generation contract and prompt-registry work is complete.
- It is separate from the current prompt-config ticket because it covers runtime operating behaviour: long-running generation, status tracking, event-driven refresh, and human review.
- If we want to implement this cleanly, it should follow the same service pattern as the job-spec analysis flow: validate request, dedupe/idempotency, persist a pending job record, trigger async work after commit, and return the current state for refresh.
- Generation-specific statuses should cover the runtime lifecycle (`QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`, `REJECTED`, `APPROVED`, `PUBLISHED`) and the review/approval step should be a required gate before final publication.
- The flow should be: generate -> status update -> review draft -> approve/reject/regenerate with feedback -> publish final result.

**Acceptance Criteria:**
- A generation request creates a persisted async job record with a stable `jobId`, request metadata, and a lifecycle status aligned to the generation flow (`QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`, `REJECTED`, `APPROVED`, `PUBLISHED`)
- The service follows the job-spec pattern: request validation, dedupe/idempotency checks, pending record creation, async processing, and refreshable state exposure instead of ad hoc fire-and-forget generation
- The UI shows a generating state immediately and refreshes when the model completes without polling loops
- The user sees the generated draft once it is ready and can approve, reject, edit, or regenerate it
- Feedback from the user is captured and fed back into the next generation request as revision notes or follow-up constraints
- Approved drafts are the only ones that become the final published output; rejected or failed generations remain in a reviewable state instead of being auto-published
- The system records the final review decision and generation metadata for later auditing and fine-tuning

### Story Breakdown Summary: ML Phase 1 Foundation & Follow-On Roadmap

> This summary covers the ML stream from the initial package separation and local Llama validation through the structured-extraction boundary and the confidence/review gating work.
>
> **Status note:** the ML boundary, provider-agnostic adapter contract, normalized inbound contract, structured extraction path, confidence scores, low-confidence review gating, and the evaluation/logging layer are implemented and validated against the deterministic fallback path. Live Llama validation (US-ML1) is still outstanding, so US-ML2 to US-ML5 have not yet been verified against real model output. Phase 2 should wait until that is done.
>
> **New ticket:** US-ML18 is a separate follow-on story for async generation review and approval flow; it is intentionally distinct from the completed generation-config and prompt-registry work in US-ML12 to US-ML17.

## Completion Matrix
| Story | Focus | Phase | Dependencies | Status |
|-------|-------|-------|--------------|--------|
| **US-ML1** | Developer can run Llama locally | Phase 1 | None | ✅ |
| **US-ML1A** | Broader comparison against the rule-based parser | Phase 1 validation gate | US-ML1 | ☐ |
| **US-ML2** | Structured recruitment extraction | Phase 1 | US-ML1 | ☐ |
| **US-ML3** | Event classification | Phase 1 | US-ML1, US-ML2 | ✅ |
| **US-ML4** | Company and job title extraction | Phase 1 | US-ML2 | ✅ |
| **US-ML5** | Confidence scoring | Phase 1 | US-ML2, US-ML3, US-ML4 | ✅ |
| **US-ML6** | Low-confidence review gating | Phase 1 | US-ML5 | ✅ |
| **US-ML7** | Logging and evaluation | Phase 1 | US-ML5, US-ML6 | ✅ |
| **US-ML8** | Label-based mailbox scanning | Phase 1 | US-ML1, US-ML7 | ☐ |
| **US-ML9** | Sender-targeted mailbox scanning | Phase 1 | US-ML1, US-ML7 | ✅ |
| **US-ML10** | Live pending until sync classification | Phase 1 | US-ML3, US-ML5, US-ML6 | ✅ |
| **US-ML11** | Canonical event taxonomy as master data | Phase 1 | US-ML3, US-ML5, US-ML7 | ✅ |
| **US-ML12** | Reusable generation layer for challenge, assessment and growth guidance | ML foundation | US-ML1, US-ML11 | ✅ |
| **US-ML13** | Prompt registry and admin-published generation templates | ML foundation | US-ML12 | ✅ |
| **US-ML14** | Structured generation validation, schema checks and fallback handling | ML foundation | US-ML12, US-ML13 | ✅ |
| **US-ML15** | Generation for role-fit summaries and weak-point explanations | Phase 2 dependent | US-ML12, US-ML14 | ✅ |
| **US-ML16** | Reusable career-pathway templates and personalized sequencing | Phase 2 dependent | US-ML12, US-ML14 | ✅ |
| **US-ML17** | Generation for draft email replies and outbound candidate guidance | Phase 2 dependent | US-ML12, US-ML14 | ✅ |
| **US-ML18** | Async generation review workflow and draft approval lifecycle | Phase 2 dependent | US-ML12, US-ML14, US-ML17 | ☐ |

> Ownership rule: all `US-ML12+` stories belong to the ML backlog and are the reusable infrastructure that product stories depend on. Product stories such as candidate goals, challenge flow, assessment generation and reply drafting consume these ML contracts rather than owning prompt or model logic themselves. US-ML18 is intentionally a separate backlog ticket because the async review lifecycle is a runtime product workflow, not simply a prompt or configuration change.

## Operating Principles

- Prefer deterministic validation around model outputs.
- Accept only schema-valid responses from the model layer.
- Keep a human review path for uncertain or high-impact outputs.
- Use Llama as the initial production-grade AI layer until the inhouse model is ready.
- Do not replace Llama with the inhouse model until evaluation proves the inhouse model is better.

## Data and Model Lifecycle

- Data queues: store candidate inputs, model outputs, accepted labels, and disagreement cases.
- Confidence thresholds: route uncertain predictions to fallback or human review.
- Retraining cadence: retrain the inhouse model in controlled batches, not continuously in production.
- Promotion checklist: validate quality, latency, and stability before promotion.
- Cutover criteria: retire Llama only when the inhouse model meets or exceeds the target metrics consistently.

## Local Development

For developer testing, Llama can be run locally first.

Recommended dev pattern:
- run Llama locally
- verify structured output
- compare against rule-based behavior
- store outputs for evaluation

This allows the team to validate the AI flow before any inhouse model work begins.

## Non-Goals for Phase 1

- Building the inhouse model immediately.
- Training from scratch.
- Moving ML logic into outreach.
- Auto-acting on low-confidence predictions.

## Success Criteria

Phase 1 is successful when:
- Llama works locally for developer testing. (Completed: local dev path is working, hardened, and tracked under production readiness; broader comparison remains in US-ML1A)
- The parsing flow produces stable structured outputs. (Completed)
- The ML package boundary is clear. (Completed)
- The team has a usable evaluation loop. (In progress)
- The data needed for Phase 2 is being captured correctly. (Planned)

Phase 2 is successful when:
- the inhouse model is competitive with Llama
- the inhouse model is measurable against a frozen benchmark
- production routing can prefer the inhouse model safely
- Llama can be retired or kept only as a fallback if needed
