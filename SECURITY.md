# Security Baseline

## Security principles

- Deny by default for staff workspace routes and data APIs.
- Least privilege with institution/unit/service-scoped roles.
- Server-side authorization on every protected operation.
- Secrets are environment variables, never source code or browser bundles.
- Respondent survey links use high-entropy, single-use tokens; store only token hashes.
- Rate-limit public endpoints and validate all inputs.
- Keep audit events separate from survey content.
- Keep respondent free-text and answer payloads out of application logs and analytics tools.
- Use secure, HTTP-only, same-site cookies for sessions when authentication is implemented.
- Use MFA or institution-managed SSO for privileged administrators where feasible.

## Sensitive operations requiring audit events

- Administrative sign-ins and sign-in failures
- Role assignment and removal
- Questionnaire approval, publication, retirement, or draft changes
- Campaign creation, launch, pause, close, and reopening
- Data export and report sharing
- Manual response correction or deletion
- Retention-policy changes and authorized disposal
- Security setting and integration changes

Audit events must not copy sensitive answer content or authentication secrets.

## Data handling

- TLS for all network traffic.
- Provider encryption at rest, plus field-level encryption where a documented risk assessment requires it.
- No direct public access to database or storage.
- Private object storage only if approved exports or evidence attachments are introduced.
- Restrict exports by role, log every export, and set automatic expiry for generated files.
- Use aggregate reporting thresholds to reduce re-identification risk in small groups.
- Maintain tested backups and a documented recovery procedure before production use.

## Secure development

- Keep dependencies current and review security advisories before releases.
- Run type checks, lint, tests, and production build locally before release.
- Review authentication, authorization, and privacy-affecting changes before merge.
- Do not enable real data collection until the security review checklist is complete.
