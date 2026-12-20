# ADR-0002: Relational Data Store

- **Status:** Accepted for the engineering foundation; institutional governance review pending
- **Date:** 2026-12-20

## Context

Questionnaire versioning, campaigns, service/unit ownership, transactional submissions, authorization, reporting snapshots, and audit history are relational. The initial deployment needs a serverless-compatible Postgres connection without introducing extra infrastructure.

## Decision

Use Vercel-managed Neon PostgreSQL for the initial engineering foundation.

- Neon project: `fcucsm-db`
- Region: AWS Singapore (`aws-ap-southeast-1`)
- PostgreSQL: 18
- Default production branch: `main`
- Database: `neondb`
- Application connection: pooled `DATABASE_URL`
- Driver: `@neondatabase/serverless` using HTTP for one-shot queries

Use the pooled connection string for normal application traffic. Reserve direct connection variables for controlled migration and administration work. Keep database access in server-only modules.

## Security and service boundaries

- Neon Auth is disabled until the organization approves staff identity, sign-in, and role-assignment requirements. Its empty schema is retained and unused.
- The Neon Data API and Realtime are disabled; the browser must not access Postgres directly.
- Do not create application tables, seed institutional records, or accept respondent data until the questionnaire, organizational structure, privacy model, identity plan, reporting method, and retention schedule are approved.
- Do not create Neon preview branches or Vercel Preview deployments as part of routine development.

## Governance still required

The provider and engineering region are selected for the initial build, but institutional review is still required for:

- Institutional ownership and administrative access
- Data region/residency approval and contractual privacy terms
- Automated backups and point-in-time recovery
- Restore testing and retention controls
- Cost limits and usage monitoring
- Least-privileged credentials and environment separation
