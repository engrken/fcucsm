# Product Scope — CSM Portal

## Product objective

Provide a configurable system for organizations to measure satisfaction with completed services, understand trends at the appropriate service/unit level, and track corrective or improvement actions.

## Primary user groups

| Role | Purpose |
|---|---|
| Platform Owner | Technical ownership, platform configuration, incident response |
| Organization Administrator | Organization-wide settings, units, service catalogue, role assignments |
| CSM Administrator | Questionnaire governance, survey campaigns, reporting periods |
| Unit / Service Coordinator | Manage assigned services, monitor response volume, coordinate improvements |
| Quality / Research Analyst | Review aggregate findings, export approved reports, compare periods |
| Auditor / Read-only Reviewer | Review authorized records, methodology, and audit trail |
| Respondent | Submit feedback through a public or invitation-based survey link; no account by default |

Role names and assignments require approval by each organization before implementation. Apply least privilege and scope unit-level roles to assigned departments/services.

## Core workflows

1. Maintain the institution profile, organizational units, and service catalogue.
2. Create a questionnaire from an approved template.
3. Version and approve the questionnaire before publication.
4. Create a campaign for a service or a defined group of services and reporting period.
5. Issue a QR code, public link, or one-time invitation after service completion.
6. Collect answers, optional comments, and minimal operational metadata.
7. Close or pause a campaign without deleting its historical responses.
8. Produce aggregate dashboards and reports with documented calculations.
9. Record a service-improvement plan, responsible unit, due date, and completion evidence.
10. Retain and dispose of information according to the approved schedule.

## Functional modules — planned

- Institution and organizational-unit management
- Service catalogue and service ownership
- Questionnaire builder and version approval
- Campaign and distribution management
- Respondent survey experience (mobile-first)
- Response management and data-quality controls
- Dashboards, trend analysis, and report exports
- Action plans and improvement follow-through
- User, role, and access administration
- Audit trail and privacy/retention administration

## Non-goals for the initial release

- Student information system, grades, attendance, or LMS functions
- Payment collection or financial processing
- General-purpose ticketing/helpdesk software
- Public survey marketplace or multi-institution SaaS onboarding
- Automatic sentiment or AI scoring of free-text responses
- Identity-based tracking of an individual respondent's answers

## Organization configuration and governance decisions

- Which services are in scope and how a completed service transaction is defined.
- Whether the platform is for external clients only, internal clients too, or both.
- Approved questionnaire, rating scale, languages, and scoring/reporting method.
- Whether anonymous, confidential, or identified responses are needed for each campaign.
- Whether QR, public link, one-time invitation, or all distribution methods are required.
- Reporting roles, minimum aggregation thresholds, and export permissions.
- Privacy notice, lawful basis, retention schedule, and DPO review.
