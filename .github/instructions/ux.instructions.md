---
applyTo: "more-frontend/**"
---

# UX Instructions - More Frontend

## Purpose
Use this file to enforce consistent UX and visual behavior across Angular pages in `more-frontend`.

## Core UX Principles
- Prefer clarity over decoration.
- Keep interfaces compact and scannable.
- Preserve visual consistency between related screens.
- Prioritize continuity of critical controls (filters/actions should remain accessible while scrolling).
- Match existing page language before introducing a new visual treatment.
- Use restrained, purposeful motion to reinforce hierarchy and state changes.
- When valid UX patterns or visual directions conflict, do not guess silently; surface the tradeoff and discuss the decision with the user before committing to one direction.
- Consider looking at already implemented components and their styles when creating new components — avoid duplicating styles or creating conflicting CSS rules.
- keep component such as tables, forms, and modals consistent with existing patterns in the app — don't introduce new styles unless necessary.
- Follow the established design system for UI components to maintain visual consistency across the application.

## Before Building or Changing Any Page (mandatory checklist)
1. Read this file and open the closest sibling page(s) before writing markup or CSS. Reuse their shell, class naming scheme and tokens instead of designing a new look. Reference pages: `/interactions/email-sync`, `/career-development/living-cv`, admin `users/user-list` and `companies/company-list`.
2. Pick the page shell from section 10 and the navigation placement from section 11. A new page is not done until it is reachable from the drawer, its branch side rail and (when relevant) Home Quick Access.
3. Use theme tokens from `more-frontend/src/styles.css` only. Never hard-code hex colours, and never copy styling from an older page that still does.
4. Name the route per section 12.
5. State in the final answer which sibling page you matched. If no sibling fits, surface the question instead of inventing a new look.

## Required Patterns

### 0) Career Page Hero Header
Use on candidate career-development pages that open a section with summary, status, or page-level actions.

Must include:
- Full-width gradient hero anchored to the top of the content area, not an inset gradient card
- Shared corporate header gradient token family from `more-frontend/src/styles.css`
- Rounded bottom corners instead of all-sides card rounding for the hero container
- Separate padded body area below the hero for cards, alerts, and detailed content
- Fluid header spacing and title/subtitle scale using `clamp(...)`

Best fit in this app:
- Living CV
- Market Readiness
- Other sibling candidate career-development landing/detail pages

Rules:
- Do not give one career-development page a unique hero treatment when sibling pages use the standard hero pattern
- Do not place the main hero inside the same padded card grid as the page body
- Page-level actions such as refresh, status, or summary controls should live inside the hero when they describe the whole page state

Reference implementation:
- `more-frontend/src/app/functional-features/recruitment/candidate/living-cv/living-cv.component.html`
- `more-frontend/src/app/functional-features/recruitment/candidate/living-cv/living-cv.component.css`
- `more-frontend/src/app/functional-features/recruitment/candidate/market-readiness/market-readiness-score/market-readiness-score.component.html`
- `more-frontend/src/app/functional-features/recruitment/candidate/market-readiness/market-readiness-score/market-readiness-score.component.css`

### 1) Sticky Enterprise Filter Header
Use on list and feed pages where users filter and scroll through many items.

Must include:
- Sticky header at top of page (`position: sticky; top: 0; z-index` set appropriately)
- Persistent filter area inside the sticky header
- Centered pill-style filter controls when filters are horizontal
- Compact enterprise typography (smaller heading, smaller helper text, tighter spacing)
- Responsive stacking on mobile

Reference implementation:
- `more-frontend/src/app/functional-features/recruitment/candidate/jobs/opportunities/opportunity-feed.component.html`
- `more-frontend/src/app/functional-features/recruitment/candidate/jobs/opportunities/opportunity-feed.component.css`
- `more-frontend/src/app/functional-features/recruitment/recruiter/job-ads/job-ads-list.component.html`
- `more-frontend/src/app/functional-features/recruitment/recruiter/job-ads/job-ads-list.component.css`
- `more-frontend/src/app/functional-features/recruitment/recruiter/candidate-search/candidate-search.component.html`
- `more-frontend/src/app/functional-features/recruitment/recruiter/candidate-search/candidate-search.component.css`

### 2) Compact Data Workspace
Use on dashboard/list pages where information density matters.

