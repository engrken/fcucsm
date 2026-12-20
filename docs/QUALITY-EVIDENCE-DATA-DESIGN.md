# Quality Evidence Data Design

**Status:** Proposed data architecture. No production quality/evidence tables have been migrated.  
**Scope:** Organization-scoped CSM and integrated quality-management records.

## 1. Design goals

The evidence register must connect feedback, service/process performance, risk treatment, complaints, audits, corrective actions, controlled documents, and management-review decisions without duplicating files or losing history.

The design must enforce tenant isolation in the database, use stable record IDs and typed relationships with enforceable foreign keys, keep confidential case identity separate from anonymous satisfaction answers, store files only in approved private object storage, preserve immutable file versions and append-oriented history, support retention and legal holds, and remain disabled for operational writes until authentication, authorization, and governance approvals are complete.

## 2. Tenant and record identity

The existing institution table is the tenant root for the current schema. Its semantics are organization-level: one tenant may represent an educational provider, public agency, company, nonprofit, or other service organization. Every quality/evidence table must include institution_id NOT NULL.

Each tenant-owned parent table must expose a unique institution_id plus id key. Every child and relationship table must use composite foreign keys so a row cannot reference a record owned by a different tenant. Application code must derive the tenant from the authenticated session and approved host mapping; never trust a tenant ID supplied by the browser.

A future schema migration may rename the legacy institution storage model to organization, but that is not required for the current generic product identity and must be handled as a separate compatibility migration.

## 3. Proposed domain entities

| Proposed table | Purpose | Required design |
|---|---|---|
| quality_standard_edition | Standards register | Standard identifier, edition, publication/withdrawal state, source URL, applicability decision, review owner. Store metadata only, not licensed standard text. |
| quality_requirement_mapping | Requirement/control crosswalk | Clause reference, short organization-authored summary, process/control link, applicability decision, rationale, approver, review date. |
| interested_party | Needs and expectations | Party group, needs, expectations, monitoring method, importance, review date, owner. |
| quality_process | Process/provider register | Owning unit/service, inputs, outputs, interfaces, provider classification, owner, performance measures. |
| quality_objective | Approved objective | Objective statement, measure definition, target, unit, owner, review frequency, approval status. |
| quality_observation | KPI/satisfaction result | Objective, period, value, numerator/denominator, population, source report, method/formula version, suppression metadata. |
| quality_risk | Risk/opportunity register | Type, cause/effect, assessment method/version, likelihood, impact, controls, treatment, owner, review date and status history. |
| quality_case | Complaint/appeal/compliment/suggestion | Restricted case metadata, service, urgency, status, response deadlines, resolution and appeal history. |
| quality_case_contact | Restricted case contact | Separate identity/contact data, purpose, notice/version, access class, retention. Never join this table to anonymous answer rows. |
| quality_audit | Audit programme and execution | Scope, criteria, auditor independence declaration, schedule, team, status, sampling plan, conclusion. |
| audit_finding | Finding/nonconformity | Audit, criteria, evidence summary, classification, containment, root-cause state, status and closure checks. |
| corrective_action | Correction and corrective action | Source finding/case/process, cause, correction, action, owner, due date, implementation evidence, effectiveness verifier and result. |
| management_review | Formal review | Period, attendees/roles, inputs, decisions, resource needs, approval and controlled minutes reference. |
| review_action | Management-review follow-up | Decision source, action, owner, due date, status, linked evidence and closure verification. |
| controlled_document | Document identity | Document code, title, type, owner, classification, current-version pointer, status, review cycle. |
| document_version | Immutable controlled version | Version label, private file key, checksum, issue/effective dates, review/approval, superseded version and retention rule. |
| evidence_record | Evidence metadata | Human reference, title, evidence category, source, classification, period, owner, status, retention policy. |
| evidence_version | Immutable file metadata | Opaque private object key, storage provider/bucket, original name, MIME type, byte size, SHA-256, malware scan state, uploader, timestamp. |
| evidence_relationship_event | Relationship history | Typed source and target references, relationship meaning, actor, timestamp, action (link/unlink), reason and prior state. Append-oriented; no silent overwrite. |
| retention_policy / record_hold | Records lifecycle | Record class, duration/trigger, legal hold, authorized disposition and approval. |

## 4. Typed evidence relationships

