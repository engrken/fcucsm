# CSM Portal Data Model

## Persisted foundation

The following tables are implemented in migrations 0001 and 0002:

| Entity | Purpose | Current rule |
|---|---|---|
| institution | Organization identity and configuration | The initial row is a neutral demo tenant; production tenants set their own timezone |
| organizational_unit | College, office, department, centre, or service unit | Hierarchical and institution-scoped; provisional units are explicitly marked |
| service | Service that can be evaluated | Owned by one unit; draft/active/archived; public listing is opt-in |
| role_definition | Named role and capability catalogue | Defines default scope and capabilities; does not grant a user access by itself |
| staff_identity | External identity-provider subject | No local password is stored; provider remains to be selected |
| role_assignment | Person-to-role relationship | Explicit global/institution/unit/service scope, effective dates, and optional home unit |
| audit_event | Security/governance history | Append-oriented actor, action, subject, metadata, and timestamp |
| app_schema_migrations | Applied migration ledger | Versioned schema history |

The demo CSM Administration unit is marked provisional. No staff account or role assignment has been inserted. Each tenant must define its own operational owner and organization-specific hierarchy.

## Provisional staff roles

| Role | Default scope | Responsibilities |
|---|---|---|
| Platform Owner | Global | Technical configuration and incident response; no automatic access to respondent answers |
| Organization Administrator | Organization | Organization settings, units, and staff role assignments |
| CSM Administrator | Institution | Questionnaires, campaigns, report release, and improvement oversight |
| Unit / Service Coordinator | Unit | Assigned unit/service catalogue and campaign operations |
| Quality / Research Analyst | Unit | Permitted aggregate analysis and approved report exports |
| Auditor / Read-only Reviewer | Institution | Explicitly authorized read-only records, methodology, and audit events |

These are starting defaults, not an approved institutional organization chart. The identity provider, named staff, role assignments, and final scope matrix remain subject to organization approval. Respondents are not staff identities and do not need staff accounts.

## Organization scope in server-side data access

The server now creates an immutable, branded `ActiveOrganizationScope` only from exactly one active database row whose organization code matches trusted server configuration. It rejects missing/duplicate rows, inactive organizations, invalid identifiers, and mismatched codes. The public service-catalogue repository requires this scope and repeats the organization ID, code, and active-status checks in SQL.

The current provider resolves only `application.initialInstitutionCode` (the DEMO placeholder). It is a single-tenant compatibility provider, not a request-host resolver or an authentication mechanism. Never construct a scope from a request body, query string, cookie, or browser-provided tenant identifier. Before enabling multiple organizations, replace the configured provider with a trusted exact-domain resolver, authenticated request context, lifecycle-state check, and transactionally enforced tenant scope for every protected repository.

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

## Quality-management and evidence traceability (planned)

The public Quality & ISO and Evidence traceability screens are demonstrations only. They do not correspond to persisted quality records. Production quality records remain deferred until the organization approves the management-system scope, process owners, roles, records schedule, and evidence access rules.

| Planned entity | Purpose | Design notes |
|---|---|---|
| quality_standard_edition | Standards edition register | Edition, publication/withdrawal state, external source, institutional applicability decision |
| quality_requirement_mapping | Requirement-to-process/control crosswalk | Edition-aware; record applicability rationale and source clause reference without reproducing licensed standard text |
| interested_party | Interested-party register | Institution-scoped group, needs/expectations, review date, responsible owner |
| quality_process | Process/provider register | Owner, inputs/outputs, interfaces, provider controls, approved KPI references |
| quality_objective | Measurable quality objective | Target, measure definition, owner, period, approval, status history |
| quality_observation | KPI/satisfaction observation | Formula/version, population, denominator, period, suppression and comparability metadata |
| quality_risk | Risk/opportunity and treatment | Assessment, controls, owner, review and status history |
| quality_case | Complaint/appeal case metadata | Restricted case access; identity/contact details must be held separately from anonymous survey answers |
| quality_audit / audit_finding | Audit programme, audit and findings | Criteria, impartiality, evidence references, findings, follow-up and closure |
| corrective_action | Correction, cause analysis, action, effectiveness verification | Link to finding/case/process; preserve action and verification history |
| management_review / review_action | Review inputs, decisions and assigned actions | Approved minutes, ownership, due dates, and follow-up evidence |
| controlled_document / document_version | Controlled information and version history | Approval, current version, access, retention, and disposition |
| evidence_record / evidence_relationship | Evidence metadata and multi-record traceability | Classification, private storage key (never public URL), checksum, version, retention schedule, and typed relationship to supported records |

