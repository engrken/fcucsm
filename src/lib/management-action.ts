export const MANAGEMENT_ACTION_ORIGINS = [
  "Management review",
  "CSM improvement",
  "CAPA finding",
  "Risk",
  "Quality objective",
  "Complaint / appeal",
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

export interface ManagementActionDraft {
  sourceType: ManagementActionOrigin;
  sourceRef: string;
  action: string;
  owner: string;
  dueDate: string;
  priority: ManagementActionPriority;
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
    | "owner"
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

export function validateManagementActionDraft(draft: ManagementActionDraft): string[] {
  const errors: string[] = [];
  if (!validOrigins.has(draft.sourceType)) errors.push("Select a valid source category.");
  if (draft.sourceRef.trim().length < 3) errors.push("Enter a source reference of at least 3 characters.");
  if (draft.action.trim().length < 10) errors.push("Describe the decision or action in at least 10 characters.");
  if (draft.owner.trim().length < 2) errors.push("Assign a responsible owner or function.");
  if (!isValidDate(draft.dueDate)) errors.push("Enter a valid target completion date.");
  if (!validPriorities.has(draft.priority)) errors.push("Select a valid priority.");
  return errors;
}

export function createManagementAction(
  draft: ManagementActionDraft,
  id: string,
): ManagementAction | null {
  if (!/^MRA-\d{3,}$/.test(id) || validateManagementActionDraft(draft).length > 0) return null;
  return {
    ...draft,
    id,
    sourceRef: draft.sourceRef.trim(),
    action: draft.action.trim(),
    owner: draft.owner.trim(),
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
