# CSM Response Repository and Atomic Submission Contract

**Status:** Application boundary and contract tests implemented. PostgreSQL adapter, migration, HTTP endpoint, and live collection remain disabled.

## 1. Purpose and non-goals

This document defines the persistence boundary for a future respondent submission. It does not authorize live collection, add database schema, or activate an API route.

The implementation currently contains:

- a server-side submission coordinator;
- strict respondent-payload validation against a trusted invitation and questionnaire snapshot;
- a repository port with an explicit atomicity requirement;
- a concurrency-oriented in-memory contract test double.

It does not contain a PostgreSQL adapter. The in-memory concurrency test verifies the coordinator's behavior when a repository honors the compare-and-set contract; it is not evidence that PostgreSQL has been integrated or tested.

## 2. Trust boundary and submission flow

The future HTTP handler must perform these steps:

1. Enforce HTTPS, a small request-body limit, same-origin policy, expected content type, and abuse/rate limits.
2. Resolve the exact active organization scope from a verified request hostname or other approved server-side tenant resolver. Never take organization ID from the request body and never fall back to the demo organization.
3. Receive the opaque invitation token in the request body only. Do not place it in a URL query string, route path, redirect, analytics event, Referer, or log.
4. Compute the SHA-256 digest on the server and use that digest for the invitation lookup.
5. Load the invitation, its immutable questionnaire-version snapshot, allowed broad client categories, and current organization/service collection eligibility.
6. Check invitation expiry, revocation, redemption state, and tenant binding as a preflight. This is an early rejection only; it is not replay protection.
7. Validate respondent fields using validateCsmResponseSubmission. The request body must contain only transaction date, optional approved broad client category, context answers, SQD0–SQD8 answers, and optional comment. It must not contain tenant, service, profile, channel, questionnaire-version, or respondent identity overrides.
8. Call redeemAndCreateResponseAtomically. The database transaction is the final authority for whether the invitation can be consumed.
9. Return a generic rejection for unknown, expired, revoked, already-used, wrong-tenant, or raced invitations. Return field-level validation errors only after a valid invitation preflight.
10. Return success only after the response insert and invitation redemption have committed.

The handler must calculate the current date using the organization's configured timezone for transaction-date validation. The application server's UTC date must not be substituted for organization-local date semantics.

## 3. Repository port

src/lib/csm-response-submission.server.ts defines two operations:

- findInvitationByTokenHash(tokenHash): read-only preflight lookup. It returns the invitation record, the immutable questionnaire snapshot referenced by its exact version ID, permitted client categories, and a boolean collection-eligibility decision from trusted organization/service state.
- redeemAndCreateResponseAtomically(command): final compare-and-set and response insert. This method must implement the complete contract below in one database transaction.

The raw token is never part of either repository method. The lookup digest is not the raw token and must still be treated as a security-sensitive capability lookup value.

A production adapter must not implement this port with a read followed by an independent update and insert. It must not return success before commit.

## 4. PostgreSQL transaction contract

The final database adapter must use a transaction with behavior equivalent to the following pseudocode. Table and column names are illustrative until the schema is reviewed and approved.

**Step A — conditionally claim the invitation**

Update exactly one row only where all predicates match:

- invitation ID and token digest match;
- organization, service, questionnaire version, profile, and channel match the trusted preflight snapshot;
- issued_at <= clock_timestamp();
- expires_at > clock_timestamp();
- redeemed_at IS NULL;
- revoked_at IS NULL;
- the organization and service remain eligible to accept responses under current approved operational state.

Use the database clock for the final expiry check. Do not trust a timestamp supplied by the browser or application server as the transaction's final time authority.

Conceptual SQL:

