# Architecture — CSM Portal

## Architecture style

Start with a **modular monolith** in one Next.js App Router application. Keep module boundaries clear in code and database design; do not split services or add queues/caches until measured requirements justify them.

## Logical modules

```text
Experience layer
  ├─ Public demonstration workspace (sample data only)
  ├─ Staff sign-in preview (inactive)
  ├─ Respondent survey preview (no transmission)
  └─ Public service directory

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

## Public demonstration boundary

- `/workspace` and `/survey/demo` are public preview routes.
- Sample services, questions, campaigns, responses, metrics, improvement actions, quality-management registers, and evidence relationships are hard-coded illustrative records, not records read from Neon.
- Additions and status changes stay in local React component state and reset on page refresh.
- Demo routes do not call mutation APIs and do not write to the database.
- The sign-in page at `/login` is UI-only, has disabled credential fields and no form submission/session handler.
- No production API should accept anonymous writes. Do not reuse demo state for actual organization records.
- The Quality & ISO demo is a workflow prototype. Its edition register, clause-family crosswalk, KPIs, stakeholders, risks, complaints, audits, CAPA, management reviews, documents, and evidence relationships are not official organization records or proof of certification conformity.
- Evidence traceability interactions remain in local component state. They do not upload files, call mutation APIs, or write to Neon.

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

- `src/lib/db.ts` creates the pooled server-side Neon HTTP client from `DATABASE_URL`.
- `GET /api/health/ready` is a read-only readiness check and intentionally returns no infrastructure detail.
- Neon PostgreSQL 18 is hosted in AWS Singapore (`aws-ap-southeast-1`), default branch `main`, database `neondb`.
- Neon Auth, the Data API, and Realtime remain disabled pending institutional identity and product decisions.
- Numbered migrations 0001 and 0002 establish the institution, organizational units, services, role definitions, staff identity references, scoped role assignments, and audit events.
- A generic demo organization and provisional CSM Administration unit are seeded. No staff identity or role assignment is seeded.
- The public service API returns only active records explicitly marked for public listing; the page remains empty until the organization configures and publishes its service catalogue.
- The public service API resolves the configured DEMO organization from a server-only database query, creates a branded immutable organization scope, and requires that scope in the service repository. The repository also rechecks organization ID, code, and active status in the SQL query. This is a single-tenant provider only; it does not trust request headers or support custom-domain routing.
- The `/staff` page is an informational role overview only. The `/login` page is a static inactive sign-in preview. Authentication and protected staff routes are not active.
- Questionnaire, campaign, invitation, response, answer, and improvement tables remain deferred until the related institutional and privacy decisions are approved.

## Proposed source layout

```text
src/
  app/
    api/health/
    login/
    survey/demo/
    workspace/[[...section]]/
    services/
    staff/
  lib/
    db.ts
  server/
    access-control/
    repositories/
```

The current folder tree also includes the access-control policy evaluator and role registry. Future protected modules remain gated by authentication and approval.

## Platform topology

- One Vercel project: `fcucsm`, connected to [`engrken/fcucsm`](https://github.com/engrken/fcucsm).
- Production URL: [`https://fcucsm.vercel.app`](https://fcucsm.vercel.app).
- One production branch: `main`; routine Preview deployments are disabled.
- Neon project `fcucsm-db`, AWS Singapore, PostgreSQL 18, default branch `main`.
- The staff identity provider, real data collection, and protected administration remain gated by institutional approval.

## Observability and scaling

- Record request correlation IDs and security-relevant audit events.
- Do not log respondent answers, free-text comments, invitation secrets, access tokens, or environment values.
- Track operational metrics without exposing respondent-level content.
- Start with indexed PostgreSQL queries and server-side pagination. Add caches, queues, or separate services only when measured requirements justify them.
