import type { ManagementActionAccountability } from "./management-action";

export const QUALITY_PROCESS_STATUSES = ["On track", "Needs attention", "Draft"] as const;
export type QualityProcessStatus = (typeof QUALITY_PROCESS_STATUSES)[number];

export const QUALITY_PROVIDER_KINDS = [
  "Internal unit",
  "External provider",
  "Contracted service",
  "Shared service",
] as const;
export type QualityProviderKind = (typeof QUALITY_PROVIDER_KINDS)[number];

export const QUALITY_PROVIDER_EVALUATION_STATUSES = [
  "Internal control",
  "Not assessed",
  "Acceptable",
  "Conditionally accepted",
  "Needs action",
] as const;
export type QualityProviderEvaluationStatus = (typeof QUALITY_PROVIDER_EVALUATION_STATUSES)[number];

export interface QualityProcessDraft extends ManagementActionAccountability {
  name: string;
  serviceRef: string;
  input: string;
  output: string;
  indicator: string;
  target: string;
  actual: string;
  reviewFrequency: string;
  providerRef: string;
  riskRefs: string[];
  status: QualityProcessStatus;
}

export interface QualityProcess extends QualityProcessDraft {
  id: number;
  reference: string;
}

export interface QualityProcessLinkOptions {
  serviceRefs: readonly string[];
  providerRefs: readonly string[];
  riskRefs: readonly string[];
}

export interface QualityProviderDraft {
  name: string;
  kind: QualityProviderKind;
  scope: string;
  accountableUnit: string;
  evaluationStatus: QualityProviderEvaluationStatus;
  reviewFrequency: string;
  nextReviewDate: string;
  evidenceReference: string;
}

export interface QualityProvider extends QualityProviderDraft {
  id: number;
  reference: string;
}

function normalizeUnits(units: readonly string[]): string[] {
  const normalized = new Map<string, string>();
  for (const unit of units) {
    const label = unit.trim();
    if (label) normalized.set(label.toLocaleLowerCase(), label);
  }
  return [...normalized.values()];
}

export function validateQualityProcessDraft(
  draft: QualityProcessDraft,
  links: QualityProcessLinkOptions,
): string[] {
  const errors: string[] = [];
  if (draft.name.trim().length < 3) errors.push("Enter a process name with at least 3 characters.");
  if (draft.functionalArea.trim().length < 2) errors.push("Assign a functional area.");
  if (draft.accountableUnit.trim().length < 2) errors.push("Assign an accountable process owner.");
  if (draft.input.trim().length < 3) errors.push("Describe the process input.");
  if (draft.output.trim().length < 3) errors.push("Describe the expected process output.");
  if (draft.indicator.trim().length < 3) errors.push("Define a measurable performance indicator.");
  if (draft.target.trim().length < 2) errors.push("Set a measurable performance target.");
  if (draft.actual.trim().length < 1) errors.push("Enter a sample latest result or mark it as not yet measured.");
  if (draft.reviewFrequency.trim().length < 2) errors.push("Set a KPI review frequency.");
  if (!QUALITY_PROCESS_STATUSES.includes(draft.status)) errors.push("Choose a valid process status.");
  if (!links.providerRefs.includes(draft.providerRef)) errors.push("Select an existing provider-register entry.");
  if (draft.serviceRef && !links.serviceRefs.includes(draft.serviceRef)) errors.push("Select an existing service-catalogue entry or leave the service link empty.");
  const normalizedSupporting = draft.supportingUnits.map((unit) => unit.trim().toLocaleLowerCase()).filter(Boolean);
  if (new Set(normalizedSupporting).size !== normalizedSupporting.length) errors.push("Supporting units must not contain duplicates.");
  if (normalizedSupporting.includes(draft.accountableUnit.trim().toLocaleLowerCase())) errors.push("The accountable unit must not be repeated as a supporting unit.");
  const normalizedRisks = draft.riskRefs.map((reference) => reference.trim()).filter(Boolean);
  if (new Set(normalizedRisks).size !== normalizedRisks.length) errors.push("Linked risk references must not contain duplicates.");
  if (normalizedRisks.some((reference) => !links.riskRefs.includes(reference))) errors.push("Every linked risk must exist in the current risk register.");
  return errors;
}

