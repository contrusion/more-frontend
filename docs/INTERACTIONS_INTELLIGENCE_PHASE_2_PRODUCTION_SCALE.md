# Interactions Intelligence - Phase 2 Production Scale Plan

## 1. Purpose
Define the target architecture and delivery plan for scaling Interactions Intelligence safely into INT and production.

This document is the implementation blueprint after Phase 1 stabilization.

## 2. Target Outcomes
- Candidate intelligence remains actionable, explainable, and stable at high volume.
- Admin testing workflows remain available only where intended by policy.
- Feature controls are runtime-manageable without rebuilds.
- Inference quality and user outcomes are measurable and continuously calibratable.

## 3. Scale Architecture (Best-Standard Target)

## 3.1 Runtime Feature Flag Platform
Current baseline:
- Build-time environment toggles read through FeatureFlagsService.

Production-scale target:
- Runtime flag source (API/config service) loaded at app bootstrap with short-lived cache.
- Flag evaluation service remains the single read path for app code.
- Support role-scoped and segment-scoped evaluations:
  - role (APPLICANT, RECRUITER, MO_ADMIN)
  - environment (LOCAL, INT, PROD)
  - cohort/experiments (optional)

Required capabilities:
- Fail-safe defaults when runtime config unavailable.
- Telemetry for flag fetch failures.
- Exposure logging for critical flags.

## 3.2 Intelligence Decision Engine
Current baseline:
- EventType logic mapped directly in component-level methods.

Production-scale target:
- Dedicated intelligence domain service layer:
  - stage-inference service
  - action-recommendation service
  - risk-detection service
  - narrative-composition service
- Deterministic rules first, ML-assisted ranking optional later.
- Pure functions for testability and replay.

Design requirements:
- Rule priority table versioned and explicit.
- Confidence scoring calibrated from observed outcomes.
- Explainability payload for every recommendation.

## 3.3 Data Model and Contracts
Target contract output per selected thread:
- currentStage
- stageConfidence
- freshnessState
- blockers[]
- recommendedActions[]
- rationale[]
- evidenceEvents[]
- opportunityFacts {
  - roleTitle
  - companyName
  - location
  - workMode (remote/hybrid/office)
  - requiredSkills[]
  - salaryRange
  - visaConstraints
  - noticePeriod
  - interviewDate
  - dealBreakerCount
  }
- computedAt
- modelVersion (or rulesVersion)

Rules:
- Never expose raw internal taxonomy as primary candidate-facing language.
- Keep recruiter agency company separate from actual client company in candidate-facing output.
- Preserve traceability from guidance back to source events for audit/debug.
- Email-derived opportunity facts must be versioned and never inferred from raw preview text alone when structured metadata exists.

## 3.4 Observability and Quality Loop
Must capture:
- Flag exposures and route-level access decisions.
- Stage transitions over time.
- Recommendation acceptance rate.
- User action completion after recommendation.
- False-positive/false-negative review outcomes.

Operational dashboards:
- intelligence correctness drift
- blocked-flow hotspots (compensation/location/process)
- stale-opportunity backlog

## 3.5 Performance and Reliability
Targets:
- Candidate panel first meaningful render <= 1.5s on normal network.
- Intelligence recompute for single thread <= 100ms in client path.
- Rule engine execution deterministic and side-effect free.

Approach:
- Cache derived intelligence per thread with invalidation on new events.
- Progressive rendering: snapshot first, detailed rationale second.
- Graceful fallback UI when intelligence payload fails.

## 3.6 Reply Send Strategy and Provider Abstraction
The production-scale reply flow should remain provider-agnostic. The default v1 approach is to open a prefilled browser or mail-app draft that keeps the reply in the same thread and lets the user review and send from their own mailbox. This avoids granting the platform direct send rights without an explicit consent and security review.

Possible Phase 2 option:
- A direct in-app Gmail send path may be added later behind a generic `EmailDraftProvider` abstraction after the user explicitly approves a `gmail.compose` or `gmail.send` scope.
- This path must keep thread-aware subject generation and reply semantics, must not auto-send without confirmation, and must be gated by secure token handling, provider audit logging, and a clear revoke/consent flow.
- Platform-native actions remain the preferred option for platform-originated conversations where no external mail provider is involved.

## 3.7 Gmail Push Notifications and Real-Time Email Sync
This capability is the production-scale enhancement for inbox responsiveness: instead of relying on login-time or periodic sync, Gmail emits webhook notifications when the user mailbox changes. This reduces delay, reduces redundant polling, and keeps intelligence fresh without forcing a full mailbox scan on every user action.

### Overview
Gmail Push Notifications allow real-time email sync by receiving webhook notifications from Google when new emails arrive, eliminating the need for polling or manual sync triggers.

