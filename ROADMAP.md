# FCUCSM Roadmap

Statuses: `Not started` · `In progress` · `Blocked` · `Done`

## Phase 0 — Project foundation

- [x] Select user-designated repository `engrken/fcucsm` with production branch `main`.
- [x] Commit initial project README.
- [ ] Commit application starter and project governance documentation.
- [ ] Confirm whether public repository visibility is intentional; confirm institutional source-code ownership.
- [ ] Create/confirm the correct FCUCSM Vercel team and project (deferred until requested).
- [ ] Generate and commit npm lockfile using Node.js 26.x.
- [ ] Establish main-branch protection and CI checks.

## Phase 1 — Product and governance discovery

- [ ] Confirm internal/external respondent populations and service catalogue.
- [ ] Confirm questionnaire, rating scale, language, scoring, and report format.
- [ ] Approve anonymous/confidential/identified modes.
- [ ] Approve role matrix and reporting visibility.
- [ ] Complete privacy impact and data-retention review with FCU DPO.
- [ ] Select PostgreSQL provider and deployment region.
- [ ] Select staff authentication/SSO approach.

## Phase 2 — Core platform

- [ ] Implement database schema and migrations.
- [ ] Implement staff authentication and scoped authorization.
- [ ] Implement institution, unit, and service catalogue.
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

Use `main` as the production branch. Bundle verified changes into one production deployment after local checks. Do not create routine preview deployments or additional infrastructure branches unless explicitly approved for FCUCSM.
