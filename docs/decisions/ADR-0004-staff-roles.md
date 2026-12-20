# ADR-0004: Generic Staff Roles and Organization Ownership

- **Status:** Accepted as the initial engineering default; institutional approval pending
- **Date:** 2026-12-20

## Context

Each organization designates the function responsible for client satisfaction measurement. CSM Portal uses a conventional role model that can be configured without assuming that every staff member should have organization-wide access.

## Decision

Use a generic CSM Administration function as the placeholder operational owner. Each organization must map this role to its approved structure. The initial role registry is:

| Role | Default scope | Responsibility |
|---|---|---|
| Platform Owner | Global | Technical platform configuration and incident response; no automatic access to respondent answers |
| Institution Administrator | Institution | Institution settings, organizational units, and staff-role assignments |
| CSM Administrator | Institution | Questionnaire governance, campaign administration, report release, and improvement oversight |
| Unit / Service Coordinator | Unit | Manage assigned services and campaigns within assigned scope |
| Quality / Research Analyst | Unit | Review permitted aggregate results and approved reports |
| Auditor / Read-only Reviewer | Institution | Read-only access to expressly authorized records, methodology, and audit history |

Respondents are not staff accounts and do not receive staff roles.

## Authorization rules

- A role definition is not a user assignment. No individual is assigned by this migration.
- Staff assignments must reference an approved identity-provider subject and carry an explicit scope.
- Server-side authorization must evaluate active database assignments on every protected operation.
- The CSM Administrator may be associated with an approved home unit for operational ownership without narrowing its organization-level scope.
- Unit coordinators and analysts default to unit scope.
- Auditor permissions are read-only. Export permissions are not implied.
- Platform Owner status does not by itself grant access to respondent answers or raw free-text feedback.

## Provisional data

The CSM Administration unit is a neutral placeholder. Each organization must configure its official unit name, hierarchy, and ownership before production assignment. Staff authentication remains disabled until the organization selects an identity provider and sign-in method.
