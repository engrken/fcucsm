# FCUCSM Data Model

## Persisted foundation

The following tables are implemented in migrations 0001 and 0002:

| Entity | Purpose | Current rule |
|---|---|---|
| institution | FCU identity and configuration | FCU is the initial institution; timezone defaults to Asia/Manila |
| organizational_unit | College, office, department, centre, or service unit | Hierarchical and institution-scoped; provisional units are explicitly marked |
| service | Service that can be evaluated | Owned by one unit; draft/active/archived; public listing is opt-in |
| role_definition | Named role and capability catalogue | Defines default scope and capabilities; does not grant a user access by itself |
| staff_identity | External identity-provider subject | No local password is stored; provider remains to be selected |
| role_assignment | Person-to-role relationship | Explicit global/institution/unit/service scope, effective dates, and optional home unit |
| audit_event | Security/governance history | Append-oriented actor, action, subject, metadata, and timestamp |
| app_schema_migrations | Applied migration ledger | Versioned schema history |

The Research Office row is marked provisional. No staff account or role assignment has been inserted. The Research Office is the provisional operational home for the institution-wide CSM Administrator role, not an already-authorized account.

## Provisional staff roles

| Role | Default scope | Responsibilities |
|---|---|---|
| Platform Owner | Global | Technical configuration and incident response; no automatic access to respondent answers |
| Institution Administrator | Institution | Institution settings, units, and staff role assignments |
| Research Office / CSM Administrator | Institution | Questionnaires, campaigns, report release, and improvement oversight |
| Unit / Service Coordinator | Unit | Assigned unit/service catalogue and campaign operations |
| Quality / Research Analyst | Unit | Permitted aggregate analysis and approved report exports |
| Auditor / Read-only Reviewer | Institution | Explicitly authorized read-only records, methodology, and audit events |

These are starting defaults, not an approved institutional organization chart. The identity provider, named staff, role assignments, and final scope matrix remain subject to FCU approval. Respondents are not staff identities and do not need staff accounts.

## Public service catalogue

A service becomes visible to respondents only when all of these conditions hold:

- Its institution is active.
- Its owning organizational unit is active.
- Its status is active.
- The public-listing flag is enabled.

The public API and page return only the service code, name, public description, category, and owning unit name. Internal descriptions and completion definitions are not exposed.

## Planned domain entities

| Entity | Purpose | Key design notes |
|---|---|---|
| questionnaire_template | Reusable instrument family | Draft/active/retired lifecycle |
| questionnaire_version | Immutable published instrument | Version, language, scoring definition, approval metadata, snapshot/hash |
| question | Question in a version | Stable key, type, required flag, display order, dimension |
| question_option | Selectable answer | Stable key, label, optional numeric score |
| survey_campaign | Time-bounded survey | Service/unit scope, questionnaire version, dates, status, distribution |
| survey_invitation | One-time access credential | Hash token; recipient contact data kept separate |
| survey_response | Submitted response envelope | Campaign + questionnaire version + timestamps + minimal non-identifying metadata |
| survey_answer | Answer to one question | Typed value; controlled correction workflow |
| improvement_plan | Improvement commitment | Owner, due date, status, linked service/campaign |
| improvement_action | Trackable action item | Responsible unit/person, due date, evidence reference |
| report_snapshot | Reproducible report | Filters, formula/version, generated date, artifact reference |

## Important relationships

- An institution has many units; units may have parent units.
- A unit owns many services.
- A questionnaire template has many versions; a campaign references exactly one approved published version.
- A campaign targets one or more services or a defined service group.
- A response belongs to one campaign and one questionnaire version.
- A response has answers tied to questions in that exact version.
- Improvement plans may reference reports, campaigns, or services.
- Role assignments are institution-, unit-, or service-scoped and must be checked server-side on every protected operation.

## Constraints for future survey migrations

- Unique questionnaire-template/version-number pairs.
- A campaign can publish only an approved, immutable questionnaire version.
- Closed campaigns reject submissions unless an audited exception is granted.
- A response's answers must reference questions in the exact questionnaire version assigned to its campaign.
- Invitation tokens are cryptographic hashes and consumed atomically.
- Institution-owned rows are institution-scoped, even while one institution is enabled.

## Anonymity and invitations

Default: do not store respondent name, student number, employee number, phone number, or email in survey responses or answers.

For an invitation-based anonymous survey:

1. Generate a high-entropy, single-use random token.
2. Store only its hash in the invitation record.
3. Keep recipient contact details in a separate, restricted distribution table/provider if needed.
4. Atomically consume the token and write the response.
5. Do not store invitation ID, recipient ID, email, or token hash on the answer/response records.
6. Keep only minimum non-identifying operational metadata for replay prevention and campaign reconciliation.

Confidential or identified follow-up is a separate, explicitly approved survey mode with its own notice, access rules, purpose, and retention period.

## Reporting model

Preserve raw answer values. Calculate scores using a versioned formula. Reports must show instrument version, period, population/response counts, missing-answer handling, denominator, weighting, and suppression rules. Do not compare unlike questionnaire versions without a documented comparability method.
