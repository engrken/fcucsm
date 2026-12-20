export type OrganizationLifecycleState =
  | "draft"
  | "pending_approval"
  | "provisioning"
  | "provisioning_failed"
  | "active"
  | "suspended"
  | "offboarding"
  | "archived"
  | "rejected";

export type LifecycleActor = {
  kind: "platform_operator" | "system";
  actorId: string;
};

export type LifecycleTimestamp = string | Date | null;

export type PlatformReadinessRequirement =
  | "identityProviderApproved"
  | "privacyReviewApproved"
  | "contractAndNoticeApproved"
  | "retentionScheduleApproved"
  | "domainVerificationReady"
  | "supportAndRecoveryReady"
  | "backupAndRestoreReady"
  | "privateStorageReady";

export interface OrganizationLifecycleFacts {
  organizationProfileComplete?: boolean;
  requesterAuthorityConfirmed?: boolean;
  approval?: {
    outcome: "pending" | "approved" | "rejected";
    approvedBy: string | null;
    decidedAt: LifecycleTimestamp;
  } | null;
  platformReadiness?: Partial<Record<PlatformReadinessRequirement, boolean>>;
  provisioning?: {
    organizationRootCreated: boolean;
    initialUnitCreated: boolean;
    defaultConfigurationCreated: boolean;
    domainActiveAndVerified: boolean;
  } | null;
  failureReason?: string | null;
  retryAuthorized?: boolean;
  transitionReason?: string | null;
  remediation?: {
    completed: boolean;
    approvedBy: string | null;
    approvedAt: LifecycleTimestamp;
  } | null;
  offboarding?: {
    retentionDispositionApproved: boolean;
    approvedBy: string | null;
    approvedAt: LifecycleTimestamp;
  } | null;
}

export interface LifecycleDecision {
  allowed: boolean;
  code: string;
  reason: string;
  missing?: readonly string[];
}

export interface OrganizationLifecycleTransition {
  from: OrganizationLifecycleState;
  to: OrganizationLifecycleState;
  actor: LifecycleActor;
  facts?: OrganizationLifecycleFacts;
  now?: Date;
}

const transitions: Record<OrganizationLifecycleState, readonly OrganizationLifecycleState[]> = {
  draft: ["pending_approval", "archived"],
  pending_approval: ["provisioning", "rejected", "draft"],
  provisioning: ["active", "provisioning_failed"],
  provisioning_failed: ["provisioning", "archived"],
  active: ["suspended", "offboarding"],
  suspended: ["active", "offboarding"],
  offboarding: ["archived"],
  archived: [],
  rejected: ["draft", "archived"],
};

const platformRequirements: readonly PlatformReadinessRequirement[] = [
  "identityProviderApproved",
  "privacyReviewApproved",
  "contractAndNoticeApproved",
  "retentionScheduleApproved",
  "domainVerificationReady",
  "supportAndRecoveryReady",
  "backupAndRestoreReady",
  "privateStorageReady",
];

function deny(code: string, reason: string, missing?: readonly string[]): LifecycleDecision {
  return missing?.length
    ? { allowed: false, code, reason, missing }
    : { allowed: false, code, reason };
}

function allow(): LifecycleDecision {
  return { allowed: true, code: "allowed", reason: "The requested lifecycle transition satisfies the policy." };
}

function validActor(actor: LifecycleActor | undefined): boolean {
  return Boolean(
    actor &&
    (actor.kind === "platform_operator" || actor.kind === "system") &&
    typeof actor.actorId === "string" &&
    actor.actorId.trim().length > 0,
  );
}

function isTimestampAtOrBefore(value: LifecycleTimestamp | undefined, now: number): boolean {
  if (value === undefined || value === null) return false;
  const timestamp = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(timestamp) && timestamp <= now;
}

function hasApprovedDecision(
  approval: OrganizationLifecycleFacts["approval"],
  outcome: "approved" | "rejected",
  now: number,
): boolean {
  return Boolean(
    approval &&
    approval.outcome === outcome &&
    typeof approval.approvedBy === "string" &&
    approval.approvedBy.trim() &&
    isTimestampAtOrBefore(approval.decidedAt, now),
  );
}

function hasPlatformReadiness(
  readiness: OrganizationLifecycleFacts["platformReadiness"],
): { complete: boolean; missing: string[] } {
  const missing = platformRequirements.filter((requirement) => readiness?.[requirement] !== true);
  return { complete: missing.length === 0, missing };
}

function hasReason(reason: string | null | undefined): boolean {
  const normalized = reason?.trim() ?? "";
  return normalized.length >= 8 && normalized.length <= 500;
}

/**
 * Evaluates a proposed organization lifecycle transition.
 *
 * This is a pure policy function. It does not persist state, authenticate the
 * actor, load approval evidence, or establish tenant context. A future server
 * handler must supply trusted facts and persist the transition transactionally.
 */
