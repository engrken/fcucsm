# ADR-0003: Default Survey Response Anonymity

- **Status:** Proposed; requires designated Data Protection Officer or privacy lead and business approval
- **Date:** 2026-12-20

## Context

Client satisfaction feedback should encourage honest responses and should not expose a respondent's identity to service staff by default.

## Decision

Design the default survey path to keep invitation/recipient records separate from answer records. Responses must not store respondent names, student/employee identifiers, email addresses, phone numbers, invitation IDs, or token hashes. Use single-use invitation tokens whose hashes are consumed atomically. Campaign-level counts may be retained for operations without linking a recipient to a response.

## Exceptions

Confidential or identified follow-up may be implemented only as a separate, clearly disclosed mode after the organization approves the purpose, access rules, lawful basis, retention period, and respondent notice.
