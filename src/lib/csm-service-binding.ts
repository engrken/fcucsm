import type { CsmChannel, CsmProfile } from "./csm-model";

export interface CsmDemoServiceBinding {
  id: string;
  code: string;
  serviceName: string;
  office: string;
  profile: CsmProfile;
  sampleVersion: string;
  questionnaireVersionIds: Partial<Record<CsmChannel, string>>;
  channels: readonly CsmChannel[];
}

/**
 * Demonstration mapping only. The service fixes its questionnaire profile and
 * sample version; only its explicitly listed collection channels are offered.
 * Live applications must resolve this mapping server-side from approved
 * service configuration or a trusted one-time invitation, never from user input.
 */
export const CSM_DEMO_SERVICE_BINDINGS = [
  {
    id: "DEMO-SVC-01",
    code: "DEMO-SVC-01",
    serviceName: "Request for Academic Records",
    office: "Registrar’s Office",
    profile: "institutional_education",
    sampleVersion: "EDU-DEMO-1.0",
    questionnaireVersionIds: { on_site: "EDU-ON-SITE-1.0", online: "EDU-ONLINE-1.0" },
    channels: ["on_site", "online"],
  },
  {
    id: "DEMO-SVC-02",
    code: "DEMO-SVC-02",
    serviceName: "Assessment and Payment",
    office: "Cashier’s Office",
    profile: "institutional_education",
    sampleVersion: "EDU-DEMO-1.0",
    questionnaireVersionIds: { on_site: "EDU-ON-SITE-1.0", online: "EDU-ONLINE-1.0" },
    channels: ["on_site", "online"],
  },
  {
    id: "DEMO-SVC-03",
    code: "DEMO-SVC-03",
    serviceName: "Library Borrowing and Assistance",
    office: "Library",
    profile: "institutional_education",
    sampleVersion: "EDU-DEMO-1.0",
    questionnaireVersionIds: { on_site: "EDU-ON-SITE-1.0" },
    channels: ["on_site"],
  },
  {
    id: "DEMO-SVC-04",
    code: "DEMO-SVC-04",
    serviceName: "Internal IT Service Request",
    office: "Information Technology Office",
    profile: "institutional_education",
    sampleVersion: "EDU-DEMO-1.0",
    questionnaireVersionIds: { online: "EDU-ONLINE-1.0" },
    channels: ["online"],
  },
] as const satisfies readonly CsmDemoServiceBinding[];

export function getCsmDemoServiceBinding(serviceId: string): CsmDemoServiceBinding | null {
  return CSM_DEMO_SERVICE_BINDINGS.find((service) => service.id === serviceId) ?? null;
}

export function isCsmDemoChannelAllowed(serviceId: string, channel: CsmChannel): boolean {
  return getCsmDemoServiceBinding(serviceId)?.channels.includes(channel) ?? false;
}

export function getDefaultCsmDemoChannel(serviceId: string): CsmChannel | null {
  return getCsmDemoServiceBinding(serviceId)?.channels[0] ?? null;
}

export function getCsmDemoQuestionnaireVersionId(serviceId: string, channel: CsmChannel): string | null {
  const service = getCsmDemoServiceBinding(serviceId);
  if (!service || !service.channels.includes(channel)) return null;
  return service.questionnaireVersionIds[channel] ?? null;
}
