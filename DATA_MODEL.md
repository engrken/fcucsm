# Conceptual Data Model — FCUCSM

This is a domain blueprint, not a finalized SQL schema. Confirm the questionnaire, reporting methodology, and privacy model before migrations are written.

## Core entities

| Entity | Purpose | Key design notes |
|---|---|---|
| `institution` | FCU identity and configuration | One active institution at launch; stable ID for expansion |
| `organizational_unit` | College, office, department, service unit | Parent-child hierarchy; explicit ownership |
| `service` | A service that can be evaluated | Belongs to a unit; lifecycle and service metadata |
| `user` | Staff identity | External identity provider subject; avoid local password storage unless approved |
| `role_assignment` | Role and scope | Role + institution/unit/service scope; auditable |
| `questionnaire_template` | Reusable instrument family | Draft/active/retired lifecycle |
| `questionnaire_version` | Immutable published instrument | Version, language, scoring definition, approval metadata, snapshot/hash |
| `question` | Question in a version | Stable key, type, required flag, display order, dimension |
| `question_option` | Selectable answer | Stable key, label, optional numeric score |
| `survey_campaign` | Time-bounded survey | Service/unit scope, questionnaire version, dates, status, distribution |
| `survey_invitation` | One-time access credential | Hash token; recipient contact data kept separate |
| `survey_response` | Submitted response envelope | Campaign + questionnaire version + timestamps + minimal non-identifying metadata |
| `survey_answer` | Answer to one question | Typed value; controlled correction workflow |
| `improvement_plan` | Improvement commitment | Owner, due date, status, linked service/campaign |
| `improvement_action` | Trackable action item | Responsible unit/person, due date, evidence reference |
| `audit_event` | Security/governance history | Actor, action, target, timestamp, correlation ID |
| `report_snapshot` | Reproducible report | Filters, formula/version, generated date, artifact reference |

## Important relationships

- An institution has many units; units may have parent units.
- A unit owns many services.
- A questionnaire template has many versions; a campaign references exactly one approved published version.
- A campaign targets one or more services or a defined service group.
- A response belongs to one campaign and one questionnaire version.
- A response has answers tied to questions in that exact version.
- Improvement plans may reference reports, campaigns, or services.
- Role assignments are scoped to the institution, unit, or service.

## Constraints to enforce

- Unique `(institution_id, unit_code)` and `(unit_id, service_code)` where codes are used.
- Unique `(questionnaire_template_id, version_number)`.
- A campaign can publish only an approved, immutable questionnaire version.
- Closed campaigns reject submissions unless an audited exception is granted.
- A response's answers must reference questions in the exact questionnaire version assigned to its campaign.
- Invitation tokens are cryptographic hashes and consumed atomically.
- Institution-owned rows are institution-scoped, even while one institution is enabled.

## Anonymity and invitations

Default: do not store respondent name, student number, employee number, phone number, or email in `survey_response` or `survey_answer`.

For an invitation-based anonymous survey:

1. Generate a high-entropy, single-use random token.
2. Store only its hash in `survey_invitation`.
3. Keep recipient contact details in a separate, restricted distribution table/provider if needed.
4. Atomically consume the token and write the response.
5. Do not store invitation ID, recipient ID, email, or token hash on the answer/response records.
6. Keep only minimum non-identifying operational metadata for replay prevention and campaign reconciliation.

Confidential or identified follow-up is a separate, explicitly approved survey mode with its own notice, access rules, purpose, and retention period.

## Reporting model

Preserve raw answer values. Calculate scores using a versioned formula. Reports must show instrument version, period, population/response counts, missing-answer handling, denominator, weighting, and suppression rules. Do not compare unlike questionnaire versions without a documented comparability method.