### Architecture

```text
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│   Gmail     │ ─────>  │  Google Pub/ │ ─────>  │  Your API   │
│   Account   │  Event  │  Sub Topic   │  Webhook│  Endpoint   │
└─────────────┘         └──────────────┘         └─────────────┘
                                                         │
                                                         ▼
                                                  ┌─────────────┐
                                                  │  Trigger    │
                                                  │  Email Sync │
                                                  └─────────────┘
```

### Flow
1. User connects Gmail via OAuth.
2. Backend sends a Gmail `watch()` request for the mailbox.
3. Google monitors the inbox for changes.
4. When a new email arrives, Google publishes a message to Pub/Sub.
5. Pub/Sub calls the configured webhook endpoint.
6. Backend triggers an email sync for that user.
7. Frontend sees new interactions in near real time.

### Implementation Steps

#### 1. Google Cloud Setup
Enable the required APIs:

```bash
gcloud services enable pubsub.googleapis.com
gcloud services enable gmail.googleapis.com
```

Create the Pub/Sub topic:

```bash
gcloud pubsub topics create gmail-notifications
```

Grant Gmail permission to publish:

```bash
gcloud pubsub topics add-iam-policy-binding gmail-notifications \
  --member=serviceAccount:gmail-api-push@system.gserviceaccount.com \
  --role=roles/pubsub.publisher
```

Create the push subscription:

```bash
gcloud pubsub subscriptions create gmail-notifications-sub \
  --topic=gmail-notifications \
  --push-endpoint=https://your-domain.com/api/webhooks/gmail \
  --push-auth-service-account=your-service-account@project.iam.gserviceaccount.com
```

#### 2. Backend Implementation
When a user connects Gmail, start watching the mailbox and persist the watch state:

```java
@Service
public class GmailWatchService {

    private final Gmail gmailClient;

    public WatchResponse startWatching(String userId, String accessToken) throws IOException {
        Gmail gmail = createGmailClient(accessToken);

        WatchRequest watchRequest = new WatchRequest()
            .setTopicName("projects/your-project-id/topics/gmail-notifications")
            .setLabelIds(Collections.singletonList("INBOX"))
            .setLabelFilterAction("include");

        WatchResponse response = gmail.users()
            .watch(userId, watchRequest)
            .execute();

        saveWatchState(userId, response.getHistoryId(), response.getExpiration());
        return response;
    }

    @Scheduled(cron = "0 0 0 */6 * *")
    public void renewAllWatches() {
        List<UserEmailToken> tokens = userEmailTokenRepository.findAll();

        for (UserEmailToken token : tokens) {
            try {
                startWatching(token.getUserId(), token.getAccessToken());
                log.info("Renewed Gmail watch for user: {}", token.getUserId());
            } catch (Exception e) {
                log.error("Failed to renew watch for user: {}", token.getUserId(), e);
            }
        }
    }
}
```

Receive the Pub/Sub webhook and trigger a user sync asynchronously:

```java
@RestController
@RequestMapping("/api/webhooks")
@Slf4j
public class GmailWebhookController {

    private final EmailSyncOrchestrator syncOrchestrator;

    @PostMapping("/gmail")
    public ResponseEntity<Void> handleGmailNotification(@RequestBody PubSubMessage message) {
        try {
            String decodedData = new String(
                Base64.getDecoder().decode(message.getMessage().getData()),
                StandardCharsets.UTF_8
            );

            GmailNotification notification = objectMapper.readValue(decodedData, GmailNotification.class);
            String emailAddress = notification.getEmailAddress();
            Long historyId = notification.getHistoryId();

            UserEmailToken token = userEmailTokenRepository
                .findByEmailAddress(emailAddress)
                .orElseThrow(() -> new RuntimeException("User not found for email: " + emailAddress));

            CompletableFuture.runAsync(() -> {
                try {
                    syncOrchestrator.syncGmailForUser(token.getUserId());
                } catch (Exception e) {
                    log.error("Failed to sync emails for user: {}", token.getUserId(), e);
                }
            });

            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Failed to process Gmail notification", e);
            return ResponseEntity.status(500).build();
        }
    }
}
```

#### 3. Security Configuration
Webhook traffic must be validated as Google-originated traffic, not trusted because the endpoint is public.

```java
@Component
public class PubSubTokenValidator {
    public boolean validatePubSubToken(String authHeader) {
        try {
            String token = authHeader.replace("Bearer ", "");
            GoogleIdToken idToken = GoogleIdToken.parse(new JacksonFactory(), token);
            return idToken.verifyIssuer("accounts.google.com") &&
                   idToken.verifyAudience(Collections.singleton("your-project-id"));
        } catch (Exception e) {
            log.error("Invalid Pub/Sub token", e);
            return false;
        }
    }
}
```

