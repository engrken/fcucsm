# ADR-0002: Relational Data Store

- **Status:** Proposed; provider not selected
- **Date:** 2026-12-20

## Context

Questionnaire versioning, campaigns, service/unit ownership, transactional submissions, authorization, reporting snapshots, and audit history are relational.

## Decision

Use PostgreSQL as the preferred database engine. A Vercel-connected Neon database is a candidate, but no provider, project, branch, or database has been provisioned.

## Provider selection checklist

- Institutional ownership and administrative access
- Data region and contractual privacy terms
- Automated backups and point-in-time recovery
- Restore testing and retention controls
- Connection pooling and serverless connection behavior
- Cost limits and usage monitoring
- Least-privileged credentials and environment separation
