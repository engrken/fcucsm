export type StaffScopeType = "global" | "institution" | "unit" | "service";

export type StaffAuthorizationScope =
  | { type: "global" }
  | { type: "institution"; institutionId: string }
  | { type: "unit"; institutionId: string; organizationalUnitId: string }
  | { type: "service"; institutionId: string; serviceId: string };

export type StaffAuthorizationTarget =
  | { type: "global" }
  | { type: "institution"; institutionId: string }
  | { type: "unit"; institutionId: string; organizationalUnitId: string }
  | {
      type: "service";
      institutionId: string;
      organizationalUnitId: string;
      serviceId: string;
    };

export interface StaffAuthorizationAssignment {
  /** Status of the staff identity linked to this assignment. */
  staffIdentityIsActive: boolean;
  /** Status of the role definition linked to this assignment. */
  roleIsActive: boolean;
  /** Role-definition default scope from the database. */
  roleDefaultScope: StaffScopeType;
  /** Capabilities from the linked role definition. */
  capabilities: readonly string[];
  /** Explicit scope persisted on this individual assignment. */
  scope: StaffAuthorizationScope;
  effectiveFrom: string | Date;
  effectiveUntil: string | Date | null;
}

const permittedAssignmentScopes: Record<StaffScopeType, readonly StaffScopeType[]> = {
  global: ["global", "institution", "unit", "service"],
  institution: ["institution", "unit", "service"],
  unit: ["unit", "service"],
  service: ["service"],
};

function timestamp(value: string | Date): number {
  return value instanceof Date ? value.getTime() : Date.parse(value);
}

function isPermittedScopeNarrowing(
  roleDefaultScope: StaffScopeType,
  assignedScope: StaffAuthorizationScope["type"],
): boolean {
  return permittedAssignmentScopes[roleDefaultScope]?.includes(assignedScope) ?? false;
}

function hasRequiredScopeIdentifiers(
  scope: StaffAuthorizationScope | StaffAuthorizationTarget,
): boolean {
  switch (scope.type) {
    case "global":
      return true;
    case "institution":
      return Boolean(scope.institutionId.trim());
    case "unit":
      return Boolean(scope.institutionId.trim() && scope.organizationalUnitId.trim());
    case "service":
      return Boolean(scope.institutionId.trim() && scope.serviceId.trim());
    default:
      return false;
  }
}

function scopeCoversTarget(
  assigned: StaffAuthorizationScope,
  target: StaffAuthorizationTarget,
): boolean {
  if (target.type === "global") return assigned.type === "global";
  if (assigned.type === "global") return true;
  if (assigned.type === "institution") {
    return assigned.institutionId === target.institutionId;
  }
  if (assigned.type === "unit") {
    if (assigned.institutionId !== target.institutionId) return false;
    return target.type === "unit"
      ? assigned.organizationalUnitId === target.organizationalUnitId
      : target.type === "service" &&
          assigned.organizationalUnitId === target.organizationalUnitId;
  }
  return (
    target.type === "service" &&
    assigned.institutionId === target.institutionId &&
    assigned.serviceId === target.serviceId
  );
}

/**
 * Pure authorization evaluator for persisted staff assignments.
 *
 * This function does not authenticate a user or load assignments. Callers must
 * first obtain the staff identity and assignment data from trusted server-side
 * sources. The database assignment scope may be narrower than, but never wider
 * than, the role definition's default scope. Every denial is fail-closed.
 */
export function canAccessCapability(
  assignments: readonly StaffAuthorizationAssignment[],
  capability: string,
  target: StaffAuthorizationTarget,
  now: Date = new Date(),
): boolean {
  const currentTime = now.getTime();
  if (!capability.trim() || !Number.isFinite(currentTime) || !hasRequiredScopeIdentifiers(target)) {
    return false;
  }

  return assignments.some((assignment) => {
    if (!assignment.staffIdentityIsActive || !assignment.roleIsActive) return false;
    if (!hasRequiredScopeIdentifiers(assignment.scope)) return false;
    if (!Array.isArray(assignment.capabilities) || !assignment.capabilities.includes(capability)) {
      return false;
    }
    if (!isPermittedScopeNarrowing(assignment.roleDefaultScope, assignment.scope.type)) {
      return false;
    }

    const effectiveFrom = timestamp(assignment.effectiveFrom);
    if (!Number.isFinite(effectiveFrom) || currentTime < effectiveFrom) return false;

    if (assignment.effectiveUntil !== null) {
      const effectiveUntil = timestamp(assignment.effectiveUntil);
      if (!Number.isFinite(effectiveUntil) || currentTime >= effectiveUntil) return false;
    }

    return scopeCoversTarget(assignment.scope, target);
  });
}
