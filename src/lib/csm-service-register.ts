import type { CsmChannel, CsmProfile } from "./csm-model";

export type CsmDemoServiceStatus = "Draft" | "Active" | "Paused";

export interface CsmDemoServiceQuestionnaireBinding {
  profile: CsmProfile;
  sampleVersion: string;
  questionnaireVersionIds: Partial<Record<CsmChannel, string>>;
  channels: readonly CsmChannel[];
}

export interface CsmDemoServiceRecord {
  id: number;
  code: string;
  name: string;
  functionalArea: string;
  unit: string;
  category: string;
  status: CsmDemoServiceStatus;
  questionnaireBinding: CsmDemoServiceQuestionnaireBinding | null;
}

export type CsmDemoServiceDraft = Pick<CsmDemoServiceRecord, "name" | "functionalArea" | "unit" | "category">;

/**
 * Single source of truth for the public demonstration workspace.
 * Questionnaire bindings are an explicit server-side allowlist: newly added
 * browser-session services are intentionally unbound until configuration is
 * reviewed and added to the trusted application configuration.
 */
export const CSM_DEMO_SERVICE_REGISTER: readonly CsmDemoServiceRecord[] = [
  {
    id: 1,
    code: "DEMO-SVC-01",
    name: "Request for Academic Records",
    functionalArea: "Administration",
    unit: "Registrar’s Office",
    category: "Academic records",
    status: "Active",
    questionnaireBinding: {
      profile: "institutional_education",
      sampleVersion: "EDU-DEMO-1.0",
      questionnaireVersionIds: { on_site: "EDU-ON-SITE-1.0", online: "EDU-ONLINE-1.0" },
      channels: ["on_site", "online"],
    },
  },
  {
    id: 2,
    code: "DEMO-SVC-02",
    name: "Assessment and Payment",
    functionalArea: "Finance & Auxiliary Services",
    unit: "Cashier’s Office",
    category: "Financial services",
    status: "Active",
    questionnaireBinding: {
      profile: "institutional_education",
      sampleVersion: "EDU-DEMO-1.0",
      questionnaireVersionIds: { on_site: "EDU-ON-SITE-1.0", online: "EDU-ONLINE-1.0" },
      channels: ["on_site", "online"],
    },
  },
  {
    id: 3,
    code: "DEMO-SVC-03",
    name: "Library Borrowing and Assistance",
    functionalArea: "Library & Learning Resources",
    unit: "Library",
    category: "Learning resources",
    status: "Active",
    questionnaireBinding: {
      profile: "institutional_education",
      sampleVersion: "EDU-DEMO-1.0",
      questionnaireVersionIds: { on_site: "EDU-ON-SITE-1.0" },
      channels: ["on_site"],
    },
  },
  {
    id: 4,
    code: "DEMO-SVC-04",
    name: "Internal IT Service Request",
    functionalArea: "ICT & Digital Services",
    unit: "Information Technology Office",
    category: "Internal support",
    status: "Active",
    questionnaireBinding: {
      profile: "institutional_education",
      sampleVersion: "EDU-DEMO-1.0",
      questionnaireVersionIds: { online: "EDU-ONLINE-1.0" },
      channels: ["online"],
    },
  },
];

export function validateCsmDemoServiceDraft(
  draft: CsmDemoServiceDraft,
  existing: readonly CsmDemoServiceRecord[] = [],
): string[] {
  const errors: string[] = [];
  if (draft.name.trim().length < 3) errors.push("Enter a service name with at least 3 characters.");
  if (draft.functionalArea.trim().length < 2) errors.push("Select a functional area.");
  if (draft.unit.trim().length < 2) errors.push("Enter an accountable organizational unit.");
  if (draft.category.trim().length < 2) errors.push("Enter a service category.");
  const normalizedName = draft.name.trim().toLocaleLowerCase();
  if (existing.some((service) => service.name.trim().toLocaleLowerCase() === normalizedName)) {
    errors.push("A service with this name already exists in the shared register.");
  }
  return errors;
}

export function nextCsmDemoServiceCode(services: readonly Pick<CsmDemoServiceRecord, "code">[]): string {
  const highest = services.reduce((max, service) => {
    const match = /^DEMO-SVC-(\d+)$/.exec(service.code);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return "DEMO-SVC-" + String(highest + 1).padStart(2, "0");
}

export function createCsmDemoService(
  draft: CsmDemoServiceDraft,
  id: number,
  existing: readonly CsmDemoServiceRecord[] = [],
): CsmDemoServiceRecord | null {
  if (!Number.isSafeInteger(id) || id < 1 || validateCsmDemoServiceDraft(draft, existing).length > 0) return null;
  return {
    id,
    code: nextCsmDemoServiceCode(existing),
    name: draft.name.trim(),
    functionalArea: draft.functionalArea.trim(),
    unit: draft.unit.trim(),
    category: draft.category.trim(),
    status: "Draft",
    questionnaireBinding: null,
  };
}
