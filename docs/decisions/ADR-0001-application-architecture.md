# ADR-0001: Application Architecture

- **Status:** Accepted for foundation
- **Date:** 2026-12-20

## Context

CSM Portal needs a maintainable first release for an organization, with public respondent access and authenticated internal administration. The initial hosting target is Vercel and source control is GitHub.

## Decision

Use a Next.js App Router modular monolith with TypeScript. Keep domain modules separated within one deployable application. Use server-side authorization and server-only data access. Start with a small platform footprint.

## Consequences

- Fewer infrastructure components and lower operational overhead at launch.
- Clear seams for future extraction if real scaling needs are demonstrated.
- Background processing and caching remain deferred until measured needs justify them.
