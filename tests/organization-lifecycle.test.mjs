import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateOrganizationLifecycleTransition,
  evaluateOrganizationDomainLifecycleTransition,
} from "../src/lib/organization-lifecycle.ts";

const now = new Date("2026-12-20T10:00:00.000Z");
const operator = { kind: "platform_operator", actorId: "operator-1" };
const system = { kind: "system", actorId: "provisioner-1" };

const ready = {
  identityProviderApproved: true,
  privacyReviewApproved: true,
  contractAndNoticeApproved: true,
  retentionScheduleApproved: true,
  domainVerificationReady: true,
  supportAndRecoveryReady: true,
  backupAndRestoreReady: true,
  privateStorageReady: true,
};

function organizationTransition(from, to, facts = {}, actor = operator) {
  return evaluateOrganizationLifecycleTransition({ from, to, actor, facts, now });
}

function domainTransition(from, to, facts = {}, actor = operator) {
  return evaluateOrganizationDomainLifecycleTransition({ from, to, actor, facts, now });
}

test("rejects missing actors, unknown states, and no-op transitions", () => {
  assert.equal(organizationTransition("draft", "pending_approval", {}, null).code, "invalid_actor");
  assert.equal(organizationTransition("draft", "draft").code, "no_state_change");
  assert.equal(organizationTransition("draft", "active").code, "transition_not_allowed");
  assert.equal(domainTransition("revoked", "active").code, "domain_transition_not_allowed");
});

test("requires a complete profile and verified requester authority before approval review", () => {
  assert.equal(organizationTransition("draft", "pending_approval").code, "onboarding_evidence_incomplete");
  const result = organizationTransition("draft", "pending_approval", {
    organizationProfileComplete: true,
    requesterAuthorityConfirmed: true,
  });
  assert.equal(result.allowed, true);
});

test("requires approval evidence and every platform readiness control before provisioning", () => {
  const approval = { outcome: "approved", approvedBy: "operator-2", decidedAt: "2026-12-19T00:00:00.000Z" };
  const blocked = organizationTransition("pending_approval", "provisioning", { approval });
  assert.equal(blocked.code, "platform_readiness_incomplete");
  assert.equal(blocked.missing?.length, 8);
  assert.equal(organizationTransition("pending_approval", "provisioning", {
    approval: { ...approval, decidedAt: "2027-01-01T00:00:00.000Z" },
    platformReadiness: ready,
  }).code, "approval_evidence_required");

  const allowed = organizationTransition("pending_approval", "provisioning", {
    approval,
    platformReadiness: ready,
  });
  assert.equal(allowed.allowed, true);
});

test("requires a recorded rejection decision before rejecting an application", () => {
  assert.equal(organizationTransition("pending_approval", "rejected").code, "rejection_evidence_required");
  assert.equal(organizationTransition("pending_approval", "rejected", {
    approval: { outcome: "rejected", approvedBy: "operator-2", decidedAt: "2026-12-19T00:00:00.000Z" },
  }).allowed, true);
});

test("requires all provisioning records and platform controls before activation", () => {
  const blocked = organizationTransition("provisioning", "active", {});
  assert.equal(blocked.code, "activation_readiness_incomplete");
  assert.equal(blocked.missing?.length, 12);

  const allowed = organizationTransition("provisioning", "active", {
    platformReadiness: ready,
    provisioning: {
      organizationRootCreated: true,
      initialUnitCreated: true,
      defaultConfigurationCreated: true,
      domainActiveAndVerified: true,
    },
  });
  assert.equal(allowed.allowed, true);
});

test("only the system may record a provisioning failure, and it must include a safe reason", () => {
  assert.equal(organizationTransition("provisioning", "provisioning_failed", {
    failureReason: "Provisioning transaction rolled back",
  }).code, "system_transition_required");
  assert.equal(organizationTransition("provisioning", "provisioning_failed", {}, system).code, "failure_reason_required");
  assert.equal(organizationTransition("provisioning", "provisioning_failed", {
    failureReason: "Provisioning transaction rolled back",
  }, system).allowed, true);
});

test("requires explicit operator authorization before retrying failed provisioning", () => {
  assert.equal(organizationTransition("provisioning_failed", "provisioning").code, "retry_approval_required");
  assert.equal(organizationTransition("provisioning_failed", "provisioning", { retryAuthorized: true }).allowed, true);
});

