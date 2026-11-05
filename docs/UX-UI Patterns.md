# UX-UI Patterns

## Governance
- This document is the human-facing UX playbook (examples, naming, and quick commands).
- Enforcement source for Copilot is `.github/instructions/ux.instructions.md`.
- If there is a conflict, follow `.github/instructions/ux.instructions.md` and then update this document to match.

## 1) Sticky Enterprise Filter Header
Use when: list pages with filters where users scroll a lot.

Includes:
- Sticky utility header
- Persistent filter bar
- Enterprise compact typography
- Centered pill filters

- Apply the sticky enterprise filter-header pattern.

## 2) Compact Data Workspace
Use when: dashboard or table-heavy screens where density matters.

Includes:
- Tight vertical rhythm
- Reduced card chrome
- Small but readable labels
- Right-aligned utility actions

Ask phrase:
- Apply the compact data workspace pattern.

## 3) Progressive Disclosure Panels
Use when: forms or filters have advanced options that should not overwhelm users.

Includes:
- Basic options always visible
- Advanced options behind expandable section
- Clear defaults and reset action

Ask phrase:
- Apply progressive disclosure for advanced controls.

## 4) Split Action Toolbar
Use when: pages need primary action plus several secondary actions.

Includes:
- Left side context (title/count)
- Right side actions
- Single emphasized primary button
- Secondary actions as ghost/outlined buttons

Ask phrase:
- Use a split action toolbar with one primary CTA.

## 5) Status-Driven Card System
Use when: cards represent lifecycle states (submitted, reviewed, closed, etc.).

Includes:
- Consistent status badge tokens
- State-based border or accent color
- Readable timestamp + key metadata

Ask phrase:
- Apply status-driven cards with unified badge tokens.

## 6) Empty State with Guided Next Step
Use when: zero-data states need to direct users clearly.

Includes:
- Clear statement of empty state
- One actionable next step
- Optional contextual link

Ask phrase:
- Add guided empty-state pattern with a clear next action.

## 7) Inline Feedback and Recovery
Use when: network failures, validation issues, or retry scenarios exist.

Includes:
- Non-blocking inline error banner
- Retry affordance near failed section
- Success and loading states aligned visually

Ask phrase:
- Apply inline feedback and recovery pattern.

## 8) Mobile-First Action Stacking
Use when: desktop horizontal controls break on smaller screens.

Includes:
- Desktop horizontal layout
- Mobile vertical stacking for actions and filters
- Consistent touch targets

Ask phrase:
- Apply mobile-first action stacking.

## 9) Information Hierarchy Ladder
Use when: cards or rows have many text fields competing for attention.

Includes:
- Strong primary text
- Muted secondary text
- Meta text at smallest readable scale
- Predictable spacing tiers

Ask phrase:
- Apply hierarchy ladder typography and spacing.

## 10) Consistent Interaction Language
Use when: similar controls across pages should behave and look the same.

Includes:
- Shared button sizes and corner radius
- Shared hover/focus/disabled behaviors
- Shared status colors and shadows

Ask phrase:
- Standardize this page to our interaction language pattern.

## 11) Cross-Browser Table Typography Consistency
Use when: dense table pages look different between browsers (for example Chrome vs Edge).

Includes:
- Validate typography in both Chrome and Edge before finalizing size/weight tweaks
- Explicit table header/body `font-size`, `font-weight`, and `line-height` for critical text
- Prefer stable small-text weights (`400` or `600`) for tiny labels
- Keep shared table typography tokens consistent across sibling pages before adding per-column overrides

Ask phrase:
- Apply cross-browser table typography consistency checks.

## 12) Cross-Browser Form and Drawer Typography Consistency (TODO)
Use when: form-heavy surfaces (drawers, dialogs, profile forms) look larger or tighter in one browser.

Includes:
- Validate form spacing and typography in both Chrome and Edge before final UI sign-off
- Use explicit `font-size` and `line-height` for field labels, input text, helper text, and error text on critical forms
- Standardize form-control content height and vertical rhythm for compact drawers and modal forms
- Keep responsive drawer widths and mobile full-width behavior consistent across feature areas

TODO:
- Apply the same cross-browser drawer/form typography normalization currently used on the Profile drawer to other major form surfaces as they are updated.

Ask phrase:
- Apply cross-browser form and drawer typography consistency checks.

## 13) Feature and Admin Page Shell
Use when: building any routed page, admin pages included.

