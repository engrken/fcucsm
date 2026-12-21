# CSM Portal Roadmap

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
- [x] Seed a neutral demo organization, a provisional CSM Administration unit, and conventional staff-role definitions without assigning individual users.
- [x] Add a public read-only service catalogue endpoint and page that expose only approved, active, publicly listed services.
- [x] Add an informational staff-role page; protected staff operations remain disabled until authentication is enabled.
- [x] Add a public demonstration workspace and inactive staff sign-in interface; demo records are synthetic and edits are not persisted.
- [x] Add an ISO-aligned quality-management demonstration module covering standards editions, stakeholder needs, processes, objectives, risks, complaints/appeals, audits, corrective action, management review, and document control.

- [x] Add an interactive evidence-traceability demonstration linking synthetic evidence references across service/process, satisfaction, stakeholder, risk, complaint, audit, CAPA, and management-review records.
- [x] Replace institution-specific product branding and sample references with the generic CSM Portal identity; normalize the seeded tenant to Demo Organization.
- [x] Specify the production Quality Evidence data model, tenant/FK integrity, typed relationships, private file-version metadata, access controls, and retention gates in the Quality Evidence Data Design document.
- [x] Add a guided, browser-local organization setup preview for profile, governance ownership, organizational units, service definitions, standards applicability, and readiness validation.
- [x] Extend organizational setup with institution-wide functional areas, college / office / department / center unit types, same-area parent / child hierarchy, and cross-functional service support assignments; keep the preview non-persistent.
- [x] Replace the overview with an advanced interactive dashboard featuring reconciled synthetic KPIs, date/service filters, response trends, SQD0 and SQD1–SQD8 scoring, service comparisons, action follow-up, and quality traceability.
- [x] Specify tenant lifecycle, exact-hostname resolution, domain verification, provisioning, suspension/offboarding, and tenant isolation gates; add a fail-closed hostname resolver helper with unit tests.
- [x] Add pure organization and domain lifecycle transition guards for approval, provisioning, activation, suspension, reactivation, rejection, retry, and retention-controlled archival; keep them disconnected from live routes.
- [x] Add a branded server-created organization scope and require it at the public service repository boundary; keep the provider restricted to the configured demo tenant until verified domain routing is approved.
- [ ] Confirm whether public repository visibility is intentional and confirm institutional source-code ownership.
- [ ] Generate and commit `package-lock.json` using Node.js 26.x.
- [ ] Establish main-branch protection and required checks.
- [ ] Confirm production backup/restore configuration and cost monitoring.

## Phase 1 — Product and governance discovery

- [ ] Confirm internal/external respondent populations and approve the complete service catalogue.
- [ ] Confirm questionnaire, rating scale, language, scoring, and report format.
- [ ] Approve anonymous/confidential/identified modes.
- [x] Establish provisional staff role defaults with CSM Administration as a generic placeholder owner.
- [ ] Approve final role matrix, named staff assignments, and reporting visibility.
- [ ] Complete privacy impact and data-retention review with designated Data Protection Officer or privacy lead.
- [x] Publish a product-level draft Privacy Notice and demo Terms of Use; add respondent just-in-time privacy disclosure and a five-response small-group suppression default for demonstration analytics.
- [ ] Replace draft controller/DPO details with verified adopting-organization information and obtain DPO/legal approval of purposes, lawful basis, privacy notice, group-suppression threshold, and retention schedule before live collection.
- [x] Select the engineering Postgres provider and deployment region.
- [ ] Complete institutional data-residency and processor review for the selected provider.
- [ ] Select staff authentication/SSO approach.

## Phase 2 — Core platform

- [x] Implement initial institution, unit, service, identity-reference, role-assignment, and audit schema migrations.
- [x] Add and unit-test the fail-closed capability/scope policy evaluator; keep it disconnected from routes until the staff identity provider is approved.
- [x] Provide public, non-persistent interface demonstrations for service, CSM questionnaire, measurement-period administration, feedback, reporting, improvement, settings, and respondent flows.
- [x] Consolidate the public CSM response register, measurement-coverage preview, and report analytics on one reconciled synthetic dataset, with period, functional area, organizational unit, service, client-population, and channel filters.
- [x] Bind the public survey preview to a service-specific education questionnaire profile, sample version label, and permitted collection-channel allow-list; clear previous answers when the selected service changes. Live server-side resolution remains a production gate.
- [x] Add ARTA Harmonized CSM and Institutional CSM — Education profiles, on-site/online wording, Citizen’s Charter or institutional service-information context items, SQD0–SQD8, simulated review/approval, and browser-local version snapshots.
- [x] Add SQD0-separate and SQD1–SQD8 pooled positive-response scoring, with N/A exclusion and multiple-mark/unanswered tracking.
- [x] Expand improvement tracking to connect SQD findings, root cause, planned actions, responsible owners, target dates, and evidence-gated effectiveness verification.
- [ ] Implement staff authentication and activate scoped authorization after the identity-provider and role policy decisions are approved.
- [x] Require explicit server-created tenant scope for public service-catalogue reads; keep the current scope provider single-tenant and configuration-bound.
- [x] Add the versioned migration source for organization-domain reservations, globally unique non-revoked hostnames, tenant-safe organization linkage, and custom-domain DNS TXT and platform-subdomain verification state; keep the migration unapplied pending approved isolated validation.
- [ ] Validate and apply the organization-domain migration in an approved isolated database environment, then reconcile the production rollout plan.
- [ ] Connect trusted request-host middleware to exact active/verified domain lookup and the parent-organization lifecycle guard; never fall back to the demo tenant.
- [ ] Implement operator-controlled domain reservation, verification, activation, suspension, and revocation handlers after identity, privacy, and operations approvals; do not expose public self-registration.
- [ ] Implement approved protected organization profile, unit, and service create/update/archive operations after authentication and tenant-onboarding approvals are enabled.
- [ ] Implement production CSM questionnaire governance with approved profile applicability, localized wording, supplementary items, immutable versions, and role-based review.
- [ ] Implement production measurement-period administration, office/service coverage, and transaction-source reconciliation.
- [x] Implement testable one-time invitation lifecycle and server-side opaque-token issuance primitives bound to tenant, service, immutable questionnaire version, profile, and channel; keep endpoint, persistence, delivery, and live capture disabled.
- [x] Define the server-side response-submission coordinator and repository port; validate invitation-bound tenant/service/questionnaire context and respondent payload before an atomic repository operation. Add a concurrency contract test double; keep the database adapter, migration, route, and live capture disabled.
- [ ] Implement the PostgreSQL repository adapter and approved response/invitation schema with atomic redemption + response insertion, unique invitation linkage, tenant-safe constraints, and isolated database concurrency/rollback tests.
- [ ] Implement production respondent capture, one-time token consumption, multiple-mark rejection, and duplicate/replay protection after the repository, privacy, identity, and operational gates are approved.
- [ ] Implement production analytics, exports, access logging, and improvement workflows.
- [ ] Implement the approved organization-scoped evidence register with typed relationships, version history, private-file references, retention controls, and append-oriented audit events after authentication and records governance are approved.
- [ ] Validate the standards crosswalk against organization-controlled copies of ISO 21001:2025 and the applicable ISO 9001 transition edition; record certificate scopes and transition decisions only from approved evidence.