Must include:
- Tight vertical spacing rhythm
- Readable but compact typography
- Reduced visual noise in cards (avoid excessive shadows, oversized paddings)
- Consistent alignment for actions and metadata

### 3) Guided Empty State
Use when content can be empty.

Must include:
- Clear empty-state message
- Single next-step action or direction
- Visual hierarchy: icon/title/helper text

### 4) Inline Feedback and Recovery
Use for loading/error/success states.

Must include:
- Non-blocking inline error area
- Retry or recovery action when possible
- Loading and success states that share a consistent visual language

### 5) Progressive Disclosure
Use when a page contains secondary detail, extended explanation, optional metadata, or drill-down content that would otherwise overload the first view.

Must include:
- Show the most decision-relevant information first
- Keep secondary detail collapsed, delayed, or visually de-emphasized until needed
- Use expansion only when it reduces clutter; do not hide essential decision-making content
- Keep expanded states visually anchored so users do not lose context

Best fit in this app:
- Candidate profile and Living CV sections
- Goal details, milestone breakdowns, and recruiter review panels
- Dense admin or recruiter pages with optional metadata

Avoid when:
- The hidden content is required for comparing rows/cards quickly
- The page already has low information density

### 6) Card-Based Layouts
Use when content is naturally grouped into self-contained units that users scan, compare, or open individually.

Must include:
- Clear visual boundary between cards
- Predictable internal hierarchy: title, supporting metadata, actions
- Consistent card spacing and responsive wrapping
- Controlled visual weight; avoid decorative over-styling

Best fit in this app:
- Job opportunity lists
- Candidate summary blocks
- Dashboard metrics and CV summary sections

Rules:
- Use cards to improve scanability, not to decorate plain text unnecessarily
- Keep card treatments neutral when the card content is utility-focused
- Do not mix multiple competing card styles on the same page

### 6b) Container By Information Type
Do not default to cards for every section. Choose the container pattern based on the information behavior.

Use this mapping:
- Summary metrics: cards or compact metric strips
- Analytical breakdowns: section panels with bars/tracks and supporting labels
- Recommended actions: ranked/action list layout (queue-style) with impact signal
- History/audit events: timeline or compact event list
- Progression state: stepper/rail/progress path

Rules:
- A page should not present all major sections with the same repeated card shell when the information behaviors differ
- Prefer differentiated containers that match user tasks (compare, decide, act, review history)
- Keep one visual system, but vary section structure by information type to preserve hierarchy and reduce monotony

Best fit in this app:
- Market Readiness (breakdown, next steps, points history)
- Future assessment and scoring pages

### 7) Accordion Sections
Use for vertically stacked content areas where users review one section at a time and page length would otherwise become heavy.

Must include:
- Clear collapsed and expanded states
- Section titles that remain meaningful without opening the section
- Smooth but restrained expand/collapse behavior
- Preserve keyboard accessibility and focus order

Best fit in this app:
- FAQ/help content
- Detailed candidate or job metadata panels
- Living CV subsections when density becomes too high

Avoid when:
- Users need simultaneous cross-section comparison
- There are only two or three short sections that can remain visible without clutter

### 8) Inline Validation
Use on forms where early feedback prevents preventable submission errors or helps users complete complex profile data faster.

Must include:
- Validation feedback close to the field
- Fast feedback for formatting, required fields, and obvious data issues
- Helpful tone; describe how to fix the issue, not only that it failed
- Do not flash errors prematurely before the user has meaningfully interacted

Best fit in this app:
- Candidate profile and Living CV editing flows
- Recruiter job ad creation/editing
- Authentication and account setup flows

Rules:
- Validate progressively, not aggressively
- Reserve blocking error summaries for submit-time or cross-field failures

### 9) Modal Windows
Use for short, focused tasks that should not break the page context.

Must include:
- Single clear task or decision
- Strong title and obvious close/cancel path
- Focus trap and keyboard accessibility
- Safe handling for destructive or confirmatory actions

Best fit in this app:
- Confirm destructive actions
- Quick edit or review actions
- Contextual approval/shortlist/reject flows when the task is narrow

Avoid when:
- The workflow is long, multi-step, or requires deep page context

### 10) Feature and Admin Page Shell
Use for every routed page, including admin pages. Admin pages follow the Platform Users / Companies shell; candidate career-development pages follow section 0.