export function nextQualityProcessReference(processes: readonly Pick<QualityProcess, "reference">[]): string {
  const highest = processes.reduce((max, process) => {
    const match = /^DEMO-PROC-(\d+)$/.exec(process.reference);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return "DEMO-PROC-" + String(highest + 1).padStart(2, "0");
}

export function createQualityProcess(
  draft: QualityProcessDraft,
  id: number,
  reference: string,
  links: QualityProcessLinkOptions,
): QualityProcess | null {
  if (!Number.isSafeInteger(id) || id < 1 || !/^DEMO-PROC-\d{2,}$/.test(reference)) return null;
  if (validateQualityProcessDraft(draft, links).length > 0) return null;
  return {
    ...draft,
    id,
    reference,
    name: draft.name.trim(),
    functionalArea: draft.functionalArea.trim(),
    accountableUnit: draft.accountableUnit.trim(),
    supportingUnits: normalizeUnits(draft.supportingUnits),
    input: draft.input.trim(),
    output: draft.output.trim(),
    indicator: draft.indicator.trim(),
    target: draft.target.trim(),
    actual: draft.actual.trim(),
    reviewFrequency: draft.reviewFrequency.trim(),
    riskRefs: [...draft.riskRefs],
  };
}

export function validateQualityProviderDraft(
  draft: QualityProviderDraft,
  existing: readonly QualityProvider[] = [],
): string[] {
  const errors: string[] = [];
  if (draft.name.trim().length < 3) errors.push("Enter a provider or internal-unit name with at least 3 characters.");
  if (!QUALITY_PROVIDER_KINDS.includes(draft.kind)) errors.push("Choose a valid provider type.");
  if (draft.scope.trim().length < 3) errors.push("Describe the supplied service or provider scope.");
  if (draft.accountableUnit.trim().length < 2) errors.push("Assign an internal accountable unit to oversee this provider.");
  if (!QUALITY_PROVIDER_EVALUATION_STATUSES.includes(draft.evaluationStatus)) errors.push("Choose a valid provider evaluation status.");
  if (draft.kind === "Internal unit" && draft.evaluationStatus !== "Internal control") {
    errors.push("Internal units use Internal control status; external-provider evaluation is not applicable.");
  }
  if (draft.kind !== "Internal unit" && draft.evaluationStatus === "Internal control") {
    errors.push("External and shared providers require an evaluation status.");
  }
  if (draft.kind !== "Internal unit" && draft.reviewFrequency.trim().length < 2) {
    errors.push("Set a review frequency for this external or shared provider.");
  }
  if (draft.nextReviewDate && !isCalendarDate(draft.nextReviewDate)) errors.push("Enter a valid next review date for this provider.");
  if (draft.evaluationStatus === "Acceptable" || draft.evaluationStatus === "Conditionally accepted") {
    if (draft.evidenceReference.trim().length < 3) errors.push("Record an evaluation evidence reference before accepting a provider.");
    if (!isCalendarDate(draft.nextReviewDate)) errors.push("Set the next review date before accepting a provider.");
  }
  const normalizedName = draft.name.trim().toLocaleLowerCase();
  if (existing.some((provider) => provider.name.trim().toLocaleLowerCase() === normalizedName)) {
    errors.push("A provider or unit with this name already exists in the register.");
  }
  return errors;
}

export function nextQualityProviderReference(providers: readonly Pick<QualityProvider, "reference">[]): string {
  const highest = providers.reduce((max, provider) => {
    const match = /^DEMO-PROV-(\d+)$/.exec(provider.reference);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return "DEMO-PROV-" + String(highest + 1).padStart(2, "0");
}

export function createQualityProvider(
  draft: QualityProviderDraft,
  id: number,
  reference: string,
  existing: readonly QualityProvider[] = [],
): QualityProvider | null {
  if (!Number.isSafeInteger(id) || id < 1 || !/^DEMO-PROV-\d{2,}$/.test(reference)) return null;
  if (validateQualityProviderDraft(draft, existing).length > 0) return null;
  return {
    ...draft,
    id,
    reference,
    name: draft.name.trim(),
    scope: draft.scope.trim(),
    accountableUnit: draft.accountableUnit.trim(),
    reviewFrequency: draft.reviewFrequency.trim(),
    evidenceReference: draft.evidenceReference.trim(),
  };
}

export function qualityProviderEvaluationError(
  provider: QualityProvider,
  evaluationStatus: QualityProviderEvaluationStatus,
  evidenceReference: string,
  nextReviewDate: string,
): string | null {
  if (provider.kind === "Internal unit" && evaluationStatus !== "Internal control") return "Internal process owners are monitored through internal controls, not external-provider evaluation.";
  if (provider.kind !== "Internal unit" && evaluationStatus === "Internal control") return "External and shared providers require an evaluation status.";
  if (evaluationStatus === "Acceptable" || evaluationStatus === "Conditionally accepted") {
    if (evidenceReference.trim().length < 3) return "Add an evaluation evidence reference before accepting this provider.";
    if (!isCalendarDate(nextReviewDate)) return "Set a valid next review date before accepting this provider.";
  }
  return null;
}

export function requiresExternalProviderEvaluation(provider: Pick<QualityProvider, "kind">): boolean {
  return provider.kind !== "Internal unit";
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
