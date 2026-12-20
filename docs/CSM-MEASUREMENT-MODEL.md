# Philippine Client Satisfaction Measurement Model

## Product scope

CSM Portal is a service-feedback and continuous-improvement system. Its basic operating unit is a completed service transaction, not a promotional outreach exercise.

A measurement period organizes completed transactions and feedback by organization, responsible office or unit, service, client population, and collection channel. Feedback should be offered after the client has experienced the service.

## Questionnaire profiles

### ARTA Harmonized CSM reference

This profile is a reference for organizations that have confirmed that the applicable ARTA requirements cover them. The portal must not decide legal applicability from the organization type selected in a public form. The organization must verify its coverage and approved implementation with its quality/legal/privacy leads.

The ARTA Harmonized CSM reference includes respondent/service context, Citizen’s Charter questions CC1–CC3, and Service Quality Dimensions SQD0–SQD8. The standard response choices are Strongly Disagree, Disagree, Neither Agree nor Disagree, Agree, Strongly Agree, and N/A — Not Applicable.

The on-site and online versions have distinct official wording for the relevant items. The reference questionnaire wording is locked in the demonstration so it cannot be casually modified and still be mistaken for the standard harmonized instrument.

### Institutional CSM — Education

This is an institution-defined profile for education-service feedback. It keeps the SQD0–SQD8 dimension structure but uses educational-service wording and a separately named **Service Information and Standards** context block (SI1–SI3).

It is not a Citizen’s Charter questionnaire and is not an ARTA compliance declaration. A private educational institution must not be represented as covered by RA 11032 merely because it adopts a similar set of dimensions. Each institution must approve its own wording, translation, supplementary items, client populations, and reporting method before operational use.

## Core Service Quality Dimensions

| Code | Dimension | Measurement focus |
|---|---|---|
| SQD0 | Overall satisfaction | Separate overall-satisfaction item. |
| SQD1 | Responsiveness | Reasonable time spent on the transaction. |
| SQD2 | Reliability | Requirements and steps followed as communicated. |
| SQD3 | Access and facilities | Ease and simplicity of service steps and facilities. |
| SQD4 | Communication | Ease of finding service information. |
| SQD5 | Costs | Reasonableness of fees; N/A when no fee applies. |
| SQD6 | Integrity | Fairness of handling; online wording refers to transaction security. |
| SQD7 | Assurance | Courtesy and helpfulness of staff or online support. |
| SQD8 | Outcome | Whether the needed service was received or a decision was sufficiently explained. |

## Response validation

Each SQD expects one selected answer. A record with two or more selected marks for an item is invalid for that item. It must not be silently counted as positive or negative.

The scoring engine distinguishes valid numeric answers (1–5), N/A, multiple-mark or unsupported invalid values, and unanswered items. N/A is excluded from the valid numeric denominator. An unanswered item is not converted to N/A.

## Scoring and interpretation

For each SQD item:

`(Agree + Strongly Agree responses) ÷ valid numeric responses × 100`

SQD0 is shown separately as the overall-satisfaction item.

The combined SQD1–SQD8 result pools the positive and valid response counts across the eight dimensions. It is not the simple unweighted average of the eight displayed dimension percentages:

`(Positive responses across SQD1–SQD8) ÷ (Valid numeric responses across SQD1–SQD8) × 100`

N/A, multiple-mark invalid answers, and unanswered items are excluded from the positive-response numerator and valid denominator, but their counts remain visible in the report.

The ARTA MC 2023-05 adjectival reference is:
- Below 60.0% — Poor
- 60.0%–79.9% — Fair
- 80.0%–94.9% — Satisfactory
- 95.0%–100% — Outstanding

The Satisfactory target of 80% or higher is a target described for covered agencies in the harmonized guidance. An institution using an institution-defined profile must approve whether the same target and adjectival bands are appropriate for its own use.

## Citizen’s Charter context block

For the ARTA reference:
- CC1 captures awareness of the Citizen’s Charter.
- If CC1 indicates that the respondent is unaware, CC2 and CC3 are recorded as N/A.
- CC2 captures the visibility of the Citizen’s Charter.
- CC3 captures how much the Citizen’s Charter helped with the transaction.