export function evaluateOrganizationLifecycleTransition(
  input: OrganizationLifecycleTransition,
): LifecycleDecision {
  if (!input || !validActor(input.actor)) {
    return deny("invalid_actor", "A trusted platform operator or system actor is required.");
  }

  const now = input.now instanceof Date ? input.now.getTime() : Date.now();
  if (!Number.isFinite(now)) {
    return deny("invalid_clock", "A valid evaluation time is required.");
  }

  if (
    !Object.prototype.hasOwnProperty.call(transitions, input.from) ||
    !Object.prototype.hasOwnProperty.call(transitions, input.to)
  ) {
    return deny("unknown_state", "The requested lifecycle state is not recognized.");
  }

  if (input.from === input.to) {
    return deny("no_state_change", "The current and requested lifecycle states are identical.");
  }

  const allowedTargets = transitions[input.from];
  if (!(allowedTargets as readonly string[]).includes(input.to)) {
    return deny("transition_not_allowed", "The requested lifecycle transition is not permitted.");
  }

  const facts = input.facts ?? {};
  const operatorRequired = input.to !== "provisioning_failed";
  if (operatorRequired && input.actor.kind !== "platform_operator") {
    return deny("operator_approval_required", "Only an authorized platform operator may perform this transition.");
  }

  if (input.from === "draft" && input.to === "pending_approval") {
    const missing = [
      ...(facts.organizationProfileComplete === true ? [] : ["complete organization profile"]),
      ...(facts.requesterAuthorityConfirmed === true ? [] : ["confirmed requester authority"]),
    ];
    return missing.length
      ? deny("onboarding_evidence_incomplete", "The onboarding request is not ready for approval review.", missing)
      : allow();
  }

  if (input.from === "draft" && input.to === "archived") {
    return hasReason(facts.transitionReason)
      ? allow()
      : deny("transition_reason_required", "A meaningful archival reason is required.");
  }

  if (input.from === "pending_approval" && input.to === "provisioning") {
    if (!hasApprovedDecision(facts.approval, "approved", now)) {
      return deny("approval_evidence_required", "A recorded approval decision with an authorized approver and valid timestamp is required.");
    }
    const readiness = hasPlatformReadiness(facts.platformReadiness);
    return readiness.complete
      ? allow()
      : deny("platform_readiness_incomplete", "Provisioning is blocked until all platform launch controls are approved.", readiness.missing);
  }

  if (input.from === "pending_approval" && input.to === "rejected") {
    return hasApprovedDecision(facts.approval, "rejected", now)
      ? allow()
      : deny("rejection_evidence_required", "A recorded rejection decision with an authorized approver and valid timestamp is required.");
  }

  if (input.from === "pending_approval" && input.to === "draft") {
    return hasReason(facts.transitionReason)
      ? allow()
      : deny("transition_reason_required", "A reason for returning the request to draft is required.");
  }

  if (input.from === "provisioning" && input.to === "active") {
    const readiness = hasPlatformReadiness(facts.platformReadiness);
    const provisioning = facts.provisioning;
    const missing = [
      ...(!provisioning?.organizationRootCreated ? ["organization record"] : []),
      ...(!provisioning?.initialUnitCreated ? ["initial organizational unit"] : []),
      ...(!provisioning?.defaultConfigurationCreated ? ["required default configuration"] : []),
      ...(!provisioning?.domainActiveAndVerified ? ["active, verified organization domain"] : []),
      ...readiness.missing,
    ];
    return missing.length
      ? deny("activation_readiness_incomplete", "The organization cannot become active while provisioning or platform controls are incomplete.", missing)
      : allow();
  }

  if (input.from === "provisioning" && input.to === "provisioning_failed") {
    if (input.actor.kind !== "system") {
      return deny("system_transition_required", "Provisioning failure must be recorded by the trusted provisioning service.");
    }
    return hasReason(facts.failureReason)
      ? allow()
      : deny("failure_reason_required", "A safe, non-sensitive provisioning failure reason is required.");
  }

  if (input.from === "provisioning_failed" && input.to === "provisioning") {
    return facts.retryAuthorized === true
      ? allow()
      : deny("retry_approval_required", "A platform operator must explicitly authorize a provisioning retry.");
  }

  if (
    (input.from === "provisioning_failed" || input.from === "rejected") &&
    input.to === "archived"
  ) {
    return hasReason(facts.transitionReason)
      ? allow()
      : deny("transition_reason_required", "A meaningful archival reason is required.");
  }

  if (input.from === "rejected" && input.to === "draft") {
    return allow();
  }

  if (input.from === "active" && (input.to === "suspended" || input.to === "offboarding")) {
    return hasReason(facts.transitionReason)
      ? allow()
      : deny("transition_reason_required", "A reason for suspension or offboarding is required.");
  }

  if (input.from === "suspended" && input.to === "active") {
    const remediation = facts.remediation;
    const remediationApproved = Boolean(
      remediation?.completed &&
      remediation.approvedBy?.trim() &&
      isTimestampAtOrBefore(remediation.approvedAt, now),
    );
    if (!remediationApproved) {
      return deny("remediation_approval_required", "Completed remediation and a recorded operator approval are required before reactivation.");
    }
    if (facts.provisioning?.domainActiveAndVerified !== true) {
      return deny("active_verified_domain_required", "The organization must have an active, verified domain before reactivation.");
    }
    return allow();
  }

  if (input.from === "suspended" && input.to === "offboarding") {
    return hasReason(facts.transitionReason)
      ? allow()
      : deny("transition_reason_required", "A reason for offboarding is required.");
  }

  if (input.from === "offboarding" && input.to === "archived") {
    const offboarding = facts.offboarding;
    const approved = Boolean(
      offboarding?.retentionDispositionApproved &&
      offboarding.approvedBy?.trim() &&
      isTimestampAtOrBefore(offboarding.approvedAt, now),
    );
    return approved
      ? allow()
      : deny("retention_disposition_required", "An approved retention, export, and disposal disposition must be recorded before archival.");
  }

  return deny("transition_not_implemented", "No policy is defined for the requested lifecycle transition.");
}