Includes:
- Page wrapper with fluid `clamp()` tokens
- Full-width sticky gradient header with title, one-line subtitle, and page-level status/actions inside it
- Padded body below the header (no page title in the body)
- Centered `filter-pill` filters/tabs, `state-block` loading/empty/error states
- Theme tokens only (no hex), semantic status colours, neutral chips, reduced-motion fallback

Before starting: open the closest sibling (`/interactions/email-sync`, `/career-development/living-cv`, admin `user-list`, `company-list`) and reuse its shell. Admin ML pages (`ml-prompt`, `ml-unknown-review`) are the worked example for admin pages (`ml-prompt-shared.css`).

Ask phrase:
- Use the standard feature page shell, matching <sibling page>.

## 14) Drawer and Side Rail Navigation
Use when: adding or moving a page.

Includes:
- Every drawer branch has its own layout and side rail showing only that branch's pages (admin included)
- Rail items equal the branch's drawer children, from one shared definition (`shared/navigation/admin-nav.ts`, `interactions-nav.ts`)
- Single-page branches (admin Overview, User Management) have no rail
- Drawer sections highlight only for their own pages
- New page checklist: branch definition (drawer + rail), Home Quick Access if primary, specs updated

Admin Platform Operations rail: Companies, Challenges, ML Data, Prompt, Review.

Ask phrase:
- Register this page in the drawer and the branch side rail.

## 15) Route Naming
- Descriptive kebab-case matching the page title (`ml-unknown-review`, not `ml-unknown`).

## 16) Breadcrumb Metadata Convention
Use when: adding or editing any route in `src/app/app.routes.ts`.

Includes:
- Every navigable route segment (non-empty, non-redirect, not `**`) must define `data.breadcrumb`
- Use human-readable labels (for example `User Details`, not `users/:id`)
- Keep parent and child breadcrumb labels aligned to drawer and side rail naming
- For detail pages with dynamic params, define a stable label on the route (`users/:id` -> `User Details`)

Ask phrase:
- Add breadcrumb metadata for this new route.

---

## Recommended Quick Commands
- Use sticky enterprise filter-header.
- Make this a compact data workspace.
- Add progressive disclosure for advanced options.
- Apply status-driven cards.
- Add guided empty-state with next step.

## Common Prompt Shapes
Use these prompt shapes when a request depends on a specific UI surface or interaction state.

### 1) Name the exact surface
Good prompt:
- On `/career-development/goals`, update the always-visible left side rail, not the hamburger drawer.

Why this helps:
- Some pages have more than one navigation surface or repeated controls.
- Naming the exact surface removes ambiguity about where the change belongs.

### 2) Describe the state, not only the page
Good prompt:
- In the always-open career-development side rail, when `Goals` is active, its blue background only covers the label area instead of the full block.

Why this helps:
- Many issues only appear on hover, active, expanded, loading, empty, or mobile states.

### 3) Give a comparison target
Good prompt:
- Make `Goals` match `Living CV` in the always-open side rail: when active, both should have the same full-width blue block treatment.

Why this helps:
- Relative comparison is often clearer than describing a visual issue in isolation.

### 4) Name the component relationship if known
Good prompt:
- These items appear in the same always-open navigation component. `Living CV` looks correct; `Goals`, `Readiness`, and `Challenges` should match that active-state treatment.

Why this helps:
- It signals that the problem is likely consistency within one shared component, not a page-specific redesign.

### 5) Separate similar UI surfaces explicitly
Good prompt:
- Ignore the hamburger menu. I mean the persistent navigation rail that stays visible after entering career development.

Why this helps:
- The app uses both a global drawer and feature-level persistent rails.
- Requests should say which one is in scope.

### 6) Mention whether the issue is structure or styling
Good prompt:
- This is a styling issue, not a routing issue: the active background for `Goals` does not span the same width as `Living CV`.

Why this helps:
- It helps distinguish logic bugs from CSS/layout inconsistencies.

## Best Prompt Formula
When possible, phrase the request like this:

- On `[route]`, in `[exact surface/component]`, when `[state]`, `[item A]` behaves like `[current behavior]`, but it should match `[item B/reference behavior]`.

Example:
- On `/career-development/goals`, in the always-visible career-development side rail, when `Goals` is active, it only highlights around the text. It should match `Living CV`, where the active blue background fills the whole block.