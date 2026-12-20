# ADR-0007: Evidence traceability as a cross-module quality capability

- Status: Accepted for the public demonstration; production persistence deferred
- Date: 2026-12-20

## Context

The Quality & ISO demonstration already presents complaints, service/process records, satisfaction indicators, risks, internal audits, nonconformities/corrective action, management reviews, and controlled documents. These records become more useful when their supporting evidence can be traced across more than one process. A complaint can initiate a process review, appear as an audit sample, contribute to a corrective-action finding, and be discussed in management review. A single released satisfaction summary may also support an objective review and risk treatment.

## Decision

Add a public, browser-only Evidence traceability section. It demonstrates synthetic evidence metadata and many-to-many relationships between evidence references and typed quality/CSM records. Users can add a synthetic evidence reference, link it to several sample records through stable visible demo references, select a relationship meaning (supports, demonstrates, arose-from, verifies, or reviewed-at), search references, and remove a demonstration link. The selectable targets resolve to visible service, process, objective, stakeholder, risk, complaint, audit, finding, review, document, and report examples.

The prototype intentionally does not upload files, accept actual institutional documents, persist data, or call server mutation endpoints. Its references and relationship meanings are illustrative client-side values only; they are not authoritative record keys or audit history for any organization. It remains usable without staff authentication and does not expose real case or respondent information.

## Production constraints

Before persistence is enabled, each organization must approve the quality-management scope, record owners, classification, privacy/retention schedule, authentication provider, and role matrix. Production evidence should use institution-approved private storage with opaque keys and authorized downloads. The application must validate institution ownership and permissions for both ends of every relationship, retain an append-oriented relationship history, and use typed joins or enforceable foreign keys for critical relationships.

Anonymous survey answers must not acquire respondent identifiers through evidence links. Use released aggregate evidence by default; keep identifiable complaint/appeal case details separately restricted.

## Consequences

- The public demo can illustrate cross-module traceability without creating an unapproved data store.
- Production database migrations remain deferred.
- Evidence objects, relationship integrity, audit history, retention, and access control remain explicit implementation gates.
