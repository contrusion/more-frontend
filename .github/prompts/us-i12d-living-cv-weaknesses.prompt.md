---
description: "Implement the US-I12d Living CV weaknesses and focus areas story in the existing candidate experience. Use this when adding the candidate-only weak-point aggregation section to the Living CV or when extending the matching, service, and state handling for the feature."
argument-hint: "Optional: story context or implementation focus (e.g. frontend, backend contract, empty state, aggregation, tests)"
agent: "agent"
---

Implement the US-I12d story in the existing candidate Living CV flow.

Decision mode (mandatory):
1. Do not run open-ended discussions.
2. When a decision is needed, present concise options, reasons for each, and one recommended best action.
3. Pause for user decision before executing the branch that depends on that choice.

Scope and working assumptions:
- The target feature is the candidate-facing Living CV page: `more-frontend/src/app/functional-features/recruitment/candidate/living-cv/`
- This story is the candidate-only “Weaknesses and focus areas” feature described in `more-product-engineering-docs/v_1.1/Specs/interactions-intelligence-phase-1-spec.md` for US-I12d.
- Use the existing code structure and UX hierarchy instead of creating a new page or a bespoke design system.
- Keep the feature private to the candidate and do not expose recruiter-facing or public Living CV content.
- Prefer deterministic aggregation and matching rules; do not add model-driven gap decisions.

Scope routing gate (mandatory):
1. If additional required work is discovered while implementing US-I12d, classify it before proceeding:
  - Release-gate work for the current version (belongs in `more-product-engineering-docs/v_*/Release-Gates/`), or
  - Deferred feature scope for the next version (belongs in `more-product-engineering-docs/v_*/Specs/` as a follow-up story).
2. Record the routing decision in the implementation summary.
3. Do not leave discovered work unclassified.

Primary implementation target:
- Update the existing `LivingCvComponent` and its template/CSS to add the missing weakness/focus section in the candidate’s Living CV.
- Reuse the established page shell and visual patterns already used by the Living CV and Market Readiness pages rather than inventing a new layout.
- Follow the repo guardrails in:
  - `more-frontend/.github/instructions/frontend.instructions.md`
  - `more-frontend/.github/instructions/ux.instructions.md`
  - `more-product-engineering-docs/Tech-Debt.md`

Implementation requirements:

1. Candidate-only Weaknesses / Focus Areas section
- Add a dedicated section on the Living CV showing two groups:
  - skill gaps
  - deal breakers
- Each entry should display:
  - item name
  - how often it came up
  - last-seen or recency signal
  - severity/impact signal
  - suggested focus action
- Use clear semantic status styling only; do not decorate non-status metadata with arbitrary colours.
- Match the existing Living CV / Market Readiness diagnostic patterns for hierarchy: current status first, then what drives it, then the highest-impact next action.

2. Data contract and service layer
- Keep all API calls behind a service for the feature, not directly from the component.
- Use typed interfaces/models for the response payload.
- If the backend endpoint already exists, consume it through the matching service pattern used by the frontend. If it does not yet exist, add the contract and service model in the existing candidate feature structure, with clear naming and typed DTOs.
- Keep candidate-only visibility and ownership checks in the backend contract when this story is implemented fully.

3. Empty, loading, error and retry states
- Show a guided empty state when there is no interaction data.
- Show inline loading and retry states consistent with the rest of the app.
- Keep the visual language aligned with the existing Living CV and the UX instructions for guided empty states and inline feedback.

4. Dismiss / not relevant behaviour
- If the plan includes a dismiss or “not relevant” control, it must be implemented as a persistent candidate-only state and should not be re-added by later syncs unless the underlying evidence changes.
- Do not add side effects without a clear contract.

5. Privacy and exclusion rules
- Do not expose the section in recruiter views or public Living CV outputs.
- Do not show recruiter/company-side content that is not about the candidate.
- Keep the section private to the candidate and ensure no recruiter-facing DTO or view is polluted with it.

6. UX and code quality
- Use the new Angular control flow syntax (`@if`, `@for`) and signals where appropriate.
- Keep smart/dumb boundaries: keep orchestration in the page/container component and move presentation details to child components only when it genuinely simplifies the UI.
- Prefer existing patterns already in the Living CV feature, `MarketReadinessScoreComponent`, and the surrounding recruitment UI.
- Do not introduce raw hex values or ad-hoc global styles. Use the existing theme tokens in `more-frontend/src/styles.css`.
- Do not add runtime `console.log` statements.
- Do not introduce `any` in application code.
- Do not add broad exception handlers or silent failures.

7. Testing expectations
- Add or update unit tests for the feature-level logic and state handling.
- Test the real behavior, not mock-only assertions.
- Cover:
  - empty state
  - loading state
  - error/retry flow
  - candidate-only visibility assumptions
  - aggregation ranking / deduplication logic if implemented in the frontend presentation layer

Target files to inspect and update first:
- `more-frontend/src/app/functional-features/recruitment/candidate/living-cv/living-cv.component.ts`
- `more-frontend/src/app/functional-features/recruitment/candidate/living-cv/living-cv.component.html`
- `more-frontend/src/app/functional-features/recruitment/candidate/living-cv/living-cv.component.css`
- `more-frontend/src/app/functional-features/recruitment/candidate/services/living-cv.service.ts`
- `more-frontend/src/app/functional-features/recruitment/candidate/models/goal.model.ts`
- `more-product-engineering-docs/v_1.1/Specs/interactions-intelligence-phase-1-spec.md` (source-of-truth story context)

Deliverables:
- A working implementation of the US-I12d feature in the existing Living CV experience.
- Tests that validate the candidate-facing states and the feature’s behavior.
- A final brief summary explaining what was implemented, where it lives, and any remaining follow-up items (for example backend contract gap, data source assumptions, or release validation). 

Important constraints:
- Do not redesign the whole Living CV page.
- Do not add new feature routes unless the story explicitly requires it.
- Do not assume the backend is already complete; use the existing codebase and only add the minimal contract necessary for the front-end implementation.
- Keep the solution aligned with the current repo conventions, rejection of ad-hoc table implementations, and the existing Living CV/Market Readiness UX patterns.
Status marker rules (mandatory):
1. Use symbol-first status markers, not checkbox labels, for story/ticket state:
   - `?` for implemented/completed
   - `?` for in progress/deferred/partial
   - `[ ] Not started` for pending acceptance criteria items
2. Do not write status text in this format: `[x] Implemented (...)`.
3. When updating existing acceptance criteria from completed work, prefer `?` phrasing aligned with surrounding document style.
