# ADR-0004: Provisional Staff Roles and Research Office Ownership

- **Status:** Accepted as the initial engineering default; institutional approval pending
- **Date:** 2026-12-20

## Context

The university's Client Satisfaction Measurement process is usually managed by the Research Office. FCUCSM needs a conventional staff role model that can be configured without assuming that every staff member should have institution-wide access.

## Decision

Use the Research Office as the provisional operational owner of CSM administration. The initial role registry is:

| Role | Default scope | Responsibility |
|---|---|---|
| Platform Owner | Global | Technical platform configuration and incident response; no automatic access to respondent answers |
| Institution Administrator | Institution | Institution settings, organizational units, and staff-role assignments |
| Research Office / CSM Administrator | Institution | Questionnaire governance, campaign administration, report release, and improvement oversight |
| Unit / Service Coordinator | Unit | Manage assigned services and campaigns within assigned scope |
| Quality / Research Analyst | Unit | Review permitted aggregate results and approved reports |
| Auditor / Read-only Reviewer | Institution | Read-only access to expressly authorized records, methodology, and audit history |

Respondents are not staff accounts and do not receive staff roles.

## Authorization rules

- A role definition is not a user assignment. No individual is assigned by this migration.
- Staff assignments must reference an approved identity-provider subject and carry an explicit scope.
- Server-side authorization must evaluate active database assignments on every protected operation.
- The Research Office's institution-level CSM role may record a home unit of Research Office for operational ownership without narrowing its institution-level CSM scope.
- Unit coordinators and analysts default to unit scope.
- Auditor permissions are read-only. Export permissions are not implied.
- Platform Owner status does not by itself grant access to respondent answers or raw free-text feedback.

## Provisional data

The Research Office organizational-unit record is marked provisional so FCU can confirm its official name, hierarchy, and organizational ownership before production assignment. Staff authentication remains disabled until the institution selects an identity provider and sign-in method.
