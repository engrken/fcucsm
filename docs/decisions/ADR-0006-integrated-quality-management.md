# ADR-0006 — Integrated ISO and quality-management support in CSM Portal

- Status: Accepted for public demonstration; operational scope requires institutional approval
- Date: 2026-12-20

## Context

CSM Portal is a configurable client satisfaction and quality-management application. It supports optional management-system references, including ISO 21001 for education organizations and ISO 9001 for broader quality management. Satisfaction evidence should connect to process performance, risk and opportunity treatment, audits, corrective action, and management review.

The standards landscape has also changed. ISO 21001:2025 was published in July 2025. ISO 9001:2026 was published in September 2026 and supersedes ISO 9001:2015. Existing ISO 9001:2015 certificate and audit records must remain historically traceable while transition planning is coordinated with the certification body.

## Decision

Add a public, non-persistent Quality & ISO demonstration module with these capabilities:

1. Standards edition register distinguishing current editions from historical/transition references.
2. Indicative clause-family crosswalk across ISO 21001:2025, ISO 9001:2015 (historical reference), and ISO 9001:2026.
3. Interested-party needs and expectations register.
4. Educational, academic, administrative, and support process register including externally provided services.
5. Measurable quality-objective dashboard.
6. Risk and opportunity register.
7. Separate complaints, appeals, compliments, and suggestions case workflow.
8. Internal audit programme and evidence-reference model.
9. Nonconformity, correction, root-cause, corrective-action, and effectiveness workflow.
10. Management review agenda, decisions, and follow-up.
11. Controlled-document and record register.

All current records are synthetic, all status changes are held only in component state, and no new API or database mutation path is introduced.

## Standards and edition notes

- ISO 21001:2025 is the second edition for educational organizations management systems. Its stated principles include learner/beneficiary focus, accessibility and equity, ethical conduct, and data protection. It specifically addresses satisfaction monitoring for learners, other beneficiaries, and staff, including complaint and appeal handling.
- ISO 9001:2015 is withdrawn and replaced by ISO 9001:2026. ISO/TC 176/SC 2 transition guidance states that organizations certified to ISO 9001:2015 have until 30 September 2029 to complete transition. Each organization must confirm its certification body's timeline, certificate validity, and scope.
- The crosswalk is intentionally a high-level clause-family planning aid. It is not a clause-by-clause legal interpretation or an assertion that an organization conforms.
- Do not infer or populate certification numbers, validity dates, scopes, certification bodies, approved targets, audit records, or process owners without approved institutional evidence.

## Consequences

- Add `/workspace/quality` to the public demonstration navigation.
- Keep the public demo synthetic and non-persistent.
- Before operational use, each organization must approve the EOMS/QMS scope, certificate evidence, service inventory, stakeholder requirements, objectives, complaint/appeal policy, risk method, audit programme, document-control procedure, retention, and role access.
- Future production implementation requires authenticated, scoped server-side access, immutable history for evidence records, controlled approvals, audit trails, privacy safeguards, and exportable evidence bundles.

## References

- [ISO 21001:2025](https://www.iso.org/standard/21001)
- [ISO 9001:2026](https://www.iso.org/standard/9001)
- [ISO 9001:2026 release and transition guidance (ISO/TC 176/SC 2)](https://committee.iso.org/sites/tc176sc2/home/news/content-left-area/news-and-updates/news-2.html)
- [ISO 9001:2026 overview and transition guidance](https://www.iso.org/quality-management/iso-9001-2026)