CC1–CC3 are context items and do not contribute to the SQD percentage calculations.

## Collection and period administration

Accepted channel patterns include voluntary paper form or feedback station after the transaction, a service-point QR code linked to the applicable organization/service/version/channel, or a digital feedback view shown after an online transaction completes.

A production QR/post-transaction link must use trusted server-side context. A respondent must not be able to select an arbitrary organization or change the published instrument version.

The response rate is separate from satisfaction scoring:

`CSM responses received ÷ completed service transactions × 100`

Completed transaction totals should be reconciled with the responsible office or approved source system before reporting.

## Privacy and integrity requirements

- Separate respondent identity from answer records by default.
- Do not collect names, student numbers, employee numbers, or contact details unless a documented lawful and necessary purpose has been approved.
- Apply access control, retention, disposal, audit, and minimum-group-size disclosure rules before live use.
- Preserve the exact questionnaire version and service context attached to each answer record.
- Do not request ratings before service completion or make service completion conditional on submitting feedback.
- Public demonstration pages must never be used for real respondent data.

## Demonstration report integrity

The public demonstration uses one shared synthetic fixture for the feedback-response register, CSM administration, and report preview. Its channel-level service coverage reconciles to eight synthetic answer records and twelve completed transactions. Reporting filters are applied to both answer records and their matching transaction denominators across measurement period, office, service, client population, and collection channel.

The response-rate preview is calculated from the filtered response records divided by the filtered completed-transaction denominator. A visible reconciliation warning is shown when response records and the coverage register disagree. Synthetic response records use demonstration IDs only and contain no respondent identity, contact details, or free-text comments. These controls demonstrate the intended reporting relationship; they do not enable live collection or persistence.

## Service-to-questionnaire binding

The public survey preview uses a demonstration service registry to bind each sample service to one institution-defined education profile, a sample version label, and an explicit allow-list of collection channels. Changing the selected service resets its channel to an allowed default and clears prior answers. Respondents cannot switch the questionnaire profile independently of the selected service.

This browser-only registry is illustrative and is not an approved service publication. Production must resolve organization, service, profile, immutable published version, and channel from trusted server-side configuration or an opaque one-time invitation. A client must not be able to substitute an arbitrary service ID, profile, version, or channel.

## One-time invitation design

See the CSM invitation lifecycle design for the secure token, immutable context binding, expiry, revocation, and atomic replay-protection requirements. Current code contains domain and server-side issuance primitives only. It does not issue tokens from public pages, persist invitations, or accept responses. Production redemption must atomically consume the invitation and insert the response in one database transaction.

## Data privacy implementation

See docs/DATA-PRIVACY-AND-PROTECTION.md for the public-demo data flow, respondent notice, controller/processor governance, lawful-basis gates, retention, security, small-group suppression, data-subject rights, and breach-response requirements. The product-level /privacy page is a draft and must be completed with the adopting organization's verified PIC/DPO information before live collection.

## Production gates

Current questionnaire, period administration, respondent, and report pages are public demonstration components with synthetic/browser-local state. They do not save to Neon or create a real staff approval, invitation, QR token, or feedback record.

Before live collection is enabled, approve ARTA applicability or the institutional profile; wording, translations and scoring; service/office ownership and transaction-count source; client populations and demographic fields; privacy, retention and disclosure controls; staff identity and scoped authorization; and immutable versions, one-time tokens, replay prevention, audit, backup, and incident-response controls.

## Official reference

- ARTA Memorandum Circular No. 2023-05, *Amendment to the Harmonized Client Satisfaction Measurement under ARTA Memorandum Circular No. 2022-05*: https://www.arta.gov.ph/wp-content/uploads/2023/06/MC-2023-05_Amendment-to-CSM-1-1.pdf
- ARTA references and issuances: https://arta.gov.ph/references/

This document is an implementation design reference, not legal advice, a legal-scope determination, conformity assessment, accreditation, or certification statement. Verify current official guidance and the organization's actual coverage before claiming ARTA compliance.
