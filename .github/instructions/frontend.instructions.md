---
applyTo: "more-frontend/**"
---

# Frontend — Angular 20

## Folder Structure
```
src/app/
  functional-features/         Feature areas (recruitment/, admin/, home/, interactions/)
    <feature>/
      <sub-feature>/           Scoped components and services
  none-functional-features/
    authentication-and-authorization/
  shared/
    components/                Reusable UI components
    services/                  App-wide shared services
```

## Design Principles
- **Single Responsibility**: each component/service should have one clear responsibility.
- **Open/Closed Principle**: components/services should be open for extension but closed for modification.
- **Dependency Inversion**: depend on abstractions, not concrete implementations.
- Keep to **DRY** (Don't Repeat Yourself) — avoid duplicating logic or UI elements.
- **KISS** (Keep It Simple, Stupid) — avoid over-engineering; prefer simple, clear solutions.
- **YAGNI** (You Aren't Gonna Need It) — don't add functionality until it's necessary.
- Stick to the already established app design patterns and conventions — don't introduce new patterns unless there's a strong justification. 
- Keep theme consistent across the app — don't mix patterns in the same feature or component.
- Look for opportunities to refactor and simplify existing code when adding new features or fixing bugs.
- Consider already implemented features and patterns when adding new features — don't reinvent the wheel.
- Any new or changed page must follow `ux.instructions.md` (mandatory checklist, page shell, drawer + side rail registration, route naming) and match a sibling page before it is considered done.


## Component Rules
- **Standalone components only** — no NgModules unless an existing module is already present.
- Use **Angular signals** for reactive state (`signal()`, `computed()`, `effect()`).
- Use the **new control flow syntax**: `@if`, `@for`, `@switch` — never `*ngIf`, `*ngFor`, `*ngSwitch`.
- Place new components inside the appropriate feature sub-folder, not in `shared/` unless genuinely reusable.
- Keep code in templates to a minimum — prefer moving logic to the component class or a service.
- **Logic Splitting**: components must remain thin and handle UI logic only; delegate all data fetching and business logic to services.
- Use where applicable: **Smart Components (Containers)**: Interact with Angular services, handle data fetching, manage state, and listen to events from child components. They act as the orchestrators.
- Use where applicable: **Dumb Components (Presentational)**: Have no knowledge of where data comes from. They receive data via @Input() or Signals and emit actions via @Output() or EventEmitters. They are highly reusable and easy to test.
- Ensure to vavour reusability and maintainability when creating new components — avoid tightly coupling components to specific features or services.
- Use **Angular Material** or **PrimeNG** components for UI consistency and accessibility. Avoid custom implementations of standard UI elements unless necessary.
- **Accessibility**: ensure all components are accessible, following WCAG guidelines.



## UI Library Usage
- **Angular Material**: layout, dialogs, forms, navigation, buttons.
- **PrimeNG**: data-heavy components (tables, charts, data views, file upload).
- **Rule**: don't use both libraries for the same element type in one view (e.g. don't have a Material table and a PrimeNG table on the same page).

## State Management
- Use Angular signals + services. No NgRx unless already wired.
- Keep component state local via `signal()`; elevate to service only when shared.

## HTTP & API
- All HTTP calls go through a dedicated `XxxService` — never inject `HttpClient` directly in a component.
- Use typed interfaces matching backend DTOs for request/response shapes.
- Services live in the feature's sub-folder or `shared/services/` if cross-feature.
- Ensure Interceptors handle auth tokens, error handling, and logging consistently across the app.
- For error handling, use a global `ErrorHandler` to catch unhandled errors and log them appropriately. Avoid try/catch in components unless necessary for specific logic.
- Avoid handling HTTP errors in individual components — centralize error handling in services and global `ErrorHandler`.
- Avoid silent failures — always provide feedback to the user when an error occurs.
- Use utility functions for common tasks like date formatting, string manipulation, and data transformations. Avoid duplicating logic across components or services.


## Authentication
- `angular-auth-oidc-client` manages OIDC tokens.
- Never read/write tokens in `localStorage` or `sessionStorage` directly.
- Protect routes with `CanActivateFn` guards.

## Forms
- **Reactive forms** (`FormBuilder`, `FormGroup`, `FormControl`) for all multi-field forms.
- Template-driven only for truly trivial single-field cases.
- Always validate at the form level before sending to the service.

## Naming & File Conventions
| Artefact | Class name | File name |
|---|---|---|
| Component | `XxxComponent` | `xxx.component.ts` |
| Service | `XxxService` | `xxx.service.ts` |
| Guard | `xxxGuard` (fn) | `xxx.guard.ts` |
| Pipe | `XxxPipe` | `xxx.pipe.ts` |
| Interface/DTO | `Xxx` | `xxx.model.ts` |

## Routing
- All feature routes are **lazy-loaded**.
- Route definitions live in each feature's own routes file (e.g. `recruitment.routes.ts`).

## Tech Debt Guardrails (Mandatory Until Retired)
- Treat `more-frontend/docs/Tech-Debt.md` as active implementation guidance when building or refactoring frontend code.
- Enterprise list pages (especially admin users, recruiter candidates, recruiter job ads) must align to shared table direction:
  - avoid new page-local table, pagination, and query-state implementations where shared primitives are intended.
  - prefer shared query adapter behavior for page/size/sort/filter contracts.
- Do not add new runtime `console.log` statements in application paths.
- Do not add new runtime `any` usage in application code; prefer strict DTO/model typing.
- Prefer component/service adapters for browser APIs (`window`, `localStorage`, `sessionStorage`) instead of direct usage inside feature components.
- For large components, preserve smart/dumb boundaries: keep containers orchestration-focused and move presentation logic to presentational components.

## Feature Flags & Access Gating
- Centralize UI feature toggles in a shared service (for this project: `FeatureFlagsService`) instead of reading environment flags directly inside components/guards/routes.
- Use **role-scoped guards** when a feature must be disabled for one role but remain available to others.
- Avoid removing entire route trees when only one role should be blocked; keep routes available and enforce access in guard logic.
- Keep navigation visibility rules consistent with route guards (if a role is blocked, hide entry points for that role).
- Treat environment values as configuration inputs and the feature-flag service as the only read path in app code.

## Styling
- Component-scoped CSS in `xxx.component.css`.
- Use Angular Material theming tokens/variables for colours and spacing.
- Avoid hardcoded pixel values — use `rem` or Material spacing scale.
- Component Styles: scope styles to the component using `styleUrls` or `styleUrls`; never pollute global styles with component-specific CSS.
- Consider looking at already implemented components and their styles when creating new components — avoid duplicating styles or creating conflicting CSS rules.
- keep component such as tables, forms, and modals consistent with existing patterns in the app — don't introduce new styles unless necessary.
- Follow the established design system for UI components to maintain visual consistency across the application.

## Testing
- Framework: Jasmine + Karma.
- Unit-test services and pure logic.
- Component tests use `TestBed` for critical UI flows.
- Don't test implementation details; test observable behaviour.
- Ensure coverage is at least 80% for each feature.
- Ensure all new features have unit tests before commit message.
- write unit tests for all components and services, ensuring at least 80% code coverage.


## API URL Configuration
- Environment variables must store API base URLs; never hardcode URLs inside services.

## Security
- Sanitize user-generated HTML using DomSanitizer to prevent Cross-Site Scripting (XSS) attacks.

## Performance & Best Practices
- Change Detection: enforce `changeDetection: ChangeDetectionStrategy.OnPush` on all components to optimize rendering performance.
- Memory Leaks: always unsubscribe from RxJS observables using `takeUntilDestroyed()` or the async pipe in templates.
- Strong Typing: enforce strict typing; ban the use of `any` — always define precise interface or type structures matching the backend DTOs.
- Directives: use custom directives to encapsulate DOM manipulation or reusable element behaviors.
- Routing: use Functional Route Guards for route protection; implement lazy loading for all feature modules/routes.