Production endpoint security should use Pub/Sub JWT validation and restricted webhook routing.

#### 4. Database Schema Update
Add watch state tracking to the mailbox token record:

```sql
ALTER TABLE api.user_email_tokens
ADD COLUMN watch_history_id BIGINT,
ADD COLUMN watch_expiration TIMESTAMP WITH TIME ZONE;

CREATE INDEX idx_user_email_tokens_email ON api.user_email_tokens(email_address);
```

### Benefits
- Real-time sync for new email events.
- No polling loop for idle users.
- Reduced Gmail API calls and quota usage.
- Better user experience when intelligence is refreshed quickly.
- Scales cleanly because Google handles the watch lifecycle.

### Challenges and Considerations
#### Watch Expiration
- Gmail watch expires after 7 days.
- Renewal must run on a scheduled background job.
- Renewal failures must be retried safely and monitored.

#### Webhook Endpoint Requirements
- Endpoint must be HTTPS.
- Response must be returned within 10 seconds.
- Duplicate notifications must be tolerated because Google can retry.

#### Local Development and Testing
- Public HTTPS is required for real webhook testing.
- Use ngrok or a staging environment for local validation.
- Mock Pub/Sub notifications for deterministic local testing.

#### Cost
- Pub/Sub costs are low for most workloads.
- Gmail API quota still counts against usage.

#### User Disconnection
- Unwatch on revocation.
- Clean up subscription state for deleted users.

### Fallback Strategy
When push notifications fail, fall back to:
1. sync on login
2. periodic sync every 30-60 minutes while the user remains active
3. manual sync as a user-initiated recovery path

Store the last sync timestamp and trigger source:

```java
enum SyncTrigger {
    LOGIN,
    PUSH_NOTIFICATION,
    PERIODIC,
    MANUAL
}
```

### Implementation Timeline
#### Phase 3A (MVP)
- sync on login
- optional manual sync

#### Phase 3B (Enhancement)
- periodic background sync
- improved error handling

#### Phase 4 (Advanced real-time)
- Gmail push notifications
- Pub/Sub integration
- watch renewal automation
- production HTTPS deployment

### Testing Plan
#### Local Development
```bash
ngrok http 8081

gcloud pubsub subscriptions create gmail-notifications-test \
  --topic=gmail-notifications \
  --push-endpoint=https://abc123.ngrok.io/api/webhooks/gmail
```

#### Simulate Notification
```bash
gcloud pubsub topics publish gmail-notifications \
  --message='{"emailAddress":"test@gmail.com","historyId":12345}'
```

#### Monitor Logs
- Confirm the webhook is received.
- Confirm the sync pipeline triggers for the correct user.
- Confirm duplicate or retry notifications remain safe.

### Production Checklist
- [ ] HTTPS endpoint configured
- [ ] Pub/Sub topic created in production GCP project
- [ ] Service account with proper permissions
- [ ] Push subscription pointing to production API
- [ ] JWT validation enabled
- [ ] Watch renewal scheduled job deployed
- [ ] Monitoring and alerting active
- [ ] Database indexes created
- [ ] Error handling and retry logic tested
- [ ] Load testing with simulated notifications

### References
- Gmail API Push Notifications
- Google Cloud Pub/Sub
- Watch Request Documentation
- Pub/Sub Push Authentication

### Operational Notes
- Watch requests are per user mailbox, not global.
- Each watch has a unique `historyId` and must be tracked.
- Use `historyId` to fetch only new changes.
- Rate-limit webhook endpoints to avoid abuse.
- Log notifications for debugging and audit trail.

Status: Documented as a production enhancement for mailbox freshness and near-real-time intelligence updates.

## 4. Access and Governance Model
- Candidate/Recruiter interactions access remains available across environments unless explicitly toggled.
- Admin interactions access controlled by policy flags and role-scoped guards.
- Navigation visibility must always mirror route guard outcomes.
- Any policy change requires docs update plus test update.

## 5. Delivery Plan

## 5.1 Phase 2A - Architecture Hardening
- Introduce runtime-config capable FeatureFlagsService abstraction.
- Implement intelligence domain services and move logic out of UI components.
- Add typed intelligence response models.

Exit criteria:
- No direct environment feature checks outside flag service.
- Rule-engine unit coverage >= 90% for critical stage/risk logic.

## 5.2 Phase 2B - Calibration and Telemetry
- Add recommendation outcome telemetry.
- Add confidence calibration pipeline and thresholds.
- Add dashboards for recommendation effectiveness and drift.