export type OrganizationDomainLifecycleStatus =
  | "pending_verification"
  | "verified"
  | "active"
  | "suspended"
  | "revoked";

export interface OrganizationDomainLifecycleFacts {
  proofOfControlConfirmed?: boolean;
  verifiedAt?: LifecycleTimestamp;
  organizationState?: OrganizationLifecycleState;
  activationApproved?: boolean;
  reactivationApproved?: boolean;
  transitionReason?: string | null;
}

export interface OrganizationDomainLifecycleTransition {
  from: OrganizationDomainLifecycleStatus;
  to: OrganizationDomainLifecycleStatus;
  actor: LifecycleActor;
  facts?: OrganizationDomainLifecycleFacts;
  now?: Date;
}

const domainTransitions: Record<OrganizationDomainLifecycleStatus, readonly OrganizationDomainLifecycleStatus[]> = {
  pending_verification: ["verified"],
  verified: ["active"],
  active: ["suspended", "revoked"],
  suspended: ["active", "revoked"],
  revoked: [],
};

/**
 * Evaluates a proposed organization-domain lifecycle transition.
 *
 * Domain activation is allowed only while the organization is in its approved
 * provisioning state. Re-activation requires the parent organization to remain
 * suspended until the domain is restored, preventing an unverified routing gap.
 */
export function evaluateOrganizationDomainLifecycleTransition(
  input: OrganizationDomainLifecycleTransition,
): LifecycleDecision {
  if (!input || !validActor(input.actor)) {
    return deny("invalid_actor", "A trusted platform operator is required.");
  }
  if (input.actor.kind !== "platform_operator") {
    return deny("operator_approval_required", "Only an authorized platform operator may change a domain state.");
  }

  const now = input.now instanceof Date ? input.now.getTime() : Date.now();
  if (!Number.isFinite(now)) {
    return deny("invalid_clock", "A valid evaluation time is required.");
  }

  if (
    !Object.prototype.hasOwnProperty.call(domainTransitions, input.from) ||
    !Object.prototype.hasOwnProperty.call(domainTransitions, input.to)
  ) {
    return deny("unknown_domain_state", "The requested domain state is not recognized.");
  }
  if (input.from === input.to) {
    return deny("no_state_change", "The current and requested domain states are identical.");
  }
  if (!(domainTransitions[input.from] as readonly string[]).includes(input.to)) {
    return deny("domain_transition_not_allowed", "The requested domain transition is not permitted.");
  }

  const facts = input.facts ?? {};

  if (input.from === "pending_verification" && input.to === "verified") {
    return facts.proofOfControlConfirmed === true && isTimestampAtOrBefore(facts.verifiedAt, now)
      ? allow()
      : deny("domain_proof_required", "Verified domain control and a valid verification timestamp are required.");
  }

  if (input.from === "verified" && input.to === "active") {
    const verificationIsCurrent =
      facts.proofOfControlConfirmed === true &&
      isTimestampAtOrBefore(facts.verifiedAt, now);
    return facts.organizationState === "provisioning" &&
      facts.activationApproved === true &&
      verificationIsCurrent
      ? allow()
      : deny("domain_activation_not_ready", "An approved provisioning organization, verified proof, and explicit domain activation approval are required.");
  }

  if (input.from === "active" && (input.to === "suspended" || input.to === "revoked")) {
    return hasReason(facts.transitionReason)
      ? allow()
      : deny("transition_reason_required", "A reason for suspending or revoking the domain is required.");
  }

  if (input.from === "suspended" && input.to === "active") {
    return facts.organizationState === "suspended" &&
      facts.reactivationApproved === true &&
      facts.proofOfControlConfirmed === true &&
      isTimestampAtOrBefore(facts.verifiedAt, now)
      ? allow()
      : deny("domain_reactivation_not_ready", "The parent organization must remain suspended while an operator-approved domain reactivation is completed.");
  }

  if (input.from === "suspended" && input.to === "revoked") {
    return hasReason(facts.transitionReason)
      ? allow()
      : deny("transition_reason_required", "A reason for revoking the domain is required.");
  }

  return deny("domain_transition_not_implemented", "No policy is defined for the requested domain transition.");
}
