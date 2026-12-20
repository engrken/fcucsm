# ADR-0008 — Generic product identity and neutral demo tenant

- Status: Accepted
- Date: 2026-12-20

## Context

The application began with a named university as its first demonstration tenant. The product is now intended to be reusable by educational providers, public agencies, companies, nonprofits, and other service organizations. The institution-specific brand, Research Office labels, and seeded organization name would make the product appear tied to one customer.

The production schema already supports an organization-scoped tenant root, organizational units, services, scoped staff roles, and a public catalogue. The initial two migrations are already applied and must remain immutable.

## Decision

- Use **CSM Portal — Client Satisfaction & Quality Management** as the generic product identity in the UI, page metadata, and product documentation.
- Use **Demo Organization** and **CSM Administration** as neutral placeholders for the current demo tenant and provisional operating unit.
- Set the demo tenant code to DEMO and its default timezone to UTC. A real organization must configure its own profile, timezone, units, service catalogue, policies, and roles through an approved onboarding workflow.
- Use generic role labels such as Organization Administrator and CSM Administrator. Keep existing role codes and the underlying institution table unchanged for compatibility.
- Keep the public demo synthetic and browser-local. Staff authentication, live survey capture, file upload, and operational quality writes remain disabled.
- Keep the repository name, Vercel project slug, and current hostname unchanged as technical deployment identifiers. They are not rendered as the customer-facing product brand.

## Database migration

Migration 0003_generic_demo_organization.sql is additive and idempotent. It updates only the original seeded organization row and its provisional unit, then updates the two built-in role labels/descriptions. The production preflight confirmed there are no staff identities, role assignments, services, or audit events in the seed tenant. Historical migration files 0001 and 0002 are not modified.

## Consequences

- The user-facing experience no longer names a specific university or organization.
- ISO 21001 remains available as an optional educational-organization standard reference, not as a claim that every tenant is an education provider or is certified.
- Current production still behaves as a single configured demo tenant. Multi-tenant host resolution and tenant onboarding remain a separate, protected feature.
