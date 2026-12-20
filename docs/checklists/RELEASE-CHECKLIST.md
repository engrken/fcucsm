# Release Checklist

## Before merge

- [ ] Branch is based on current `main`.
- [ ] Type checks pass.
- [ ] Unit tests pass.
- [ ] Lint passes.
- [ ] Production build passes.
- [ ] Database migrations are reviewed and tested where applicable.
- [ ] Authorization tests cover permitted and denied roles/scopes.
- [ ] Privacy and audit implications are reviewed.
- [ ] No secrets, personal data, or production database exports are in the diff.
- [ ] Public demo fixtures and forms contain synthetic data only and do not call mutation APIs.

## Before production deployment

- [ ] Deployment targets the approved FCUCSM Vercel team/project.
- [ ] Required production environment variables are present (names only in logs/checklists).
- [ ] Database backup/recovery posture is confirmed.
- [ ] Migration plan and rollback strategy are documented.
- [ ] Respondent notices and questionnaire version are approved before real collection.
- [ ] Deployment commit and version are recorded.

## After deployment

- [ ] `GET /api/health` responds successfully.
- [ ] `GET /api/health/ready` reports database readiness without exposing infrastructure details.
- [ ] Landing page opens the public demonstration workspace.
- [ ] Demo edits reset on refresh and are not written to Neon.
- [ ] Sign-in page does not accept or store credentials.
- [ ] Staff and respondent production workflows remain disabled until approval.
- [ ] Error logs contain no respondent answer content or secrets.
- [ ] Production URL and commit are recorded.