\`\`\`sql
UPDATE csm_invitations
SET redeemed_at = clock_timestamp()
WHERE id = $1
  AND token_hash = $2
  AND organization_id = $3
  AND service_id = $4
  AND questionnaire_version_id = $5
  AND profile = $6
  AND channel = $7
  AND issued_at <= clock_timestamp()
  AND expires_at > clock_timestamp()
  AND redeemed_at IS NULL
  AND revoked_at IS NULL
  AND EXISTS (
    SELECT 1
    FROM organizations o
    JOIN services s ON s.organization_id = o.id
    WHERE o.id = csm_invitations.organization_id
      AND s.id = csm_invitations.service_id
      AND o.status = 'active'
      AND s.status = 'active'
  )
RETURNING id, organization_id, service_id, questionnaire_version_id, profile, channel;
\`\`\`

If zero rows are returned, do not insert a response. Roll back and return the same generic not-accepted result used for other unusable invitations. The final query must also reflect any approved measurement-period or collection-window rules once those domain objects exist.

**Step B — insert the response using returned invitation context**

Within the same transaction, insert the validated response. Take organization, service, questionnaire version, profile, and channel from the claimed database row—not from the request body.

The response table must have a foreign key to the invitation and a **UNIQUE constraint on invitation_id**. The invitation must be consumed by no more than one response. If response insertion, answer insertion, or a constraint check fails, the transaction must roll back, restoring the invitation to its prior unredeemed state.

If answers are stored in a child table, insert all nine required SQD items in the transaction and verify that exactly nine distinct SQD IDs were inserted. Use a unique key on (response_id, sqd_id) and constrain values to ratings 1–5 or N/A. Context answers must be validated against the immutable questionnaire snapshot and its conditional rules.

**Step C — commit**

Commit only after invitation redemption, response metadata, context answers, and all nine SQD answers have succeeded. Return the response ID after commit. Any unexpected database error must be propagated to a server boundary that emits a generic client response and logs a correlation ID without tokens, answer contents, or direct identifiers.

The conditional update obtains the row-level write lock. Concurrent attempts must not both satisfy the unused-invitation predicate. A unique response-to-invitation constraint provides an independent safeguard. Do not use ON CONFLICT DO NOTHING in a way that could leave the invitation marked redeemed without a response; an insert failure must abort and roll back the whole transaction.

## 5. Data minimization and tenant integrity

The response schema should contain only the fields necessary for the approved CSM purpose:

- organization, service, and immutable questionnaire-version foreign keys;
- invitation foreign key;
- profile, channel, and transaction date;
- optional approved broad client category;
- context answers and nine SQD ratings;
- optional comment only when the adopting organization explicitly enables it after privacy review;
- database-generated creation timestamp and minimal processing metadata.

Do not put names, email addresses, phone numbers, student numbers, employee IDs, transaction references, IP addresses, or invitation delivery details in the answer record by default. A delivery address, if approved as necessary, belongs in a separately permissioned record with its own purpose, access, and retention.

Use composite tenant-safe foreign keys where the schema supports them. The database adapter must never accept organization ID from the public payload. Any future response register, export, or analytics query must independently enforce organization and staff-role scope; the fact that an invitation was tenant-bound does not grant public access to the resulting answer.

Free text is not automatically safe because it has a 500-character limit. The current policy draft recommends disabling it by default or separately approving moderation, narrow access, audit, redaction, export, retention, and disposal controls. A production adapter must not enable comments simply because the validator accepts an optional field.

## 6. Failure behavior

The future route should avoid revealing whether a token exists or which security check failed:

- malformed, unknown, wrong-tenant, expired, revoked, redeemed, suspended, or concurrently consumed invitation: generic not-accepted response;
- valid invitation but invalid respondent fields: field-level validation errors, with no token consumption;
- database outage or unexpected transaction failure: generic temporary server error, with a correlation ID and safe server-side diagnostics;
- successful committed transaction: confirmation and a response ID that does not reveal tenant or respondent details.

Never include the raw token or token digest in a client-visible error.

## 7. Verification required before a PostgreSQL adapter can be approved

The current Node test suite uses an in-memory repository to verify that:

- invalid payloads do not reach the atomic method;
- wrong-tenant and suspended-scope attempts fail closed;
- malformed and unknown tokens share a generic rejection;
- one of two concurrent attempts succeeds when the repository implements an atomic compare-and-set;
- the raw token is not included in the persisted response object.

Before production persistence, add integration tests against an isolated disposable PostgreSQL database for:

1. two concurrent transactions redeeming the same invitation — exactly one response commits;
2. a response insert failure after invitation claim — the invitation redemption rolls back;
3. a second response insert for the same invitation — unique constraint rejects and rolls back;
4. expiry at the database-time boundary, revocation, prior redemption, and issue-time boundary;
5. tenant, service, questionnaire-version, profile, and channel mismatch;
6. suspended organization/service and closed measurement period;
7. transaction rollback when any of the nine answers violates a constraint;
8. tenant-safe foreign key violations and cross-tenant read isolation.

A fake repository test is not a substitute for these database integration tests.

## 8. Activation gates

Do not add the PostgreSQL adapter, migration, route, or live collection until the adopting organization has approved the identity provider and role/scope model; service completion source; questionnaire publication and version governance; measurement-period rules; privacy notice and lawful basis; free-text decision; retention and disposal; processor/residency review; abuse controls; incident procedures; backup/restore; and release acceptance.

The application boundary is deliberately disconnected from public routes. The public CSM survey remains a browser-only demonstration.
