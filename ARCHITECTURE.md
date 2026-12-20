# Architecture — FCUCSM

## Architecture style

Start with a **modular monolith** in one Next.js App Router application. Keep module boundaries clear in code and database design; do not split services or add queues/caches until measured requirements justify them.

## Logical modules

```text
Experience layer
  ├─ Respondent survey (public, mobile-first)
  ├─ Staff workspace
  └─ Institution administration

Application layer
  ├─ Institution & organization
  ├─ Service catalogue
  ├─ Questionnaire governance
  ├─ Campaign & distribution
  ├─ Response capture
  ├─ Analytics & exports
  ├─ Improvement actions
  └─ Identity, authorization & audit

Data layer
  ├─ PostgreSQL (provider pending)
  ├─ Append-oriented audit events
  └─ Private object storage (only if approved exports/attachments require it)

Platform
  ├─ GitHub: source, issues, reviews, CI
  └─ Vercel: production hosting, environment configuration, deployment logs
```

## Application conventions

- Server Components by default; use Client Components only for interactive controls.
- Put business rules in domain/application modules, not directly in page components.
- Use route handlers for external HTTP endpoints and server actions only for authenticated, CSRF-safe form mutations.
- Validate all inbound data at the boundary with a schema validator before invoking domain logic.
- Enforce authorization on the server for every protected read and write. Hiding a button is not authorization.
- Keep database access server-only. Never expose database credentials or privileged service keys to browser code.
- Use explicit transaction boundaries for invitation consumption, response creation, campaign state changes, and audit events.
- Use UTC timestamps in storage and display them in the institution's configured timezone.
- Keep published questionnaire versions immutable.

## Proposed source layout

```text
src/
  app/
    (public)/survey/[token]/
    (workspace)/
    api/health/
  features/
    institution/
    organization/
    services/
    questionnaires/
    campaigns/
    responses/
    analytics/
    improvement-plans/
    access-control/
    audit/
  server/
    auth/
    db/
    security/
  shared/
    schemas/
    types/
    ui/
```

The folders are a target structure, not a claim that the modules are already implemented.

## Platform topology

- One Vercel project: `fcucsm` (to be created after the correct owner/team is confirmed).
- Source repository: `engrken/fcucsm`.
- One production branch: `main`.
- No database or authentication integration is provisioned in this foundation.
- Add preview environments only when explicitly approved.

## Database direction

PostgreSQL is the preferred relational store. A Vercel-connected Neon database is a candidate, but provider, project, branch, and database remain unselected. Confirm ownership, region/data residency, backup/restore, pricing, connection pooling, and access-control requirements first.

## Observability

- Record request correlation IDs and security-relevant audit events.
- Do not log respondent answers, free-text comments, invitation secrets, access tokens, or environment values.
- Track operational metrics without exposing respondent-level content.
- Establish alert thresholds after baseline traffic is known.

## Scaling principles

1. Start with indexed PostgreSQL queries and server-side pagination.
2. Precompute expensive aggregate reports only when query measurements justify it.
3. Add background jobs only when execution time and reliability require them.
4. Do not add Redis, message queues, microservices, or a separate analytics warehouse at foundation stage.