test("requires an auditable reason for suspension and offboarding", () => {
  assert.equal(organizationTransition("active", "suspended").code, "transition_reason_required");
  assert.equal(organizationTransition("active", "offboarding", {
    transitionReason: "Organization requested closure",
  }).allowed, true);
  assert.equal(organizationTransition("suspended", "offboarding", {
    transitionReason: "Security issue remains unresolved",
  }).allowed, true);
});

test("requires completed remediation, operator approval, and an active verified domain to reactivate", () => {
  assert.equal(organizationTransition("suspended", "active").code, "remediation_approval_required");
  assert.equal(organizationTransition("suspended", "active", {
    remediation: { completed: true, approvedBy: "operator-2", approvedAt: "2026-12-19T00:00:00.000Z" },
  }).code, "active_verified_domain_required");
  assert.equal(organizationTransition("suspended", "active", {
    remediation: { completed: true, approvedBy: "operator-2", approvedAt: "2026-12-19T00:00:00.000Z" },
    provisioning: { organizationRootCreated: true, initialUnitCreated: true, defaultConfigurationCreated: true, domainActiveAndVerified: true },
  }).allowed, true);
});

test("requires a retention disposition approval before archiving an offboarded organization", () => {
  assert.equal(organizationTransition("offboarding", "archived").code, "retention_disposition_required");
  assert.equal(organizationTransition("offboarding", "archived", {
    offboarding: {
      retentionDispositionApproved: true,
      approvedBy: "operator-2",
      approvedAt: "2026-12-19T00:00:00.000Z",
    },
  }).allowed, true);
});

test("prevents system actors from performing operator-only organization transitions", () => {
  assert.equal(organizationTransition("active", "suspended", {
    transitionReason: "Security action requested",
  }, system).code, "operator_approval_required");
});

test("requires verified proof of domain control before verification", () => {
  assert.equal(domainTransition("pending_verification", "verified").code, "domain_proof_required");
  assert.equal(domainTransition("pending_verification", "verified", {
    proofOfControlConfirmed: true,
    verifiedAt: "2026-12-19T00:00:00.000Z",
  }).allowed, true);
  assert.equal(domainTransition("pending_verification", "verified", {
    proofOfControlConfirmed: true,
    verifiedAt: "2027-01-01T00:00:00.000Z",
  }).allowed, false);
});

test("activates a verified domain only for an approved provisioning organization", () => {
  const verifiedAt = "2026-12-19T00:00:00.000Z";
  assert.equal(domainTransition("verified", "active", {
    proofOfControlConfirmed: true, verifiedAt, activationApproved: true,
    organizationState: "active",
  }).code, "domain_activation_not_ready");
  assert.equal(domainTransition("verified", "active", {
    proofOfControlConfirmed: true, verifiedAt, activationApproved: true, organizationState: "provisioning",
  }).allowed, true);
  assert.equal(domainTransition("verified", "active", {
    proofOfControlConfirmed: true, verifiedAt, activationApproved: false, organizationState: "provisioning",
  }).allowed, false);
  assert.equal(domainTransition("verified", "active", {
    proofOfControlConfirmed: false, verifiedAt, activationApproved: true, organizationState: "provisioning",
  }).allowed, false);
});

test("requires a reason before suspending or revoking an active domain", () => {
  assert.equal(domainTransition("active", "suspended").code, "transition_reason_required");
  assert.equal(domainTransition("active", "revoked", {
    transitionReason: "Domain owner requested removal",
  }).allowed, true);
});

test("reactivates a suspended domain only while its organization remains suspended", () => {
  const verifiedAt = "2026-12-19T00:00:00.000Z";
  assert.equal(domainTransition("suspended", "active", {
    verifiedAt, proofOfControlConfirmed: true, reactivationApproved: true, organizationState: "active",
  }).code, "domain_reactivation_not_ready");
  assert.equal(domainTransition("suspended", "active", {
    verifiedAt, proofOfControlConfirmed: true, reactivationApproved: true, organizationState: "suspended",
  }).allowed, true);
});

test("requires operator approval for domain lifecycle changes", () => {
  assert.equal(domainTransition("pending_verification", "verified", {
    proofOfControlConfirmed: true,
    verifiedAt: "2026-12-19T00:00:00.000Z",
  }, system).code, "operator_approval_required");
});
