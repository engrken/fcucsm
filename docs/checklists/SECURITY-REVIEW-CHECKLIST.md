# Initial Security Review Checklist

- [ ] All staff routes require an authenticated session.
- [ ] Every staff read/write checks server-side role and scope.
- [ ] Respondent token values are high entropy, hashed at rest, single-use, and rate-limited.
- [ ] Token consumption and response write are atomic.
- [ ] Campaign state is validated on every submission.
- [ ] Questionnaire versions cannot be changed after publication.
- [ ] All answer writes validate question IDs against the campaign's exact version.
- [ ] No respondent PII or answer content is written to logs/analytics.
- [ ] Exports are role-restricted, logged, and time-limited.
- [ ] Small-cohort reporting suppression is defined and tested.
- [ ] Secrets are stored only in environment configuration.
- [ ] Database and storage are not publicly accessible.
- [ ] Backups and restore procedure are tested.
- [ ] Privacy notice, lawful basis, retention, and DPO review are approved.