Must include:
- A page wrapper with page-scoped fluid tokens (`--xx-header-pad-y`, `--xx-body-pad`, `--xx-title-fs`, ...) defined with `clamp(...)`
- A full-width sticky gradient header (`--color-header-start/mid/end`) with a compact title, one-line subtitle, and page-level status or actions (count pill, status tags, Refresh/Publish buttons) inside it
- A separate padded body below the header; the body never contains the page title
- Centered pill filters/tabs (`filter-pill`, active pill uses the accent gradient built from `--color-accent` / `--color-accent-hover`)
- `state-block` containers for loading, empty and error states, with a guided next step
- Containers with `--color-surface`, `--color-border-subtle`, a soft shadow and rem/clamp sizing; no raw pixel layout values
- Semantic status colours only (`--color-danger-*`, `--color-warning-*`, `--color-success-*`, `--color-info-*`, `--color-neutral-*`); chips and tags are neutral or semantic, never decorative
- A `prefers-reduced-motion` fallback for any animation (spinners, transitions)

Rules:
- Do not use a bare page title (`h1.page-title`) with padded `max-width` content as the whole page; that is the old pattern and must not be reused
- Do not hard-code hex colours, even for dark blocks; use `--color-header-start` with `--color-text-on-dark`
- Outlined buttons placed in the dark header need an on-dark colour override

### 11) Drawer and Side Rail Navigation
Every drawer branch has its own layout component and its own side rail. The rail shows only the pages of the branch the user is in (for example `/interactions/events` shows only the interactions rail, never the Jobs or Career Development items). This applies to candidate, recruiter and admin alike.

Must include:
- Rail items equal to the children of the matching drawer branch, in the same order (rail labels may be shorter than drawer labels)
- One shared definition per branch (see `shared/navigation/admin-nav.ts`, `interactions-nav.ts`) consumed by both the drawer and the rail, so they cannot drift apart
- Single-page branches (for example admin Overview and User Management) have no rail
- Rail styling identical to the sibling layouts (80px dark rail, column icon + label, accent gradient for the active item, hidden while the drawer is open)
- A drawer section is highlighted only for its own pages, never for a broad prefix such as `/admin`

When adding a page:
- Register it in the branch definition (drawer and rail), add Home Quick Access when it is a primary task, and extend the drawer and rail specs
- Badges on rail items use semantic tokens and cap large counts (`99+`)

### 12) Route Naming
- Routes are descriptive kebab-case that match the page title (`ml-unknown-review`, not `ml-unknown`)
- Keep API paths and frontend routes independent; renaming a route must not change the backend contract
- The user needs to compare large amounts of background information while editing

### 10) Breadcrumbs
Use only on deep, hierarchical flows where users can lose orientation moving between nested areas.

Best fit in this app:
- Admin areas with true multi-level hierarchy
- Settings or configuration flows with more than two nested levels

Rules:
- Do not add breadcrumbs to flat dashboard screens or simple recruiter/candidate pages
- Prefer strong page titles and section headers when hierarchy is shallow

App guidance:
- Breadcrumbs are not a default pattern for this app today; use them selectively

### 11) Hamburger Menus
Use only as a mobile navigation compression pattern when primary navigation cannot fit cleanly.

Rules:
- Do not use hamburger menus to hide critical desktop navigation by default
- On desktop, visible navigation is preferred when space allows
- On mobile, ensure the hidden navigation remains easy to discover and clearly labeled

App guidance:
- This pattern may be appropriate only for smaller breakpoints, not as a primary desktop navigation model

### 12) Scanning Patterns
Design list, dashboard, and landing content around real scanning behavior rather than symmetrical decoration.

Rules:
- Use F-pattern thinking for dense recruiter/candidate utility screens: strongest signals at top/left, supporting metadata lower/right
- Use Z-pattern thinking only for marketing-style, promotional, or onboarding surfaces
- Prioritize title, state, action, and next-step visibility before decorative elements

Best fit in this app:
- F-pattern for job lists, candidate tables, CV dashboards, admin data pages
- Z-pattern for light marketing or introductory screens only

### 13) Assessment and Diagnostic Pages
Use on pages that interpret a candidate's current state and guide the next improvement decision.

