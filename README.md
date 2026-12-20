# Client Satisfaction Measurement Portal

**CSM Portal** is an institutional Client Satisfaction Measurement system for organizations.

It supports service catalogues, controlled CSM questionnaire profiles, post-transaction feedback collection, aggregate CSM reporting, and documented service-improvement actions.

> **Public demonstration status:** visitors can explore the sample workspace and respondent survey preview without signing in. Demonstration records are synthetic, browser-local, and not saved. The staff sign-in page is a prepared interface only; it does not accept credentials. Do not use the demo for real organizational operations or respondent data collection.

## Philippine CSM measurement design

See [docs/CSM-MEASUREMENT-MODEL.md](docs/CSM-MEASUREMENT-MODEL.md) for questionnaire profiles, scoring rules, post-service collection, privacy controls, and production gates.

## Current public demonstration

- Landing page: `/`
- Public workspace: `/workspace`
- Sample modules: services, CSM questionnaires, measurement-period administration, feedback responses, SQD reporting, improvement actions, Quality & ISO, and guided Organization Setup
- CSM questionnaire demo: select the ARTA Harmonized CSM reference or Institutional CSM — Education profile, review on-site/online wording, inspect context questions and SQD0–SQD8, simulate review/approval, and inspect browser-local full-wording version snapshots.
- Respondent preview: `/survey/demo`
- Staff sign-in preview: `/login`
- Public service directory: `/services`
- Provisional staff-role reference: `/staff`

All demo module records are illustrative. Buttons and forms update browser-local component state only; refresh the page to reset them. The demo does not call database mutation endpoints, create survey invitations, deliver notifications, or save feedback.

## Sign-in and authorization activation

Staff authentication remains disabled until the administrator approves the institutional identity provider and staff role matrix. The sign-in page does not transmit, store, or validate credentials.

After approval, implementation must include:
1. Institutional identity provider and secure session policy.
2. Final staff roles, capability matrix, scope rules, and account assignments.
3. Server-side authorization for every protected read and write.
4. Audit events for security-sensitive operations.
5. Privacy review, security tests, and release verification.

The public demo is not an authorization boundary for live institutional workflows. Real operational mutations and respondent collection must not be added to these public demo routes.

## Initial product boundaries

- Launch as a generic organization-scoped product that can be configured for an institution, agency, company, or service provider.
- Keep institution and organizational-unit boundaries explicit in the domain model so expansion does not require a redesign.
- Support approved questionnaire profiles, version governance, measurement periods, post-transaction feedback collection, service-level reporting, and improvement tracking with an effectiveness and evidence gate before closure.
- Keep survey respondent identity separate from survey answers by default.
- Preserve raw responses and the questionnaire version used when a response was submitted.
- Do not assume that any sector-specific or government questionnaire applies by default. Add a template only after the organization confirms applicability and approves the instrument.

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
| Authentication | Disabled pending administrator approval |
| Access model | Configurable organization, unit, and service-scoped role registry |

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
   npm test
   npm run lint
   npm run build
   ```

A committed npm lockfile remains a foundation release task. Until it is added, CI and Vercel install from the exact versions and ranges in `package.json`.

## Institution and staff foundations

- The current demo tenant is named Demo Organization, with a provisional CSM Administration unit. These are setup placeholders, not a real customer account.
- The service catalogue supports draft, active, and archived services. Only active services explicitly marked for public listing are returned by the public service API and the `/services` page.
- The `/staff` page describes the provisional role model but does not expose protected staff data or management actions.
- Default roles: Platform Owner, Organization Administrator, CSM Administrator, Unit / Service Coordinator, Quality / Research Analyst, and Auditor / Read-only Reviewer.
- CSM Administration is a generic placeholder unit. Each organization must configure its own organizational structure and staff membership.
- Role definitions do not create staff accounts or assign permissions. No person has been assigned a role by the initial migrations.
- Respondents do not need staff accounts; survey response identity remains separate from answers by default.
- The overview dashboard provides interactive reporting-period and service filters, six synthetic KPI measures, response-volume trends, SQD0 and SQD1–SQD8 scoring, service comparisons, action follow-up, and quality traceability. Its aggregates use synthetic data and must not be treated as actual institutional performance.
- The Organization Setup wizard is a browser-local configuration preview; no organization provisioning, domain activation, staff invitation, or database mutation is performed.
- Tenant lifecycle and exact-hostname resolution rules are documented in docs/TENANT-LIFECYCLE-DESIGN.md. Pure hostname resolution and organization/domain lifecycle policy helpers are unit-tested, but none is connected to request routing, provisioning APIs, or database writes. The public service catalogue now receives a branded, server-loaded active organization scope; the current provider resolves only the configured DEMO tenant and is not a multi-tenant host resolver.
- Public demo includes a Quality & ISO module: standards-edition register, illustrative clause-family crosswalk, interested-party register, process/provider oversight, measurable objectives, risks/opportunities, complaints and appeals, internal audits, nonconformity/CAPA, management review, and controlled-document examples.
- The ISO module is not a compliance declaration. Certificate scopes, validity, certification-body details, official requirements, and transition decisions must be verified and approved by the organization.

## Health endpoints

- `GET /api/health` is a liveness endpoint. It does not require the database.
- `GET /api/health/ready` performs a minimal read-only Postgres query and returns only an overall readiness result. It never returns a connection string, host, or provider error.

## Repository and deployment setup

- The designated source repository is [`engrken/fcucsm`](https://github.com/engrken/fcucsm), using `main` as the production branch.
- GitHub currently reports the repository visibility as **public**. Confirm that this is intentional; switch it to private if the source is not intended to be public.
- The Vercel project is `fcucsm`, connected to `engrken/fcucsm`, with production domain [`https://schoolcsm.vercel.app`](https://schoolcsm.vercel.app).
- Routine Preview deployments are disabled. Verified changes are bundled on `main` for production.


## Data privacy and protection

- The public /privacy page is a product-level draft explaining the current browser-only demonstration and approvals required before live respondent collection. /terms contains evaluation-only public demo terms.
- The CSM public form displays a just-in-time privacy notice and a demo-only acknowledgement. This is not consent for live processing. It does not ask for sex, age, residence region, names, student numbers, employee numbers, or contact details.
- Do not enter real or confidential data in the public demo. Survey answers remain in browser memory only; the form does not write answers to Neon or submit them to a CSM API.
- Reporting suppresses scores and breakdowns for small non-empty groups below a default of five response records. This is a privacy-by-design product default, not a legal threshold. Each organization must approve the threshold and anti-inference controls before live use.
- See docs/DATA-PRIVACY-AND-PROTECTION.md for the processing inventory, lawful-basis and transparency gates, respondent rights, security controls, breach response, retention, and launch checklist.
- Live collection must remain disabled until the adopting organization publishes its verified controller and DPO details, approves purposes and lawful basis, assesses vendors and cross-border processing, and approves the privacy notice, retention schedule, access model, suppression rules, and incident response.
