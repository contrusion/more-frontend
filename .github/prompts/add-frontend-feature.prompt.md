---
description: "Scaffold an Angular standalone component and service for a new feature or sub-feature. Use when adding a new UI screen, page, or section to more-frontend."
argument-hint: "Feature path relative to functional-features/ (e.g. recruitment/job-board, admin/reports)"
agent: "agent"
---

Scaffold a new Angular feature at: `more-frontend/src/app/functional-features/$ARGUMENTS`

Derive the component name from the last path segment in PascalCase (e.g. `job-board` → `JobBoardComponent`).

Decision mode (mandatory):
1. Do not run open-ended discussions.
2. When a decision is needed, present concise options, reasons for each, and one recommended best action.
3. Pause for user decision before executing the branch that depends on that choice.

Scope routing gate (mandatory):
1. When additional required work is discovered during implementation, classify it before proceeding:
   - Release-gate work for the current version (belongs in `more-product-engineering-docs/v_*/Release-Gates/`), or
   - Deferred feature scope for the next version (belongs in `more-product-engineering-docs/v_*/Specs/` as a follow-up story).
2. Record the routing decision in the work summary.
3. Do not leave discovered work unclassified.

Create these files:

1. `xxx.component.ts`
   - `@Component({ standalone: true, ... })`
   - Use `signal()` and `computed()` for local state
   - Inject the feature service (constructor or `inject()`)
   - No `HttpClient` injection — all API calls go through the service

2. `xxx.component.html`
   - Use `@if` / `@for` / `@switch` control flow — not `*ngIf` / `*ngFor`
   - Use Angular Material for layout/forms/navigation
   - Use PrimeNG only if the view is data-heavy (table, chart, data view)
   - Do not mix both libraries for the same element type in one template

3. `xxx.component.css`
   - Component-scoped styles only
   - Use Angular Material theming variables for colours and spacing

4. `xxx.service.ts`
   - `@Injectable({ providedIn: 'root' })`
   - Typed `HttpClient` methods with interfaces matching backend DTOs
   - One method per API endpoint

5. Update the nearest `*.routes.ts` file to add a **lazy-loaded route** pointing to the new component.

Naming rules:
- Class: `XxxComponent`, `XxxService`
- Files: `xxx.component.ts`, `xxx.service.ts`, `xxx.component.html`, `xxx.component.css`
Status marker rules (mandatory):
1. Use symbol-first status markers, not checkbox labels, for story/ticket state:
   - `?` for implemented/completed
   - `?` for in progress/deferred/partial
   - `[ ] Not started` for pending acceptance criteria items
2. Do not write status text in this format: `[x] Implemented (...)`.
3. When updating existing acceptance criteria from completed work, prefer `?` phrasing aligned with surrounding document style.