### Evidence relationship rules

- One evidence record may support multiple records; one quality/CSM record may reference multiple evidence records.
- Links must identify a defined relationship (for example: supports, demonstrates, arose-from, verifies, or reviewed-at) and preserve the actor, timestamp, and prior state in an append-oriented history.
- Every linked record and evidence record must belong to the same institution. The server must validate existence, institution scope, and actor permissions for both ends of every relationship.
- Use typed database junction tables (or another design with enforceable foreign keys) for critical relationship types; do not rely on unchecked polymorphic IDs where referential integrity is required.
- Store document bytes only in institution-approved private object storage. The database stores opaque storage keys and integrity metadata, not public sharing links. Download access must be authorized per request.
- Do not attach respondent identity, invitation tokens, student/employee numbers, email addresses, or raw anonymous answers to quality evidence links. Prefer released aggregates or separately authorized restricted case references.
- Apply institution-approved classification, retention, legal hold, access logging, correction, and authorized disposal rules before live use.


## Production evidence model — design only

The public evidence workspace is a UI prototype. The production model is specified in the Quality Evidence Data Design document. It is not yet migrated or connected to live writes.

Implementation contracts:

- Every tenant-owned record carries an organization/tenant foreign key. Composite foreign keys must prevent a relationship from crossing tenants.
- Every evidence item has a metadata record and zero or more immutable file versions. Store only opaque private-storage object keys, never public URLs.
- Use typed relationship tables with real foreign keys for services, processes, objectives, risks, cases, audits, findings, corrective actions, management reviews, controlled documents, and released report snapshots.
- Preserve relationship creation/removal events as append-only history. Do not overwrite evidence or approval history.
- Anonymous survey evidence may link only to released, sufficiently aggregated report snapshots. It must not link to individual answers, invitations, or respondent identities.
- Complaint/appeal identity and contact details belong in a separately restricted case-contact store. Survey answer data remains identity-separated.
- Apply classification, access logging, retention schedules, legal holds, and authorized disposal to every evidence version.

No migration for these quality records may be applied until the identity provider, role matrix, DPO/privacy review, records-retention rules, and approved private-file storage design are signed off.

## Organization-domain reservations (migration 0004 source; not yet applied)

The next schema migration introduces organization_domain, linked to the existing institution tenant root. The legacy table name remains for compatibility; the product language is organization-based.

| Field group | Design |
|---|---|
| Identity | UUID primary key; tenant FK with ON DELETE RESTRICT; composite UNIQUE (institution_id, id) for future tenant-safe references |
| Hostname | Lower-case ASCII DNS hostname (IDN converted to punycode); no URL, path, port, wildcard, or IP literal |
| Kind | platform_subdomain or custom_domain |
| Lifecycle | pending_verification, verified, active, suspended, or revoked |
| Proof | Custom domains use a random DNS TXT challenge (SHA-256 hash stored with bounded expiry); platform subdomains use platform-controlled namespace and reserved-label checks with no customer DNS token |
| Evidence timestamps | Verification, activation, suspension, and revocation timestamps constrained by the current lifecycle state |
| Reservation uniqueness | A global partial unique index reserves a hostname for every non-revoked row, including pending and suspended reservations. Revocation releases it for a new separately verified reservation while preserving the old record. |

The challenge utility is implemented in src/server/tenant/domain-verification.ts. It generates a one-time TXT value, returns the hash for storage, enforces a five-minute to 72-hour expiry window, and compares submitted values in constant time. It does not write to the database, verify DNS itself, activate a domain, or enable request routing.

Migration 0004 is currently source-controlled only. It has not been applied to Neon, and no row is inserted for schoolcsm.vercel.app or any customer domain. The active single-tenant provider and current production hostname therefore remain unchanged. The migration must be validated in an approved isolated database environment before application.
