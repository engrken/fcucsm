# CSM Portal — Data Privacy and Protection Design

**Status:** Draft for product evaluation; not an approved institutional privacy manual.  
**Current mode:** Public demonstration only. Live feedback capture, staff authentication, and response persistence are disabled.

## 1. Governance and roles

The adopting institution must identify the legal entity that determines the purposes and means of CSM processing and document its role as Personal Information Controller (PIC). The portal operator's role must be assessed for each deployment: it may act as a Personal Information Processor (PIP) under documented instructions and agreements, or may have separate controller responsibilities.

Before activation, record the adopting organization's verified legal name and address, PIC contact, designated DPO office and working contact, CSM program owner, service data stewards, processors and subprocessors, hosting/storage locations, approved processing register, retention schedule, breach-response ownership, and data-subject request workflow. Do not use placeholder or fictitious contact details in an operational notice.

## 2. Current public demo data flow

The public survey preview keeps selected sample service, profile and channel, transaction date, optional broad client category, context-item and SQD answers, and optional free-text suggestion in client-side React state for the current page session. The submit handler calculates a score in the browser. It does not call a CSM API, transmit survey answers to Neon, or persist a response record. Refreshing or closing the page clears the interaction state. Report and response pages use fictional constants included with the application.

The public demo has no active staff authentication or respondent identity register. Do not use it for actual institutional surveys or confidential information. Website hosting and delivery may involve ordinary technical request metadata. Exact provider access, logging, retention, subprocessors, and cross-border data flows must be verified against deployed settings and contracts before live processing. Do not describe the current demo as processing absolutely no data at all.

## 3. Data minimization and classification

The default design should separate respondent identity from answers. Avoid direct identifiers and transaction references that enable re-identification. The survey preview deliberately omits sex, age, and residence-region fields. Any future demographic or client-group category must have a declared purpose, necessity assessment, small-group disclosure analysis, and DPO approval. Education-related information may be sensitive personal information under the DPA depending on its nature and context. Never ask for student numbers, grades, class membership, discipline records, or personal contact details by default.

Free text may contain names, contact details, health details, complaints about identifiable staff, or other sensitive information. The demo warns users and does not transmit the comment. Before live use, disable free text by default or approve its purpose, necessity, notice, moderation, narrowly scoped access, audit, export restrictions, retention, redaction, and disposal controls. Never expose comments in public or small-group reports.

## 4. Purpose and lawful basis

The current public demo purpose is to demonstrate interaction and scoring with fictional records. For every live processing purpose, the adopting organization must document a lawful basis under Section 12 of RA 10173 and, when sensitive personal information is involved, an applicable basis under Section 13. Consent is not automatically the only or appropriate basis for all CSM activities. Where consent is used, obtain it freely, specifically, and with sufficient information; support withdrawal; and ensure refusal does not affect the underlying service.

Do not repurpose responses for marketing, student/staff profiling, disciplinary decisions, performance ranking, research, AI training, or unrelated analytics without a separate documented assessment and appropriate notice and lawful basis.

## 5. Transparency and just-in-time notice

Before live collection, provide a layered clear-language notice identifying the controller and DPO contact; data categories; declared purposes and lawful basis; whether provision is required or optional and consequences of refusal; processing method and automated analysis where applicable; recipients and processors; retention period or criteria; hosting locations or cross-border transfers; data-subject rights and how to exercise them; safeguards; and a contact path.

The public Privacy Notice is a product-level draft. The survey preview links to it and requires only a demo acknowledgement. This acknowledgement is not consent to live processing.

## 6. Access, confidentiality, and reporting

Live response records must be restricted to approved staff roles within their organization, office, service, and reporting period. No unauthenticated public route may expose individual response records or free-text comments. The response register must become staff-protected before actual response storage is enabled.

Use least privilege, confidentiality commitments, privileged-access controls, access reviews, audit logging, export restrictions, secure transport, managed secrets, and tested incident procedures. Third-party processors must operate under documented instructions and appropriate security and confidentiality obligations.

### Small-group suppression

