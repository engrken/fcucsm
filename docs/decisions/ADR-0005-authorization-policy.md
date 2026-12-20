# ADR-0005 — Reusable staff capability and scope policy

- Status: Accepted as an implementation foundation
- Date: 2026-12-20
- Scope: Authorization policy evaluation only; no sign-in provider or route activation

## Context

CSM Portal has a provisional role registry and persisted role assignments, but the institutional staff identity provider has not been selected. Staff sign-in remains disabled. Building protected routes before authentication is approved would risk creating an incomplete access boundary.

The application still needs a consistent, testable policy for evaluating the assignments that will be loaded by a future authenticated server-side session.

## Decision

Add a pure server-side policy evaluator that grants access only when all of the following conditions hold:

1. The linked staff identity is active.
2. The linked role definition is active.
3. The role contains the exact requested capability.
4. The assignment is currently effective. `effective_from` is inclusive and `effective_until` is exclusive.
5. The assignment scope covers the requested target.
6. The assignment is no broader than the role definition's default scope.

A role can be assigned at its default scope or at a narrower scope. A global default may be narrowed to institution, unit, or service; an institution default may be narrowed to unit or service; a unit default may be narrowed to service; a service default remains service-scoped.

Scope coverage follows the persisted hierarchy:

- Global assignment: covers global and institution/unit/service targets.
- Institution assignment: covers that institution and its units and services.
- Unit assignment: covers that unit and its services only.
- Service assignment: covers that exact service only.
- Only a global assignment can authorize a global target.

Missing identifiers, malformed dates, inactive records, missing capabilities, invalid scope widening, and all other unmatched conditions fail closed.

## Consequences

- `src/server/access-control/policy.ts` provides the reusable evaluator.
- `tests/access-control-policy.test.mjs` verifies positive cases, scope boundaries, status/date handling, and fail-closed behavior.
- The evaluator does not authenticate a user, establish a session, load assignments, or authorize any route by itself.
- Future protected handlers must authenticate the staff member, load active assignments and role capabilities from trusted server-side database queries, resolve the target's actual institution/unit/service ownership, and then call the evaluator.
- The informational role registry remains suitable for display only; it is not an authorization source.
- Neon Auth and protected staff routes stay disabled until the organization approves the identity-provider approach and role assignments.

## Verification

Run `npm test` to execute the policy tests. The main verification workflow runs tests alongside typecheck, lint, and the production build.
