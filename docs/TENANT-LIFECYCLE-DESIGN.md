# Tenant Lifecycle and Domain Resolution Design

**Status:** Architecture and implementation contract. No tenant provisioning route, organization self-registration, or live domain resolver is enabled.

## 1. Current runtime boundary

CSM Portal currently operates as one configured demonstration tenant. The legacy institution table is retained as the existing tenant root for compatibility, although the product language is organization-based. The production seed is DEMO / Demo Organization; the current deployment domain is the platform product domain.

The public workspace and setup wizard are browser-local demonstrations. They do not create organization records, validate tenant-code uniqueness against production, activate domains, or change service/role records. There is no public self-registration endpoint.

## 2. Proposed organization lifecycle

Use explicit server-controlled states:

| State | Meaning | Permitted next states |
|---|---|---|
| draft | Internal onboarding record, incomplete | pending_approval, archived |
| pending_approval | Organization identity, authority, and terms awaiting review | provisioning, rejected, draft |
| rejected | Request declined with an auditable decision | draft, archived |
| provisioning | Approved request; database records and initial domain are being established | active, provisioning_failed |
| provisioning_failed | Provisioning transaction or verification failed | provisioning, archived |
| active | Approved tenant, active domain, and required controls configured | suspended, offboarding |
| suspended | Access blocked pending security, billing, legal, or governance resolution | active, offboarding |
| offboarding | New operations stopped; export/retention/disposal process in progress | archived |
| archived | Tenant closed; data retained or disposed under approved schedule | No ordinary transition |

The transition service must enforce an explicit transition matrix. Clients must never submit an arbitrary new lifecycle state. Suspension and offboarding must invalidate active sessions and prevent new writes before any cleanup begins.

The pure policy implementation in `src/lib/organization-lifecycle.ts` now evaluates organization and domain state changes without persisting them. It requires a complete onboarding profile and verified requester authority before approval review; a recorded operator decision and all platform readiness controls before provisioning; complete organization, unit, configuration, and verified-domain setup before activation; explicit approval for retries and reactivation; and an approved retention/export/disposal disposition before archival. Provisioning failures can be recorded only by the trusted system actor. Domain activation requires current proof of control and an approved organization in `provisioning`; domain reactivation requires the parent organization to remain suspended until routing is restored.

These pure functions do not authenticate actors, load evidence from trusted stores, enforce database concurrency, or persist audit events. They are unit-tested policy primitives only. Live handlers must independently authenticate the operator, retrieve evidence server-side, lock/check current state in a transaction, write an append-oriented audit event, and invoke the policy with trusted facts.

## 3. Domain mapping

Proposed organization_domain table:

- id UUID primary key.
- institution_id tenant FK with composite unique key.
- hostname canonical lower-case ASCII DNS hostname (IDN stored as punycode).
- domain_kind (platform_subdomain, custom_domain).
- status (pending_verification, verified, active, suspended, revoked).
- verification_method, one-time challenge hash, challenge expiry, verified_at.
- activated_at, suspended_at, revoked_at, created_by, updated_at.
- Unique global index on canonical hostname, including pending reservations where appropriate.
- Unique (institution_id, id) for tenant-safe referencing.

Do not store reusable verification secrets in plaintext. DNS TXT challenge values must be random, single-use, time-bound, and stored as hashes. An active mapping requires successful proof of control and an explicit activation action by an authorized platform operator. A domain's verified state alone does not authorize tenant routing.

The existing product domain is a platform-controlled mapping to the one configured demo tenant. It must not be treated as a wildcard that routes unknown subdomains to that tenant.

## 4. Request-time tenant resolution

1. Obtain the hostname from the hosting provider's trusted request context. Only trust proxy/forwarded-host values when inserted by the trusted platform; reject client-supplied forwarded host values at the edge.
2. Normalize the hostname: lower-case, IDN-to-ASCII, remove one trailing dot, validate DNS labels, and handle only a syntactically valid port.
3. Match an exact hostname against one active and verified organization_domain row. Never use suffix matching, substring matching, a query-string organization ID, a request-body tenant ID, or an unverified custom domain.
4. Require exactly one matching organization. Zero or multiple matches fail closed. Do not silently fall back to the demo tenant.
5. Verify the tenant lifecycle state is active. Suspended, offboarding, archived, or provisioning tenants cannot use ordinary routes.
6. Bind an immutable server-side organization context for the request. Repository functions must require that context and constrain every query by its tenant ID.
7. Keep resolution uncached or use a short, bounded cache with explicit invalidation on domain/tenant changes. Suspension and revocation must take effect promptly.
8. Write a privacy-safe security event for rejected host/domain resolution. Do not log raw forwarded headers, verification tokens, or request content.

The pure helper src/lib/organization-domain.ts implements normalization and fail-closed mapping selection for unit testing only. It is not connected to middleware, route handlers, or production queries.

## 5. Provisioning workflow

Only a platform-authorized operator can start provisioning after approval. The intended workflow is:

