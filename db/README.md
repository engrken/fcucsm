# Database migrations

- Keep every schema change in a numbered, immutable SQL migration.
- Apply migrations to the intended Neon project and branch using a controlled migration session and the direct (non-pooled) database connection.
- Record each applied migration in the app_schema_migrations table.
- Never use the pooled application DATABASE_URL for schema migration work.
- Never add production respondent records, sample personal data, or speculative questionnaire content to migrations.
- Test changes on an approved isolated environment before applying them to production. Do not create Preview branches or Vercel Preview deployments as a routine workflow.

The initial organization and role foundation is recorded in migrations 0001 and 0002. Migration 0003 normalizes the original seed to a neutral Demo Organization and CSM Administration placeholder. Released migrations are immutable; add a new numbered migration for future changes.

Migration 0004 adds the organization-domain reservation schema and hashed DNS TXT challenge state. It is source-controlled but intentionally unapplied until it is validated in an approved isolated database environment. It creates no domain rows and does not change current host routing.