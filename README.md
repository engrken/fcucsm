# FCUCSM

**Filamer Christian University Client Satisfaction Measurement**

FCUCSM is a privacy-first platform foundation for configuring university services, publishing versioned satisfaction questionnaires, collecting client feedback, and turning results into documented service-improvement actions.

> **Foundation status:** the Next.js application and Neon PostgreSQL connection foundation are in place. Staff authentication, institution-approved questionnaires, live survey campaigns, response storage, and institutional policy configuration are not yet enabled. Do not collect real respondent data in this foundation build.

## Initial product boundaries

- Launch as a single-institution platform for Filamer Christian University.
- Keep institution and organizational-unit boundaries explicit in the domain model so expansion does not require a redesign.
- Support configurable questionnaires, versions, survey campaigns, service-level reporting, and improvement tracking.
- Keep survey respondent identity separate from survey answers by default.
- Preserve raw responses and the questionnaire version used when a response was submitted.
- Do not assume that FCU must use a government-specific CSM questionnaire. An ARTA-aligned template can be added only if the University confirms that it is applicable and approves the instrument.

## Technology baseline

| Layer | Baseline |
|---|---|
| Web framework | Next.js 16.5.3 App Router |
| UI | React 19.3.1, TypeScript |
| Runtime | Node.js 26.x |
| Hosting | Vercel |
| Source control | GitHub, `main` as the production branch |
| Database | Neon PostgreSQL 18 through the Vercel Marketplace integration, AWS Singapore region |
| Database driver | `@neondatabase/serverless` over HTTP using the pooled `DATABASE_URL` |
| Authentication | Disabled until FCU's staff identity provider and access model are approved |

## Local setup

1. Install Node.js 26.x and npm.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env.local` and provide `DATABASE_URL` through a secure local environment. Do not commit `.env.local`.
4. Run the development server:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000`.
6. Run checks before proposing a release:

   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```

A committed npm lockfile remains a foundation release task. Until it is added, CI and Vercel install from the exact versions and ranges in `package.json`.

## Health endpoints

- `GET /api/health` is a liveness endpoint. It does not require the database.
- `GET /api/health/ready` performs a minimal read-only Postgres query and returns only an overall readiness result. It never returns a connection string, host, or provider error.

## Repository and deployment setup

- The designated source repository is [`engrken/fcucsm`](https://github.com/engrken/fcucsm), using `main` as the production branch.
- GitHub currently reports the repository visibility as **public**. Confirm that this is intentional; switch it to private if the source is not intended to be public.
- The Vercel project is `fcucsm`, connected to `engrken/fcucsm`, with production domain [`https://fcucsm.vercel.app`](https://fcucsm.vercel.app).
- Routine Preview deployments are disabled. Verified changes are bundled on `main` for production.
- Neon project `fcucsm-db` is provisioned in `aws-ap-southeast-1` (Singapore), PostgreSQL 18. The default production branch is `main`; its database is named `neondb`.
- The Vercel Neon integration supplies the database environment variables. Application code uses only the pooled `DATABASE_URL`; direct connection variables are reserved for controlled migration or administration tasks.
- Neon Auth was provisioned by an integration default but has been disabled. Its empty schema is retained; no sign-in method or public registration flow is active. The Data API and Realtime are also disabled.
- No FCUCSM business tables or respondent records have been created yet. Database migrations must wait for the approved questionnaire, organizational structure, privacy model, identity plan, and retention schedule.
- Never commit secrets, environment files, respondent records, survey exports, or production data.

## Documentation map

- [Product scope](docs/PRODUCT-SCOPE.md)
- [Architecture](ARCHITECTURE.md)
- [Conceptual data model](DATA_MODEL.md)
- [Security baseline](SECURITY.md)
- [Privacy and governance](GOVERNANCE.md)
- [Roadmap](ROADMAP.md)
- [Architecture decisions](docs/decisions/)
- [Release checklist](docs/checklists/RELEASE-CHECKLIST.md)
- [Security review checklist](docs/checklists/SECURITY-REVIEW-CHECKLIST.md)

## Ownership and approval gates

The designated repository currently belongs to the GitHub user account `engrken`, not a confirmed institution-owned GitHub organization. Its current visibility is public. Infrastructure ownership, institutional approval, questionnaire, retention schedule, and staff identity provider must be confirmed before production data is introduced.
