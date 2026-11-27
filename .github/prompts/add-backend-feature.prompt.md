---
description: "Scaffold a complete Spring Boot feature module — controller, service interface, service impl, repository, entity, DTO, mapper, and exception. Use when adding a new domain concept to more-api."
argument-hint: "Feature name in kebab-case (e.g. job-listing, recruiter-profile)"
agent: "agent"
---

Scaffold a new backend feature module for: **$ARGUMENTS**

Convert the feature name to PascalCase for class names (e.g. `job-listing` → `JobListing`) and to a Java package segment in lowercase without hyphens (e.g. `joblisting`).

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

Create the following files under `more-api/src/main/java/za/co/contrusion/apis/more/<package>/`:

1. `controllers/XxxController.java`
   - `@RestController`, `@RequestMapping("/api/xxx")`
   - Thin — inject `IXxxService`, delegate everything to it
   - Use `@Valid` on `@RequestBody` params
   - All endpoints require authentication (no `permitAll` unless asked)

2. `domain/Xxx.java`
   - JPA `@Entity`, `@Table(name = "xxx")`
   - `@Id @GeneratedValue(strategy = GenerationType.IDENTITY)`

3. `dto/XxxDto.java`
   - Java `record`

4. `services/IXxxService.java`
   - Interface only

5. `services/impl/XxxServiceImpl.java`
   - `@Service`, `@RequiredArgsConstructor` (or constructor injection)
   - Implements `IXxxService`
   - Throws `XxxNotFoundException` for missing entities

6. `repositories/XxxRepository.java`
   - `extends JpaRepository<Xxx, Long>`

7. `mapper/XxxMapper.java`
   - Static or Spring-managed mapper with `toDto(Xxx)` and `toEntity(XxxDto)` methods

8. `exception/XxxNotFoundException.java`
   - Extends `RuntimeException`

Also check [more-api/src/main/resources/db/migration/](../more-api/src/main/resources/db/migration/) and note the next available migration version, but do NOT create the migration file — prompt the user to run `/create-flyway-migration` separately.
Status marker rules (mandatory):
1. Use symbol-first status markers, not checkbox labels, for story/ticket state:
   - `?` for implemented/completed
   - `?` for in progress/deferred/partial
   - `[ ] Not started` for pending acceptance criteria items
2. Do not write status text in this format: `[x] Implemented (...)`.
3. When updating existing acceptance criteria from completed work, prefer `?` phrasing aligned with surrounding document style.