The report preview uses a default minimum group size of **five** response records. For non-empty groups below that size, hide satisfaction scores, counts, service breakdowns, and rates for the filtered scope. This is an engineering privacy default, not a threshold imposed by RA 10173 or an NPC issuance. Each institution must approve its threshold and assess combinations of filters, overlapping reports, differencing attacks, repeat exports, and contextual identification risks. Apply suppression consistently across dashboards, exports, APIs, and downloads in live mode.

## 7. Retention, archival, and disposal

The adopting organization must approve separate retention rules for raw answers and context items; free-text comments; invitation tokens and redemption records; consent/notice evidence where applicable; access logs, admin audit events, incidents and exports; de-identified aggregates and report snapshots; backups, replicas, and archived copies. Do not select a universal duration without an approved institutional schedule and records review. Verify deletion propagation, backup expiry, and legal holds.

## 8. Data-subject rights

Implement an institutional request route for rights available under Section 16 and other applicable DPA provisions, subject to statutory exceptions. Verify identity proportionately, locate records only where still identifiable, route the request to the PIC/DPO, record the decision and reason, and communicate within applicable timelines. Do not promise deletion of an irreversibly anonymous record when no reasonable means exist to associate it with a person.

## 9. Security and incident response

Before live processing, complete a risk-based privacy and security assessment; enforce tenant isolation and verified organization/service context server-side; secure one-time tokens, expiry, replay prevention, rate limits, and abuse monitoring; encrypt communications and protect stored information and backups; implement scoped authorization, staff MFA where available, secret rotation, patching, dependency review, and vulnerability handling; control exports and private object storage; test backup restoration, monitoring, escalation, evidence preservation, and containment; and require processor incident escalation to the PIC.

The PIC and DPO must assess whether an incident meets legal breach-notification criteria. Qualifying breaches may require NPC and affected-person notification within 72 hours under applicable rules. Assess the statutory trigger and document the decision; not every security alert is automatically reportable.

## 10. Children and education institutions

Where services involve minors, assess age and capacity context, direct notice language, necessity, lawful basis, and whether parent or guardian involvement is required. Do not infer age or identity. Keep surveys voluntary and disconnected from eligibility, grading, access, or service delivery.

## 11. Automated scoring and use limitations

CSM percentages describe service-level feedback, not an objective measure of an individual's behavior or worth. Do not use respondent answers to determine service eligibility or impose consequences. Do not use survey content for individual staff ranking, performance management, discipline, or AI model training without separate governance, lawful basis, transparency, and safeguards.

## 12. Pre-activation privacy gate

Live collection must remain disabled until applicable items have documented approval:

- [ ] PIC/PIP roles, verified organization identity, DPO contact, and processor agreements.
- [ ] Processing register, purposes, lawful basis under Sections 12/13, and necessity/proportionality review.
- [ ] Approved privacy notice and just-in-time survey wording.
- [ ] Respondent population, minors' safeguards, and demographic-field approval.
- [ ] Free-text decision, moderation, access, retention, and export controls.
- [ ] Retention/disposal schedule for answers, tokens, logs, audit, aggregates, and backups.
- [ ] Data-subject rights workflow and complaint escalation.
- [ ] Subprocessor inventory, hosting locations, transfer assessment, and security review.
- [ ] Tenant isolation, staff role model, token controls, encryption, audit, backups, and monitoring.
- [ ] Small-group suppression and inference-risk rules across dashboards and exports.
- [ ] Breach-response contacts, escalation, and NPC/data-subject notification procedure.
- [ ] Formal organization and DPO approval; production release sign-off.

## 13. Legal and official references

- RA 10173, Data Privacy Act of 2012: https://privacy.gov.ph/DATA-PRIVACY-ACT/
- Implementing Rules and Regulations: https://privacy.gov.ph/implementing-rules-regulations-data-privacy-act-2012/
- NPC — Right to be informed: https://privacy.gov.ph/the-right-to-be-informed/
- NPC Circular No. 2023-04, Guidelines on Consent: https://privacy.gov.ph/wp-content/uploads/2023/11/NPC-Circular-No.-2023-04_Guidelines-on-Consent_07Nov2023.pdf

This design is an engineering and governance draft, not legal advice or a statement of compliance. Obtain review by the organization's DPO/privacy lead and legal adviser before live processing.
