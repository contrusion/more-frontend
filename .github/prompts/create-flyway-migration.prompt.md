---
description: "Create the next Flyway SQL migration file in more-api. Use when adding or altering database tables, columns, indexes, or constraints."
argument-hint: "Short description in snake_case (e.g. add_recruiter_profile_table, add_status_column_to_jobs)"
agent: "agent"
---

Create a new Flyway migration for: **$ARGUMENTS**

Decision mode (mandatory):
1. Do not run open-ended discussions.
2. When a decision is needed, present concise options, reasons for each, and one recommended best action.
3. Pause for user decision before executing the branch that depends on that choice.

Steps:
1. List the files in [more-api/src/main/resources/db/migration/](../more-api/src/main/resources/db/migration/) to find the current highest version number `V<n>`.
2. Create `more-api/src/main/resources/db/migration/V<n+1>__$ARGUMENTS.sql`.
3. Write the SQL for the migration.

SQL rules:
- Use `snake_case` for all table and column names.
- Include `NOT NULL` where a column must always have a value.
- Add foreign key constraints with `ON DELETE CASCADE` or `ON DELETE SET NULL` as appropriate.
- Use `BIGSERIAL` for auto-increment primary keys (PostgreSQL).
- Wrap the entire script in a transaction where possible.

Hard rules:
- **Never modify or delete an existing migration file** — always create a new one.
- Do not use `DROP TABLE` or `DROP COLUMN` without explicit user confirmation.
Status marker rules (mandatory):
1. Use symbol-first status markers, not checkbox labels, for story/ticket state:
   - `?` for implemented/completed
   - `?` for in progress/deferred/partial
   - `[ ] Not started` for pending acceptance criteria items
2. Do not write status text in this format: `[x] Implemented (...)`.
3. When updating existing acceptance criteria from completed work, prefer `?` phrasing aligned with surrounding document style.