Must include:
- Present information in this order: current status, explanation of what drives it, then highest-impact next action
- Surface one primary status signal above secondary metrics
- Keep supporting analytics visible, but visually subordinate to the current interpretation and recommended action
- Group metrics by decision value rather than giving every tile equal emphasis

Best fit in this app:
- Market Readiness
- Future candidate assessment or scoring pages

Rules:
- Do not mirror profile-style or identity-style pages when the page's job is diagnostic interpretation
- Avoid hero areas that only introduce the page without surfacing the current state
- Avoid rows of equal-weight stat cards when one or two signals matter more than the rest

Reference implementation:
- `more-frontend/src/app/functional-features/recruitment/candidate/market-readiness/market-readiness-score/market-readiness-score.component.html`
- `more-frontend/src/app/functional-features/recruitment/candidate/market-readiness/market-readiness-score/market-readiness-score.component.css`

### 14) Motion and Animation
Use motion as a functional cue, not decoration.

Must include:
- Subtle page-enter reveal for hero and first-level sections (short fade/translate, staggered by section)
- Smooth state transitions for expand/collapse, loading-to-content, and inline validation feedback
- Hover/focus transitions for actionable controls (buttons, list items, clickable cards) with consistent timing

Rules:
- Keep motion short and restrained on enterprise pages: default duration range `140ms` to `260ms`; avoid long cinematic animations
- Prefer `transform` and `opacity` animations; avoid layout-thrashing properties when possible
- Do not animate too many elements simultaneously; stagger related groups to preserve scanability
- Motion must not block interaction; transitions should feel responsive and skippable by user action
- Respect accessibility: include `prefers-reduced-motion` fallbacks that disable or simplify non-essential animation
- Keep one motion language per page (consistent easing and duration tokens)

Best fit in this app:
- Candidate dashboards and diagnostic pages (Market Readiness, Living CV)
- Recruiter list/detail pages where progressive disclosure is used

Avoid when:
- A transition would delay task completion or obscure status changes
- Repeated animation in polling/auto-refresh contexts causes distraction

Reference implementation guidance:
- Define page-scoped motion tokens in component CSS (for example duration/easing variables)
- Apply motion to section wrappers and interaction surfaces, not every nested text element

## Typography and Scale Rules
- Prefer compact enterprise scale for headers on data-heavy pages.
- Avoid oversized hero text on utility screens.
- Keep labels and helper text small but readable.
- Use consistent letter spacing for uppercase utility labels/buttons.
- Use fluid sizing for key layout and typography on responsive pages to keep visual proportions consistent across laptop and large screens.
- Prefer `clamp(min, viewport-based, max)` for headers, table typography, pill sizes, and key paddings.
- Avoid relying only on fixed `rem`/`px` values for major scale-defining elements on list/table screens.
- On utility and diagnostic pages, use conservative `clamp(...)` ranges so laptop layouts do not feel oversized relative to large desktop screens.

## Fluid Sizing Standard
Apply these standards by default on modernized list/table pages:
- Define page-scoped fluid tokens (CSS custom properties) at the page root (for example header padding, body padding, title font size, subtitle font size, table font size, table header font size).
- Use `clamp(...)` for:
	- Header and container paddings
	- Primary/secondary header typography
	- Filter pill and label sizes
	- Table body/header typography
	- Key state text (loading/error/empty)
- Keep explicit min and max bounds to preserve readability and avoid extreme scaling.
- Use media queries for layout reflow (stacking/alignment), not as the only mechanism for scale.
- Keep mobile overrides minimal and complementary to fluid scale.
- Prefer narrower desktop scale spreads on enterprise utility pages; do not let viewport growth create a noticeably different visual weight between laptop and large desktop.
- When a page starts to feel too large on laptop or too small on wide screens, constrain the content width with an inner max-width wrapper before increasing type or padding ranges.

Reference implementation for fluid scale:
- `more-frontend/src/app/functional-features/recruitment/recruiter/candidate-search/candidate-search.component.css`
- `more-frontend/src/app/functional-features/recruitment/recruiter/job-ads/job-ads-list.component.css`

## Theme Token Rules
- Do not introduce new raw hex colors in component styles unless there is a documented exception.
- Prefer semantic tokens from `more-frontend/src/styles.css` (for example: primary, accent, info, success, warning, danger, neutral, text, border, surface).
- Status colors must map to semantic intent:
	- info: informational progress states
	- success: completed/positive states
	- warning: caution/attention states
	- danger: destructive or failed states
	- neutral: inactive or secondary states
