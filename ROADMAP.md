# FCUCSM Roadmap

Statuses: `Not started` · `In progress` · `Blocked` · `Done`

## Phase 0 — Project foundation

- [x] Select user-designated repository `engrken/fcucsm` with production branch `main`.
- [x] Commit initial project README, application starter, and project governance documentation.
- [x] Create Vercel project `fcucsm` connected to GitHub repository `engrken/fcucsm`.
- [x] Disable routine Vercel Preview deployments; keep `main` as the production branch.
- [x] Provision Vercel-managed Neon PostgreSQL 18 in AWS Singapore; default branch `main`, database `neondb`.
- [x] Add a server-only Neon HTTP client and database readiness endpoint.
- [x] Disable Neon Auth until the institutional identity provider and role model are approved.
- [x] Add a GitHub Actions verification workflow for pushes to `main`.
- [x] Add institution, organizational-unit, service, staff-identity, role-assignment, and audit tables with numbered SQL migrations.
- [x] Seed the FCU institution, provisional Research Office unit, and conventional staff-role definitions without assigning individual users.
- [x] Add a public read-only service catalogue endpoint and page that expose only approved, active, publicly listed services.
- [x] Add an informational staff-role page; protected staff operations remain disabled until authentication is enabled.
- [ ] Confirm whether public repository visibility is intentional and confirm institutional source-code ownership.
- [ ] Generate and commit `package-lock.json` using Node.js 26.x.
- [ ] Establish main-branch protection and required checks.
- [ ] Confirm production backup/restore configuration and cost monitoring.

## Phase 1 — Product and governance discovery

- [ ] Confirm internal/external respondent populations and approve the complete service catalogue.
- [ ] Confirm questionnaire, rating scale, language, scoring, and report format.
- [ ] Approve anonymous/confidential/identified modes.
- [x] Establish provisional staff role defaults with Research Office as CSM's operational owner.
- [ ] Approve final role matrix, named staff assignments, and reporting visibility.
- [ ] Complete privacy impact and data-retention review with FCU DPO.
- [x] Select the engineering Postgres provider and deployment region.
- [ ] Complete institutional data-residency and processor review for the selected provider.
- [ ] Select staff authentication/SSO approach.

## Phase 2 — Core platform

- [x] Implement initial institution, unit, service, identity-reference, role-assignment, and audit schema migrations.
- [x] Add and unit-test the fail-closed capability/scope policy evaluator; keep it disconnected from routes until the staff identity provider is approved.
- [ ] Implement staff authentication and activate scoped authorization after the identity-provider decision.
- [x] Implement initial institution, unit, and service catalogue data foundation.
- [ ] Implement protected unit and service create/update/archive operations after authentication is enabled.
- [ ] Implement questionnaire builder, versioning, and approval.
- [ ] Implement campaign lifecycle and distribution methods.
- [ ] Implement mobile-first respondent experience.
- [ ] Implement one-time token consumption and duplicate/replay protection.

## Phase 3 — Analysis and action

- [ ] Implement aggregate dashboards and documented scoring formulas.
- [ ] Implement report exports and access logging.
- [ ] Implement free-text moderation/access controls.
- [ ] Implement improvement plans and action tracking.
- [ ] Implement retention and authorized disposal workflows.

## Phase 4 — Hardening and launch readiness

- [ ] Complete security review and role/access tests.
- [ ] Complete privacy review and approve respondent notices.
- [ ] Test backup restoration and incident response.
- [ ] Load-test survey submission and dashboard queries.
- [ ] Complete developer QA during implementation.
- [ ] Schedule formal institutional acceptance testing after the planned implementation is complete.
- [ ] Release to production only after checks and approvals.

## Release rule

Use `main` as the production branch. Bundle verified changes into one production deployment after checks. Do not create routine Preview deployments or additional infrastructure branches unless explicitly approved for FCUCSM.
