export const MANAGEMENT_ACTION_ORIGINS = [
  "Management review",
  "CSM improvement",
  "CAPA finding",
  "Risk",
  "Quality objective",
  "Complaint / appeal",
  "Internal audit",
] as const;

export type ManagementActionOrigin = (typeof MANAGEMENT_ACTION_ORIGINS)[number];
export type ManagementActionPriority = "High" | "Medium" | "Low";
export type ManagementActionStatus =
  | "Proposed"
  | "Approved"
  | "In progress"
  | "For verification"
  | "Closed"
  | "Deferred";
export type ManagementVerificationResult = "Not assessed" | "Effective" | "Not effective";

export interface ManagementActionAccountability {
  functionalArea: string;
  accountableUnit: string;
  supportingUnits: string[];
}

export interface ManagementActionSourceOption extends ManagementActionAccountability {
  sourceType: ManagementActionOrigin;
  sourceRef: string;
  label: string;
}

export interface ManagementActionDraft extends ManagementActionAccountability {
  sourceType: ManagementActionOrigin;
  sourceRef: string;
  action: string;
  dueDate: string;
  priority: ManagementActionPriority;
}

export function managementActionSourceKey(source: Pick<ManagementActionSourceOption, "sourceType" | "sourceRef">): string {
  return source.sourceType + "::" + source.sourceRef;
}

export function parseSupportingUnits(value: string): string[] {
  const unique = new Map<string, string>();
  for (const item of value.split(",")) {
    const label = item.trim();
    if (label) unique.set(label.toLocaleLowerCase(), label);
  }
  return [...unique.values()];
}

export interface ManagementAction extends ManagementActionDraft {
  id: string;
  status: ManagementActionStatus;
  verificationResult: ManagementVerificationResult;
  evidenceReference: string;
  verificationNotes: string;
}

export type ManagementActionUpdates = Partial<
  Pick<
    ManagementAction,
    | "functionalArea"
    | "accountableUnit"
    | "supportingUnits"
    | "dueDate"
    | "priority"
    | "verificationResult"
    | "evidenceReference"
    | "verificationNotes"
  >
>;

export type ManagementActionTransitionResult =
  | { ok: true; action: ManagementAction; message: string }
  | { ok: false; action: ManagementAction; message: string };

const validOrigins = new Set<string>(MANAGEMENT_ACTION_ORIGINS);
const validPriorities = new Set<string>(["High", "Medium", "Low"]);

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validateManagementActionDraft(
  draft: ManagementActionDraft,
  sourceOptions?: readonly ManagementActionSourceOption[],
): string[] {
  const errors: string[] = [];
  if (!validOrigins.has(draft.sourceType)) errors.push("Select a valid source category.");
  if (draft.sourceRef.trim().length < 3) errors.push("Select a valid source reference.");
  if (sourceOptions && !sourceOptions.some((source) => source.sourceType === draft.sourceType && source.sourceRef === draft.sourceRef)) {
    errors.push("Select an existing source record from the linked registers.");
  }
  if (draft.functionalArea.trim().length < 2) errors.push("Assign a functional area.");
  if (draft.action.trim().length < 10) errors.push("Describe the decision or action in at least 10 characters.");
  if (draft.accountableUnit.trim().length < 2) errors.push("Assign an accountable organizational unit.");
  const supporting = draft.supportingUnits.map((unit) => unit.trim()).filter(Boolean);
  const normalizedSupporting = supporting.map((unit) => unit.toLocaleLowerCase());
  if (new Set(normalizedSupporting).size !== normalizedSupporting.length) errors.push("Supporting units must not contain duplicates.");
  if (normalizedSupporting.includes(draft.accountableUnit.trim().toLocaleLowerCase())) errors.push("The accountable unit must not be repeated as a supporting unit.");
  if (!isValidDate(draft.dueDate)) errors.push("Enter a valid target completion date.");
  if (!validPriorities.has(draft.priority)) errors.push("Select a valid priority.");
  return errors;
}

export function createManagementAction(
  draft: ManagementActionDraft,
  id: string,
  sourceOptions?: readonly ManagementActionSourceOption[],
): ManagementAction | null {
  if (!/^MRA-\d{3,}$/.test(id) || validateManagementActionDraft(draft, sourceOptions).length > 0) return null;
  return {
    ...draft,
    id,
    sourceRef: draft.sourceRef.trim(),
    functionalArea: draft.functionalArea.trim(),
    action: draft.action.trim(),
    accountableUnit: draft.accountableUnit.trim(),
    supportingUnits: parseSupportingUnits(draft.supportingUnits.join(",")),
    status: "Proposed",
    verificationResult: "Not assessed",
    evidenceReference: "",
    verificationNotes: "",
  };
}

export function nextManagementActionId(actions: readonly ManagementAction[]): string {
  const highest = actions.reduce((max, action) => {
    const match = /^MRA-(\d+)$/.exec(action.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return "MRA-" + String(highest + 1).padStart(3, "0");
}

export function allowedManagementActionTransitions(
  status: ManagementActionStatus,
): ManagementActionStatus[] {
  switch (status) {
    case "Proposed":
      return ["Approved", "Deferred"];
    case "Approved":
      return ["In progress", "Deferred"];
    case "In progress":
      return ["For verification", "Deferred"];
    case "For verification":
      return ["In progress", "Closed"];
    case "Deferred":
      return ["Proposed"];
    case "Closed":
      return [];
  }
}

export function canCloseManagementAction(action: ManagementAction): boolean {
  return action.status === "For verification"
    && action.verificationResult === "Effective"
    && action.evidenceReference.trim().length >= 3
    && action.verificationNotes.trim().length >= 10;
}

export function transitionManagementAction(
  action: ManagementAction,
  next: ManagementActionStatus,
): ManagementActionTransitionResult {
  if (!allowedManagementActionTransitions(action.status).includes(next)) {
    return {
      ok: false,
      action,
      message: "That transition is not allowed. Follow the proposed, approved, implementation, and verification stages.",
    };
  }

  if (next === "Closed" && !canCloseManagementAction(action)) {
    return {
      ok: false,
      action,
      message: "Closure is blocked. The action must be in verification, marked Effective, and have an evidence reference plus verification notes.",
    };
  }

  if (action.status === "For verification" && next === "In progress" && action.verificationResult === "Not effective") {
    return {
      ok: true,
      action: { ...action, status: next },
      message: "The action returned to implementation because verification was not effective.",
    };
  }

  return {
    ok: true,
    action: { ...action, status: next },
    message: "Action status updated.",
  };
}