## Phase 3 — Analysis and action

- [x] Add a browser-only Management Review & Evaluation Center summarizing synthetic CSM scores, service coverage, objectives, risks, complaints/appeals, audits, corrective actions, evidence readiness, and draft decisions; add print-to-PDF review records without server-side file storage.
- [x] Add a shared browser-session Management Decision & Corrective Action Follow-up Center with source references, approval lifecycle, ownership, target dates, effectiveness notes, and evidence-gated closure; keep it disconnected from live records and persistence.
- [x] Align quality objectives, risks, complaints / appeals, internal audits, and CAPA findings with shared functional-area, accountable-unit, and supporting-unit assignments; require action proposals to select a source from an existing register and inherit that source's accountability defaults in the browser-only workspace.
- [x] Extend Processes & Providers with an editable browser-only process map linking accountable owners, existing demonstration service references, provider records, KPI targets/review frequency, and related risk references; require evaluation evidence and a scheduled next review before an external/shared provider is marked Acceptable or Conditionally accepted.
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

## Integrated ISO and quality-management support

- CSM Portal includes an illustrative public Quality & ISO workspace. It is a management-system support tool, not a conformity assessment, accreditation, certification, or declaration of compliance.
- ISO 21001:2025 is the educational-organization management-system reference available as an optional education-sector reference. The module focuses on learner, other beneficiary, and staff satisfaction; educational/service processes; accessibility; and EOMS performance and improvement.
- Organizations may also have historical ISO 9001:2015 certification or audit records to preserve. ISO lists that edition as withdrawn and superseded by ISO 9001:2026. Preserve existing 2015 certification and audit history; confirm transition steps and certificate validity with the issuing certification body. ISO/TC 176/SC 2 guidance describes 30 September 2029 as the transition completion date for organizations certified to ISO 9001:2015.
- Do not populate certificate numbers, validity dates, scopes, certification bodies, approved service lists, quality objectives, or audit findings without institution-approved evidence.
- The crosswalk is an indicative clause-family planning aid. Users must consult licensed, current standards and the organization's quality function before treating any control as applicable or complete.

## Public demonstration safety boundary

- `/workspace` and `/survey/demo` are intentionally public, read-only from the server's perspective, and use only in-memory client-side sample state.
- Demo form interactions do not call mutation APIs or write to Neon.
- `/login` is a static inactive sign-in preview. It has no credential submission handler, identity provider, or session creation.
- Do not use the demonstration mode for real organizational business, staff accounts, live survey invitations, actual respondent feedback, or confidential information.
- Live operations require administrator approval, an approved identity provider and role matrix, protected server-side handlers, a completed privacy impact and processor review, an institution-approved privacy notice and retention schedule, appropriate lawful-basis determination, and release review.

## Release rule

Use `main` as the production branch. Bundle verified changes into one production deployment after checks. Do not create routine Preview deployments or additional infrastructure branches unless explicitly approved.

## Evidence traceability prototype

- The public Quality & ISO workspace includes a browser-only evidence-traceability prototype. It demonstrates one evidence reference linked to multiple typed CSM and quality records.
- The prototype stores only synthetic metadata in React state. It has no file upload, API mutation, Neon write, or actual organizational evidence.
- The production design must enforce tenant and role scope, preserve relationship history, avoid direct identifiers on survey evidence, and use approved private object storage only after institutional privacy, retention, and records-management decisions.


## Generic product identity

- The product identity is **CSM Portal — Client Satisfaction Measurement** No specific university, company, agency, or customer is named in the user-facing application.
- The initial tenant row is a neutral **Demo Organization** placeholder. A production customer must replace its name, code, timezone, organizational units, service catalogue, standards applicability, and privacy/records policies through a protected onboarding workflow.
- The repository slug, Vercel project slug, and current deployment hostname remain existing technical identifiers; they are not displayed as the product brand.
- ISO 21001 remains an optional education-organization framework in the quality module. It must not imply that every tenant is an education provider or that any tenant is certified.
