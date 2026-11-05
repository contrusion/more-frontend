---
description: "Scaffold an Angular standalone component and service for a new feature or sub-feature. Use when adding a new UI screen, page, or section to more-frontend."
argument-hint: "Feature path relative to functional-features/ (e.g. recruitment/job-board, admin/reports)"
agent: "agent"
---

Scaffold a new Angular feature at: `more-frontend/src/app/functional-features/$ARGUMENTS`

Derive the component name from the last path segment in PascalCase (e.g. `job-board` → `JobBoardComponent`).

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
