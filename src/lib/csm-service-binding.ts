import type { CsmChannel, CsmProfile } from "./csm-model";
import { CSM_DEMO_SERVICE_REGISTER } from "./csm-service-register.ts";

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
export const CSM_DEMO_SERVICE_BINDINGS: readonly CsmDemoServiceBinding[] =
  CSM_DEMO_SERVICE_REGISTER.flatMap((service) => {
    if (service.status !== "Active") return [];
    const configuration = service.questionnaireBinding;
    if (!configuration) return [];
    return [{
      id: service.code,
      code: service.code,
      serviceName: service.name,
      office: service.unit,
      profile: configuration.profile,
      sampleVersion: configuration.sampleVersion,
      questionnaireVersionIds: { ...configuration.questionnaireVersionIds },
      channels: [...configuration.channels],
    }];
  });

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