1. Record legal/operating name, unique organization code, sector, locale/timezone, authorized administrator role, service owner function, privacy contact function, and requested domain.
2. Confirm the requester has authority to act for the organization; record the approval decision and applicable agreement/privacy notices.
3. Reserve a globally unique organization code and domain under database constraints. A collision must produce a safe validation error without exposing another tenant's identity.
4. Verify control of the requested domain. For a platform subdomain, enforce reserved-name and namespace policy; no tenant may claim another tenant's subdomain.
5. In one database transaction, create the organization root, initial organizational unit, domain reservation/mapping, onboarding event, and required default configuration. Do not create staff identities or role assignments before the identity provider and named role grants are approved.
6. Commit the domain as active only after all provisioning invariants pass. On error, roll back or record a contained provisioning failure; never leave an active half-provisioned tenant.
7. Send no onboarding email until SMTP, notice content, authorized recipients, and delivery processing have been approved.
8. Provide the organization administrator access only through the approved identity provider, strong authentication policy, and time-limited invitation.

Public organization registration is not part of this release. The current login preview remains inactive.

## 6. Tenant isolation requirements

- Derive tenant ID from the verified request context, not from browser-supplied form fields.
- Every organization-owned table requires institution_id NOT NULL, a composite unique (institution_id, id) key, and tenant-safe child foreign keys.
- Every query includes the trusted tenant scope. A service ID from another tenant must not authorize an operation.
- For high-risk tables, evaluate PostgreSQL row-level security only after a pooled-connection session-context design has been proven safe; application filtering alone is not a sufficient substitute for composite FK integrity.
- Use tenant-prefixed, opaque storage namespaces and private buckets/objects. Do not issue permanent public URLs.
- Exports, background jobs, caches, signed links, and audit events must carry an explicit tenant context and be tested against cross-tenant access.
- Platform operator access is separate from tenant administrator access and should be audited.

## 7. Organization administrator and role activation

The role codes already in the database are templates, not permission grants to real people. The current staff identity and role assignment tables have zero rows.

Before enabling staff access:

- Approve the identity provider, subject identifier, session revocation, MFA policy, and account recovery.
- Approve tenant-specific role capabilities and default scope.
- Create the first organization administrator only from a verified invitation or controlled bootstrap process.
- Require assignment scope to be equal to or narrower than the role's default scope.
- Prohibit a tenant administrator from assigning platform-level privileges.
- Enforce separation of duties for sensitive approvals (role assignment, report release, evidence approval, audit finding closure, disposal).
- Make the first-owner bootstrap a one-time operation protected by deployment-held credentials or operator approval; never ship a default password.

## 8. Audit, privacy, and retention

Record lifecycle transitions, domain verification/activation/suspension/revocation, provisioning attempts, administrator invitations, role assignments, and data export/disposal approvals. Use append-oriented events with actor, tenant, time, action, and safe metadata.

Do not log DNS challenge values, access tokens, passwords, raw respondent feedback, contact details, or other unnecessary personal information. Apply an approved retention schedule to onboarding documents, domain challenges, identity references, and tenant audit events.

## 9. Required tests before activation

- Exact hostname mapping; no suffix, wildcard, URL, path, user-info, or malformed host accepted.
- Pending/unverified/suspended/revoked domains never resolve.
- Duplicate active hostname mappings fail closed.
- Suspended or archived tenant blocks access even when the domain is active.
- Cross-tenant service, quality evidence, report, and file references fail composite-FK checks.
- New tenant provisioning is atomic and idempotent.
- A failed provisioning attempt leaves no active tenant or active domain.
- First-admin invitation is single-use, time-limited, and invalidated on revocation.
- Tenant suspension immediately blocks public and authenticated operational writes.

## 10. Release gates

Do not wire the helper into request middleware or add provisioning API routes until the identity provider, tenant administrator bootstrap, privacy impact assessment, contract/consent process, retention schedule, domain verification operations, support/recovery process, backup/restore procedure, and private object-storage design are approved. Continue to use synthetic browser-local demos until then.

### Migration 0004 reservation invariants

- Hostnames are stored in canonical lower-case ASCII form; internationalized names are normalized to punycode by the server helper.
- URL schemes, paths, credentials, wildcard names, ports, and IP literals are not valid reservation values.
- One hostname can have only one non-revoked reservation across all organizations. Pending and suspended reservations continue to hold the name.
- A revoked row releases the hostname for a new reservation, but the old row remains available for audit history.
- Custom domains use a random DNS TXT challenge; only its SHA-256 hash is stored. The clear challenge is returned once to the authorized operator and must not be logged.
- Platform subdomains use platform-controlled namespace and reserved-label checks; they do not require the customer to publish a DNS TXT challenge.
- State-dependent CHECK constraints require the matching challenge and lifecycle timestamps. A verified domain is still not an active route; an authorized activation step and active parent organization are required.

The new challenge utility is a server-side primitive only. No API route, public onboarding flow, DNS polling worker, tenant middleware, or automatic domain activation is connected. Migration 0004 has not been applied, and no current or customer hostname has been inserted.