Exit criteria:
- Confidence bands calibrated against observed outcomes.
- Weekly signal quality report available.

## 5.3 Phase 2C - Controlled Rollout
- Enable runtime flag targeting by role/cohort.
- Progressive rollout with rollback controls.
- Run A/B or staged rollout for candidate guidance variants.

Exit criteria:
- Rollback under 5 minutes via config only.
- No critical regressions during staged rollout windows.

## 6. Testing Strategy at Scale

## 6.1 Rule Engine Tests
- Event-sequence fixtures for all EventType categories.
- Conflict resolution tests for competing signals.
- Regression snapshots for narrative outputs.

## 6.2 Guard and Access Tests
- Role x environment matrix tests for interactions access.
- Navigation visibility parity tests.

## 6.3 E2E and Contract Tests
- Candidate middle-panel rendering from mocked intelligence payload.
- Backward-compatible contract tests for intelligence schema versions.

## 7. Security and Compliance
- No sensitive personal data in telemetry payloads.
- Redact free-text message content from analytics events.
- Keep explainability evidence IDs, not raw message bodies, in logs.

## 8. Pre-Production Go/No-Go Checklist
- Runtime flag source operational in INT.
- Access matrix validated for APPLICANT/RECRUITER/MO_ADMIN.
- Intelligence service latency and error-rate SLOs met.
- Monitoring and alerting active.
- Rollback playbook tested.
- Documentation and runbooks updated.

## 9. Decision Standards (Final)
- Keep Phase 1 deterministic rule-first design as core.
- Add runtime flags before production cutover.
- Keep role-scoped guards as enforcement path.
- Promote only after telemetry-backed calibration.

## 10. Ownership
Primary owners:
- Frontend platform: Feature flags, routing guards, UI integration.
- Intelligence domain: Stage/risk/action engine and calibration.
- Product/UX: Guidance language quality and action clarity.
- DevOps/SRE: Runtime config reliability, observability, and rollout safety.

## 11. Job Spec Intelligence: Deferred Scope
Phase 1 delivers the job spec analysis foundation, profile fit, Gmail attachments and Living CV focus areas (US-I12a to US-I12d in `INTERACTIONS_INTELLIGENCE_PHASE_1.md`). The items below were considered during refinement and deliberately moved here. Story IDs are assigned when an item is scheduled.

| Item | Why deferred | Pull forward when |
|---|---|---|
| LLM-written narrative (gap explanations, interview tips, fit summary) | v1 uses templated text from the deterministic match; a second model call doubles load and failure surface | Candidate feedback shows templated text is too generic, and the model is reliable enough on structured input |
| Alternative model providers (vLLM, OpenAI-compatible server, AWS Bedrock) behind `JobSpecExtractionService` | Local Ollama meets v1; cloud providers need a privacy and cross-border transfer decision | Throughput on Ollama becomes the bottleneck, or the AWS deployment needs managed inference |
| OCR for scanned PDFs and a layout-aware local parser | Scanned and table-heavy specs are rare; hosted parsers send documents to a third party | Unreadable-spec failure rate is material |
| Sandboxed parser worker | v1 relies on content-type checks, size, page and zip limits, timeouts and a separate parse pool | Uploads open to untrusted external parties at volume |
| Circuit breaker around model calls | Timeouts, bounded queue and sweeper cover v1 | Repeated model hangs affect other features |
| Message broker (SQS on AWS) behind `JobSpecAnalysisQueue` | A Postgres queue with `SKIP LOCKED` handles far more than the model can process | Several consumers need the same event, workers become a separate deployment, or queue depth is sustained |
| NER-based redaction (names in prose) | v1 redacts patterns (emails, phones, ID numbers) and stores no document text | Redacted snippets are found to carry names, or document text storage is reconsidered |
| Reuse of derived specs across candidates | Needs a decision on cross-candidate data reuse | Reuse rate and model cost justify it |
| Candidate growth pathways and challenge recommendations from spec gaps | US-I12b already links each gap to an existing Living CV or career-development action; generating pathways is a larger gamification feature | US-I12b is live and gap actions show demand for guided pathways |
| Opportunity readiness scores per target role | Overlaps Market Readiness; needs a shared scoring decision | Market Readiness scoring is extended per role |
| Recruiter demand signals and market intelligence from aggregated derived specs | Needs enough specs and de-identified aggregation (derived facts only, never text) | Spec volume supports meaningful trends |
| Chat over a job spec | Needs text kept for the session, which conflicts with the no-text rule | A concrete need appears and the retention rule is revisited |
| Recruiter spec to selection criteria (US-R7) | Recruiter-side; belongs with the match engine | See `RECRUITMENT_PHASE3_PLAN_MATCH_ENGINE.md` |
