# CSM Invitation and One-Time Redemption Design

**Status:** Domain and issuance primitives implemented; persistence and HTTP endpoints intentionally disabled.  
**Purpose:** Define the safe path from a completed service transaction to a single questionnaire response.

## 1. Security model

An invitation is an opaque, high-entropy capability, not a user identity. The default issuer uses 32 cryptographically random bytes encoded as Base64URL (256 bits of entropy). The raw token is returned once to the trusted delivery channel. Persist only its SHA-256 digest in the invitation row. Because the token is random and high entropy, a plain SHA-256 digest is suitable as a lookup digest; do not use this pattern for low-entropy passwords or human-entered PINs.

Never include the raw token in logs, analytics, error messages, support tickets, or database rows. Never place respondent names, email addresses, student numbers, employee IDs, or transaction details in the token. Keep any optional delivery address separate from the answer record and approve its necessity, access, and retention independently.

## 2. Immutable binding

Every invitation is bound to organization/tenant ID, approved service ID and responsible unit scope, immutable questionnaire version ID and profile, collection channel, issue time, and expiry time.

A client must not supply or override these values during redemption. Resolve them from the invitation record and trusted service/questionnaire publication snapshot. The service map in the current application is demonstration data, not a production registry.

## 3. Lifetime and state rules

Default lifetime is seven days; allowed lifetime is 60 seconds through 30 days. The institution may adopt a shorter policy. The invitation lifecycle is Issued, Redeemed, Revoked, or Expired. A redeemed, revoked, or expired record cannot be reactivated. Reissue creates a new invitation with a new random token and new record.

## 4. Redemption transaction and replay protection

A pure validation helper is not sufficient for production replay safety. The production repository must redeem with a single atomic database transaction and conditional update, not a read-then-write sequence. Conceptually, update the invitation row only where token_hash matches, the trusted organization/service/questionnaire version/channel match, revoked_at and redeemed_at are null, and expires_at is later than the database current time; return the row only when exactly one row was updated.

The response insert and invitation consumption must commit or roll back together in the same transaction. Exactly one request may receive a returned row. A concurrent replay must receive a generic invalid/used response. Add a unique constraint or other deduplication guarantee for invitation-to-response linkage. Never rely on client-side disabled buttons for one-time enforcement.

## 5. Public URL and leakage protection

Prefer a fragment-bearing URL with the opaque token in the URL fragment (for example, hash token fragment) rather than the query string or path. Fragments are not sent in the initial HTTP request. The survey page should read the fragment in the browser, immediately remove it from visible browser history, then POST the token in the request body to a same-origin HTTPS redemption endpoint. Never include the raw token in a redirect, Referer, telemetry, application logs, or error message. Set a restrictive Referrer-Policy and rate-limit token exchange.

Do not add third-party analytics or external assets to the redemption page. Validate request origin and content type. Keep the public response endpoint minimal and return generic errors that do not disclose whether a particular token exists.

## 6. Delivery and resend

Issue a token only after a completed transaction is established by an approved source or an authorized staff workflow. Do not issue before completion or make service completion conditional on feedback. Delivery may be via QR code or post-transaction link, but no delivery provider is configured in this milestone. If a link is lost, revoke the old invitation where appropriate and issue a new one; never resend the same raw token from stored data.

## 7. Privacy, separation, and minimization

Do not store respondent identity together with answers by default. If delivery requires an email or phone address, keep it in a restricted invitation-delivery record separate from survey answers. Define its own lawful basis, notice, retention, and access policy. Avoid IP-based respondent identification; security rate-limiting may use short-lived technical signals under an approved policy.

Apply report small-group suppression and access controls. Never expose individual answers or comment text through an unauthenticated public route. Preserve the exact immutable question wording/version reference on each accepted response.

## 8. Current implementation boundary

This repository includes a server-only issuance utility that creates a 256-bit Base64URL token and stores only its digest in the returned record; pure lifecycle helpers for expiry, exact tenant/service/version/profile/channel binding, single-use state transitions, and revocation; service/channel-specific immutable sample questionnaire version IDs for demo bindings; and unit tests for issuance, validation, tampering, expiry boundaries, revocation, context mismatch, and replay state.

It does not include an API endpoint, email/QR delivery, invitation database table, response persistence, or active live survey collection. Do not call the issuance utility from a public page or browser bundle. Live activation still requires staff issuance authorization, trusted service completion, schema and migration review, atomic transaction tests, rate limiting, privacy review, and incident/retention approval.

## 9. Release gate

Before any endpoint or migration is enabled, approve the invitation schema and unique indexes; service completion source; questionnaire publication snapshot; DPO-reviewed delivery data and retention; staff role capabilities; rate-limit and abuse controls; same-origin redemption design; atomic response-and-token transaction; concurrent-replay tests; and backup/incident-response procedures.
