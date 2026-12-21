export type CsmImprovementStatus = "Open" | "In progress" | "For verification" | "Closed";
export type CsmEffectiveness = "Not assessed" | "Effective" | "Not effective";

export interface CsmImprovementDraft {
  serviceRef: string;
  sqdCode: string;
  finding: string;
  rootCause: string;
  action: string;
  owner: string;
  dueDate: string;
}
export interface CsmImprovementRecord extends CsmImprovementDraft {
  id: number;
  status: CsmImprovementStatus;
  effectiveness: CsmEffectiveness;
  evidenceReference: string;
}

const validSqdCodes = new Set(["SQD0","SQD1","SQD2","SQD3","SQD4","SQD5","SQD6","SQD7","SQD8"]);

export function validateCsmImprovementDraft(draft: CsmImprovementDraft, serviceRefs: readonly string[] = []): string[] {
  const errors: string[] = [];
  const serviceRef = typeof draft.serviceRef === "string" ? draft.serviceRef.trim() : "";
  if (serviceRef.length < 3 || !serviceRefs.includes(serviceRef)) errors.push("Select an existing service from the shared Service Register.");
  if (!validSqdCodes.has(draft.sqdCode)) errors.push("Select a valid SQD finding.");
  if (draft.finding.trim().length < 10) errors.push("Describe the observed finding in at least 10 characters.");
  if (draft.rootCause.trim().length < 10) errors.push("Describe the likely root cause in at least 10 characters.");
  if (draft.action.trim().length < 10) errors.push("Describe the corrective or improvement action in at least 10 characters.");
  if (draft.owner.trim().length < 2) errors.push("Assign a responsible owner or unit.");
  const parsedDueDate = /^\d{4}-\d{2}-\d{2}$/.test(draft.dueDate) ? new Date(draft.dueDate + "T00:00:00Z") : null;
  if (!parsedDueDate || Number.isNaN(parsedDueDate.getTime()) || parsedDueDate.toISOString().slice(0, 10) !== draft.dueDate) errors.push("Enter a valid target completion date.");
  return errors;
}

export function canCloseCsmImprovement(
  effectiveness: CsmEffectiveness,
  evidenceReference: string,
): boolean {
  return effectiveness === "Effective" && evidenceReference.trim().length >= 3;
}

export function allowedCsmImprovementTransitions(status: CsmImprovementStatus): CsmImprovementStatus[] {
  if (status === "Open") return ["In progress"];
  if (status === "In progress") return ["For verification"];
  if (status === "For verification") return ["In progress", "Closed"];
  return [];
}

export function canTransitionCsmImprovement(
  current: CsmImprovementStatus,
  next: CsmImprovementStatus,
  effectiveness: CsmEffectiveness,
  evidenceReference: string,
): boolean {
  if (!allowedCsmImprovementTransitions(current).includes(next)) return false;
  if (next === "Closed") return canCloseCsmImprovement(effectiveness, evidenceReference);
  return true;
}
