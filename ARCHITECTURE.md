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
  ├─ Neon PostgreSQL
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
- Use the pooled `DATABASE_URL` with the Neon HTTP driver for ordinary request/response queries. Use direct connections only for controlled migrations or administration.
- Use explicit transaction boundaries for invitation consumption, response creation, campaign state changes, and audit events.
- Use UTC timestamps in storage and display them in the institution's configured timezone.
- Keep published questionnaire versions immutable.

## Current database connectivity

- `src/lib/db.ts` creates a server-only Neon HTTP client from `DATABASE_URL`.
- `GET /api/health/ready` is a read-only readiness check and intentionally returns no infrastructure detail.
- The project has a Neon PostgreSQL 18 database in AWS Singapore (`aws-ap-southeast-1`), using the default `main` branch and `neondb` database.
- The Data API and Realtime are not enabled. Neon Auth is disabled pending the institutional identity decision.
- Numbered migrations 0001 and 0002 establish the institution, organizational units, services, role definitions, staff identity references, scoped role assignments, and audit events.
- The initial FCU institution and a provisional Research Office unit are seeded. No staff identity or role assignment is seeded.
- The public service API and /services page expose only active services explicitly marked for public listing; internal service notes and staff records are excluded.
- The /staff page is an informational role overview only. Authentication is disabled, and no staff-management mutation is exposed.
- The Data API and Realtime are not enabled. Neon Auth is disabled pending the institutional identity decision.
- Questionnaire, campaign, invitation, response, answer, and improvement tables are intentionally deferred until related institutional and privacy decisions are approved.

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
  lib/
    db.ts
  server/
    auth/
    security/
  shared/
    schemas/
    types/
    ui/
```

The folders are a target structure, not a claim that the modules are already implemented.

## Platform topology

- One Vercel project: `fcucsm`, connected to [`engrken/fcucsm`](https://github.com/engrken/fcucsm).
- Production URL: [`https://fcucsm.vercel.app`](https://fcucsm.vercel.app).
- Source repository: `engrken/fcucsm`.
- One production branch: `main`; routine Preview deployments are disabled.
- Neon project: `fcucsm-db`, AWS Singapore, PostgreSQL 18, default branch `main`.
- Staff authentication, schema migrations, and real data collection remain gated by institutional approval.

## Observability

- Record request correlation IDs and security-relevant audit events.
- Do not log respondent answers, free-text comments, invitation secrets, access tokens, or environment values.
- Track operational metrics without exposing respondent-level content.
- Establish alert thresholds after baseline traffic is known.

## Scaling principles

1. Start with indexed PostgreSQL queries and server-side pagination.
2. Precompute expensive aggregate reports only when query measurements justify them.
3. Add background jobs only when execution time and reliability require them.
4. Do not add Redis, message queues, microservices, or a separate analytics warehouse at foundation stage.
