# Release Checklist

## Before merge

- [ ] Branch is based on current `main`.
- [ ] Type checks pass.
- [ ] Lint passes.
- [ ] Automated tests pass.
- [ ] Production build passes.
- [ ] Database migrations are reviewed and tested where applicable.
- [ ] Authorization tests cover permitted and denied roles/scopes.
- [ ] Privacy and audit implications are reviewed.
- [ ] No secrets, personal data, or production database exports are in the diff.

## Before production deployment

- [ ] Deployment targets the approved FCUCSM Vercel team/project.
- [ ] Required production environment variables are present (names only in logs/checklists).
- [ ] Database backup/recovery posture is confirmed.
- [ ] Migration plan and rollback strategy are documented.
- [ ] Respondent notices and questionnaire version are approved.
- [ ] Deployment commit and version are recorded.

## After deployment

- [ ] Health endpoint responds successfully.
- [ ] Critical staff and respondent journeys are smoke-tested.
- [ ] Error logs contain no respondent answer content or secrets.
- [ ] Production URL and commit are recorded.
