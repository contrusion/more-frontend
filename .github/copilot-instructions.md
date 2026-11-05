# More — GitHub Copilot Instructions

## Project Overview
"More" is a recruitment platform built on:
- **Backend** (`more-api/`): Spring Boot 3.5, Java 17, JPA + PostgreSQL, Keycloak OAuth2/OIDC, Flyway migrations
- **Frontend** (`more-frontend/`): Angular 20, Angular Material + PrimeNG, angular-auth-oidc-client
- **ML** (`Outreach-ML-Model/`): Python scikit-learn email classifier

---

## General Principles
- Prefer simple, direct solutions over abstraction. Don't over-engineer.
- Never add features, comments, docstrings, or error handling beyond what is explicitly asked.
- Security-first: follow OWASP Top 10. Never expose sensitive data, log secrets, or trust user input at boundaries.
- Do not create new files unless necessary — prefer editing existing ones.
- Ensure to add tests for every code added, and making sure that all tests still pass
- Do not use deprecated code
- Always check the flyway scripts before adding a new table, to make sure that you don't add a table that already exists. Or check the database through MCP
- Always check already existing app them. And adhere to it
- When you provide a commit message please us US number. exampe: feature(US-C1)
- Version flywayscripts in this format: Vdate_and_time_action_feature
- Keep the Phase documents updated. everytime you make changes update the relevant docs
- Treat more-frontend/docs/Tech-Debt.md as an active implementation guardrail document:
  - Do not introduce new ad-hoc table/pagination/query implementations on enterprise list pages when shared table primitives are the target pattern.
  - Do not introduce new runtime console logging in production paths.
  - Do not introduce new runtime any usage in application source.
  - Do not introduce new broad catch Exception patterns in backend services/controllers.
  - If a requested implementation conflicts with Tech-Debt guardrails, call out the conflict and propose a compliant path first.
---

## Backend (`more-api/`)

### Package Structure
Every feature module lives under `za.co.contrusion.apis.more.<feature>/` and uses these sub-packages:
```
controllers/       REST controllers (@RestController)
domain/            JPA entities
dto/               Request and response DTOs (POJOs / Java records)
services/          Service interfaces (IXxxService)
services/impl/     Service implementations (@Service)
repositories/      Spring Data JPA repositories
mapper/            MapStruct or manual mappers (XxxMapper)
exception/         Custom exception classes
constants/         Constants and enums (use enums/ sub-package for enums)
enums/             Enums
```

### Conventions
- Java 17: use records for DTOs, sealed classes where appropriate, text blocks, pattern matching.
- Naming: `XxxController`, `IXxxService`, `XxxServiceImpl`, `XxxRepository`, `XxxDto`, `XxxMapper`, `XxxNotFoundException`.
- Controllers are thin — no business logic. Delegate to services.
- Services use interfaces; implementations go in `services/impl/`.
- DTOs are records or plain POJOs — never expose JPA entities directly via REST.
- Mappers convert between entity ↔ DTO. MapStruct preferred; keep manual mappers if already present.
- Validation: use `@Valid` on controller params; annotate DTOs with Jakarta Validation constraints.
- Security: all endpoints require authentication via Keycloak JWT unless explicitly public. Use `@PreAuthorize` or security config roles.
- Exceptions: throw domain-specific exceptions; handle globally via `@ControllerAdvice`.
- Tests: JUnit 5 + Mockito. Unit-test services (mock repos); `@WebMvcTest` + inner `TestSecurityConfig` for controllers; `@DataJpaTest` with `flyway.enabled=false` for custom `@Query` repository methods only — skip standard CRUD and derived query methods. JaCoCo enforces 90% coverage on `mvn verify`. Test method naming: `methodName_WhenCondition_ExpectedBehaviour`.
- Database migrations: Flyway SQL scripts in `src/main/resources/db/migration/`, named `V<n>__Description.sql`.
- ML boundary: keep `za.co.contrusion.apis.more.ml` separate from `outreach` orchestration; source adapters convert provider-specific mail structures into a common `InboundEmailMessage`, and `outreach` consumes the normalized classification result while retaining the legacy parser only as a fallback.

---

## Frontend (`more-frontend/`)

### Folder Structure
```
src/app/
  functional-features/    Feature modules (recruitment/, admin/, home/, interactions/)
    <feature>/
      <sub-feature>/      Components, services scoped to that feature
  none-functional-features/
    authentication-and-authorization/
  shared/
    components/           Reusable UI components
    services/             Shared application-wide services
```

### Conventions
- Angular 20 standalone components (no NgModules unless already present).
- Use Angular signals and the new control flow syntax (`@if`, `@for`, `@switch`) — not `*ngIf`/`*ngFor`.
- UI: Angular Material for layout/forms, PrimeNG for data-heavy components (tables, charts). Don't mix both for the same element type in the same view.
- State: Angular signals + services. No NgRx unless already wired.
- HTTP: use typed `HttpClient` with interfaces matching backend DTOs. All API calls go through a dedicated service; never call `HttpClient` directly from a component.
- Auth: `angular-auth-oidc-client` handles OIDC. Never store tokens in `localStorage` or `sessionStorage` directly.
- Routing: lazy-loaded feature routes. Route guards via `CanActivateFn`.
- Feature flags: use a centralized service (`FeatureFlagsService`) as the only app-level read path for toggles; avoid direct environment flag checks in components, guards, or routes.
- Access gating: for role-specific restrictions, keep routes available and enforce blocking through role-aware guards instead of removing route trees globally.
- Forms: reactive forms (`FormBuilder`, `FormGroup`) for non-trivial forms; template-driven only for trivial single-field inputs.
- Naming: `XxxComponent`, `XxxService`, `XxxGuard`, `XxxPipe`. File names: `xxx.component.ts`, `xxx.service.ts`.
- CSS: component-scoped styles in `xxx.component.css`. Use Angular Material theming variables for colors/spacing — avoid hardcoded pixel values.
- Tests: Jasmine + Karma. Unit-test services and pure logic; component tests with `TestBed` for critical UI flows.

---

## ML (`Outreach-ML-Model/`)

### Conventions
- Python 3; scikit-learn pipelines for all transforms + model steps.
- Serialise models with `joblib` (already the convention: `email_classifier.joblib`, `vectorizer.joblib`).
- Keep data loading, feature engineering, training, and evaluation as separate functions.
- Label categories must match the CSV columns in `Recruitment Emails/`.
- Scripts are standalone (no framework); use `argparse` for any CLI arguments.
- Never commit raw credential files or API keys. Use environment variables.