Do not use an unchecked target_type plus target_id pair as the only integrity mechanism. Introduce typed junction tables, each with institution_id, evidence_record_id, a specific target foreign key, a defined relationship kind, created_by, created_at, current link state, and composite foreign keys to both evidence and target records using the same institution_id.

Allowed relationship meanings: supports, demonstrates, arose_from, verifies, and reviewed_at.

Initial typed junction families:

1. evidence_service_link → service catalogue.
2. evidence_process_link → quality process.
3. evidence_objective_link → quality objective or approved KPI observation.
4. evidence_risk_link → risk/opportunity.
5. evidence_case_link → restricted complaint/appeal case metadata.
6. evidence_audit_link → audit programme or audit execution.
7. evidence_finding_link → audit finding/nonconformity.
8. evidence_action_link → corrective action or review action.
9. evidence_management_review_link → management review.
10. evidence_document_link → controlled document/version.
11. evidence_report_link → released report snapshot.

A single evidence item may have many typed links; a target record may have many evidence items. Link removal must create an event with actor, time and reason rather than deleting historical traceability. Re-linking creates a new active relationship event.

## 5. File and evidence handling

- File bytes belong in an approved private object-storage bucket. The database stores opaque object keys and integrity metadata, never public or permanent download URLs.
- Use random object keys that do not disclose tenant names, service names, complainant names, or other personal information.
- Validate file size, extension and MIME type; inspect file signatures and scan uploads before allowing downloads.
- Authorize every upload, preview, download, replacement, and export server-side. Issue short-lived download access only after authorization.
- Record SHA-256 checksums and immutable versions. A replacement creates a new version; it does not overwrite prior evidence.
- Keep evidence metadata search separate from file access. Search results must not reveal restricted file titles or case details to unauthorized roles.
- Do not put secrets, tokens, respondent IDs, student/employee numbers, email addresses, or direct identifiers into filenames, notes, relationship labels, or object keys.

## 6. Anonymous feedback boundary

Survey answers and respondent identity remain separate. Evidence from anonymous surveys may be linked only through released aggregate report snapshots that satisfy an approved minimum-group threshold and disclosure review. Do not link evidence directly to individual survey_answer, survey_response, invitation token, recipient, or contact rows.

A complaint or appeal with follow-up contact information is a separate restricted case workflow. Its contact details, narrative, correspondence and attachments require narrower permissions and a distinct retention purpose. A case reference may be discussed in management review without exposing the complainant's identity.

## 7. Authorization and audit requirements

Proposed capabilities (subject to each tenant's approved role matrix):

- quality:read
- quality:manage
- quality:case:read
- quality:case:manage
- quality:audit:manage
- quality:capa:manage
- quality:document:approve
- quality:evidence:upload
- quality:evidence:download
- quality:evidence:link
- quality:export

Every operation must validate tenant, unit/service scope, record classification, and relationship target. Auditors should be read-only unless explicitly assigned another approved role. Access to case contact data must be a separate capability from viewing aggregate survey or quality data.

Record audit events for creation, classification changes, link/unlink, version upload, approval, download, export, retention change, legal hold, and disposition. Do not put raw respondent answers, passwords, access tokens, or case narratives into audit metadata.

## 8. Retention and disposal

Each record and evidence version must resolve to an approved retention rule. Support retention trigger dates, review dates, legal holds, suspension of disposal, authorized disposal approvals, and a disposition certificate/event. Deletion of an object must be blocked while a legal hold or active relationship requires preservation. Keep a minimal non-content audit tombstone after approved disposal where policy and law permit.

## 9. Migration sequence and release gates

1. Approve tenant model, identity provider, role/capability matrix, and tenant-host resolution.
2. Complete the privacy impact assessment, case classification, retention schedule, DPO/privacy review, and records-management approval.
3. Select and approve private object storage, malware scanning, backup, access logging, and recovery procedures.
4. Implement the quality core tables and typed parent constraints.
5. Implement evidence metadata/version tables and typed junction tables.
6. Implement authorization policies and append-oriented audit events.
7. Add private upload/download endpoints and test every object access path.
8. Run tenant-isolation, relationship-integrity, retention, export, and privacy tests before enabling live records.

Until these gates are approved, the public demo remains synthetic and browser-local. No evidence upload or quality-record mutation endpoint should be added to the public routes.