- Keep header gradients and action colors within the corporate blue token family unless explicitly requested.
- If a page needs a new color token, add it centrally in `more-frontend/src/styles.css` first, then consume it in component CSS.
- Do not use purple accents by default. Purple is allowed only when a documented semantic meaning exists in UX docs.
- Do not colorize non-status metadata for decoration (for example: type/level/category chips in tables). Use neutral text treatment unless color communicates a true semantic state.

## Data Table Rules
- Table pages should use compact enterprise table typography by default.
- Keep table header labels small and medium-weight, not heavy bold.
- Keep row title text medium/regular weight to avoid visual noise.
- Reserve strong color emphasis for status and critical actions only.

## Cross-Browser Typography Consistency
- Do not judge compact table typography from a single browser only; validate in both Chrome and Edge when tuning dense enterprise tables.
- For critical table typography, set explicit `font-size`, `font-weight`, and `line-height` on header and body cells instead of relying only on inherited values.
- Prefer stable small-text weights (`400` or `600`) over borderline weights (`500`) for tiny labels when consistency is critical.
- Keep table body and header typography tokens centralized per page and avoid ad-hoc per-column overrides unless semantically required.
- When pages are expected to visually match (for example sibling recruiter/admin tables), compare in the same browser before concluding there is a scale mismatch.

## Default Retrofit Checklist
When modernizing or touching an existing page that does not follow these patterns, apply this checklist by default:
- Add sticky enterprise header treatment on list/feed/data pages where controls are repeatedly used.
- Move frequently used filters/actions into persistent header area.
- Apply compact typography scale (header, helper text, table labels, body text).
- Replace ad-hoc colors with semantic tokens from `more-frontend/src/styles.css`.
- Remove decorative color badges for non-status metadata.
- Keep primary interactive color in corporate blue token family.
- Apply progressive disclosure instead of dumping all secondary detail into the first view.
- Prefer card grouping only where it improves scanning and responsiveness.
- Use inline validation on non-trivial forms.
- Ensure mobile stacking and tap-friendly spacing.
- Add restrained motion for entry, interaction, and state changes with `prefers-reduced-motion` support.
- Validate visuals and diagnostics after edits.

## Interaction Rules
- Primary actions should be obvious; secondary actions should be visually quieter.
- Disabled states must remain clearly distinguishable.
- Hover/focus states should be subtle and consistent.
- Do not move critical controls out of view during normal scroll if they are used repeatedly.

## Mobile Behavior
- Stack header controls vertically under medium/small breakpoints.
- Keep touch targets large enough for taps.
- Preserve filter/action accessibility without horizontal overflow.

## Consistency Rules
- Reuse existing pattern tokens first; do not introduce new ad-hoc visual systems per page.
- If a pattern exists in candidate jobs pages, mirror it in sibling jobs pages before creating a new variant.
- Keep Opportunities and My Applications visually aligned unless a page-specific reason is documented.

## Conflict Resolution Rules
- If two valid UX patterns conflict on the same page, explain the conflict briefly and propose the most relevant options before implementing the final direction.
- If a request could improve one area but weaken consistency with an established sibling page, call that out and ask whether to prioritize local optimization or cross-page consistency.
- If a change improves aesthetics but reduces scanability, density, or workflow speed, prefer the workflow outcome unless the user explicitly chooses the more decorative direction.
- If a page could reasonably follow more than one pattern family (for example dashboard vs data workspace, or always-visible sections vs accordion disclosure), discuss the tradeoff first instead of applying one by default.
- In conflict cases, provide a recommendation, but keep the decision collaborative rather than unilateral.

## Pattern Invocation Phrases
When asked with these phrases, apply the matching pattern set directly:
- "Use sticky enterprise filter-header pattern"
- "Apply compact data workspace"
- "Add guided empty-state pattern"
- "Apply inline feedback and recovery"
- "Apply progressive disclosure"
- "Use card-based layout"
- "Use accordion sections"
- "Add inline validation"
- "Use modal workflow"

## Implementation Notes
- Prefer editing existing component HTML/CSS instead of introducing new shared components unless requested.
- Keep changes minimal and scoped to the page being updated.
- Validate responsive behavior after every UX pattern update.
